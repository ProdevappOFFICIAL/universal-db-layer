// src/storage/BaseStorage.js
/**
 * Base storage interface that all storage backends must implement
 */
export class BaseStorage {
  /**
     * Initialize the storage backend
     * @returns {Promise<void>}
     */
  async init() {
    throw new Error('init() must be implemented by storage backend');
  }
    
  /**
     * Get a value by key
     * @param {string} key - The key to retrieve
     * @returns {Promise<any>} The stored value or null if not found
     */
  async get(_key) {
    throw new Error('get() must be implemented by storage backend');
  }
    
  /**
     * Store a value with a key
     * @param {string} key - The key to store under
     * @param {any} value - The value to store
     * @returns {Promise<void>}
     */
  async set(_key, _value) {
    throw new Error('set() must be implemented by storage backend');
  }
    
  /**
     * Delete a value by key
     * @param {string} key - The key to delete
     * @returns {Promise<void>}
     */
  async delete(_key) {
    throw new Error('delete() must be implemented by storage backend');
  }
    
  /**
     * Clear all stored data
     * @returns {Promise<void>}
     */
  async clear() {
    throw new Error('clear() must be implemented by storage backend');
  }
    
  /**
     * Get all keys
     * @returns {Promise<string[]>} Array of all keys
     */
  async keys() {
    throw new Error('keys() must be implemented by storage backend');
  }
  
  /**
     * Check if a key exists
     * @param {string} key - The key to check
     * @returns {Promise<boolean>}
     */
  async has(key) {
    const value = await this.get(key);
    return value !== null && value !== undefined;
  }
  
  /**
     * Get storage size information
     * @returns {Promise<{used: number, available?: number}>}
     */
  async getStorageInfo() {
    const keys = await this.keys();
    const sizes = await Promise.all(
      keys.map(async key => {
        const value = await this.get(key);
        return JSON.stringify(value).length;
      })
    );
      
    return {
      used: sizes.reduce((total, size) => total + size, 0),
      keyCount: keys.length
    };
  }
}