// src/storage/IndexedDBBackend.js
import { BaseStorage } from './BaseStorage.js';

/**
 * IndexedDB backend for browser environments
 */
export class IndexedDBBackend extends BaseStorage {
  constructor(options = {}) {
    super();
    this.dbName = options.dbName || 'UnifiedDB';
    this.storeName = options.storeName || 'data';
    this.version = options.version || 1;
    this.db = null;
  }
  
  async init() {
    if (typeof indexedDB === 'undefined') {
      throw new Error('IndexedDB not available in this environment');
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => {
        reject(new Error(`Failed to open IndexedDB: ${request.error}`));
      };
      
      request.onsuccess = () => {
        this.db = request.result;
        
        // Handle unexpected database closures
        this.db.onclose = () => {
          console.warn('IndexedDB connection was closed unexpectedly');
        };
        
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Create object store if it doesn't exist
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
    });
  }
  
  async get(key) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);
      
      request.onsuccess = () => {
        resolve(request.result || null);
      };
      
      request.onerror = () => {
        reject(new Error(`IndexedDB get error: ${request.error}`));
      };
    });
  }
  
  async set(key, value) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(value, key);
      
      request.onsuccess = () => resolve();
      
      request.onerror = () => {
        reject(new Error(`IndexedDB set error: ${request.error}`));
      };
    });
  }
  
  async delete(key) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(key);
      
      request.onsuccess = () => resolve();
      
      request.onerror = () => {
        reject(new Error(`IndexedDB delete error: ${request.error}`));
      };
    });
  }
  
  async clear() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();
      
      request.onsuccess = () => resolve();
      
      request.onerror = () => {
        reject(new Error(`IndexedDB clear error: ${request.error}`));
      };
    });
  }
  
  async keys() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAllKeys();
      
      request.onsuccess = () => resolve(request.result);
      
      request.onerror = () => {
        reject(new Error(`IndexedDB keys error: ${request.error}`));
      };
    });
  }

  async getStorageInfo() {
    const baseInfo = await super.getStorageInfo();
    
    // Get storage quota if available
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        return {
          ...baseInfo,
          used: estimate.usage || baseInfo.used,
          available: (estimate.quota || 0) - (estimate.usage || 0),
          quota: estimate.quota
        };
      } catch (e) {
        // Ignore quota estimation errors
      }
    }
    
    return baseInfo;
  }

  /**
   * Close the database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}