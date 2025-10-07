/**
 * Flow Designer Component (Layer 1)
 * Visual workflow design without execution
 */

import React, { useCallback, useState, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  Connection,
  addEdge,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useDesigner } from '../../contexts/DesignerContext';
import { getNodeDefinition } from '../../types/nodeRegistry';
import { WorkflowNode, WorkflowEdge } from '../../types/workflow.types';
import NodePalette from './NodePalette';
import NodeConfigModal from './NodeConfigModal';
import WorkflowToolbar from './WorkflowToolbar';
import DesignerNode from '../shared/DesignerNode';
import './FlowDesigner.css';

const nodeTypes = {
  custom: DesignerNode,
};

const FlowDesignerContent: React.FC = () => {
  const { nodes, setNodes, edges, setEdges, selectedNode, setSelectedNode, setIsDirty } = useDesigner();
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState(nodes);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState(edges);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  // Sync with designer context
  React.useEffect(() => {
    setRfNodes(nodes.map(node => ({ ...node, type: 'custom' })));
  }, [nodes, setRfNodes]);

  React.useEffect(() => {
    setRfEdges(edges);
  }, [edges, setRfEdges]);

  // Handle node position changes (drag)
  const handleNodesChange = useCallback((changes: any) => {
    onNodesChange(changes);

    // Update positions in designer context
    let positionChanged = false;
    changes.forEach((change: any) => {
      if (change.type === 'position' && change.position && change.dragging === false) {
        // Node was dragged and released
        const nodeId = change.id;
        const position = change.position;

        console.log('📍 Node position updated:', nodeId, position);
        setNodes(prev =>
          prev.map(node =>
            node.id === nodeId
              ? { ...node, position }
              : node
          )
        );
        positionChanged = true;
      }
    });

    // Mark as dirty to trigger auto-save
    if (positionChanged) {
      console.log('✏️ Marking workflow as dirty (position changed)');
      setIsDirty(true);
    }
  }, [onNodesChange, setNodes, setIsDirty]);

  // Handle node drag from palette
  const onNodeDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowWrapper.current || !reactFlowInstance) return;

      const nodeTypeId = event.dataTransfer.getData('application/reactflow');
      const nodeDefinition = getNodeDefinition(nodeTypeId);

      if (!nodeDefinition) return;

      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const newNode: WorkflowNode = {
        id: `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: nodeDefinition.type,
        position,
        data: {
          label: nodeDefinition.name,
          nodeType: nodeDefinition.type,
          config: {}
        }
      };

      console.log('➕ Adding new node:', newNode.id, newNode.type);
      setNodes(prev => [...prev, newNode]);
      setIsDirty(true); // Mark as dirty to trigger auto-save
    },
    [reactFlowInstance, setNodes, setIsDirty]
  );

  // Handle connections
  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;

      const newEdge: WorkflowEdge = {
        id: `edge_${connection.source}_${connection.target}`,
        source: connection.source,
        target: connection.target,
        animated: true,
      };

      console.log('🔗 Adding edge:', connection.source, '→', connection.target);
      setEdges(prev => addEdge(newEdge as any, prev));
      setIsDirty(true); // Mark as dirty to trigger auto-save
    },
    [setEdges, setIsDirty]
  );

  // Handle node click for configuration
  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: any) => {
      const designerNode = nodes.find(n => n.id === node.id);
      if (designerNode) {
        setSelectedNode(designerNode);
        setShowConfigModal(true);
      }
    },
    [nodes, setSelectedNode]
  );

  // Handle saving node configuration
  const onSaveNodeConfig = useCallback(
    (nodeId: string, config: any) => {
      console.log('💾 Saving node config for:', nodeId, config);
      setNodes(prev =>
        prev.map(node =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, config } }
            : node
        )
      );
      setIsDirty(true); // Mark as dirty to trigger auto-save
      setShowConfigModal(false);
      setSelectedNode(null);
    },
    [setNodes, setSelectedNode, setIsDirty]
  );

  return (
    <div className="flow-designer-container">
      <NodePalette onNodeDragStart={onNodeDragStart} />

      <div className="flow-designer-main">
        <WorkflowToolbar />

        <div ref={reactFlowWrapper} className="react-flow-wrapper" onDrop={onDrop} onDragOver={onDragOver}>
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onInit={setReactFlowInstance}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>
      </div>

      {showConfigModal && selectedNode && (
        <NodeConfigModal
          node={selectedNode}
          onSave={onSaveNodeConfig}
          onClose={() => {
            setShowConfigModal(false);
            setSelectedNode(null);
          }}
        />
      )}
    </div>
  );
};

const FlowDesigner: React.FC = () => {
  return (
    <ReactFlowProvider>
      <FlowDesignerContent />
    </ReactFlowProvider>
  );
};

export default FlowDesigner;
