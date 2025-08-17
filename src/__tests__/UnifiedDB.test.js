// src/__tests__/UnifiedDB.test.js
import { UnifiedDB } from '../core/UnifiedDB.js';
import { EnvironmentDetector } from '../core/EnvironmentDetector.js';

// Mock localStorage for testing
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  key: jest.fn(),
  length: 0
};

global.localStorage = localStorageMock;

describe('UnifiedDB', () => {
  let db;
  
  beforeEach(() => {
    // Reset localStorage mock
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    localStorageMock.removeItem.mockClear();
    localStorageMock.clear.mockClear();
    
    // Create test database with simple config
    const config = {
      models: {
        User: {
          fields: {
            id: { type: 'string', primaryKey: true },
            name: { type: 'string', required: true },
            email: { type: 'string' },
            createdAt: { type: 'date', default: 'now' }
          }
        }
      },
      settings: {
        autoId: true,
        timestamps: true,
        validation: true
      }
    };
    
    db = new UnifiedDB(config, { autoInit: false });
  });

  test('should create UnifiedDB instance', () => {
    expect(db).toBeInstanceOf(UnifiedDB);
    expect(db.config).toBeDefined();
    expect(db.config.models.User).toBeDefined();
  });

  test('should detect environment', () => {
    const env = EnvironmentDetector.detect();
    expect(['browser', 'node', 'electron', 'react-native', 'unknown']).toContain(env);
  });

  test('should create model clients', () => {
    expect(db.user).toBeDefined();
    expect(typeof db.user.create).toBe('function');
    expect(typeof db.user.findUnique).toBe('function');
  });

  test('should generate unique IDs', () => {
    const id1 = db.generateId();
    const id2 = db.generateId();
    
    expect(typeof id1).toBe('string');
    expect(typeof id2).toBe('string');
    expect(id1).not.toBe(id2);
    expect(id1.length).toBeGreaterThan(10);
  });

  test('should apply defaults to data', () => {
    const data = { name: 'John Doe' };
    const processed = db.applyDefaults('User', data);
    
    expect(processed.name).toBe('John Doe');
    expect(processed.id).toBeDefined();
    expect(processed.createdAt).toBeDefined();
  });

  test('should validate data', () => {
    const validData = { name: 'John Doe', email: 'john@example.com' };
    const invalidData = { email: 'john@example.com' }; // missing required name
    
    const validResult = db.validateData('User', validData);
    const invalidResult = db.validateData('User', invalidData);
    
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toHaveLength(0);
    
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors.length).toBeGreaterThan(0);
  });

  test('should get primary key', () => {
    const data = { id: 'user123', name: 'John' };
    const pk = db.getPrimaryKey('User', data);
    expect(pk).toBe('user123');
  });

  test('should load default config when none provided', () => {
    const defaultDb = new UnifiedDB();
    expect(defaultDb.config).toBeDefined();
    expect(defaultDb.config.models.DefaultModel).toBeDefined();
  });
});