import mongoose from 'mongoose';
import { logger } from '../utils/logger';

// In-memory storage for demo
let inMemoryStore: Map<string, any> = new Map();

export async function connectDatabase(): Promise<void> {
  try {
    // Check if we should use in-memory database
    if (process.env.USE_IN_MEMORY_DB === 'true') {
      logger.info('📦 Using in-memory database for demo');
      return;
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/remit-db';
    
    await mongoose.connect(mongoUri, {
      // Connection options
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    logger.info('✅ MongoDB connected successfully');

    // Handle connection events
    mongoose.connection.on('error', (error) => {
      logger.error('❌ MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('⚠️ MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('🔄 MongoDB reconnected');
    });

  } catch (error) {
    logger.error('❌ MongoDB connection failed:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    if (process.env.USE_IN_MEMORY_DB === 'true') {
      inMemoryStore.clear();
      logger.info('📦 In-memory database cleared');
      return;
    }

    await mongoose.disconnect();
    logger.info('✅ MongoDB disconnected successfully');
  } catch (error) {
    logger.error('❌ MongoDB disconnection failed:', error);
    throw error;
  }
}

// In-memory storage utilities
export const memoryStore = {
  set: (key: string, value: any) => {
    inMemoryStore.set(key, value);
  },
  
  get: (key: string) => {
    return inMemoryStore.get(key);
  },
  
  delete: (key: string) => {
    return inMemoryStore.delete(key);
  },
  
  has: (key: string) => {
    return inMemoryStore.has(key);
  },
  
  getAll: () => {
    return Array.from(inMemoryStore.entries());
  },
  
  clear: () => {
    inMemoryStore.clear();
  },
  
  findByPattern: (pattern: string) => {
    const results = [];
    for (const [key, value] of inMemoryStore.entries()) {
      if (key.includes(pattern)) {
        results.push({ key, value });
      }
    }
    return results;
  }
};
