/**
 * Node Registry
 * Execution handlers for different node types
 */

import excelTransformService from './excelTransformService.js';
import fetch from 'node-fetch';

/**
 * Execute a node based on its type
 */
export async function executeNode(nodeType, inputs, config, context = {}) {
  console.log(`🔧 Executing ${nodeType} node with config:`, config);

  switch (nodeType) {
    case 'input':
      return executeInputNode(inputs, config);

    case 'process':
      return executeProcessNode(inputs, config);

    case 'llm':
      return executeLLMNode(inputs, config);

    case 'aggregator':
      return executeAggregatorNode(inputs, config);

    case 'output':
      return executeOutputNode(inputs, config);

    case 'batch':
      return executeBatchNode(inputs, config);

    case 'excel-transform':
      return executeExcelTransformNode(inputs, config, context);

    default:
      throw new Error(`Unknown node type: ${nodeType}`);
  }
}

/**
 * Input Node: Data input or file upload
 */
async function executeInputNode(inputs, config) {
  console.log('📥 Input Node: Processing input data');
  console.log('📥 Config keys:', Object.keys(config));
  console.log('📥 Config.inputType:', config.inputType);
  console.log('📥 Config.uploadedFile exists:', !!config.uploadedFile);

  // Check if file was uploaded
  if (config.inputType === 'file' && config.uploadedFile) {
    const contentLength = config.uploadedFile.content ? config.uploadedFile.content.length : 0;
    console.log(`📄 File uploaded: ${config.uploadedFile.name} (${config.uploadedFile.size} bytes)`);
    console.log(`📄 Base64 content length: ${contentLength} characters`);

    // Return file data for next node
    const result = {
      type: 'input',
      data: {
        message: 'File uploaded successfully',
        filename: config.uploadedFile.name,
        size: config.uploadedFile.size,
        fileType: config.uploadedFile.type,
        content: config.uploadedFile.content, // Base64 content
        contentBase64: config.uploadedFile.content, // For Excel Transform compatibility
        dataFormat: config.dataFormat,
        timestamp: new Date().toISOString()
      }
    };

    console.log('✅ Input Node returning file data with keys:', Object.keys(result.data));
    return result;
  }

  // Simulate input processing for other types
  await delay(500);

  console.log('📥 Input Node returning generic data (no file)');
  return {
    type: 'input',
    data: {
      message: 'Input data received',
      config: config,
      timestamp: new Date().toISOString()
    }
  };
}

/**
 * Process Node: Generic data processing
 */
async function executeProcessNode(inputs, config) {
  console.log('⚙️ Process Node: Transforming data');

  await delay(1000);

  const inputData = Object.values(inputs)[0];

  return {
    type: 'process',
    data: {
      message: 'Data processed successfully',
      processedInput: inputData,
      config: config,
      timestamp: new Date().toISOString()
    }
  };
}

/**
 * LLM Node: AI processing with Python code generation
 */
