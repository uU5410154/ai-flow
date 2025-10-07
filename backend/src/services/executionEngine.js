/**
 * Execution Engine
 * Core workflow execution logic with topological sorting
 */

import { getDatabase } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { executeNode } from './nodeRegistry.js';

class ExecutionEngine {
  /**
   * Execute a workflow
   * @param {string} workflowId - Workflow ID
   * @param {object} options - Execution options
   * @param {object} options.batchContext - Batch processing context (optional)
   */
  async executeWorkflow(workflowId, options = {}) {
    const db = getDatabase();

    console.log('🔍 Loading workflow from database:', workflowId);

    // Load workflow
    const workflow = await db.collection('workflows')
      .findOne({ _id: new ObjectId(workflowId) });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    console.log('✅ Workflow loaded:', workflow.name);
    console.log('📊 Workflow has', workflow.nodes.length, 'nodes');

    // Log each node's config to verify file upload data is present
    workflow.nodes.forEach(node => {
      console.log(`📊 Node ${node.id} (${node.type}):`, {
        hasConfig: !!node.data?.config,
        configKeys: node.data?.config ? Object.keys(node.data.config) : []
      });

      if (node.data?.config?.uploadedFile) {
        console.log(`  ✅ Node has uploaded file: ${node.data.config.uploadedFile.name} (${node.data.config.uploadedFile.size} bytes)`);
        console.log(`  ✅ File content length: ${node.data.config.uploadedFile.content?.length || 0} chars`);
      }
    });

    // Create execution record
    const execution = {
      workflowId: new ObjectId(workflowId),
      status: 'running',
      startTime: new Date(),
      nodeStates: {},
      currentNodeId: null,
      batchContext: options.batchContext || null
    };

    const result = await db.collection('executions').insertOne(execution);
    const executionId = result.insertedId;

    // Execute in background
    this.executeWorkflowAsync(executionId, workflow, options).catch(error => {
      console.error('Execution error:', error);
      db.collection('executions').updateOne(
        { _id: executionId },
        {
          $set: {
            status: 'failed',
            endTime: new Date(),
            error: error.message
          }
        }
      );
    });

    return executionId.toString();
  }

  /**
   * Execute workflow asynchronously
   */
  async executeWorkflowAsync(executionId, workflow, options = {}) {
    const db = getDatabase();

    try {
      // Build dependency graph
      const graph = this.buildDependencyGraph(workflow);

      // Get execution order using topological sort
      const executionOrder = this.topologicalSort(graph, workflow.nodes);

      console.log(`📊 Execution order for ${workflow.nodes.length} nodes:`, executionOrder);

      // If batch context exists, log file being processed
      if (options.batchContext) {
        console.log(`📄 Batch processing file: ${options.batchContext.filename} (${options.batchContext.fileIndex + 1})`);
      }

      // Execute nodes in order
      for (const nodeId of executionOrder) {
        const node = workflow.nodes.find(n => n.id === nodeId);
        if (!node) continue;

        // Update current node
        await db.collection('executions').updateOne(
          { _id: new ObjectId(executionId) },
          { $set: { currentNodeId: nodeId } }
        );

        // Set node as running
        await this.updateNodeState(executionId, nodeId, {
          status: 'running',
          startTime: new Date()
        });

        try {
          // Get inputs from connected nodes
          let inputs = await this.getNodeInputs(nodeId, workflow, executionId);

          // If batch context and this is the first node after batch node, inject file data
          if (options.batchContext && this.isFirstNodeAfterBatch(nodeId, workflow)) {
            console.log(`💉 Injecting batch file data into node: ${nodeId}`);
            inputs.batchFile = options.batchContext.fileData;
          }

          // Execute node with context
          console.log(`⚙️ Executing node: ${nodeId} (${node.type})`);
          const context = {
            nodeId,
            workflowId: workflow._id.toString(),
            executionId: executionId.toString()
          };
          const output = await executeNode(node.type, inputs, node.data.config || {}, context);

          // Store success
          await this.updateNodeState(executionId, nodeId, {
            status: 'success',
            endTime: new Date(),
            output
          });

          console.log(`✅ Node ${nodeId} completed successfully`);

        } catch (error) {
          console.error(`❌ Node ${nodeId} failed:`, error);

          await this.updateNodeState(executionId, nodeId, {
            status: 'error',
            endTime: new Date(),
            error: error.message
          });

          throw error; // Stop execution on error
        }
      }

      // Mark execution as completed
      await db.collection('executions').updateOne(
        { _id: new ObjectId(executionId) },
        {
          $set: {
            status: 'completed',
            endTime: new Date(),
            currentNodeId: null
          }
        }
      );

      console.log(`✅ Workflow execution completed: ${executionId}`);

    } catch (error) {
      console.error('Workflow execution failed:', error);
      throw error;
    }
  }

