/**
 * Workflow Type Definitions
 * Core types for the dual-layer flow builder
 */

export type NodeStatus = 'idle' | 'running' | 'success' | 'error';

export type NodeType = 'input' | 'process' | 'llm' | 'aggregator' | 'output' | 'batch' | 'excel-transform';

export interface NodeConfig {
  [key: string]: any;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: {
    label: string;
    config?: NodeConfig;
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
}

export interface Workflow {
  id?: string;
  name: string;
  description?: string;
  version?: number;
  createdAt?: Date;
  updatedAt?: Date;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface NodeExecutionState {
  nodeId: string;
  status: NodeStatus;
  startTime?: Date;
  endTime?: Date;
  input?: any;
  output?: any;
  error?: string;
}

export interface ExecutionState {
  id?: string;
  workflowId: string;
  status: 'idle' | 'running' | 'completed' | 'failed' | 'paused';
  startTime?: Date;
  endTime?: Date;
  nodeStates: Record<string, NodeExecutionState>;
  currentNodeId?: string;
}

export interface NodeTypeDefinition {
  id: string;
  type: NodeType;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: 'input' | 'process' | 'output';
  configSchema: {
    fields: Array<{
      name: string;
      label: string;
      type: 'text' | 'number' | 'select' | 'textarea' | 'checkbox';
      required?: boolean;
      default?: any;
      options?: Array<{ value: string; label: string }>;
      placeholder?: string;
    }>;
  };
}