async function executeLLMNode(inputs, config) {
  console.log('🤖 LLM Node: Generating Python code for Excel transformation');

  const llmUrl = config.llmUrl || 'http://localhost:8000/v1/chat/completions';
  const model = config.model || 'mistral:7b-instruct-v0.3-q4_K_M';
  const apiKey = config.llmApiKey || '';
  const temperature = config.temperature !== undefined ? config.temperature : 0.1;

  // System prompt for Python code generation
  const systemPrompt = config.prompt || `You are a Python code generator for Excel file transformations using pandas.

CRITICAL RULES:
1. Generate ONLY executable Python code, NO explanations, NO comments
2. The dataframe 'df' is already loaded from the Excel file
3. Do EXACTLY what the user asks - nothing more, nothing less
4. Do NOT add operations the user didn't request
5. Do NOT assume column names exist unless the user specifies them
6. Do NOT include: import statements, pd.read_excel(), or df.to_excel()
7. Do NOT use: os, subprocess, sys, eval, exec, open, file, socket, urllib, requests
8. Return ONLY the pandas code that modifies 'df'

Examples:
User: "Set column A to 'Test' for first 10 rows"
Response: df.iloc[0:10, 0] = 'Test'

User: "Set first column to 'Hello' for all rows"
Response: df.iloc[:, 0] = 'Hello'

User: "Put value 'Test' in cells from A1 to C10"
Response: df.iloc[0:10, 0:3] = 'Test'

User: "Add column 'Total' that sums columns B and C"
Response: df['Total'] = df['B'] + df['C']

REMEMBER: Do ONLY what the user asks. Do not add extra operations.`;

  // User's transformation request
  const userPrompt = config.userPrompt || 'Generate Python code to transform the Excel file';

  console.log(`🌐 Calling LLM at ${llmUrl}`);
  console.log(`📝 Model: ${model}`);
  console.log(`💬 User prompt: ${userPrompt}`);

  try {
    const headers = {
      'Content-Type': 'application/json'
    };

    // Add auth header if API key provided
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await fetch(llmUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: temperature,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`LLM API error (${response.status}): ${errorText}`);
    }

    const result = await response.json();

    // Extract Python code from response
    let pythonCode = '';
    if (result.choices && result.choices[0] && result.choices[0].message) {
      pythonCode = result.choices[0].message.content;
    } else {
      throw new Error('Invalid LLM response format');
    }

    console.log('✅ LLM generated Python code:');
    console.log(pythonCode);

    return {
      type: 'llm',
      data: {
        message: 'Python code generated successfully',
        pythonCode: pythonCode,
        rawResponse: pythonCode,
        model: model,
        userPrompt: userPrompt,
        timestamp: new Date().toISOString()
      }
    };

  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error(`Cannot connect to LLM at ${llmUrl}. Ensure it is running.`);
    }
    throw new Error(`LLM Node execution failed: ${error.message}`);
  }
}

/**
 * Aggregator Node: Combine data from multiple sources
 */
async function executeAggregatorNode(inputs, config) {
  console.log('🔀 Aggregator Node: Combining data');

  await delay(800);

  return {
    type: 'aggregator',
    data: {
      message: 'Data aggregated successfully',
      inputs: inputs,
      aggregationType: config.aggregationType || 'merge',
      timestamp: new Date().toISOString(),
      count: Object.keys(inputs).length
    }
  };
}

/**
 * Output Node: Save or export results
 */
async function executeOutputNode(inputs, config) {
  console.log('📤 Output Node: Exporting results');

  await delay(1000);

  const inputData = Object.values(inputs)[0];

  return {
    type: 'output',
    data: {
      message: 'Output saved successfully',
      outputType: config.outputType || 'json',
      outputPath: config.outputPath || '/tmp/output',
      savedData: inputData,
      timestamp: new Date().toISOString()
    }
  };
}

/**
 * Batch Node: Batch processing coordinator
 * Note: This node doesn't execute during normal flow
 * It's handled specially by BatchExecutionEngine
 */
async function executeBatchNode(inputs, config) {
  console.log('🔄 Batch Node: Batch processing node detected');

  // During normal workflow execution, batch node just passes through
  // The actual batch processing is handled by BatchExecutionEngine

  return {
    type: 'batch',
    data: {
      message: 'Batch processing node - handled by BatchExecutionEngine',
      config: config,
      timestamp: new Date().toISOString()
    }
  };
}

/**
 * Excel Transform Node: AI-powered Excel transformation
 */
async function executeExcelTransformNode(inputs, config, context) {
  console.log('📊 Excel Transform Node: Starting AI-powered transformation');

  try {
    // Extract context information
    const nodeId = context.nodeId || 'unknown';
    const workflowId = context.workflowId || null;
    const executionId = context.executionId || null;

    // Call Excel Transform Service
    const result = await excelTransformService.transformExcel(
      inputs,
      config,
      nodeId,
      workflowId,
      executionId
    );

    return result;

  } catch (error) {
    console.error('❌ Excel Transform Node Error:', error);
    throw new Error(`Excel transformation failed: ${error.message}`);
  }
}

/**
 * Utility: Delay function for simulating async operations
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
