// src/core/QueryBuilder.js
/**
 * Query builder for constructing database queries with filtering, sorting, and pagination
 */
export class QueryBuilder {
  constructor(model, db) {
    this.model = model;
    this.db = db;
    this.conditions = [];
    this.sortBy = [];
    this.limitCount = null;
    this.offsetCount = 0;
    this.selectFields = null;
    this.includeRelations = [];
  }
    
  /**
     * Add a where condition
     * @param {string} field - Field name
     * @param {string|any} operator - Operator or value if operator is 'equals'
     * @param {any} value - Value to compare against
     * @returns {QueryBuilder}
     */
  where(field, operator, value) {
    if (arguments.length === 2) {
      value = operator;
      operator = 'equals';
    }
      
    this.conditions.push({ field, operator, value });
    return this;
  }
  
  /**
     * Add an AND condition (same as where)
     * @param {string} field - Field name
     * @param {string|any} operator - Operator or value
     * @param {any} value - Value to compare against
     * @returns {QueryBuilder}
     */
  and(field, operator, value) {
    return this.where(field, operator, value);
  }
  
  /**
     * Add multiple where conditions with AND logic
     * @param {Object} conditions - Object with field-value pairs
     * @returns {QueryBuilder}
     */
  whereAnd(conditions) {
    Object.entries(conditions).forEach(([field, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Handle operators like { gt: 5, lt: 10 }
        Object.entries(value).forEach(([operator, operatorValue]) => {
          this.where(field, operator, operatorValue);
        });
      } else {
        this.where(field, value);
      }
    });
    return this;
  }
  
  /**
     * Add order by clause
     * @param {string} field - Field to sort by
     * @param {'asc'|'desc'} direction - Sort direction
     * @returns {QueryBuilder}
     */
  orderBy(field, direction = 'asc') {
    this.sortBy.push({ field, direction });
    return this;
  }
  
  /**
     * Set limit for results
     * @param {number} count - Maximum number of results
     * @returns {QueryBuilder}
     */
  limit(count) {
    this.limitCount = count;
    return this;
  }
  
  /**
     * Set offset for results
     * @param {number} count - Number of results to skip
     * @returns {QueryBuilder}
     */
  offset(count) {
    this.offsetCount = count;
    return this;
  }
  
  /**
     * Alias for limit (Prisma compatibility)
     * @param {number} count - Maximum number of results
     * @returns {QueryBuilder}
     */
  take(count) {
    return this.limit(count);
  }
  
  /**
     * Alias for offset (Prisma compatibility)
     * @param {number} count - Number of results to skip
     * @returns {QueryBuilder}
     */
  skip(count) {
    return this.offset(count);
  }
  
  /**
     * Select specific fields only
     * @param {string[]|Object} fields - Fields to select
     * @returns {QueryBuilder}
     */
  select(fields) {
    this.selectFields = Array.isArray(fields) ? fields : Object.keys(fields);
    return this;
  }
  
  /**
     * Include related data
     * @param {string|Object} relation - Relation to include
     * @returns {QueryBuilder}
     */
  include(relation) {
    if (typeof relation === 'string') {
      this.includeRelations.push({ name: relation });
    } else {
      this.includeRelations.push(relation);
    }
    return this;
  }
    
  /**
     * Execute query and return multiple results
     * @returns {Promise<Array>}
     */
  async findMany() {
    const collection = await this.db.getCollection(this.model);
    let results = Object.values(collection);
      
    // Apply filters
    results = this.applyFilters(results);
      
    // Apply sorting
    results = this.applySorting(results);
      
    // Apply pagination
    results = this.applyPagination(results);
      
    // Apply field selection
    results = this.applyFieldSelection(results);
      
    // Apply relations
    results = await this.applyRelations(results);
      
    return results;
  }
    
  /**
     * Execute query and return first result
     * @returns {Promise<Object|null>}
     */
  async findFirst() {
    this.limitCount = 1;
    const results = await this.findMany();
    return results[0] || null;
  }
  
  /**
     * Execute query and return unique result (expects exactly one)
     * @returns {Promise<Object|null>}
     */
  async findUnique() {
    const results = await this.findMany();
    if (results.length > 1) {
      throw new Error(`Expected unique result, got ${results.length} records`);
    }
    return results[0] || null;
  }
  
  /**
     * Count results without returning data
     * @returns {Promise<number>}
     */
  async count() {
    const collection = await this.db.getCollection(this.model);
    let results = Object.values(collection);
      
    // Only apply filters for counting
    results = this.applyFilters(results);
      
    return results.length;
  }
    
  /**
     * Apply filter conditions to results
     * @param {Array} results - Results to filter
     * @returns {Array}
     */
  applyFilters(results) {
    return results.filter(item => {
      return this.conditions.every(condition => 
        this.applyCondition(item, condition)
      );
    });
  }
  
