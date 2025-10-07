/**
 * Batch Processing Routes
 * API endpoints for batch execution control and monitoring
 */

import { Router } from 'express';
import batchExecutionEngine from '../services/batchExecutionEngine.js';

const router = Router();

/**
 * POST /api/batch/execute/:workflowId
 * Start batch processing for a workflow
 */
router.post('/execute/:workflowId', async (req, res) => {
  try {
    const { workflowId } = req.params;
    const { batchNodeId, config } = req.body;

    if (!batchNodeId || !config) {
      return res.status(400).json({
        success: false,
        error: 'Missing batchNodeId or config'
      });
    }

    const batchId = await batchExecutionEngine.executeBatchWorkflow(
      workflowId,
      batchNodeId,
      config
    );

    res.json({
      success: true,
      batchId,
      message: 'Batch processing started'
    });

  } catch (error) {
    console.error('Batch execution error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/batch/status/:batchId
 * Get batch execution status and progress
 */
router.get('/status/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;

    const status = await batchExecutionEngine.getBatchStatus(batchId);

    res.json({
      success: true,
      batch: status
    });

  } catch (error) {
    console.error('Get batch status error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/batch/pause/:batchId
 * Pause batch processing
 */
router.post('/pause/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;

    await batchExecutionEngine.pauseBatch(batchId);

    res.json({
      success: true,
      message: 'Batch paused successfully'
    });

  } catch (error) {
    console.error('Pause batch error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/batch/resume/:batchId
 * Resume paused batch processing
 */
router.post('/resume/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;

    await batchExecutionEngine.resumeBatch(batchId);

    res.json({
      success: true,
      message: 'Batch resumed successfully'
    });

  } catch (error) {
    console.error('Resume batch error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/batch/stop/:batchId
 * Stop batch processing
 */
router.post('/stop/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;

    await batchExecutionEngine.stopBatch(batchId);

    res.json({
      success: true,
      message: 'Batch stopped successfully'
    });

  } catch (error) {
    console.error('Stop batch error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/batch/files/:batchId
 * Get detailed file list and status for a batch
 */
router.get('/files/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;

    const status = await batchExecutionEngine.getBatchStatus(batchId);

    res.json({
      success: true,
      files: status.files,
      progress: status.progress
    });

  } catch (error) {
    console.error('Get batch files error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/batch/:batchId
 * Delete batch execution record
 */
router.delete('/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    const { ObjectId } = await import('mongodb');
    const { getDatabase } = await import('../config/database.js');

    const db = getDatabase();
    await db.collection('batch_executions').deleteOne({
      _id: new ObjectId(batchId)
    });

    res.json({
      success: true,
      message: 'Batch record deleted'
    });

  } catch (error) {
    console.error('Delete batch error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
