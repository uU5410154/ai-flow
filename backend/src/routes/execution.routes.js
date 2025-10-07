/**
 * Execution Routes
 * Workflow execution endpoints
 */

import express from 'express';
import executionEngine from '../services/executionEngine.js';
import { getDatabase } from '../config/database.js';
import { ObjectId } from 'mongodb';

const router = express.Router();

// Execute workflow
router.post('/:workflowId', async (req, res) => {
  try {
    const { workflowId } = req.params;

    console.log(`🚀 Starting execution for workflow: ${workflowId}`);

    const executionId = await executionEngine.executeWorkflow(workflowId);

    res.json({
      success: true,
      executionId,
      message: 'Workflow execution started'
    });
  } catch (error) {
    console.error('Execution start failed:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get execution status
router.get('/:executionId/status', async (req, res) => {
  try {
    const { executionId } = req.params;

    const execution = await executionEngine.getExecutionStatus(executionId);

    res.json({ success: true, execution });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get execution history for a workflow
router.get('/history/:workflowId', async (req, res) => {
  try {
    const db = getDatabase();
    const { workflowId } = req.params;

    const executions = await db.collection('executions')
      .find({ workflowId: new ObjectId(workflowId) })
      .sort({ startTime: -1 })
      .limit(20)
      .toArray();

    const formattedExecutions = executions.map(exec => ({
      id: exec._id.toString(),
      workflowId: exec.workflowId.toString(),
      status: exec.status,
      startTime: exec.startTime,
      endTime: exec.endTime,
      nodeStates: exec.nodeStates || {}
    }));

    res.json({ success: true, executions: formattedExecutions });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Download output file from execution
router.get('/:executionId/download/:nodeId', async (req, res) => {
  try {
    const db = getDatabase();
    const { executionId, nodeId } = req.params;

    console.log(`📥 Download request for execution ${executionId}, node ${nodeId}`);

    const execution = await db.collection('executions')
      .findOne({ _id: new ObjectId(executionId) });

    if (!execution) {
      return res.status(404).json({ success: false, error: 'Execution not found' });
    }

    const nodeState = execution.nodeStates[nodeId];
    if (!nodeState || !nodeState.output) {
      return res.status(404).json({ success: false, error: 'Node output not found' });
    }

    const output = nodeState.output;

    // Check if node has a transformed file
    if (output.data && output.data.transformedFile) {
      const fileBuffer = Buffer.from(output.data.transformedFile, 'base64');
      const filename = output.data.filename || 'output.xlsx';

      console.log(`✅ Sending file: ${filename} (${fileBuffer.length} bytes)`);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(fileBuffer);
    } else {
      res.status(404).json({ success: false, error: 'No file output available for this node' });
    }
  } catch (error) {
    console.error('❌ Download error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Pause execution (placeholder)
router.post('/:executionId/pause', async (req, res) => {
  res.json({ success: false, error: 'Pause not implemented yet' });
});

// Resume execution (placeholder)
router.post('/:executionId/resume', async (req, res) => {
  res.json({ success: false, error: 'Resume not implemented yet' });
});

// Stop execution (placeholder)
router.post('/:executionId/stop', async (req, res) => {
  res.json({ success: false, error: 'Stop not implemented yet' });
});

export default router;
