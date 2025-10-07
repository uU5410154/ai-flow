/**
 * Flow Executor Component (Layer 2)
 * Load and execute workflows with real-time feedback
 */

import React, { useState, useEffect, useCallback } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useExecutor } from '../../contexts/ExecutorContext';
import apiService from '../../services/apiService';
import { Workflow } from '../../types/workflow.types';
import ExecutionControls from './ExecutionControls';
import ExecutionLogs from './ExecutionLogs';
import ExecutorNode from '../shared/ExecutorNode';
import './FlowExecutor.css';

const nodeTypes = {
  executor: ExecutorNode,
};

const FlowExecutorContent: React.FC = () => {
  const {
    workflow,
    setWorkflow,
    executionState,
    setExecutionState,
    nodeStates,
    updateNodeState,
    isExecuting,
    addLog,
    clearLogs,
  } = useExecutor();

  const [availableWorkflows, setAvailableWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('');
  const [showWorkflowSelector, setShowWorkflowSelector] = useState(true);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Load available workflows
  useEffect(() => {
    loadAvailableWorkflows();
  }, []);

  const loadAvailableWorkflows = async () => {
    const result = await apiService.getWorkflows();
    if (result.success && result.workflows) {
      setAvailableWorkflows(result.workflows);
    }
  };

  // Load selected workflow
  const handleLoadWorkflow = async (workflowId: string) => {
    // Fetch the latest version from the database (important for getting updated configs)
    addLog('Loading workflow from database...', 'info');
    const result = await apiService.getWorkflow(workflowId);

    if (!result.success || !result.workflow) {
      addLog('Failed to load workflow', 'error');
      return;
    }

    const selected = result.workflow;
    console.log('📋 Loaded workflow from DB:', selected.name);
    console.log('📋 Workflow has', selected.nodes.length, 'nodes');

    // Log node configs to verify file upload is saved
    selected.nodes.forEach(node => {
      console.log(`📋 Node ${node.id} (${node.type}):`, {
        hasConfig: !!node.data.config,
        configKeys: node.data.config ? Object.keys(node.data.config) : []
      });

      if (node.data.config?.uploadedFile) {
        console.log(`  ✅ Has uploaded file: ${node.data.config.uploadedFile.name}`);
      }
    });

    setWorkflow(selected);
    setSelectedWorkflowId(workflowId);
    setShowWorkflowSelector(false);

    // Convert workflow nodes to executor nodes
    const executorNodes = selected.nodes.map(node => ({
      ...node,
      type: 'executor',
      data: {
        ...node.data,
        status: 'idle',
      },
    }));

    setNodes(executorNodes);
    setEdges(selected.edges);

    clearLogs();
    addLog(`Workflow "${selected.name}" loaded successfully`, 'success');
  };

  // Execute workflow
  const handleExecuteWorkflow = async () => {
    if (!workflow?.id) return;

    addLog(`Starting execution of "${workflow.name}"...`, 'info');
    console.log('🚀 Executing workflow:', workflow.id);
    console.log('🚀 Workflow nodes:', workflow.nodes.length);

    // Verify Input node has file config
    const inputNode = workflow.nodes.find(n => n.type === 'input');
    if (inputNode) {
      console.log('🚀 Input node config:', {
        hasConfig: !!inputNode.data.config,
        inputType: inputNode.data.config?.inputType,
        hasUploadedFile: !!inputNode.data.config?.uploadedFile,
        fileName: inputNode.data.config?.uploadedFile?.name
      });
    }

    const result = await apiService.executeWorkflow(workflow.id);

    if (result.success && result.executionId) {
      addLog('Execution started successfully', 'success');
      console.log('✅ Execution ID:', result.executionId);

      // Poll for execution status
      pollExecutionStatus(result.executionId);
    } else {
      addLog(`Execution failed: ${result.error}`, 'error');
      console.error('❌ Execution error:', result.error);
    }
  };

  const pollExecutionStatus = async (executionId: string) => {
    const interval = setInterval(async () => {
      const result = await apiService.getExecutionStatus(executionId);

      if (result.success && result.execution) {
        setExecutionState(result.execution);

        // Update node states
        Object.entries(result.execution.nodeStates).forEach(([nodeId, state]) => {
          updateNodeState(nodeId, state);

          // Update visual nodes
          setNodes(prev =>
            prev.map(node =>
              node.id === nodeId
                ? { ...node, data: { ...node.data, status: state.status } }
                : node
            )
          );
        });

        // Stop polling if execution is complete
        if (result.execution.status === 'completed' || result.execution.status === 'failed') {
          clearInterval(interval);
          addLog(
            `Execution ${result.execution.status}`,
            result.execution.status === 'completed' ? 'success' : 'error'
          );
        }
      }
    }, 500);

    // Cleanup after 5 minutes
    setTimeout(() => clearInterval(interval), 300000);
  };

  return (
    <div className="flow-executor-container">
      {showWorkflowSelector ? (
        <div className="workflow-selector">
          <div className="selector-content">
            <h2>Select Workflow to Execute</h2>
            <p>Choose a workflow from the Designer to run</p>

            {availableWorkflows.length === 0 ? (
              <div className="empty-state">
                <p>📭 No workflows available</p>
                <p className="empty-hint">Create a workflow in the Designer tab first</p>
              </div>
            ) : (
              <div className="workflow-grid">
                {availableWorkflows.map(wf => (
                  <div
                    key={wf.id}
                    className="workflow-card"
                    onClick={() => wf.id && handleLoadWorkflow(wf.id)}
                  >
                    <h3>{wf.name}</h3>
                    <p>{wf.description || 'No description'}</p>
                    <div className="workflow-stats">
                      <span>{wf.nodes.length} nodes</span>
                      <span>{wf.edges.length} connections</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="executor-main">
          <div className="executor-sidebar">
            <ExecutionControls
              workflow={workflow}
              isExecuting={isExecuting}
              onExecute={handleExecuteWorkflow}
              onChangeWorkflow={() => setShowWorkflowSelector(true)}
            />
            <ExecutionLogs />
          </div>

          <div className="executor-canvas">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              fitView
              nodesDraggable={false}
              nodesConnectable={false}
            >
              <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
              <Controls showInteractive={false} />
              <MiniMap />
            </ReactFlow>
          </div>
        </div>
      )}
    </div>
  );
};

const FlowExecutor: React.FC = () => {
  return (
    <ReactFlowProvider>
      <FlowExecutorContent />
    </ReactFlowProvider>
  );
};

export default FlowExecutor;
