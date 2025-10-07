/**
 * Designer Node Component
 * Visual representation of nodes in Designer mode
 */

import React, { useState } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { getNodeDefinition } from '../../types/nodeRegistry';
import { useDesigner } from '../../contexts/DesignerContext';
import apiService from '../../services/apiService';
import './DesignerNode.css';

const DesignerNode: React.FC<NodeProps> = ({ data, selected, id }) => {
  const [showDebug, setShowDebug] = useState(false);
  const [showIO, setShowIO] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const { deleteNode, updateNode } = useDesigner();
  const nodeType = data.nodeType || data.type;
  const nodeDefinition = getNodeDefinition(nodeType);

  // Removed auto-save to claude.md feature

  // Run single node
  const handleRun = async () => {
    setIsRunning(true);
    try {
      console.log(`▶️ Running node ${id}...`);

      // Execute node via backend
      const result = await apiService.executeNode(id, nodeType, data.input || {}, data.config || {});

      if (result.success) {
        // Update node with output
        updateNode(id, {
          data: {
            ...data,
            output: result.output,
            lastRun: new Date().toISOString(),
            status: 'success'
          }
        });
        console.log('✅ Node executed successfully');
      } else {
        console.error('❌ Node execution failed:', result.error);
        updateNode(id, {
          data: {
            ...data,
            status: 'error',
            error: result.error
          }
        });
      }
    } catch (error) {
      console.error('❌ Node execution error:', error);
    } finally {
      setIsRunning(false);
    }
  };

  // Refresh node (reset state)
  const handleRefresh = () => {
    updateNode(id, {
      data: {
        ...data,
        input: undefined,
        output: undefined,
        status: undefined,
        error: undefined,
        lastRun: undefined
      }
    });
    console.log('🔄 Node refreshed');
  };

  // Delete node
  const handleDelete = () => {
    if (window.confirm(`Delete node "${data.label}"?`)) {
      deleteNode(id);
      console.log('🗑️ Node deleted');
    }
  };

  if (!nodeDefinition) {
    return (
      <div className="designer-node error-node">
        <div className="node-body">
          <div className="node-content">Unknown Node Type</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`designer-node ${selected ? 'selected' : ''}`}
      style={{ borderColor: nodeDefinition.color }}
    >
      <Handle type="target" position={Position.Left} className="node-handle" />

      <div className="node-body">
        <div className="node-header" style={{ background: nodeDefinition.color }}>
          <span className="node-icon">{nodeDefinition.icon}</span>
        </div>
        <div className="node-content">
          <div className="node-label">{data.label || nodeDefinition.name}</div>
          <div className="node-type">{nodeDefinition.type.toUpperCase()}</div>
        </div>
      </div>

      <Handle type="source" position={Position.Right} className="node-handle" />

      <div className="config-indicator">
        {data.config && Object.keys(data.config).length > 0 ? '⚙️' : ''}
      </div>

      {/* Action Buttons */}
      <div className="node-actions">
        <button
          className="node-action-btn node-action-run"
          onClick={(e) => {
            e.stopPropagation();
            handleRun();
          }}
          title="Run Node"
          disabled={isRunning}
        >
          {isRunning ? '⏳' : '▶️'}
        </button>
        <button
          className="node-action-btn node-action-refresh"
          onClick={(e) => {
            e.stopPropagation();
            handleRefresh();
          }}
          title="Refresh Node"
        >
          🔄
        </button>
        <button
          className="node-action-btn node-action-delete"
          onClick={(e) => {
            e.stopPropagation();
            handleDelete();
          }}
          title="Delete Node"
        >
          🗑️
        </button>
        <button
          className="node-action-btn node-action-debug"
          onClick={(e) => {
            e.stopPropagation();
            setShowDebug(true);
          }}
          title="Debug Logs"
        >
          🐛
        </button>
        <button
          className="node-action-btn node-action-io"
          onClick={(e) => {
            e.stopPropagation();
            setShowIO(true);
          }}
          title="Input/Output"
        >
          📊
        </button>
      </div>

      {/* Debug Modal */}
      {showDebug && (
        <div className="node-modal-overlay" onClick={() => setShowDebug(false)}>
          <div className="node-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="node-modal-header">
              <h2>🐛 Debug Logs - {data.label}</h2>
              <button className="node-modal-close" onClick={() => setShowDebug(false)}>×</button>
            </div>
            <div className="node-modal-body">
              <div className="debug-section">
                <h3>Node ID</h3>
                <code>{id}</code>
              </div>
              <div className="debug-section">
                <h3>Node Type</h3>
                <code>{nodeType}</code>
              </div>
              <div className="debug-section">
                <h3>Configuration</h3>
                <pre>{JSON.stringify(data.config || {}, null, 2)}</pre>
              </div>
              <div className="debug-section">
                <h3>All Data</h3>
                <pre>{JSON.stringify(data, null, 2)}</pre>
              </div>
              <div className="debug-section">
                <h3>Logs</h3>
                <div className="debug-logs">
                  <div className="log-entry">📝 Node created</div>
                  <div className="log-entry">⚙️ Configuration updated</div>
                  <div className="log-entry">✅ Ready for execution</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* I/O Modal */}
      {showIO && (
        <div className="node-modal-overlay" onClick={() => setShowIO(false)}>
          <div className="node-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="node-modal-header">
              <h2>📊 Input/Output - {data.label}</h2>
              <button className="node-modal-close" onClick={() => setShowIO(false)}>×</button>
            </div>
            <div className="node-modal-body">
              <div className="io-section">
                <h3>📥 Input</h3>
                <div className="io-content">
                  {data.input ? (
                    <pre>{JSON.stringify(data.input, null, 2)}</pre>
                  ) : (
                    <div className="io-empty">No input data yet. Run workflow in Executor to see data.</div>
                  )}
                </div>
              </div>
              <div className="io-section">
                <h3>📤 Output</h3>
                <div className="io-content">
                  {data.output ? (
                    <pre>{JSON.stringify(data.output, null, 2)}</pre>
                  ) : (
                    <div className="io-empty">No output data yet. Run workflow in Executor to see results.</div>
                  )}
                </div>
              </div>
              <div className="io-section">
                <h3>⚙️ Configuration</h3>
                <div className="io-content">
                  <pre>{JSON.stringify(data.config || {}, null, 2)}</pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DesignerNode;
