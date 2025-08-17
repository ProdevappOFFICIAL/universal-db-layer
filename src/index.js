// src/index.js - Main entry point
import { UnifiedDB } from './core/UnifiedDB.js';
import { EnvironmentDetector } from './core/EnvironmentDetector.js';
import { QueryBuilder } from './core/QueryBuilder.js';
import { ModelClient } from './core/ModelClient.js';

// Export main classes
export {
  UnifiedDB,
  EnvironmentDetector,
  QueryBuilder,
  ModelClient
};

// Default export for CommonJS compatibility
export { UnifiedDB as default };