  /**
   * Build dependency graph from workflow
   */
  buildDependencyGraph(workflow) {
    const graph = {};

    // Initialize all nodes with empty dependencies
    workflow.nodes.forEach(node => {
      graph[node.id] = [];
    });

    // Add dependencies based on edges
    workflow.edges.forEach(edge => {
      if (graph[edge.target]) {
        graph[edge.target].push(edge.source);
      }
    });

    return graph;
  }

  /**
   * Topological sort using Kahn's algorithm
   */
  topologicalSort(graph, nodes) {
    const inDegree = {};
    const queue = [];
    const order = [];

    // Calculate in-degrees
    Object.keys(graph).forEach(node => {
      inDegree[node] = graph[node].length;
      if (inDegree[node] === 0) {
        queue.push(node);
      }
    });

    // Process nodes
    while (queue.length > 0) {
      const node = queue.shift();
      order.push(node);

      // Find dependent nodes
      Object.keys(graph).forEach(dependent => {
        if (graph[dependent].includes(node)) {
          inDegree[dependent]--;
          if (inDegree[dependent] === 0) {
            queue.push(dependent);
          }
        }
      });
    }

    // Check for cycles
    if (order.length !== Object.keys(graph).length) {
      throw new Error('Workflow contains cycles - cannot execute');
    }

    return order;
  }

  /**
   * Get inputs for a node from its dependencies
   */
  async getNodeInputs(nodeId, workflow, executionId) {
    const db = getDatabase();
    const execution = await db.collection('executions')
      .findOne({ _id: new ObjectId(executionId) });

    if (!execution) return {};

    // Find edges that connect to this node
    const incomingEdges = workflow.edges.filter(edge => edge.target === nodeId);

    console.log(`🔍 Getting inputs for node ${nodeId}, found ${incomingEdges.length} incoming edges`);

    const inputs = {};
    for (const edge of incomingEdges) {
      const sourceState = execution.nodeStates[edge.source];
      if (sourceState && sourceState.output) {
        console.log(`📦 Input from ${edge.source}:`, {
          type: sourceState.output.type,
          hasData: !!sourceState.output.data,
          dataKeys: sourceState.output.data ? Object.keys(sourceState.output.data) : []
        });
        inputs[edge.source] = sourceState.output;
      } else {
        console.log(`⚠️ No output found from ${edge.source}`);
      }
    }

    console.log(`📥 Total inputs collected: ${Object.keys(inputs).length}`);
    return inputs;
  }

  /**
   * Update node execution state
   */
  async updateNodeState(executionId, nodeId, state) {
    const db = getDatabase();
    const updateKey = `nodeStates.${nodeId}`;

    await db.collection('executions').updateOne(
      { _id: new ObjectId(executionId) },
      {
        $set: {
          [updateKey]: {
            nodeId,
            ...state
          }
        }
      }
    );
  }

  /**
   * Get execution status
   */
  async getExecutionStatus(executionId) {
    const db = getDatabase();
    const execution = await db.collection('executions')
      .findOne({ _id: new ObjectId(executionId) });

    if (!execution) {
      throw new Error('Execution not found');
    }

    return {
      id: execution._id.toString(),
      workflowId: execution.workflowId.toString(),
      status: execution.status,
      startTime: execution.startTime,
      endTime: execution.endTime,
      nodeStates: execution.nodeStates || {},
      currentNodeId: execution.currentNodeId,
      error: execution.error,
      batchContext: execution.batchContext
    };
  }

  /**
   * Check if node is the first node after a batch node
   */
  isFirstNodeAfterBatch(nodeId, workflow) {
    // Find if any batch node connects to this node
    const incomingEdges = workflow.edges.filter(edge => edge.target === nodeId);

    for (const edge of incomingEdges) {
      const sourceNode = workflow.nodes.find(n => n.id === edge.source);
      if (sourceNode && sourceNode.type === 'batch') {
        return true;
      }
    }

    return false;
  }
}

export default new ExecutionEngine();