  /**
     * Apply sorting to results
     * @param {Array} results - Results to sort
     * @returns {Array}
     */
  applySorting(results) {
    if (this.sortBy.length === 0) return results;
      
    return results.sort((a, b) => {
      for (const sort of this.sortBy) {
        const aVal = this.getNestedValue(a, sort.field);
        const bVal = this.getNestedValue(b, sort.field);
          
        let comparison = 0;
        if (aVal < bVal) comparison = -1;
        else if (aVal > bVal) comparison = 1;
          
        if (comparison !== 0) {
          return sort.direction === 'desc' ? -comparison : comparison;
        }
      }
      return 0;
    });
  }
  
  /**
     * Apply pagination to results
     * @param {Array} results - Results to paginate
     * @returns {Array}
     */
  applyPagination(results) {
    let paginatedResults = results;
      
    // Apply offset
    if (this.offsetCount > 0) {
      paginatedResults = paginatedResults.slice(this.offsetCount);
    }
      
    // Apply limit
    if (this.limitCount) {
      paginatedResults = paginatedResults.slice(0, this.limitCount);
    }
      
    return paginatedResults;
  }
  
  /**
     * Apply field selection to results
     * @param {Array} results - Results to select from
     * @returns {Array}
     */
  applyFieldSelection(results) {
    if (!this.selectFields) return results;
      
    return results.map(item => {
      const selected = {};
      this.selectFields.forEach(field => {
        if (item.hasOwnProperty(field)) {
          selected[field] = item[field];
        }
      });
      return selected;
    });
  }
  
  /**
     * Apply relations to results (basic implementation)
     * @param {Array} results - Results to populate relations for
     * @returns {Promise<Array>}
     */
  async applyRelations(results) {
    if (this.includeRelations.length === 0) return results;
      
    // This is a simplified relation loading implementation
    // In a full implementation, you'd want to handle foreign keys properly
    for (const result of results) {
      for (const relation of this.includeRelations) {
        const relationName = relation.name;
        const relationField = `${relationName}Id`;
          
        if (result[relationField]) {
          try {
            const relatedData = await this.db.findUnique(relationName, {
              id: result[relationField]
            });
            result[relationName] = relatedData;
          } catch (error) {
            // Relation not found or error loading
            result[relationName] = null;
          }
        }
      }
    }
      
    return results;
  }
    
  /**
     * Apply a single condition to an item
     * @param {Object} item - Item to test
     * @param {Object} condition - Condition to apply
     * @returns {boolean}
     */
  applyCondition(item, condition) {
    const { field, operator, value } = condition;
    const itemValue = this.getNestedValue(item, field);
      
    switch (operator) {
    case 'equals':
      return itemValue === value;
    case 'not':
      return itemValue !== value;
    case 'gt':
      return itemValue > value;
    case 'gte':
      return itemValue >= value;
    case 'lt':
      return itemValue < value;
    case 'lte':
      return itemValue <= value;
    case 'contains':
      return String(itemValue || '').toLowerCase().includes(String(value).toLowerCase());
    case 'startsWith':
      return String(itemValue || '').toLowerCase().startsWith(String(value).toLowerCase());
    case 'endsWith':
      return String(itemValue || '').toLowerCase().endsWith(String(value).toLowerCase());
    case 'in':
      return Array.isArray(value) && value.includes(itemValue);
    case 'notIn':
      return Array.isArray(value) && !value.includes(itemValue);
    case 'isNull':
      return itemValue === null || itemValue === undefined;
    case 'isNotNull':
      return itemValue !== null && itemValue !== undefined;
    case 'isEmpty':
      return itemValue === '' || itemValue === null || itemValue === undefined;
    case 'isNotEmpty':
      return itemValue !== '' && itemValue !== null && itemValue !== undefined;
    case 'regex':
      return new RegExp(value).test(String(itemValue || ''));
    default:
      return itemValue === value;
    }
  }
  
  /**
     * Get nested property value from object
     * @param {Object} obj - Object to get value from
     * @param {string} path - Dot-separated path
     * @returns {any}
     */
  getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }
  
  /**
     * Create a new query builder with the same configuration
     * @returns {QueryBuilder}
     */
  clone() {
    const cloned = new QueryBuilder(this.model, this.db);
    cloned.conditions = [...this.conditions];
    cloned.sortBy = [...this.sortBy];
    cloned.limitCount = this.limitCount;
    cloned.offsetCount = this.offsetCount;
    cloned.selectFields = this.selectFields ? [...this.selectFields] : null;
    cloned.includeRelations = [...this.includeRelations];
    return cloned;
  }
  
  /**
     * Reset query builder to initial state
     * @returns {QueryBuilder}
     */
  reset() {
    this.conditions = [];
    this.sortBy = [];
    this.limitCount = null;
    this.offsetCount = 0;
    this.selectFields = null;
    this.includeRelations = [];
    return this;
  }
}