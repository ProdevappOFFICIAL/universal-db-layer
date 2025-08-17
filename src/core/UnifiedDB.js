// src/core/UnifiedDB.js
import { EnvironmentDetector } from './EnvironmentDetector.js';
import { StorageFactory } from '../utils/StorageFactory.js';
import { ModelClient } from './ModelClient.js';
import { QueryBuilder } from './QueryBuilder.js';

/**
 * Main UnifiedDB class providing cross-platform database functionality
 */
export class UnifiedDB {
  constructor(config = null, options = {}) {
    this.config = config || this.loadDefaultConfig();
    this.options = {
      autoInit: true,
      storageType: 'auto',
      ...options
    };
    
    this.storage = null;
    this.environment = EnvironmentDetector.detect();
    this.initialized = false;
    this.models = {};
    this.hooks = {
      beforeCreate: [],
      afterCreate: [],
      beforeUpdate: [],
      afterUpdate: [],
      beforeDelete: [],
      afterDelete: []
    };
    
    // Create model clients dynamically
    this.createModelClients();
  }

  /**
   * Load default configuration
   * @returns {Object} Default configuration
   */
  loadDefaultConfig() {
    // Try to load config from various sources
    if (typeof require !== 'undefined') {
      try {
        return require('./db.config.json');
      } catch {
        // Config not found, continue to default
      }
    }
    
    // Try to load from global config
    if (typeof window !== 'undefined' && window.UnifiedDBConfig) {
      return window.UnifiedDBConfig;
    }
    
    // Default configuration
    return {
      models: {
        DefaultModel: {
          fields: {
            id: { type: 'string', primaryKey: true },
            createdAt: { type: 'date', default: 'now' },
            updatedAt: { type: 'date', default: 'now' }
          }
        }
      },
      settings: {
        autoId: true,
        timestamps: true,
        encryption: false,
        validation: true
      }
    };
  }

  /**
   * Create model clients for each model in config
   */
  createModelClients() {
    for (const modelName of Object.keys(this.config.models)) {
      const clientName = this.getClientName(modelName);
      this[clientName] = new ModelClient(modelName, this);
    }
  }

  /**
   * Get client property name for a model
   * @param {string} modelName - Model name
   * @returns {string} Client property name
   */
  getClientName(modelName) {
    return modelName.charAt(0).toLowerCase() + modelName.slice(1);
  }

  /**
   * Initialize the database
   * @returns {Promise<void>}
   */
  async init() {
    if (this.initialized) return;

    try {
      // Create storage backend
      const storageType = this.options.storageType === 'auto' 
        ? this.environment 
        : this.options.storageType;
        
      this.storage = StorageFactory.create(storageType, this.options.storage);
      await this.storage.init();

      // Run migrations if needed
      await this.runMigrations();

      this.initialized = true;
      
      console.log(`UnifiedDB initialized for ${this.environment} environment using ${storageType} storage`);
    } catch (error) {
      throw new Error(`Failed to initialize UnifiedDB: ${error.message}`);
    }
  }

  /**
   * Ensure database is initialized
   * @returns {Promise<void>}
   */
  async ensureInitialized() {
    if (!this.initialized) {
      if (this.options.autoInit) {
        await this.init();
      } else {
        throw new Error('Database not initialized. Call init() first.');
      }
    }
  }

  /**
   * Run database migrations
   * @returns {Promise<void>}
   */
  async runMigrations() {
    // Check if this is first time setup
    const migrationKey = '_migrations';
    const existingMigrations = await this.storage.get(migrationKey) || [];
    
    // Simple migration system - just ensure all models have their collections
    for (const modelName of Object.keys(this.config.models)) {
      const collectionKey = `collection_${modelName}`;
      const exists = await this.storage.has(collectionKey);
      
      if (!exists) {
        await this.storage.set(collectionKey, {});
        console.log(`Created collection for model: ${modelName}`);
      }
    }
    
    // Record current config version
    const currentVersion = this.config.version || '1.0.0';
    if (!existingMigrations.includes(currentVersion)) {
      existingMigrations.push(currentVersion);
      await this.storage.set(migrationKey, existingMigrations);
    }
  }

  /**
   * Get collection data for a model
   * @param {string} modelName - Model name
   * @returns {Promise<Object>} Collection data
   */
  async getCollection(modelName) {
    await this.ensureInitialized();
    
    const key = `collection_${modelName}`;
    const collection = await this.storage.get(key);
    return collection || {};
  }

