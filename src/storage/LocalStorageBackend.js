// src/storage/LocalStorageBackend.js
import { BaseStorage } from './BaseStorage.js';

/**
 * LocalStorage backend for browser environments
 */
export class LocalStorageBackend extends BaseStorage {
  constructor(options = {}) {
    super();
    this.prefix = options.prefix || 'udb_';
  }
  
  async init() {
    if (typeof localStorage === 'undefined') {
      throw new Error('LocalStorage not available in this environment');
    }
  }
  
  async get(key) {
    try {
      const data = localStorage.getItem(this.prefix + key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('LocalStorage get error:', error);
      return null;
    }
  }
  
  async set(key, value) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new Error('LocalStorage quota exceeded');
      }
      throw error;
    }
  }
  
  async delete(key) {
    localStorage.removeItem(this.prefix + key);
  }
  
  async clear() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(this.prefix));
    keys.forEach(key => localStorage.removeItem(key));
  }
  
  async keys() {
    return Object.keys(localStorage)
      .filter(k => k.startsWith(this.prefix))
      .map(k => k.substring(this.prefix.length));
  }

  async getStorageInfo() {
    const baseInfo = await super.getStorageInfo();
    
    // Try to estimate quota (this is approximate)
    let quota = 5 * 1024 * 1024; // 5MB default estimate
    
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        quota = estimate.quota || quota;
      } catch (e) {
        // Ignore quota estimation errors
      }
    }
    
    return {
      ...baseInfo,
      available: quota - baseInfo.used,
      quota
    };
  }
}