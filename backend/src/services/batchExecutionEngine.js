/**
 * Batch Execution Engine
 * Processes multiple files from a directory sequentially through a workflow
 */

import { getDatabase } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { promises as fs } from 'fs';
import path from 'path';
import executionEngine from './executionEngine.js';

class BatchExecutionEngine {
  constructor() {
    this.activeBatches = new Map(); // Track running batches in memory
  }

  /**
   * Start batch processing
   */
  async executeBatchWorkflow(workflowId, batchNodeId, config) {
    const db = getDatabase();

    console.log(`🔄 Starting batch processing for workflow: ${workflowId}`);
    console.log(`📁 Directory: ${config.directoryPath}`);
    console.log(`📄 Pattern: ${config.filePattern}`);

    // Load workflow
    const workflow = await db.collection('workflows')
      .findOne({ _id: new ObjectId(workflowId) });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    // Scan directory for files
    const files = await this.scanDirectory(config.directoryPath, config.filePattern, config.customPattern);

    if (files.length === 0) {
      throw new Error(`No files found matching pattern: ${config.filePattern} in ${config.directoryPath}`);
    }

    // Sort files
    const sortedFiles = this.sortFiles(files, config.sortOrder);

    console.log(`✅ Found ${sortedFiles.length} files to process`);

    // Create batch execution record
    const batchExecution = {
      workflowId: new ObjectId(workflowId),
      batchNodeId,
      status: 'running',
      config: {
        directoryPath: config.directoryPath,
        filePattern: config.filePattern === 'custom' ? config.customPattern : config.filePattern,
        sortOrder: config.sortOrder,
        endNodeId: config.endNodeId,
        onError: config.onError || 'continue',
        maxRetries: config.maxRetries || 3,
        outputDirectory: config.outputDirectory
      },
      files: sortedFiles.map(file => ({
        filename: file.filename,
        path: file.path,
        size: file.size,
        status: 'pending',
        executionId: null,
        startTime: null,
        endTime: null,
        error: null,
        retryCount: 0
      })),
      progress: {
        total: sortedFiles.length,
        completed: 0,
        failed: 0,
        current: null
      },
      startTime: new Date(),
      endTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await db.collection('batch_executions').insertOne(batchExecution);
    const batchId = result.insertedId;

    console.log(`📊 Batch execution created: ${batchId}`);

    // Start processing in background
    this.processBatchAsync(batchId, workflow).catch(error => {
      console.error('❌ Batch processing failed:', error);
      this.updateBatchStatus(batchId, 'failed', error.message);
    });

    return batchId.toString();
  }

  /**
   * Scan directory for files matching pattern
   */
  async scanDirectory(directoryPath, pattern, customPattern) {
    try {
      const actualPattern = pattern === 'custom' ? customPattern : pattern;

      // Read directory
      const entries = await fs.readdir(directoryPath, { withFileTypes: true });

      const files = [];

      for (const entry of entries) {
        if (!entry.isFile()) continue;

        const filename = entry.name;
        const fullPath = path.join(directoryPath, filename);

        // Check if file matches pattern
        if (this.matchesPattern(filename, actualPattern)) {
          const stats = await fs.stat(fullPath);

          files.push({
            filename,
            path: fullPath,
            size: stats.size,
            modified: stats.mtime
          });
        }
      }

      return files;

    } catch (error) {
      throw new Error(`Failed to scan directory: ${error.message}`);
    }
  }

  /**
   * Check if filename matches glob pattern
   */
  matchesPattern(filename, pattern) {
    if (pattern === '*.*' || pattern === '*') return true;

    // Simple glob matching
    const regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');

    const regex = new RegExp(`^${regexPattern}$`, 'i');
    return regex.test(filename);
  }

  /**
   * Sort files based on criteria
   */
  sortFiles(files, sortOrder) {
    switch (sortOrder) {
      case 'name':
        return files.sort((a, b) => a.filename.localeCompare(b.filename));

      case 'date':
        return files.sort((a, b) => a.modified - b.modified);

      case 'size':
        return files.sort((a, b) => a.size - b.size);

      default:
        return files;
    }
  }

  /**
   * Process batch asynchronously
   */
  async processBatchAsync(batchId, workflow) {
    const db = getDatabase();

    console.log(`🚀 Starting batch processing: ${batchId}`);

    this.activeBatches.set(batchId.toString(), { status: 'running' });

    try {
      const batch = await db.collection('batch_executions')
        .findOne({ _id: batchId });

      if (!batch) {
        throw new Error('Batch not found');
      }

      // Process each file sequentially
      for (let i = 0; i < batch.files.length; i++) {
        const file = batch.files[i];

        // Check if batch was paused or stopped
        const currentBatch = await db.collection('batch_executions')
          .findOne({ _id: batchId });

        if (currentBatch.status === 'paused') {
          console.log(`⏸️ Batch paused at file ${i + 1}/${batch.files.length}`);
          return;
        }

        if (currentBatch.status === 'stopped') {
          console.log(`🛑 Batch stopped at file ${i + 1}/${batch.files.length}`);
          return;
        }

        // Process this file
        await this.processFile(batchId, i, file, workflow, batch.config);
      }

      // All files processed
      await this.updateBatchStatus(batchId, 'completed');
      this.activeBatches.delete(batchId.toString());

      console.log(`✅ Batch processing completed: ${batchId}`);

    } catch (error) {
      console.error(`❌ Batch processing error: ${error.message}`);
      await this.updateBatchStatus(batchId, 'failed', error.message);
      this.activeBatches.delete(batchId.toString());
    }
  }

  /**
   * Process a single file through the workflow
   */
  async processFile(batchId, fileIndex, file, workflow, config) {
    const db = getDatabase();

    console.log(`📄 Processing file ${fileIndex + 1}: ${file.filename}`);

    // Update file status to processing
    await db.collection('batch_executions').updateOne(
      { _id: batchId },
      {
        $set: {
          [`files.${fileIndex}.status`]: 'processing',
          [`files.${fileIndex}.startTime`]: new Date(),
          'progress.current': file.filename,
          updatedAt: new Date()
        }
      }
    );

    try {
      // Read file content
      const fileContent = await fs.readFile(file.path);
      const fileData = {
        filename: file.filename,
        path: file.path,
        size: file.size,
        content: fileContent,
        contentBase64: fileContent.toString('base64')
      };

      // Execute workflow with batch context
      const executionId = await executionEngine.executeWorkflow(
        workflow._id.toString(),
        {
          batchContext: {
            batchId: batchId.toString(),
            fileIndex,
            filename: file.filename,
            fileData
          }
        }
      );

      // Update file with execution ID
      await db.collection('batch_executions').updateOne(
        { _id: batchId },
        {
          $set: {
            [`files.${fileIndex}.executionId`]: new ObjectId(executionId)
          }
        }
      );

      // Monitor execution until completion
      await this.waitForFlowCompletion(executionId, config.endNodeId);

      // Get final execution status
      const execution = await db.collection('executions')
        .findOne({ _id: new ObjectId(executionId) });

      if (execution.status === 'completed') {
        // Mark file as completed
        await db.collection('batch_executions').updateOne(
          { _id: batchId },
          {
            $set: {
              [`files.${fileIndex}.status`]: 'completed',
              [`files.${fileIndex}.endTime`]: new Date()
            },
            $inc: {
              'progress.completed': 1
            }
          }
        );

        console.log(`✅ File completed: ${file.filename}`);

      } else if (execution.status === 'failed') {
        throw new Error(execution.error || 'Workflow execution failed');
      }

    } catch (error) {
      console.error(`❌ File processing failed: ${file.filename} - ${error.message}`);

      // Handle error based on config
      if (config.onError === 'retry' && file.retryCount < config.maxRetries) {
        // Retry file
        await db.collection('batch_executions').updateOne(
          { _id: batchId },
          {
            $inc: {
              [`files.${fileIndex}.retryCount`]: 1
            }
          }
        );

        console.log(`🔄 Retrying file: ${file.filename} (Attempt ${file.retryCount + 2})`);
        return this.processFile(batchId, fileIndex, file, workflow, config);

      } else if (config.onError === 'stop') {
        // Stop entire batch
        await this.updateBatchStatus(batchId, 'failed', `Stopped at file: ${file.filename} - ${error.message}`);
        throw error;

      } else {
        // Continue to next file
        await db.collection('batch_executions').updateOne(
          { _id: batchId },
          {
            $set: {
              [`files.${fileIndex}.status`]: 'failed',
              [`files.${fileIndex}.endTime`]: new Date(),
              [`files.${fileIndex}.error`]: error.message
            },
            $inc: {
              'progress.failed': 1
            }
          }
        );

        console.log(`⏭️ Continuing to next file after error`);
      }
    }
  }

  /**
   * Wait for workflow execution to complete
   * Monitors the endNodeId for completion signal
   */
  async waitForFlowCompletion(executionId, endNodeId) {
    const db = getDatabase();
    const maxWaitTime = 600000; // 10 minutes timeout
    const pollInterval = 1000; // Check every second
    const startTime = Date.now();

    while (true) {
      // Check timeout
      if (Date.now() - startTime > maxWaitTime) {
        throw new Error('Flow execution timeout (10 minutes)');
      }

      // Get execution status
      const execution = await db.collection('executions')
        .findOne({ _id: new ObjectId(executionId) });

      if (!execution) {
        throw new Error('Execution not found');
      }

      // Check if workflow completed or failed
      if (execution.status === 'completed' || execution.status === 'failed') {
        return;
      }

      // Check if end node completed (more specific detection)
      if (endNodeId && execution.nodeStates && execution.nodeStates[endNodeId]) {
        const endNodeState = execution.nodeStates[endNodeId];
        if (endNodeState.status === 'success') {
          console.log(`✅ End node ${endNodeId} completed - flow done`);
          return;
        }
      }

      // Wait before next check
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }
  }

  /**
   * Update batch status
   */
  async updateBatchStatus(batchId, status, error = null) {
    const db = getDatabase();

    const update = {
      status,
      updatedAt: new Date()
    };

    if (status === 'completed' || status === 'failed') {
      update.endTime = new Date();
      update['progress.current'] = null;
    }

    if (error) {
      update.error = error;
    }

    await db.collection('batch_executions').updateOne(
      { _id: batchId },
      { $set: update }
    );

    console.log(`📊 Batch status updated: ${status}`);
  }

  /**
   * Get batch status
   */
  async getBatchStatus(batchId) {
    const db = getDatabase();
    const batch = await db.collection('batch_executions')
      .findOne({ _id: new ObjectId(batchId) });

    if (!batch) {
      throw new Error('Batch not found');
    }

    return {
      id: batch._id.toString(),
      workflowId: batch.workflowId.toString(),
      status: batch.status,
      config: batch.config,
      files: batch.files,
      progress: batch.progress,
      startTime: batch.startTime,
      endTime: batch.endTime,
      error: batch.error
    };
  }

  /**
   * Pause batch processing
   */
  async pauseBatch(batchId) {
    await this.updateBatchStatus(batchId, 'paused');
    console.log(`⏸️ Batch paused: ${batchId}`);
    return { success: true };
  }

  /**
   * Resume batch processing
   */
  async resumeBatch(batchId) {
    const db = getDatabase();
    const batch = await db.collection('batch_executions')
      .findOne({ _id: new ObjectId(batchId) });

    if (!batch) {
      throw new Error('Batch not found');
    }

    const workflow = await db.collection('workflows')
      .findOne({ _id: batch.workflowId });

    await this.updateBatchStatus(batchId, 'running');

    this.processBatchAsync(new ObjectId(batchId), workflow).catch(error => {
      console.error('❌ Batch resume failed:', error);
      this.updateBatchStatus(batchId, 'failed', error.message);
    });

    console.log(`▶️ Batch resumed: ${batchId}`);
    return { success: true };
  }

  /**
   * Stop batch processing
   */
  async stopBatch(batchId) {
    await this.updateBatchStatus(batchId, 'stopped');
    this.activeBatches.delete(batchId.toString());
    console.log(`🛑 Batch stopped: ${batchId}`);
    return { success: true };
  }
}

export default new BatchExecutionEngine();