  /**
   * Save collection data for a model
   * @param {string} modelName - Model name
   * @param {Object} collection - Collection data
   * @returns {Promise<void>}
   */
  async saveCollection(modelName, collection) {
    await this.ensureInitialized();
    
    const key = `collection_${modelName}`;
    await this.storage.set(key, collection);
  }

  /**
   * Generate a unique ID
   * @returns {string} Unique ID
   */
  generateId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 11);
    return `${timestamp}_${random}`;
  }

  /**
   * Apply default values and transformations to data
   * @param {string} modelName - Model name
   * @param {Object} data - Data to process
   * @param {boolean} isUpdate - Whether this is an update operation
   * @returns {Object} Processed data
   */
  applyDefaults(modelName, data, isUpdate = false) {
    const model = this.config.models[modelName];
    if (!model) {
      throw new Error(`Model ${modelName} not found in configuration`);
    }

    const result = { ...data };
    
    // Apply field defaults
    for (const [fieldName, fieldConfig] of Object.entries(model.fields)) {
      if (result[fieldName] === undefined && fieldConfig.default !== undefined) {
        if (fieldConfig.default === 'now') {
          result[fieldName] = new Date().toISOString();
        } else if (typeof fieldConfig.default === 'function') {
          result[fieldName] = fieldConfig.default();
        } else {
          result[fieldName] = fieldConfig.default;
        }
      }
    }
    
    // Auto-generate ID if needed
    if (this.config.settings?.autoId && !isUpdate) {
      const primaryKeyField = Object.entries(model.fields)
        .find(([_, config]) => config.primaryKey);
      
      if (primaryKeyField && !result[primaryKeyField[0]]) {
        result[primaryKeyField[0]] = this.generateId();
      }
    }
    
    // Add timestamps
    if (this.config.settings?.timestamps) {
      if (!isUpdate && !result.createdAt) {
        result.createdAt = new Date().toISOString();
      }
      result.updatedAt = new Date().toISOString();
    }
    
    return result;
  }

  /**
   * Validate data against model schema
   * @param {string} modelName - Model name
   * @param {Object} data - Data to validate
   * @param {boolean} isUpdate - Whether this is an update operation
   * @returns {Object} Validation result
   */
  validateData(modelName, data, isUpdate = false) {
    if (!this.config.settings?.validation) {
      return { valid: true, errors: [] };
    }

    const model = this.config.models[modelName];
    const errors = [];

    for (const [fieldName, fieldConfig] of Object.entries(model.fields)) {
      const value = data[fieldName];

      // Check required fields
      if (fieldConfig.required && !isUpdate && (value === undefined || value === null)) {
        errors.push(`Field '${fieldName}' is required`);
        continue;
      }

      // Skip validation if field is not present (for updates)
      if (value === undefined) continue;

      // Type validation
      if (value !== null && !this.validateFieldType(value, fieldConfig.type)) {
        errors.push(`Field '${fieldName}' must be of type ${fieldConfig.type}`);
      }

      // Custom validation
      if (fieldConfig.validate && typeof fieldConfig.validate === 'function') {
        const customResult = fieldConfig.validate(value);
        if (customResult !== true) {
          errors.push(customResult || `Field '${fieldName}' failed validation`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate field type
   * @param {any} value - Value to validate
   * @param {string} type - Expected type
   * @returns {boolean} Whether value matches type
   */
  validateFieldType(value, type) {
    switch (type) {
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && !isNaN(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'date':
      return value instanceof Date || (typeof value === 'string' && !isNaN(Date.parse(value)));
    case 'array':
      return Array.isArray(value);
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    default:
      return true; // Unknown types pass validation
    }
  }

  /**
   * Get primary key for a model record
   * @param {string} modelName - Model name
   * @param {Object} data - Record data
   * @returns {string} Primary key value
   */
  getPrimaryKey(modelName, data) {
    const model = this.config.models[modelName];
    const primaryKeyField = Object.entries(model.fields)
      .find(([_, config]) => config.primaryKey);
    
    if (primaryKeyField) {
      return data[primaryKeyField[0]];
    }
    
    // Fallback to 'id' field or generate new ID
    return data.id || this.generateId();
  }

  /**
   * Execute hooks for an operation
   * @param {string} hookName - Hook name
   * @param {string} modelName - Model name
   * @param {Object} data - Data being operated on
   * @returns {Promise<Object>} Potentially modified data
   */
  async executeHooks(hookName, modelName, data) {
    let result = data;
    
    for (const hook of this.hooks[hookName]) {
      try {
        const hookResult = await hook(modelName, result);
        if (hookResult !== undefined) {
          result = hookResult;
        }
      } catch (error) {
        console.error(`Hook ${hookName} failed:`, error);
        throw error;
      }
    }
    
    return result;
  }

  /**
   * Create a new record
   * @param {string} modelName - Model name
   * @param {Object} data - Data to create
   * @returns {Promise<Object>} Created record
   */
  async create(modelName, data) {
    await this.ensureInitialized();

    // Execute before hooks
    const processedData = await this.executeHooks('beforeCreate', modelName, data);

    // Apply defaults and validate
    const dataWithDefaults = this.applyDefaults(modelName, processedData);
    const validation = this.validateData(modelName, dataWithDefaults);
    
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    // Save to storage
    const collection = await this.getCollection(modelName);
    const primaryKey = this.getPrimaryKey(modelName, dataWithDefaults);
    
    // Check for duplicate primary key
    if (collection[primaryKey]) {
      throw new Error(`Record with primary key '${primaryKey}' already exists`);
    }
    
    collection[primaryKey] = dataWithDefaults;
    await this.saveCollection(modelName, collection);

    // Execute after hooks
    const result = await this.executeHooks('afterCreate', modelName, dataWithDefaults);
    
    return result;
  }

  /**
   * Find a unique record
   * @param {string} modelName - Model name
   * @param {Object} where - Where conditions
   * @returns {Promise<Object|null>} Found record or null
   */
  async findUnique(modelName, where) {
    await this.ensureInitialized();

    const collection = await this.getCollection(modelName);
    
    // If searching by primary key, direct lookup
    const model = this.config.models[modelName];
    const primaryKeyField = Object.entries(model.fields)
      .find(([_, config]) => config.primaryKey);
    
    if (primaryKeyField && where[primaryKeyField[0]]) {
      return collection[where[primaryKeyField[0]]] || null;
    }
    
    // Linear search for other fields
    return Object.values(collection).find(item => {
      return Object.entries(where).every(([key, value]) => item[key] === value);
    }) || null;
  }

  /**
   * Update a record
   * @param {string} modelName - Model name
   * @param {Object} where - Where conditions
   * @param {Object} data - Update data
   * @returns {Promise<Object|null>} Updated record or null
   */
  async update(modelName, where, data) {
    await this.ensureInitialized();

    const existing = await this.findUnique(modelName, where);
    if (!existing) return null;

    // Execute before hooks
    const processedData = await this.executeHooks('beforeUpdate', modelName, data);

    // Apply defaults and validate
    const dataWithDefaults = this.applyDefaults(modelName, processedData, true);
    const validation = this.validateData(modelName, dataWithDefaults, true);
    
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    const updated = { ...existing, ...dataWithDefaults };
    
    const collection = await this.getCollection(modelName);
    const primaryKey = this.getPrimaryKey(modelName, existing);
    collection[primaryKey] = updated;
    
    await this.saveCollection(modelName, collection);

    // Execute after hooks
    const result = await this.executeHooks('afterUpdate', modelName, updated);
    
    return result;
  }

  /**
   * Update many records
   * @param {string} modelName - Model name
   * @param {Object} where - Where conditions
   * @param {Object} data - Update data
   * @returns {Promise<Array>} Updated records
   */
  async updateMany(modelName, where, data) {
    await this.ensureInitialized();

    const query = new QueryBuilder(modelName, this);
    Object.entries(where).forEach(([field, value]) => {
      query.where(field, value);
    });

    const items = await query.findMany();
    const updated = [];

    for (const item of items) {
      const primaryKey = this.getPrimaryKey(modelName, item);
      const model = this.config.models[modelName];
      const primaryKeyField = Object.entries(model.fields)
        .find(([_, config]) => config.primaryKey);
      
      const whereClause = primaryKeyField 
        ? { [primaryKeyField[0]]: primaryKey }
        : { id: item.id };
        
      const result = await this.update(modelName, whereClause, data);
      if (result) updated.push(result);
    }

    return updated;
  }

  /**
   * Delete a record
   * @param {string} modelName - Model name
   * @param {Object} where - Where conditions
   * @returns {Promise<Object|null>} Deleted record or null
   */
  async delete(modelName, where) {
    await this.ensureInitialized();

    const existing = await this.findUnique(modelName, where);
    if (!existing) return null;

    // Execute before hooks
    await this.executeHooks('beforeDelete', modelName, existing);

    const collection = await this.getCollection(modelName);
    const primaryKey = this.getPrimaryKey(modelName, existing);
    delete collection[primaryKey];
    
    await this.saveCollection(modelName, collection);

    // Execute after hooks
    await this.executeHooks('afterDelete', modelName, existing);
    
    return existing;
  }

  /**
   * Delete many records
   * @param {string} modelName - Model name
   * @param {Object} where - Where conditions
   * @returns {Promise<Array>} Deleted records
   */
  async deleteMany(modelName, where) {
    await this.ensureInitialized();

    const query = new QueryBuilder(modelName, this);
    Object.entries(where).forEach(([field, value]) => {
      query.where(field, value);
    });

    const items = await query.findMany();
    const deleted = [];

    for (const item of items) {
      const primaryKey = this.getPrimaryKey(modelName, item);
      const model = this.config.models[modelName];
      const primaryKeyField = Object.entries(model.fields)
        .find(([_, config]) => config.primaryKey);
      
      const whereClause = primaryKeyField 
        ? { [primaryKeyField[0]]: primaryKey }
        : { id: item.id };
        
      const result = await this.delete(modelName, whereClause);
      if (result) deleted.push(result);
    }

    return deleted;
  }

  /**
   * Add a hook for database operations
   * @param {string} hookName - Hook name (beforeCreate, afterCreate, etc.)
   * @param {Function} hookFunction - Hook function
   */
  addHook(hookName, hookFunction) {
    if (!this.hooks[hookName]) {
      throw new Error(`Unknown hook: ${hookName}`);
    }
    this.hooks[hookName].push(hookFunction);
  }

  /**
   * Remove a hook
   * @param {string} hookName - Hook name
   * @param {Function} hookFunction - Hook function to remove
   */
  removeHook(hookName, hookFunction) {
    if (!this.hooks[hookName]) return;
    
    const index = this.hooks[hookName].indexOf(hookFunction);
    if (index > -1) {
      this.hooks[hookName].splice(index, 1);
    }
  }

  /**
   * Clear all data from the database
   * @returns {Promise<void>}
   */
  async clearAll() {
    await this.ensureInitialized();
    await this.storage.clear();
  }

  /**
   * Export all data
   * @returns {Promise<Object>} All database data
   */
  async export() {
    await this.ensureInitialized();

    const data = {
      config: this.config,
      collections: {},
      metadata: {
        exportedAt: new Date().toISOString(),
        version: this.config.version || '1.0.0',
        environment: this.environment
      }
    };

    for (const modelName of Object.keys(this.config.models)) {
      data.collections[modelName] = await this.getCollection(modelName);
    }

    return data;
  }

  /**
   * Import data
   * @param {Object} data - Data to import
   * @param {Object} options - Import options
   * @returns {Promise<void>}
   */
  async import(data, options = {}) {
    await this.ensureInitialized();

    const { clearFirst = false, validateConfig = true } = options;

    if (clearFirst) {
      await this.clearAll();
    }

    // Validate config compatibility if requested
    if (validateConfig && data.config) {
      // Simple version check
      if (data.metadata?.version && data.metadata.version !== this.config.version) {
        console.warn(`Importing data from different version: ${data.metadata.version} vs ${this.config.version}`);
      }
    }

    // Import collections
    if (data.collections) {
      for (const [modelName, collection] of Object.entries(data.collections)) {
        if (this.config.models[modelName]) {
          await this.saveCollection(modelName, collection);
        } else {
          console.warn(`Skipping unknown model: ${modelName}`);
        }
      }
    }
  }

  /**
   * Get database statistics
   * @returns {Promise<Object>} Database statistics
   */
  async getStats() {
    await this.ensureInitialized();

    const stats = {
      models: Object.keys(this.config.models),
      collections: {},
      storage: await this.storage.getStorageInfo(),
      environment: this.environment,
      initialized: this.initialized
    };

    for (const modelName of Object.keys(this.config.models)) {
      const collection = await this.getCollection(modelName);
      stats.collections[modelName] = {
        count: Object.keys(collection).length,
        size: JSON.stringify(collection).length
      };
    }

    return stats;
  }

  /**
   * Close database connection
   * @returns {Promise<void>}
   */
  async close() {
    if (this.storage && typeof this.storage.close === 'function') {
      await this.storage.close();
    }
    this.initialized = false;
  }
}