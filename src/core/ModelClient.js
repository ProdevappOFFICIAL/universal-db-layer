// src/core/ModelClient.js
import { QueryBuilder } from './QueryBuilder.js';

/**
 * Model client providing Prisma-like API for a specific model
 */
export class ModelClient {
  constructor(modelName, db) {
    this.modelName = modelName;
    this.db = db;
  }

  /**
   * Create a new record
   * @param {Object} data - Data to create record with
   * @returns {Promise<Object>} Created record
   */
  async create(data) {
    return this.db.create(this.modelName, data);
  }

  /**
   * Create multiple records
   * @param {Array<Object>} data - Array of data objects to create
   * @returns {Promise<Array<Object>>} Created records
   */
  async createMany(data) {
    const results = [];
    for (const item of data) {
      results.push(await this.create(item));
    }
    return results;
  }

  /**
   * Find a unique record
   * @param {Object} options - Query options with where clause
   * @returns {Promise<Object|null>} Found record or null
   */
  async findUnique(options) {
    if (!options.where) {
      throw new Error('findUnique requires a where clause');
    }
    
    const query = this.createQuery();
    this.applyWhereConditions(query, options.where);
    
    if (options.select) {
      query.select(options.select);
    }
    
    if (options.include) {
      this.applyIncludeOptions(query, options.include);
    }
    
    return query.findUnique();
  }

  /**
   * Find the first matching record
   * @param {Object} options - Query options
   * @returns {Promise<Object|null>} First matching record or null
   */
  async findFirst(options = {}) {
    const query = this.createQuery();
    
    if (options.where) {
      this.applyWhereConditions(query, options.where);
    }
    
    if (options.orderBy) {
      this.applyOrderByOptions(query, options.orderBy);
    }
    
    if (options.select) {
      query.select(options.select);
    }
    
    if (options.include) {
      this.applyIncludeOptions(query, options.include);
    }
    
    if (options.skip) {
      query.skip(options.skip);
    }
    
    return query.findFirst();
  }

  /**
   * Find many records
   * @param {Object} options - Query options
   * @returns {Promise<Array<Object>>} Array of matching records
   */
  async findMany(options = {}) {
    const query = this.createQuery();
    
    if (options.where) {
      this.applyWhereConditions(query, options.where);
    }
    
    if (options.orderBy) {
      this.applyOrderByOptions(query, options.orderBy);
    }
    
    if (options.take || options.limit) {
      query.take(options.take || options.limit);
    }
    
    if (options.skip || options.offset) {
      query.skip(options.skip || options.offset);
    }
    
    if (options.select) {
      query.select(options.select);
    }
    
    if (options.include) {
      this.applyIncludeOptions(query, options.include);
    }
    
    return query.findMany();
  }

  /**
   * Update a single record
   * @param {Object} options - Update options with where and data
   * @returns {Promise<Object|null>} Updated record or null if not found
   */
  async update(options) {
    if (!options.where || !options.data) {
      throw new Error('update requires both where and data options');
    }
    
    return this.db.update(this.modelName, options.where, options.data);
  }

  /**
   * Update many records
   * @param {Object} options - Update options with where and data
   * @returns {Promise<Array<Object>>} Array of updated records
   */
  async updateMany(options) {
    if (!options.where || !options.data) {
      throw new Error('updateMany requires both where and data options');
    }
    
    return this.db.updateMany(this.modelName, options.where, options.data);
  }

  /**
   * Update or create a record (upsert)
   * @param {Object} options - Upsert options
   * @returns {Promise<Object>} Updated or created record
   */
  async upsert(options) {
    if (!options.where || !options.update || !options.create) {
      throw new Error('upsert requires where, update, and create options');
    }
    
    const existing = await this.findUnique({ where: options.where });
    
    if (existing) {
      return this.update({
        where: options.where,
        data: options.update
      });
    } else {
      return this.create({ ...options.create, ...options.where });
    }
  }

  /**
   * Delete a single record
   * @param {Object} options - Delete options with where clause
   * @returns {Promise<Object|null>} Deleted record or null if not found
   */
  async delete(options) {
    if (!options.where) {
      throw new Error('delete requires a where clause');
    }
    
    return this.db.delete(this.modelName, options.where);
  }

  /**
   * Delete many records
   * @param {Object} options - Delete options with where clause
   * @returns {Promise<Array<Object>>} Array of deleted records
   */
  async deleteMany(options = {}) {
    const where = options.where || {};
    return this.db.deleteMany(this.modelName, where);
  }

  /**
   * Count records
   * @param {Object} options - Count options
   * @returns {Promise<number>} Number of matching records
   */
  async count(options = {}) {
    const query = this.createQuery();
    
    if (options.where) {
      this.applyWhereConditions(query, options.where);
    }
    
    return query.count();
  }

