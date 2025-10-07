/**
 * Workflow Toolbar
 * Save, load, and manage workflows
 */

import React, { useState } from 'react';
import { useDesigner } from '../../contexts/DesignerContext';
import apiService from '../../services/apiService';
import { Workflow } from '../../types/workflow.types';
import './WorkflowToolbar.css';

const WorkflowToolbar: React.FC = () => {
  const { workflow, setWorkflow, nodes, edges, createNewWorkflow, setNodes, setEdges, isDirty, setIsDirty, autoSaveEnabled, setAutoSaveEnabled } = useDesigner();
  const [workflowName, setWorkflowName] = useState(workflow?.name || 'Untitled Workflow');
  const [savedWorkflows, setSavedWorkflows] = useState<Workflow[]>([]);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionLogs, setExecutionLogs] = useState<string[]>([]);
  const [showExecutionModal, setShowExecutionModal] = useState(false);
  const [completedExecution, setCompletedExecution] = useState<any>(null);

  const handleSave = async () => {
    setIsSaving(true);

    const workflowData: Workflow = {
      ...(workflow || {}),
      name: workflowName,
      nodes,
      edges,
      updatedAt: new Date()
    };

    try {
      const result = workflow?.id
        ? await apiService.updateWorkflow(workflow.id, workflowData)
        : await apiService.saveWorkflow(workflowData);

      if (result.success) {
        if (result.id) {
          setWorkflow({ ...workflowData, id: result.id });
        }
        setIsDirty(false);
        alert('✅ Workflow saved successfully!');
      } else {
        alert(`❌ Failed to save: ${result.error}`);
      }
    } catch (error) {
      alert(`❌ Error: ${(error as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoad = async () => {
    try {
      const result = await apiService.getWorkflows();
      if (result.success && result.workflows) {
        setSavedWorkflows(result.workflows);
        setShowLoadModal(true);
      } else {
        alert(`❌ Failed to load workflows: ${result.error}`);
      }
    } catch (error) {
      alert(`❌ Error: ${(error as Error).message}`);
    }
  };

  const handleSelectWorkflow = (selectedWorkflow: Workflow) => {
    if (isDirty && !window.confirm('You have unsaved changes. Load anyway?')) {
      return;
    }

    setWorkflow(selectedWorkflow);
    setNodes(selectedWorkflow.nodes);
    setEdges(selectedWorkflow.edges);
    setWorkflowName(selectedWorkflow.name);
    setIsDirty(false);
    setShowLoadModal(false);
  };

  const handleNew = () => {
    if (isDirty && !window.confirm('You have unsaved changes. Create new anyway?')) {
      return;
    }

    createNewWorkflow();
    setWorkflowName('Untitled Workflow');
  };

  const handleRunWorkflow = async () => {
    if (!workflow?.id) {
      alert('⚠️ Please save the workflow first before running');
      return;
    }

    if (nodes.length === 0) {
      alert('⚠️ Workflow has no nodes to execute');
      return;
    }

    setIsExecuting(true);
    setExecutionLogs([]);
    setShowExecutionModal(true);

    const addLog = (message: string) => {
      setExecutionLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
    };

    try {
      addLog(`🚀 Starting execution of "${workflowName}"...`);
      console.log('🚀 Executing workflow from Designer:', workflow.id);

      // Execute workflow
      const result = await apiService.executeWorkflow(workflow.id);

      if (result.success && result.executionId) {
        addLog(`✅ Execution started (ID: ${result.executionId})`);

        // Poll for status
        const pollInterval = setInterval(async () => {
          const statusResult = await apiService.getExecutionStatus(result.executionId);

          if (statusResult.success && statusResult.execution) {
            const exec = statusResult.execution;

            // Log node states
            Object.entries(exec.nodeStates).forEach(([nodeId, state]: [string, any]) => {
              const node = nodes.find(n => n.id === nodeId);
              const nodeName = node?.data?.label || nodeId;

              if (state.status === 'running') {
                addLog(`⚙️ Running: ${nodeName}`);
              } else if (state.status === 'success') {
                addLog(`✅ Completed: ${nodeName}`);
              } else if (state.status === 'error') {
                addLog(`❌ Failed: ${nodeName} - ${state.error}`);
              }
            });

            // Check if execution is complete
            if (exec.status === 'completed') {
              clearInterval(pollInterval);
              addLog('🎉 Workflow execution completed successfully!');
              setIsExecuting(false);
              setCompletedExecution(exec); // Store for download
            } else if (exec.status === 'failed') {
              clearInterval(pollInterval);
              addLog(`❌ Workflow execution failed: ${exec.error || 'Unknown error'}`);
              setIsExecuting(false);
            }
          }
        }, 500);

        // Timeout after 5 minutes
        setTimeout(() => {
          clearInterval(pollInterval);
          if (isExecuting) {
            addLog('⏱️ Execution timeout after 5 minutes');
            setIsExecuting(false);
          }
        }, 300000);

      } else {
        addLog(`❌ Failed to start execution: ${result.error}`);
        setIsExecuting(false);
      }
    } catch (error) {
      addLog(`❌ Error: ${(error as Error).message}`);
      setIsExecuting(false);
    }
  };

  const handleDownloadOutput = (nodeId: string) => {
    if (!completedExecution) return;

    const url = `http://localhost:3004/api/execute/${completedExecution.id}/download/${nodeId}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = 'output.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="workflow-toolbar">
        <div className="toolbar-left">
          <input
            type="text"
            className="workflow-name-input"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            placeholder="Workflow name..."
          />
          {isDirty && <span className="unsaved-indicator">● Unsaved changes</span>}
        </div>

        <div className="toolbar-right">
          <label className="auto-save-toggle" title="Auto-save changes to MongoDB">
            <input
              type="checkbox"
              checked={autoSaveEnabled}
              onChange={(e) => setAutoSaveEnabled(e.target.checked)}
            />
            <span>Auto-save</span>
          </label>
          <button className="btn btn-secondary" onClick={handleNew}>
            📄 New
          </button>
          <button className="btn btn-secondary" onClick={handleLoad}>
            📂 Load
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? '💾 Saving...' : '💾 Save'}
          </button>
          <button
            className="btn btn-success"
            onClick={handleRunWorkflow}
            disabled={isExecuting || !workflow?.id}
            title={!workflow?.id ? 'Save workflow first' : 'Execute workflow'}
          >
            {isExecuting ? '⏳ Running...' : '▶️ Run'}
          </button>
          <div className="node-count">
            {nodes.length} nodes · {edges.length} edges
          </div>
        </div>
      </div>

      {showLoadModal && (
        <div className="modal-overlay" onClick={() => setShowLoadModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Load Workflow</h2>
              <button className="modal-close" onClick={() => setShowLoadModal(false)}>×</button>
            </div>

            <div className="modal-body">
              {savedWorkflows.length === 0 ? (
                <div className="empty-state">
                  <p>No saved workflows found</p>
                </div>
              ) : (
                <div className="workflow-list">
                  {savedWorkflows.map((wf) => (
                    <div
                      key={wf.id}
                      className="workflow-item"
                      onClick={() => handleSelectWorkflow(wf)}
                    >
                      <div className="workflow-item-header">
                        <h3>{wf.name}</h3>
                        <span className="workflow-meta">
                          {wf.nodes.length} nodes
                        </span>
                      </div>
                      {wf.description && (
                        <p className="workflow-description">{wf.description}</p>
                      )}
                      {wf.updatedAt && (
                        <div className="workflow-date">
                          Updated: {new Date(wf.updatedAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showExecutionModal && (
        <div className="modal-overlay" onClick={() => !isExecuting && setShowExecutionModal(false)}>
          <div className="modal-content execution-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>▶️ Workflow Execution</h2>
              {!isExecuting && (
                <button className="modal-close" onClick={() => setShowExecutionModal(false)}>×</button>
              )}
            </div>

            <div className="modal-body">
              <div className="execution-logs">
                {executionLogs.length === 0 ? (
                  <div className="log-entry">⏳ Waiting for execution to start...</div>
                ) : (
                  executionLogs.map((log, index) => (
                    <div key={index} className="log-entry">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="modal-footer">
              {isExecuting ? (
                <div className="execution-status">
                  <span className="spinner">⏳</span> Execution in progress...
                </div>
              ) : (
                <>
                  {completedExecution && (
                    <div className="download-buttons">
                      {Object.entries(completedExecution.nodeStates || {}).map(([nodeId, state]: [string, any]) => {
                        if (state.output?.data?.transformedFile) {
                          const node = nodes.find(n => n.id === nodeId);
                          const nodeName = node?.data?.label || nodeId;
                          const filename = state.output.data.filename || 'output.xlsx';

                          return (
                            <button
                              key={nodeId}
                              className="btn btn-success btn-sm"
                              onClick={() => handleDownloadOutput(nodeId)}
                              title={`Download ${filename}`}
                            >
                              📥 Download from {nodeName}
                            </button>
                          );
                        }
                        return null;
                      })}
                    </div>
                  )}
                  <button className="btn btn-primary" onClick={() => {
                    setShowExecutionModal(false);
                    setCompletedExecution(null);
                  }}>
                    Close
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default WorkflowToolbar;
