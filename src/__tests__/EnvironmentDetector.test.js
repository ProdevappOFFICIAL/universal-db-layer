// src/__tests__/EnvironmentDetector.test.js
import { EnvironmentDetector } from '../core/EnvironmentDetector.js';

describe('EnvironmentDetector', () => {
  test('should detect environment', () => {
    const env = EnvironmentDetector.detect();
    expect(typeof env).toBe('string');
    expect(['browser', 'node', 'electron', 'react-native', 'unknown']).toContain(env);
  });

  test('should check specific environment', () => {
    const env = EnvironmentDetector.detect();
    expect(EnvironmentDetector.is(env)).toBe(true);
    expect(EnvironmentDetector.is('nonexistent')).toBe(false);
  });

  test('should get capabilities', () => {
    const capabilities = EnvironmentDetector.getCapabilities();
    
    expect(capabilities).toHaveProperty('environment');
    expect(capabilities).toHaveProperty('hasFileSystem');
    expect(capabilities).toHaveProperty('hasIndexedDB');
    expect(capabilities).toHaveProperty('hasLocalStorage');
    expect(capabilities).toHaveProperty('hasAsyncStorage');
    expect(capabilities).toHaveProperty('supportsEncryption');
    
    expect(typeof capabilities.hasFileSystem).toBe('boolean');
    expect(typeof capabilities.hasIndexedDB).toBe('boolean');
    expect(typeof capabilities.hasLocalStorage).toBe('boolean');
    expect(typeof capabilities.hasAsyncStorage).toBe('boolean');
    expect(typeof capabilities.supportsEncryption).toBe('boolean');
  });

  test('should detect current environment', () => {
    // In Jest, it could be either node or browser depending on setup
    const env = EnvironmentDetector.detect();
    expect(['browser', 'node']).toContain(env);
  });
});