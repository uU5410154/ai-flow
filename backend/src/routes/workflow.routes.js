/**
 * Workflow Routes
 * CRUD operations for workflows
 */

import express from 'express';
import { getDatabase } from '../config/database.js';
import { ObjectId } from 'mongodb';

const router = express.Router();

// Get all workflows
router.get('/', async (req, res) => {
  try {
    const db = getDatabase();
    const workflows = await db.collection('workflows')
      .find({})
      .sort({ updatedAt: -1 })
      .toArray();

    res.json({ success: true, workflows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get single workflow
router.get('/:id', async (req, res) => {
  try {
    const db = getDatabase();
    const workflow = await db.collection('workflows')
      .findOne({ _id: new ObjectId(req.params.id) });

    if (!workflow) {
      return res.status(404).json({ success: false, error: 'Workflow not found' });
    }

    res.json({ success: true, workflow: { ...workflow, id: workflow._id.toString() } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create workflow
router.post('/', async (req, res) => {
  try {
    const db = getDatabase();
    const workflow = {
      ...req.body,
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1
    };

    const result = await db.collection('workflows').insertOne(workflow);

    res.json({
      success: true,
      id: result.insertedId.toString(),
      workflow: { ...workflow, id: result.insertedId.toString() }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update workflow
router.put('/:id', async (req, res) => {
  try {
    const db = getDatabase();
    const { id, _id, version, ...updateData } = req.body; // Remove version from updateData

    console.log('📝 Updating workflow:', req.params.id);
    console.log('📝 Update data keys:', Object.keys(updateData));
    console.log('📝 Number of nodes:', updateData.nodes?.length || 0);
    console.log('📝 Number of edges:', updateData.edges?.length || 0);

    // Check for nodes with large file uploads
    if (updateData.nodes) {
      updateData.nodes.forEach((node, index) => {
        if (node.data?.config?.uploadedFile) {
          const fileSize = node.data.config.uploadedFile.size;
          const contentLength = node.data.config.uploadedFile.content?.length || 0;
          console.log(`📝 Node ${index} (${node.id}) has file: ${node.data.config.uploadedFile.name} (${fileSize} bytes, ${contentLength} base64 chars)`);
        }
      });
    }

    const result = await db.collection('workflows').updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          ...updateData,
          updatedAt: new Date()
        },
        $inc: { version: 1 }
      }
    );

    if (result.matchedCount === 0) {
      console.log('❌ Workflow not found:', req.params.id);
      return res.status(404).json({ success: false, error: 'Workflow not found' });
    }

    console.log('✅ Workflow updated successfully');
    res.json({ success: true });
  } catch (error) {
    console.error('❌ Workflow update error:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete workflow
router.delete('/:id', async (req, res) => {
  try {
    const db = getDatabase();
    const result = await db.collection('workflows')
      .deleteOne({ _id: new ObjectId(req.params.id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, error: 'Workflow not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
