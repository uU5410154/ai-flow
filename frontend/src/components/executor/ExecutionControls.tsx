import React from 'react';
import { Workflow } from '../../types/workflow.types';
import './ExecutionControls.css';

interface ExecutionControlsProps {
  workflow: Workflow | null;
  isExecuting: boolean;
  onExecute: () => void;
  onChangeWorkflow: () => void;
}

const ExecutionControls: React.FC<ExecutionControlsProps> = ({
  workflow,
  isExecuting,
  onExecute,
  onChangeWorkflow,
}) => {
  return (
    <div className="execution-controls">
      <div className="controls-header">
        <h3>Execution Controls</h3>
      </div>

      <div className="workflow-info">
        <div className="info-label">Current Workflow</div>
        <div className="info-value">{workflow?.name || 'None'}</div>
        <button className="btn btn-secondary btn-sm" onClick={onChangeWorkflow}>
          Change Workflow
        </button>
      </div>

      <div className="controls-actions">
        <button
          className="btn btn-success btn-large"
          onClick={onExecute}
          disabled={isExecuting || !workflow}
        >
          {isExecuting ? '⏳ Running...' : '▶️ Run Workflow'}
        </button>
      </div>
    </div>
  );
};

export default ExecutionControls;
