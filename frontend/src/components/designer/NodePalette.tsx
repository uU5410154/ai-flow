/**
 * Node Palette Component
 * Displays available node types for drag-and-drop
 */

import React from 'react';
import { NODE_REGISTRY } from '../../types/nodeRegistry';
import './NodePalette.css';

interface NodePaletteProps {
  onNodeDragStart: (event: React.DragEvent, nodeType: string) => void;
}

const NodePalette: React.FC<NodePaletteProps> = ({ onNodeDragStart }) => {
  const categories = ['input', 'process', 'output'] as const;

  return (
    <div className="node-palette">
      <div className="palette-header">
        <h3>Node Palette</h3>
        <p>Drag nodes to canvas</p>
      </div>

      {categories.map(category => {
        const nodes = NODE_REGISTRY.filter(node => node.category === category);

        return (
          <div key={category} className="palette-category">
            <div className="category-header">
              <span className="category-icon">
                {category === 'input' && '📥'}
                {category === 'process' && '⚙️'}
                {category === 'output' && '📤'}
              </span>
              <span className="category-name">{category.toUpperCase()}</span>
            </div>

            <div className="palette-nodes">
              {nodes.map(node => (
                <div
                  key={node.id}
                  className="palette-node"
                  draggable
                  onDragStart={(e) => onNodeDragStart(e, node.id)}
                  style={{ borderLeftColor: node.color }}
                >
                  <div className="node-icon" style={{ background: node.color }}>
                    {node.icon}
                  </div>
                  <div className="node-info">
                    <div className="node-name">{node.name}</div>
                    <div className="node-description">{node.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default NodePalette;
