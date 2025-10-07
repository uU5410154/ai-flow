import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { getNodeDefinition } from '../../types/nodeRegistry';
import { NodeStatus } from '../../types/workflow.types';
import './ExecutorNode.css';

const ExecutorNode: React.FC<NodeProps> = ({ data }) => {
  const nodeType = data.nodeType || data.type;
  const status = data.status as NodeStatus || 'idle';
  const nodeDefinition = getNodeDefinition(nodeType);

  if (!nodeDefinition) return null;

  const getStatusColor = () => {
    switch (status) {
      case 'running': return '#f59e0b';
      case 'success': return '#10b981';
      case 'error': return '#ef4444';
      default: return '#9ca3af';
    }
  };

  return (
    <div className="executor-node" style={{ borderColor: getStatusColor() }}>
      <Handle type="target" position={Position.Left} />

      <div className="executor-node-header" style={{ background: getStatusColor() }}>
        <span>{nodeDefinition.icon}</span>
        <span className="status-indicator">{status.toUpperCase()}</span>
      </div>

      <div className="executor-node-content">
        <div className="node-label">{data.label}</div>
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
};

export default ExecutorNode;
