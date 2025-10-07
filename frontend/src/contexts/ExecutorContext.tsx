/**
 * Executor Context
 * State management for Layer 2 (Execution Mode)
 */

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Workflow, ExecutionState, NodeExecutionState } from '../types/workflow.types';

interface ExecutorContextType {
  // Current workflow being executed
  workflow: Workflow | null;
  setWorkflow: (workflow: Workflow | null) => void;

  // Execution state
  executionState: ExecutionState | null;
  setExecutionState: (state: ExecutionState | null) => void;

  // Node execution states
  nodeStates: Record<string, NodeExecutionState>;
  updateNodeState: (nodeId: string, state: Partial<NodeExecutionState>) => void;

  // Execution control
  isExecuting: boolean;
  isPaused: boolean;
  currentNodeId: string | null;

  // Execution history
  executionHistory: ExecutionState[];
  setExecutionHistory: (history: ExecutionState[]) => void;

  // Logs
  logs: Array<{ timestamp: Date; message: string; type: 'info' | 'success' | 'error' | 'warn' }>;
  addLog: (message: string, type?: 'info' | 'success' | 'error' | 'warn') => void;
  clearLogs: () => void;
}

const ExecutorContext = createContext<ExecutorContextType | undefined>(undefined);

export const ExecutorProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [executionState, setExecutionState] = useState<ExecutionState | null>(null);
  const [nodeStates, setNodeStates] = useState<Record<string, NodeExecutionState>>({});
  const [executionHistory, setExecutionHistory] = useState<ExecutionState[]>([]);
  const [logs, setLogs] = useState<Array<{ timestamp: Date; message: string; type: 'info' | 'success' | 'error' | 'warn' }>>([]);

  const isExecuting = executionState?.status === 'running';
  const isPaused = executionState?.status === 'paused';
  const currentNodeId = executionState?.currentNodeId || null;

  const updateNodeState = (nodeId: string, state: Partial<NodeExecutionState>) => {
    setNodeStates(prev => ({
      ...prev,
      [nodeId]: {
        ...prev[nodeId],
        nodeId,
        status: prev[nodeId]?.status || 'idle',
        ...state
      }
    }));

    // Update execution state as well
    if (executionState) {
      setExecutionState({
        ...executionState,
        nodeStates: {
          ...executionState.nodeStates,
          [nodeId]: {
            ...executionState.nodeStates[nodeId],
            nodeId,
            status: executionState.nodeStates[nodeId]?.status || 'idle',
            ...state
          }
        }
      });
    }
  };

  const addLog = (message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') => {
    setLogs(prev => [...prev, { timestamp: new Date(), message, type }]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const value: ExecutorContextType = {
    workflow,
    setWorkflow,
    executionState,
    setExecutionState,
    nodeStates,
    updateNodeState,
    isExecuting,
    isPaused,
    currentNodeId,
    executionHistory,
    setExecutionHistory,
    logs,
    addLog,
    clearLogs
  };

  return (
    <ExecutorContext.Provider value={value}>
      {children}
    </ExecutorContext.Provider>
  );
};

export const useExecutor = (): ExecutorContextType => {
  const context = useContext(ExecutorContext);
  if (!context) {
    throw new Error('useExecutor must be used within an ExecutorProvider');
  }
  return context;
};
