// src/core/EnvironmentDetector.js
/**
 * Detects the current runtime environment
 */
export class EnvironmentDetector {
  /**
     * Detect the current environment
     * @returns {'browser' | 'node' | 'electron' | 'react-native' | 'unknown'}
     */
  static detect() {
    // Check for React Native
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      return 'react-native';
    }
      
    // Check for Node.js
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      // Check for Electron
      if (process.type === 'renderer' || process.versions.electron) {
        return 'electron';
      }
      return 'node';
    }
      
    // Check for Browser
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      return 'browser';
    }
      
    return 'unknown';
  }
  
  /**
     * Check if running in a specific environment
     * @param {string} environment - Environment to check
     * @returns {boolean}
     */
  static is(environment) {
    return this.detect() === environment;
  }
  
  /**
     * Get environment capabilities
     * @returns {object} Object describing environment capabilities
     */
  static getCapabilities() {
    const env = this.detect();
      
    return {
      environment: env,
      hasFileSystem: env === 'node' || env === 'electron',
      hasIndexedDB: typeof indexedDB !== 'undefined',
      hasLocalStorage: typeof localStorage !== 'undefined',
      hasAsyncStorage: env === 'react-native',
      supportsEncryption: env !== 'browser' || typeof crypto !== 'undefined'
    };
  }
}