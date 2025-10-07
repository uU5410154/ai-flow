/**
 * Database Configuration
 * MongoDB connection setup
 */

import { MongoClient } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'flow_builder_v1';

let db = null;
let client = null;

export async function connectDatabase() {
  try {
    console.log(`🔌 Connecting to MongoDB: ${MONGODB_URI}/${DB_NAME}`);

    client = new MongoClient(MONGODB_URI);
    await client.connect();

    db = client.db(DB_NAME);

    // Create indexes
    await db.collection('workflows').createIndex({ name: 1 });
    await db.collection('workflows').createIndex({ updatedAt: -1 });
    await db.collection('executions').createIndex({ workflowId: 1 });
    await db.collection('executions').createIndex({ status: 1 });
    await db.collection('executions').createIndex({ startTime: -1 });

    // Batch execution indexes
    await db.collection('batch_executions').createIndex({ workflowId: 1 });
    await db.collection('batch_executions').createIndex({ status: 1 });
    await db.collection('batch_executions').createIndex({ startTime: -1 });
    await db.collection('batch_executions').createIndex({ 'files.status': 1 });

    // Excel transform prompts indexes
    await db.collection('excel_transform_prompts').createIndex({ nodeId: 1 });
    await db.collection('excel_transform_prompts').createIndex({ workflowId: 1 });
    await db.collection('excel_transform_prompts').createIndex({ createdAt: -1 });
    await db.collection('excel_transform_prompts').createIndex({ 'prompt.userPrompt': 'text' });

    console.log(`✅ MongoDB connected successfully`);
    console.log(`📊 Database: ${DB_NAME}`);

    return db;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    throw error;
  }
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call connectDatabase() first.');
  }
  return db;
}

export async function closeDatabase() {
  if (client) {
    await client.close();
    console.log('🔌 MongoDB connection closed');
  }
}
