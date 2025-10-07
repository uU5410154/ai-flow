/**
 * Node Configuration Routes
 * Handles node configuration persistence to claude.md
 */

import { Router } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { executeNode } from '../services/nodeRegistry.js';

const router = Router();

// Get project root directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../../../');
const claudeMdPath = path.join(projectRoot, 'claude.md');

/**
 * POST /api/nodes/execute
 * Execute a single node (for testing in Designer mode)
 */
router.post('/execute', async (req, res) => {
  try {
    const { nodeId, nodeType, input, config } = req.body;

    console.log(`🧪 Testing node execution: ${nodeId} (${nodeType})`);

    // Create context for execution
    const context = {
      nodeId,
      workflowId: null,
      executionId: 'test-execution'
    };

    // Execute the node
    const output = await executeNode(nodeType, input || {}, config || {}, context);

    console.log(`✅ Node test execution successful`);

    res.json({
      success: true,
      output,
      message: 'Node executed successfully'
    });

  } catch (error) {
    console.error('❌ Node test execution failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/nodes/save-config
 * Save node configuration to claude.md
 */
router.post('/save-config', async (req, res) => {
  try {
    const { nodeId, nodeType, config, timestamp } = req.body;

    // Format markdown entry
    const configEntry = `
## Node Configuration - ${timestamp}
**Node ID**: ${nodeId}
**Node Type**: ${nodeType}

### Configuration:
\`\`\`json
${JSON.stringify(config || {}, null, 2)}
\`\`\`

### Metadata:
- Timestamp: ${timestamp}
- Reusable: Yes
- Category: ${nodeType}

---

`;

    // Check if claude.md exists
    try {
      await fs.access(claudeMdPath);
      // File exists, append to it
      await fs.appendFile(claudeMdPath, configEntry, 'utf8');
    } catch (error) {
      // File doesn't exist, create it with header
      const header = `# Node Configuration Log
This file contains all node configurations for reuse.

---

`;
      await fs.writeFile(claudeMdPath, header + configEntry, 'utf8');
    }

    res.json({
      success: true,
      message: 'Configuration saved to claude.md',
      path: claudeMdPath
    });

  } catch (error) {
    console.error('❌ Error saving to claude.md:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/nodes/configurations
 * Retrieve all saved configurations from claude.md
 */
router.get('/configurations', async (req, res) => {
  try {
    const content = await fs.readFile(claudeMdPath, 'utf8');
    res.json({
      success: true,
      content
    });
  } catch (error) {
    if (error.code === 'ENOENT') {
      res.json({
        success: true,
        content: '',
        message: 'No configurations saved yet'
      });
    } else {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
});

export default router;
