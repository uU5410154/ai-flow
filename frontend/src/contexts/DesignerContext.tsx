/**
 * Designer Context
 * State management for Layer 1 (Design Mode)
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Workflow, WorkflowNode, WorkflowEdge } from '../types/workflow.types';
import apiService from '../services/apiService';

interface DesignerContextType {
  // Workflow state
  workflow: Workflow | null;
  setWorkflow: (workflow: Workflow | null) => void;

  // Nodes and edges
  nodes: WorkflowNode[];
  setNodes: (nodes: WorkflowNode[] | ((prev: WorkflowNode[]) => WorkflowNode[])) => void;
  edges: WorkflowEdge[];
  setEdges: (edges: WorkflowEdge[] | ((prev: WorkflowEdge[]) => WorkflowEdge[])) => void;

  // Selected node for configuration
  selectedNode: WorkflowNode | null;
  setSelectedNode: (node: WorkflowNode | null) => void;

  // Workflow operations
  createNewWorkflow: () => void;
  addNode: (node: WorkflowNode) => void;
  updateNode: (nodeId: string, updates: Partial<WorkflowNode>) => void;
  deleteNode: (nodeId: string) => void;
  addEdge: (edge: WorkflowEdge) => void;
  deleteEdge: (edgeId: string) => void;

  // Dirty state (unsaved changes)
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;

  // Auto-save control
  autoSaveEnabled: boolean;
  setAutoSaveEnabled: (enabled: boolean) => void;
}

const DesignerContext = createContext<DesignerContextType | undefined>(undefined);

export const DesignerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [nodes, setNodes] = useState<WorkflowNode[]>([]);
  const [edges, setEdges] = useState<WorkflowEdge[]>([]);
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  // Auto-save effect - debounced save after changes
  useEffect(() => {
    if (!autoSaveEnabled || !isDirty || !workflow) return;

    const saveTimeout = setTimeout(async () => {
      try {
        const workflowData: Workflow = {
          ...workflow,
          nodes,
          edges,
          updatedAt: new Date()
        };

        if (workflow.id) {
          const result = await apiService.updateWorkflow(workflow.id, workflowData);
          if (result.success) {
            console.log('✅ Auto-saved workflow');
            setIsDirty(false);
          }
        }
      } catch (error) {
        console.error('❌ Auto-save failed:', error);
      }
    }, 2000); // 2 second debounce

    return () => clearTimeout(saveTimeout);
  }, [nodes, edges, workflow, isDirty, autoSaveEnabled]);

  // Load workflow from localStorage on mount (for persistence across refreshes)
  useEffect(() => {
    const savedWorkflowId = localStorage.getItem('currentWorkflowId');
    if (savedWorkflowId) {
      apiService.getWorkflow(savedWorkflowId).then(result => {
        if (result.success && result.workflow) {
          setWorkflow(result.workflow);
          setNodes(result.workflow.nodes);
          setEdges(result.workflow.edges);
          console.log('✅ Loaded workflow from database');
        }
      });
    }
  }, []);

  // Save current workflow ID to localStorage
  useEffect(() => {
    if (workflow?.id) {
      localStorage.setItem('currentWorkflowId', workflow.id);
    }
  }, [workflow?.id]);

  const createNewWorkflow = () => {
    const newWorkflow: Workflow = {
      name: 'Untitled Workflow',
      description: '',
      nodes: [],
      edges: []
    };
    setWorkflow(newWorkflow);
    setNodes([]);
    setEdges([]);
    setIsDirty(false);
  };

  const addNode = (node: WorkflowNode) => {
    setNodes(prev => [...prev, node]);
    setIsDirty(true);
  };

  const updateNode = (nodeId: string, updates: Partial<WorkflowNode>) => {
    setNodes(prev =>
      prev.map(node =>
        node.id === nodeId
          ? { ...node, ...updates }
          : node
      )
    );
    setIsDirty(true);
  };

  const deleteNode = (nodeId: string) => {
    setNodes(prev => prev.filter(node => node.id !== nodeId));
    setEdges(prev => prev.filter(edge =>
      edge.source !== nodeId && edge.target !== nodeId
    ));
    setIsDirty(true);
  };

  const addEdge = (edge: WorkflowEdge) => {
    setEdges(prev => [...prev, edge]);
    setIsDirty(true);
  };

  const deleteEdge = (edgeId: string) => {
    setEdges(prev => prev.filter(edge => edge.id !== edgeId));
    setIsDirty(true);
  };

  const value: DesignerContextType = {
    workflow,
    setWorkflow,
    nodes,
    setNodes,
    edges,
    setEdges,
    selectedNode,
    setSelectedNode,
    createNewWorkflow,
    addNode,
    updateNode,
    deleteNode,
    addEdge,
    deleteEdge,
    isDirty,
    setIsDirty,
    autoSaveEnabled,
    setAutoSaveEnabled
  };

  return (
    <DesignerContext.Provider value={value}>
      {children}
    </DesignerContext.Provider>
  );
};

export const useDesigner = (): DesignerContextType => {
  const context = useContext(DesignerContext);
  if (!context) {
    throw new Error('useDesigner must be used within a DesignerProvider');
  }
  return context;
};
