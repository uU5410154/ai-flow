import React from 'react';
import { useExecutor } from '../../contexts/ExecutorContext';
import './ExecutionLogs.css';

const ExecutionLogs: React.FC = () => {
  const { logs, clearLogs } = useExecutor();

  return (
    <div className="execution-logs">
      <div className="logs-header">
        <h4>Execution Logs</h4>
        <button className="btn-clear-logs" onClick={clearLogs}>Clear</button>
      </div>

      <div className="logs-content">
        {logs.length === 0 ? (
          <div className="logs-empty">No logs yet</div>
        ) : (
          logs.map((log, index) => (
            <div key={index} className={`log-entry log-${log.type}`}>
              <span className="log-time">
                {log.timestamp.toLocaleTimeString()}
              </span>
              <span className="log-message">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ExecutionLogs;