  /**
   * Group records by field(s) and count
   * @param {Object} options - Group by options
   * @returns {Promise<Array<Object>>} Grouped results with counts
   */
  async groupBy(options) {
    if (!options.by) {
      throw new Error('groupBy requires a by field or array of fields');
    }
    
    const records = await this.findMany({
      where: options.where,
      select: Array.isArray(options.by) ? options.by : [options.by]
    });
    
    const groups = new Map();
    const groupFields = Array.isArray(options.by) ? options.by : [options.by];
    
    records.forEach(record => {
      const key = groupFields.map(field => record[field]).join('|');
      
      if (!groups.has(key)) {
        const groupData = {};
        groupFields.forEach(field => {
          groupData[field] = record[field];
        });
        groups.set(key, { ...groupData, _count: 0 });
      }
      
      groups.get(key)._count++;
    });
    
    return Array.from(groups.values());
  }

  /**
   * Find records with distinct values
   * @param {Object} options - Distinct options
   * @returns {Promise<Array>} Array of distinct values
   */
  async distinct(options) {
    if (!options.field) {
      throw new Error('distinct requires a field option');
    }
    
    const records = await this.findMany({
      where: options.where,
      select: [options.field]
    });
    
    const distinctValues = new Set();
    records.forEach(record => {
      const value = record[options.field];
      if (value !== null && value !== undefined) {
        distinctValues.add(value);
      }
    });
    
    return Array.from(distinctValues);
  }

  /**
   * Aggregate operations
   * @param {Object} options - Aggregation options
   * @returns {Promise<Object>} Aggregation results
   */
  async aggregate(options) {
    const records = await this.findMany({
      where: options.where
    });
    
    const results = {};
    
    if (options._count) {
      if (options._count === true) {
        results._count = records.length;
      } else if (typeof options._count === 'object') {
        results._count = {};
        Object.keys(options._count).forEach(field => {
          results._count[field] = records.filter(r => 
            r[field] !== null && r[field] !== undefined
          ).length;
        });
      }
    }
    
    if (options._sum) {
      results._sum = {};
      Object.keys(options._sum).forEach(field => {
        results._sum[field] = records.reduce((sum, record) => {
          const value = record[field];
          return sum + (typeof value === 'number' ? value : 0);
        }, 0);
      });
    }
    
    if (options._avg) {
      results._avg = {};
      Object.keys(options._avg).forEach(field => {
        const values = records
          .map(r => r[field])
          .filter(v => typeof v === 'number');
        results._avg[field] = values.length > 0 
          ? values.reduce((sum, val) => sum + val, 0) / values.length 
          : null;
      });
    }
    
    if (options._min) {
      results._min = {};
      Object.keys(options._min).forEach(field => {
        const values = records
          .map(r => r[field])
          .filter(v => v !== null && v !== undefined);
        results._min[field] = values.length > 0 ? Math.min(...values) : null;
      });
    }
    
    if (options._max) {
      results._max = {};
      Object.keys(options._max).forEach(field => {
        const values = records
          .map(r => r[field])
          .filter(v => v !== null && v !== undefined);
        results._max[field] = values.length > 0 ? Math.max(...values) : null;
      });
    }
    
    return results;
  }

  /**
   * Create a new query builder for this model
   * @returns {QueryBuilder}
   */
  createQuery() {
    return new QueryBuilder(this.modelName, this.db);
  }

  /**
   * Apply where conditions to query builder
   * @param {QueryBuilder} query - Query builder instance
   * @param {Object} where - Where conditions
   */
  applyWhereConditions(query, where) {
    Object.entries(where).forEach(([field, condition]) => {
      if (typeof condition === 'object' && condition !== null && !Array.isArray(condition)) {
        // Handle operators like { gt: 5, contains: 'text' }
        Object.entries(condition).forEach(([operator, value]) => {
          query.where(field, operator, value);
        });
      } else {
        // Simple equality
        query.where(field, condition);
      }
    });
  }

  /**
   * Apply order by options to query builder
   * @param {QueryBuilder} query - Query builder instance
   * @param {Array|Object} orderBy - Order by options
   */
  applyOrderByOptions(query, orderBy) {
    const orders = Array.isArray(orderBy) ? orderBy : [orderBy];
    
    orders.forEach(order => {
      if (typeof order === 'object') {
        Object.entries(order).forEach(([field, direction]) => {
          query.orderBy(field, direction);
        });
      } else if (typeof order === 'string') {
        query.orderBy(order, 'asc');
      }
    });
  }

  /**
   * Apply include options to query builder
   * @param {QueryBuilder} query - Query builder instance
   * @param {Array|Object} include - Include options
   */
  applyIncludeOptions(query, include) {
    if (Array.isArray(include)) {
      include.forEach(relation => query.include(relation));
    } else if (typeof include === 'object') {
      Object.entries(include).forEach(([relation, options]) => {
        query.include({ name: relation, ...options });
      });
    } else {
      query.include(include);
    }
  }
}