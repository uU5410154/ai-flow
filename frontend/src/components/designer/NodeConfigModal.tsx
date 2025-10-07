/**
 * Node Configuration Modal
 * Configure node settings in Designer mode
 */

import React, { useState } from 'react';
import { WorkflowNode } from '../../types/workflow.types';
import { getNodeDefinition } from '../../types/nodeRegistry';
import './NodeConfigModal.css';

interface NodeConfigModalProps {
  node: WorkflowNode;
  onSave: (nodeId: string, config: any) => void;
  onClose: () => void;
}

const NodeConfigModal: React.FC<NodeConfigModalProps> = ({ node, onSave, onClose }) => {
  const nodeDefinition = getNodeDefinition(node.type);
  const [config, setConfig] = useState(node.data.config || {});
  const [showFileUpload, setShowFileUpload] = useState(
    (node.data.config?.inputType === 'file') || false
  );
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  if (!nodeDefinition) return null;

  const handleFieldChange = (fieldName: string, value: any) => {
    console.log(`🔧 Field change: ${fieldName}`, value);
    setConfig(prev => ({ ...prev, [fieldName]: value }));

    // Show file upload when inputType is 'file'
    if (fieldName === 'inputType' && value === 'file') {
      setShowFileUpload(true);
    } else if (fieldName === 'inputType') {
      setShowFileUpload(false);
    }
  };

  const handleSave = () => {
    console.log('💾 Saving node configuration:', config);
    onSave(node.id, config);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content config-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="config-header-content">
            <div className="node-icon-large" style={{ background: nodeDefinition.color }}>
              {nodeDefinition.icon}
            </div>
            <div>
              <h2>{nodeDefinition.name}</h2>
              <p className="node-type-label">{nodeDefinition.description}</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body config-form">
          {nodeDefinition.configSchema.fields.map(field => (
            <div key={field.name} className="form-field">
              <label htmlFor={field.name} className="form-label">
                {field.label}
                {field.required && <span className="required-indicator">*</span>}
              </label>

              {field.type === 'text' && (
                <input
                  id={field.name}
                  type="text"
                  className="form-input"
                  value={config[field.name] || field.default || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  required={field.required}
                />
              )}

              {field.type === 'number' && (
                <input
                  id={field.name}
                  type="number"
                  className="form-input"
                  value={config[field.name] || field.default || ''}
                  onChange={(e) => handleFieldChange(field.name, parseFloat(e.target.value))}
                  placeholder={field.placeholder}
                  required={field.required}
                />
              )}

              {field.type === 'textarea' && (
                <textarea
                  id={field.name}
                  className="form-textarea"
                  value={config[field.name] || field.default || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  required={field.required}
                  rows={4}
                />
              )}

              {field.type === 'select' && field.options && (
                <select
                  id={field.name}
                  className="form-select"
                  value={config[field.name] || field.default || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  required={field.required}
                >
                  <option value="">Select...</option>
                  {field.options.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              )}

              {field.type === 'checkbox' && (
                <label className="checkbox-label">
                  <input
                    id={field.name}
                    type="checkbox"
                    checked={config[field.name] || field.default || false}
                    onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                  />
                  <span>{field.label}</span>
                </label>
              )}
            </div>
          ))}

          {/* Show file upload when inputType is 'file' */}
          {showFileUpload && (
            <div className="form-field">
              <label className="form-label">Upload File</label>
              <input
                type="file"
                className="form-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    console.log('📁 File selected:', file.name, file.size);
                    setIsUploadingFile(true);

                    // Read file as base64
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      const base64Content = event.target?.result?.toString().split(',')[1];
                      console.log('✅ File loaded, base64 length:', base64Content?.length);

                      handleFieldChange('uploadedFile', {
                        name: file.name,
                        size: file.size,
                        type: file.type,
                        content: base64Content // Store base64 content
                      });

                      setIsUploadingFile(false);
                    };
                    reader.onerror = (error) => {
                      console.error('❌ File read error:', error);
                      setIsUploadingFile(false);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                disabled={isUploadingFile}
              />
              {isUploadingFile && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#3b82f6' }}>
                  ⏳ Loading file...
                </div>
              )}
              {config.uploadedFile && !isUploadingFile && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#10b981' }}>
                  ✅ Selected: {config.uploadedFile.name} ({(config.uploadedFile.size / 1024).toFixed(2)} KB)
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isUploadingFile}
          >
            {isUploadingFile ? '⏳ Loading File...' : 'Save Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NodeConfigModal;
