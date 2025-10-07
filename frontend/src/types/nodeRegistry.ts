/**
 * Node Registry
 * Available node types for the flow builder
 */

import { NodeTypeDefinition } from './workflow.types';

export const NODE_REGISTRY: NodeTypeDefinition[] = [
  {
    id: 'input-node',
    type: 'input',
    name: 'Input Node',
    description: 'Data input or file upload',
    icon: '📥',
    color: '#3B82F6',
    category: 'input',
    configSchema: {
      fields: [
        {
          name: 'inputType',
          label: 'Input Type',
          type: 'select',
          required: true,
          default: 'manual',
          options: [
            { value: 'manual', label: 'Manual Input' },
            { value: 'file', label: 'File Upload' },
            { value: 'api', label: 'API Call' }
          ]
        },
        {
          name: 'dataFormat',
          label: 'Data Format',
          type: 'select',
          required: true,
          default: 'json',
          options: [
            { value: 'json', label: 'JSON' },
            { value: 'text', label: 'Plain Text' },
            { value: 'csv', label: 'CSV' }
          ]
        }
      ]
    }
  },
  {
    id: 'process-node',
    type: 'process',
    name: 'Process Node',
    description: 'Generic data processing',
    icon: '⚙️',
    color: '#8B5CF6',
    category: 'process',
    configSchema: {
      fields: [
        {
          name: 'processingType',
          label: 'Processing Type',
          type: 'select',
          required: true,
          default: 'transform',
          options: [
            { value: 'transform', label: 'Transform Data' },
            { value: 'filter', label: 'Filter Data' },
            { value: 'validate', label: 'Validate Data' }
          ]
        },
        {
          name: 'script',
          label: 'Processing Script',
          type: 'textarea',
          placeholder: 'Enter JavaScript code...',
          required: false
        }
      ]
    }
  },
  {
    id: 'llm-node',
    type: 'llm',
    name: 'LLM Node',
    description: 'AI processing with language models',
    icon: '🤖',
    color: '#10B981',
    category: 'process',
    configSchema: {
      fields: [
        {
          name: 'model',
          label: 'Model',
          type: 'select',
          required: true,
          default: 'gpt-4',
          options: [
            { value: 'gpt-4', label: 'GPT-4' },
            { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
            { value: 'claude-3', label: 'Claude 3' },
            { value: 'local', label: 'Local LLM' }
          ]
        },
        {
          name: 'prompt',
          label: 'System Prompt',
          type: 'textarea',
          placeholder: 'Enter system prompt...',
          required: true
        },
        {
          name: 'temperature',
          label: 'Temperature',
          type: 'number',
          default: 0.7,
          required: false
        }
      ]
    }
  },
  {
    id: 'aggregator-node',
    type: 'aggregator',
    name: 'Aggregator Node',
    description: 'Combine data from multiple sources',
    icon: '🔀',
    color: '#F59E0B',
    category: 'process',
    configSchema: {
      fields: [
        {
          name: 'aggregationType',
          label: 'Aggregation Type',
          type: 'select',
          required: true,
          default: 'merge',
          options: [
            { value: 'merge', label: 'Merge Objects' },
            { value: 'concat', label: 'Concatenate Arrays' },
            { value: 'summarize', label: 'Summarize Data' }
          ]
        },
        {
          name: 'mergeStrategy',
          label: 'Merge Strategy',
          type: 'select',
          default: 'shallow',
          options: [
            { value: 'shallow', label: 'Shallow Merge' },
            { value: 'deep', label: 'Deep Merge' },
            { value: 'overwrite', label: 'Overwrite' }
          ]
        }
      ]
    }
  },
  {
    id: 'output-node',
    type: 'output',
    name: 'Output Node',
    description: 'Save or export results',
    icon: '📤',
    color: '#EF4444',
    category: 'output',
    configSchema: {
      fields: [
        {
          name: 'outputType',
          label: 'Output Type',
          type: 'select',
          required: true,
          default: 'json',
          options: [
            { value: 'json', label: 'JSON File' },
            { value: 'csv', label: 'CSV File' },
            { value: 'excel', label: 'Excel File' },
            { value: 'database', label: 'Database' }
          ]
        },
        {
          name: 'outputPath',
          label: 'Output Path',
          type: 'text',
          placeholder: '/path/to/output',
          required: false
        }
      ]
    }
  },
  {
    id: 'excel-transform-node',
    type: 'excel-transform',
    name: 'Excel Transform',
    description: 'Transform Excel files using AI-powered natural language prompts',
    icon: '📊',
    color: '#059669',
    category: 'process',
    configSchema: {
      fields: [
        {
          name: 'transformPrompt',
          label: 'Transformation Prompt',
          type: 'textarea',
          placeholder: 'Describe how to transform the Excel file...\n\nExample: "Add a new column \'Total with Tax\' that calculates Amount * 1.07. Remove the \'Notes\' column. Filter rows where Status is \'Paid\'. Sort by Date descending."',
          required: true
        },
        {
          name: 'llmUrl',
          label: 'LLM API URL',
          type: 'text',
          default: 'http://localhost:8000/v1/chat/completions',
          required: true
        },
        {
          name: 'llmModel',
          label: 'LLM Model',
          type: 'text',
          default: 'mistral:7b-instruct-v0.3-q4_K_M',
          required: true
        },
        {
          name: 'llmApiKey',
          label: 'LLM API Key (Optional)',
          type: 'text',
          placeholder: 'Leave empty if not required',
          required: false,
          default: ''
        },
        {
          name: 'temperature',
          label: 'Temperature',
          type: 'number',
          default: 0.1,
          required: false
        },
        {
          name: 'systemPrompt',
          label: 'System Prompt (Advanced)',
          type: 'textarea',
          placeholder: 'System instructions for the LLM...',
          required: false,
          default: 'You are an Excel data transformation assistant. Analyze Excel data and provide precise transformation instructions in JSON format. Respond ONLY with valid JSON, no explanations.'
        },
        {
          name: 'outputFormat',
          label: 'Output Format',
          type: 'select',
          required: true,
          default: 'xlsx',
          options: [
            { value: 'xlsx', label: 'Excel (.xlsx)' },
            { value: 'csv', label: 'CSV (.csv)' }
          ]
        },
        {
          name: 'savePromptHistory',
          label: 'Save Prompt History',
          type: 'checkbox',
          default: true,
          required: false
        }
      ]
    }
  },
  {
    id: 'batch-processor-node',
    type: 'batch',
    name: 'Batch Processor',
    description: 'Process multiple files from a directory sequentially',
    icon: '🔄',
    color: '#9333EA',
    category: 'input',
    configSchema: {
      fields: [
        {
          name: 'directoryPath',
          label: 'Directory Path',
          type: 'text',
          placeholder: '/path/to/files',
          required: true
        },
        {
          name: 'filePattern',
          label: 'File Pattern',
          type: 'select',
          required: true,
          default: '*.*',
          options: [
            { value: '*.*', label: 'All Files' },
            { value: '*.pdf', label: 'PDF Files (*.pdf)' },
            { value: '*.json', label: 'JSON Files (*.json)' },
            { value: '*.csv', label: 'CSV Files (*.csv)' },
            { value: '*.xlsx', label: 'Excel Files (*.xlsx)' },
            { value: '*.txt', label: 'Text Files (*.txt)' },
            { value: 'custom', label: 'Custom Pattern' }
          ]
        },
        {
          name: 'customPattern',
          label: 'Custom Pattern',
          type: 'text',
          placeholder: '*.xml',
          required: false
        },
        {
          name: 'sortOrder',
          label: 'Processing Order',
          type: 'select',
          required: true,
          default: 'name',
          options: [
            { value: 'name', label: 'Sort by Name (A-Z)' },
            { value: 'date', label: 'Sort by Date (Oldest First)' },
            { value: 'size', label: 'Sort by Size (Smallest First)' }
          ]
        },
        {
          name: 'endNodeId',
          label: 'End Node ID',
          type: 'text',
          placeholder: 'Node ID that signals flow completion',
          required: true
        },
        {
          name: 'onError',
          label: 'On Error',
          type: 'select',
          required: true,
          default: 'continue',
          options: [
            { value: 'continue', label: 'Continue to Next File' },
            { value: 'stop', label: 'Stop Batch Processing' },
            { value: 'retry', label: 'Retry File (3 attempts)' }
          ]
        },
        {
          name: 'maxRetries',
          label: 'Max Retries',
          type: 'number',
          default: 3,
          required: false
        },
        {
          name: 'outputDirectory',
          label: 'Output Directory (Optional)',
          type: 'text',
          placeholder: '/path/to/batch-results',
          required: false
        }
      ]
    }
  }
];

export function getNodeDefinition(type: string): NodeTypeDefinition | undefined {
  return NODE_REGISTRY.find(node => node.id === type || node.type === type);
}

export function getNodesByCategory(category: 'input' | 'process' | 'output'): NodeTypeDefinition[] {
  return NODE_REGISTRY.filter(node => node.category === category);
}
