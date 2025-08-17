// src/storage/AsyncStorageBackend.js
import { BaseStorage } from './BaseStorage.js';

/**
 * AsyncStorage backend for React Native environments
 */
export class AsyncStorageBackend extends BaseStorage {
  constructor(options = {}) {
    super();
    this.prefix = options.prefix || '@udb:';
    this.AsyncStorage = null;
  }
  
  async init() {
    try {
      // Try different import paths for AsyncStorage
      let AsyncStorageModule;
      
      try {
        // React Native 0.60+
        AsyncStorageModule = await import('@react-native-async-storage/async-storage');
      } catch {
        try {
          // Older React Native versions
          AsyncStorageModule = await import('@react-native-community/async-storage');
        } catch {
          // Fallback - try to get from global scope
          if (typeof global !== 'undefined' && global.AsyncStorage) {
            this.AsyncStorage = global.AsyncStorage;
            return;
          }
          throw new Error('AsyncStorage not found in any expected location');
        }
      }
      
      this.AsyncStorage = AsyncStorageModule.default;
      
      if (!this.AsyncStorage) {
        throw new Error('AsyncStorage module not found');
      }
    } catch (error) {
      throw new Error(`AsyncStorage not available: ${error.message}`);
    }
  }
  
  async get(key) {
    try {
      const data = await this.AsyncStorage.getItem(this.prefix + key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('AsyncStorage get error:', error);
      return null;
    }
  }
  
  async set(key, value) {
    try {
      await this.AsyncStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch (error) {
      throw new Error(`AsyncStorage set error: ${error.message}`);
    }
  }
  
  async delete(key) {
    try {
      await this.AsyncStorage.removeItem(this.prefix + key);
    } catch (error) {
      throw new Error(`AsyncStorage delete error: ${error.message}`);
    }
  }
  
  async clear() {
    try {
      const keys = await this.AsyncStorage.getAllKeys();
      const prefixedKeys = keys.filter(k => k.startsWith(this.prefix));
      
      if (prefixedKeys.length > 0) {
        await this.AsyncStorage.multiRemove(prefixedKeys);
      }
    } catch (error) {
      throw new Error(`AsyncStorage clear error: ${error.message}`);
    }
  }
  
  async keys() {
    try {
      const allKeys = await this.AsyncStorage.getAllKeys();
      return allKeys
        .filter(k => k.startsWith(this.prefix))
        .map(k => k.substring(this.prefix.length));
    } catch (error) {
      throw new Error(`AsyncStorage keys error: ${error.message}`);
    }
  }

  /**
   * Get multiple values at once (more efficient than individual gets)
   * @param {string[]} keys - Array of keys to retrieve
   * @returns {Promise<Object>} Object with key-value pairs
   */
  async multiGet(keys) {
    try {
      const prefixedKeys = keys.map(key => this.prefix + key);
      const results = await this.AsyncStorage.multiGet(prefixedKeys);
      
      const data = {};
      results.forEach(([key, value]) => {
        const originalKey = key.substring(this.prefix.length);
        data[originalKey] = value ? JSON.parse(value) : null;
      });
      
      return data;
    } catch (error) {
      throw new Error(`AsyncStorage multiGet error: ${error.message}`);
    }
  }

  /**
   * Set multiple values at once (more efficient than individual sets)
   * @param {Object} data - Object with key-value pairs to store
   */
  async multiSet(data) {
    try {
      const keyValuePairs = Object.entries(data).map(([key, value]) => [
        this.prefix + key,
        JSON.stringify(value)
      ]);
      
      await this.AsyncStorage.multiSet(keyValuePairs);
    } catch (error) {
      throw new Error(`AsyncStorage multiSet error: ${error.message}`);
    }
  }

  async getStorageInfo() {
    try {
      const keys = await this.keys();
      const data = await this.multiGet(keys);
      
      const used = Object.values(data).reduce((total, value) => {
        return total + JSON.stringify(value).length;
      }, 0);
      
      return {
        used,
        keyCount: keys.length,
        // AsyncStorage doesn't provide quota information
        platform: 'react-native'
      };
    } catch (error) {
      return {
        used: 0,
        keyCount: 0,
        error: error.message
      };
    }
  }

  /**
   * Merge data with existing value (AsyncStorage specific feature)
   * @param {string} key - The key to merge data into
   * @param {Object} value - The data to merge
   */
  async merge(key, value) {
    try {
      await this.AsyncStorage.mergeItem(this.prefix + key, JSON.stringify(value));
      return await this.get(key);
    } catch (error) {
      throw new Error(`AsyncStorage merge error: ${error.message}`);
    }
  }
}