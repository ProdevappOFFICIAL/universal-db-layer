// src/storage/FileSystemBackend.js
import { BaseStorage } from './BaseStorage.js';

/**
 * File System backend for Node.js and Electron environments
 */
export class FileSystemBackend extends BaseStorage {
  constructor(options = {}) {
    super();
    this.dataDir = options.dataDir || './unified-db-data';
    this.fs = null;
    this.path = null;
  }
  
  async init() {
    try {
      // Dynamic import for Node.js modules
      const fsModule = await import('fs');
      const pathModule = await import('path');
      
      this.fs = fsModule.promises;
      this.path = pathModule.default;
      
      // Create data directory if it doesn't exist
      try {
        await this.fs.access(this.dataDir);
      } catch {
        await this.fs.mkdir(this.dataDir, { recursive: true });
      }
    } catch (error) {
      throw new Error(`File system not available: ${error.message}`);
    }
  }
  
  getFilePath(key) {
    // Sanitize key for safe filename
    const safeKey = key.replace(/[<>:"/\\|?*]/g, '_');
    return this.path.join(this.dataDir, `${safeKey}.json`);
  }
  
  async get(key) {
    try {
      const filePath = this.getFilePath(key);
      const data = await this.fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return null; // File doesn't exist
      }
      throw new Error(`FileSystem get error: ${error.message}`);
    }
  }
  
  async set(key, value) {
    try {
      const filePath = this.getFilePath(key);
      const data = JSON.stringify(value, null, 2);
      await this.fs.writeFile(filePath, data, 'utf8');
    } catch (error) {
      throw new Error(`FileSystem set error: ${error.message}`);
    }
  }
  
  async delete(key) {
    try {
      const filePath = this.getFilePath(key);
      await this.fs.unlink(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw new Error(`FileSystem delete error: ${error.message}`);
      }
      // File doesn't exist, which is fine for delete
    }
  }
  
  async clear() {
    try {
      const files = await this.fs.readdir(this.dataDir);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      await Promise.all(
        jsonFiles.map(file => 
          this.fs.unlink(this.path.join(this.dataDir, file))
        )
      );
    } catch (error) {
      throw new Error(`FileSystem clear error: ${error.message}`);
    }
  }
  
  async keys() {
    try {
      const files = await this.fs.readdir(this.dataDir);
      return files
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));
    } catch (error) {
      if (error.code === 'ENOENT') {
        return []; // Directory doesn't exist yet
      }
      throw new Error(`FileSystem keys error: ${error.message}`);
    }
  }

  async getStorageInfo() {
    try {
      const baseInfo = await super.getStorageInfo();
      
      // Get disk space information
      const stats = await this.fs.stat(this.dataDir);
      
      // Note: Getting actual disk space requires platform-specific approaches
      // This is a simplified version
      return {
        ...baseInfo,
        directory: this.dataDir,
        lastModified: stats.mtime
      };
    } catch (error) {
      return {
        used: 0,
        keyCount: 0,
        directory: this.dataDir,
        error: error.message
      };
    }
  }

  /**
   * Backup all data to a single file
   * @param {string} backupPath - Path for backup file
   */
  async backup(backupPath) {
    try {
      const keys = await this.keys();
      const data = {};
      
      for (const key of keys) {
        data[key] = await this.get(key);
      }
      
      await this.fs.writeFile(backupPath, JSON.stringify(data, null, 2));
      return { success: true, keysBackedUp: keys.length };
    } catch (error) {
      throw new Error(`Backup failed: ${error.message}`);
    }
  }

  /**
   * Restore data from a backup file
   * @param {string} backupPath - Path to backup file
   * @param {boolean} clearFirst - Whether to clear existing data first
   */
  async restore(backupPath, clearFirst = false) {
    try {
      if (clearFirst) {
        await this.clear();
      }
      
      const backupData = await this.fs.readFile(backupPath, 'utf8');
      const data = JSON.parse(backupData);
      
      const keys = Object.keys(data);
      for (const key of keys) {
        await this.set(key, data[key]);
      }
      
      return { success: true, keysRestored: keys.length };
    } catch (error) {
      throw new Error(`Restore failed: ${error.message}`);
    }
  }
}