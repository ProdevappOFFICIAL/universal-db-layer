// src/__tests__/QueryBuilder.test.js
import { QueryBuilder } from '../core/QueryBuilder.js';
import { UnifiedDB } from '../core/UnifiedDB.js';

// Mock localStorage
global.localStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  key: jest.fn(),
  length: 0
};

describe('QueryBuilder', () => {
  let db;
  let queryBuilder;

  beforeEach(() => {
    const config = {
      models: {
        User: {
          fields: {
            id: { type: 'string', primaryKey: true },
            name: { type: 'string' },
            age: { type: 'number' },
            active: { type: 'boolean' }
          }
        }
      }
    };

    db = new UnifiedDB(config, { autoInit: false });
    queryBuilder = new QueryBuilder('User', db);
  });

  test('should create QueryBuilder instance', () => {
    expect(queryBuilder).toBeInstanceOf(QueryBuilder);
    expect(queryBuilder.model).toBe('User');
    expect(queryBuilder.db).toBe(db);
  });

  test('should build where conditions', () => {
    queryBuilder.where('name', 'John');
    expect(queryBuilder.conditions).toHaveLength(1);
    expect(queryBuilder.conditions[0]).toEqual({
      field: 'name',
      operator: 'equals',
      value: 'John'
    });
  });

  test('should build where conditions with operator', () => {
    queryBuilder.where('age', '>', 18);
    expect(queryBuilder.conditions).toHaveLength(1);
    expect(queryBuilder.conditions[0]).toEqual({
      field: 'age',
      operator: '>',
      value: 18
    });
  });

  test('should chain multiple conditions', () => {
    queryBuilder
      .where('name', 'John')
      .where('age', '>', 18)
      .where('active', true);

    expect(queryBuilder.conditions).toHaveLength(3);
  });

  test('should set order by', () => {
    queryBuilder.orderBy('name', 'desc');
    expect(queryBuilder.sortBy).toHaveLength(1);
    expect(queryBuilder.sortBy[0]).toEqual({
      field: 'name',
      direction: 'desc'
    });
  });

  test('should set limit', () => {
    queryBuilder.limit(10);
    expect(queryBuilder.limitCount).toBe(10);
  });

  test('should set offset', () => {
    queryBuilder.offset(5);
    expect(queryBuilder.offsetCount).toBe(5);
  });

  test('should chain all methods', () => {
    const result = queryBuilder
      .where('active', true)
      .orderBy('name')
      .limit(10)
      .offset(5);

    expect(result).toBe(queryBuilder);
    expect(queryBuilder.conditions).toHaveLength(1);
    expect(queryBuilder.sortBy).toHaveLength(1);
    expect(queryBuilder.sortBy[0].field).toBe('name');
    expect(queryBuilder.sortBy[0].direction).toBe('asc');
    expect(queryBuilder.limitCount).toBe(10);
    expect(queryBuilder.offsetCount).toBe(5);
  });
});