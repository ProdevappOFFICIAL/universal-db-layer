// src/utils/StorageFactory.js
import { LocalStorageBackend } from '../storage/LocalStorageBackend.js';
import { IndexedDBBackend } from '../storage/IndexedDBBackend.js';
import { FileSystemBackend } from '../storage/FileSystemBackend.js';
import { AsyncStorageBackend } from '../storage/AsyncStorageBackend.js';

/**
 * Factory class for creating appropriate storage backends
 */
export class StorageFactory {
  /**
   * Create a storage backend for the given environment
   * @param {string} environment - The environment type
   * @param {Object} options - Configuration options for the storage backend
   * @returns {BaseStorage} Storage backend instance
   */
  static create(environment, options = {}) {
    switch (environment) {
    case 'browser':
      return StorageFactory.createBrowserStorage(options);
      
    case 'node':
    case 'electron':
      return new FileSystemBackend(options);
      
    case 'react-native':
      return new AsyncStorageBackend(options);
      
    default:
      return StorageFactory.createFallbackStorage(options);
    }
  }

  /**
   * Create browser storage with preference order
   * @param {Object} options - Storage options
   * @returns {BaseStorage}
   */
  static createBrowserStorage(options = {}) {
    const { preferIndexedDB = true } = options;
    
    // Try IndexedDB first if preferred and available
    if (preferIndexedDB && typeof indexedDB !== 'undefined') {
      return new IndexedDBBackend(options);
    }
    
    // Fallback to LocalStorage
    if (typeof localStorage !== 'undefined') {
      return new LocalStorageBackend(options);
    }
    
    throw new Error('No browser storage available (IndexedDB or LocalStorage)');
  }

  /**
   * Create fallback storage for unknown environments
   * @param {Object} options - Storage options
   * @returns {BaseStorage}
   */
  static createFallbackStorage(options = {}) {
    // Try available storages in order of preference
    const storageTests = [
      { test: () => typeof indexedDB !== 'undefined', create: () => new IndexedDBBackend(options) },
      { test: () => typeof localStorage !== 'undefined', create: () => new LocalStorageBackend(options) },
      { test: () => StorageFactory.testFileSystem(), create: () => new FileSystemBackend(options) },
      { test: () => StorageFactory.testAsyncStorage(), create: () => new AsyncStorageBackend(options) }
    ];

    for (const { test, create } of storageTests) {
      if (test()) {
        return create();
      }
    }
    
    throw new Error('No compatible storage backend available');
  }

  /**
   * Test if file system is available
   * @returns {boolean}
   */
  static testFileSystem() {
    try {
      return typeof process !== 'undefined' && process.versions && process.versions.node;
    } catch {
      return false;
    }
  }

  /**
   * Test if AsyncStorage is available
   * @returns {boolean}
   */
  static testAsyncStorage() {
    try {
      return typeof navigator !== 'undefined' && navigator.product === 'ReactNative';
    } catch {
      return false;
    }
  }

  /**
   * Get available storage types for current environment
   * @returns {string[]} Array of available storage types
   */
  static getAvailableStorageTypes() {
    const available = [];
    
    if (typeof indexedDB !== 'undefined') {
      available.push('indexeddb');
    }
    
    if (typeof localStorage !== 'undefined') {
      available.push('localstorage');
    }
    
    if (StorageFactory.testFileSystem()) {
      available.push('filesystem');
    }
    
    if (StorageFactory.testAsyncStorage()) {
      available.push('asyncstorage');
    }
    
    return available;
  }

  /**
   * Create storage backend by type name
   * @param {string} type - Storage type name
   * @param {Object} options - Storage options
   * @returns {BaseStorage}
   */
  static createByType(type, options = {}) {
    switch (type.toLowerCase()) {
    case 'indexeddb':
      return new IndexedDBBackend(options);
      
    case 'localstorage':
      return new LocalStorageBackend(options);
      
    case 'filesystem':
      return new FileSystemBackend(options);
      
    case 'asyncstorage':
      return new AsyncStorageBackend(options);
      
    default:
      throw new Error(`Unknown storage type: ${type}`);
    }
  }

  /**
   * Get recommended storage type for environment
   * @param {string} environment - Environment name
   * @returns {string} Recommended storage type
   */
  static getRecommendedType(environment) {
    const recommendations = {
      browser: 'indexeddb',
      node: 'filesystem',
      electron: 'filesystem',
      'react-native': 'asyncstorage',
      unknown: 'auto'
    };
    
    return recommendations[environment] || 'auto';
  }

  /**
   * Validate storage options
   * @param {string} type - Storage type
   * @param {Object} options - Options to validate
   * @returns {Object} Validated options
   */
  static validateOptions(type, options = {}) {
    const validatedOptions = { ...options };
    
    switch (type.toLowerCase()) {
    case 'indexeddb':
      if (!validatedOptions.dbName) validatedOptions.dbName = 'UnifiedDB';
      if (!validatedOptions.storeName) validatedOptions.storeName = 'data';
      if (!validatedOptions.version) validatedOptions.version = 1;
      break;
        
    case 'localstorage':
      if (!validatedOptions.prefix) validatedOptions.prefix = 'udb_';
      break;
        
    case 'filesystem':
      if (!validatedOptions.dataDir) validatedOptions.dataDir = './unified-db-data';
      break;
        
    case 'asyncstorage':
      if (!validatedOptions.prefix) validatedOptions.prefix = '@udb:';
      break;
    }
    
    return validatedOptions;
  }
}