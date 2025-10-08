/**
 * Excel Transform Service (Python-based)
 * Execute LLM-generated Python code to transform Excel files
 */

import xlsx from 'xlsx';
import fs from 'fs';
import path from 'path';
import { getDatabase } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { executePythonCode, createTempWorkspace, cleanupTempWorkspace } from './pythonExecutor.js';
import { validatePythonCode, extractPythonCode } from './pythonValidator.js';

class ExcelTransformService {
  /**
   * Main transformation entry point
   */
  async transformExcel(inputs, config, nodeId, workflowId, executionId) {
    console.log('📊 Excel Transform: Starting Python-based transformation');

    const startTime = Date.now();
    let tempDir = null;

    let pythonCode = null;

    try {
      // 1. Get all node outputs from execution (including indirect parents)
      const allNodeOutputs = await this.getAllNodeOutputs(executionId, inputs);

      // 2. Extract Python code from LLM Node
      pythonCode = this.extractPythonCodeFromInput(allNodeOutputs);
      console.log('🐍 Python code received:', pythonCode.substring(0, 200) + '...');

      // 3. Extract Excel file from Input Node
      const excelBuffer = this.extractExcelFromInput(allNodeOutputs);
      console.log('📄 Excel file received:', excelBuffer.length, 'bytes');

      // 3. Extract clean Python code (remove markdown if present)
      const cleanCode = extractPythonCode(pythonCode);

      // 4. Validate Python code for security
      const validation = validatePythonCode(cleanCode);
      if (!validation.valid) {
        throw new Error(`Python code validation failed: ${validation.issues.join(', ')}`);
      }

      // 5. Create temporary workspace
      tempDir = createTempWorkspace();
      const inputPath = path.join(tempDir, 'input.xlsx');
      const outputPath = path.join(tempDir, 'output.xlsx');

      // 6. Save input Excel file
      fs.writeFileSync(inputPath, excelBuffer);
      console.log('💾 Saved input Excel to:', inputPath);

      // 7. Execute Python code
      const timeout = config.pythonTimeout || 30000;
      const { stdout, stderr } = await executePythonCode(
        cleanCode,
        inputPath,
        outputPath,
        timeout
      );

      console.log('✅ Python execution completed successfully');
      if (stdout) {
        console.log('📋 Python output:', stdout);
      }

      // 8. Read transformed Excel file
      if (!fs.existsSync(outputPath)) {
        throw new Error('Python script did not create output file');
      }

      const outputBuffer = fs.readFileSync(outputPath);
      console.log('📤 Read output Excel:', outputBuffer.length, 'bytes');

      // 9. Get output statistics
      const outputStats = this.getExcelStats(outputBuffer);

      const executionTime = Date.now() - startTime;

      // 10. Save execution history if enabled
      if (config.savePromptHistory !== false) {
        await this.saveExecutionHistory({
          nodeId,
          workflowId,
          executionId,
          pythonCode: cleanCode,
          inputSize: excelBuffer.length,
          outputSize: outputBuffer.length,
          inputStats: this.getExcelStats(excelBuffer),
          outputStats,
          executionTime,
          success: true,
          stdout,
          stderr
        });
      }

      // 11. Cleanup temp files
      cleanupTempWorkspace(tempDir);

      // 12. Return transformed Excel
      return {
        type: 'excel-transform',
        data: {
          message: 'Excel transformed successfully using Python',
          transformedFile: outputBuffer.toString('base64'),
          filename: `transformed_${Date.now()}.${config.outputFormat || 'xlsx'}`,
          rowCount: outputStats.rowCount,
          columnCount: outputStats.columnCount,
          pythonCode: cleanCode,
          executionTime,
          timestamp: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('❌ Excel Transform Error:', error);

      // Cleanup on error
      if (tempDir) {
        cleanupTempWorkspace(tempDir);
      }

      // Save failed attempt
      if (config.savePromptHistory !== false) {
        await this.saveExecutionHistory({
          nodeId,
          workflowId,
          executionId,
          pythonCode: pythonCode || 'N/A',
          success: false,
          error: error.message,
          executionTime: Date.now() - startTime
        });
      }

      throw error;
    }
  }

  /**
   * Get all node outputs from execution (including indirect parents)
   */
  async getAllNodeOutputs(executionId, directInputs) {
    // If no executionId, just return direct inputs
    if (!executionId) {
      return directInputs;
    }

    try {
      const db = getDatabase();
      const execution = await db.collection('executions')
        .findOne({ _id: new ObjectId(executionId) });

      if (!execution || !execution.nodeStates) {
        console.log('⚠️ No execution states found, using direct inputs only');
        return directInputs;
      }

      // Collect all node outputs
      const allOutputs = {};
      for (const [nodeId, nodeState] of Object.entries(execution.nodeStates)) {
        if (nodeState.output) {
          allOutputs[nodeId] = nodeState.output;
        }
      }

      console.log(`📊 Found ${Object.keys(allOutputs).length} node outputs in execution history`);
      return allOutputs;

    } catch (error) {
      console.error('⚠️ Failed to get execution history:', error);
      return directInputs;
    }
  }

  /**
   * Extract Python code from LLM Node output
   */
  extractPythonCodeFromInput(inputs) {
    console.log('🔍 Extracting Python code from inputs...');
    console.log('📊 Input keys:', Object.keys(inputs));

    // Find LLM node output
    for (const [nodeId, inputData] of Object.entries(inputs)) {
      console.log(`📊 Checking input from ${nodeId}:`, inputData.type);

      if (inputData.type === 'llm') {
        if (inputData.data && inputData.data.pythonCode) {
          console.log('✅ Found Python code from LLM node');
          return inputData.data.pythonCode;
        }
        if (inputData.data && inputData.data.rawResponse) {
          console.log('✅ Found raw response from LLM node');
          return inputData.data.rawResponse;
        }
      }
    }

    throw new Error('No Python code found in inputs. Make sure LLM node is connected and generated Python code.');
  }

  /**
   * Extract Excel buffer from Input Node
   */
  extractExcelFromInput(inputs) {
    console.log('🔍 Extracting Excel from inputs...');

    // Find Input node output
    for (const [nodeId, inputData] of Object.entries(inputs)) {
      if (inputData.type === 'input') {
        console.log('📂 Found Input node data');

        if (inputData.data) {
          // From Input node file upload
          if (inputData.data.content) {
            console.log('✅ Found content property (base64)');
            return Buffer.from(inputData.data.content, 'base64');
          }

          if (inputData.data.contentBase64) {
            console.log('✅ Found contentBase64 property');
            return Buffer.from(inputData.data.contentBase64, 'base64');
          }
        }
      }

      // From another Excel Transform node
      if (inputData.type === 'excel-transform') {
        if (inputData.data && inputData.data.transformedFile) {
          console.log('✅ Found transformedFile from previous Excel Transform');
          return Buffer.from(inputData.data.transformedFile, 'base64');
        }
      }
    }

    throw new Error('No Excel file found in inputs. Make sure Input node with file upload is connected.');
  }

  /**
   * Get Excel file statistics
   */
  getExcelStats(excelBuffer) {
    try {
      const workbook = xlsx.read(excelBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(worksheet);

      return {
        rowCount: data.length,
        columnCount: data.length > 0 ? Object.keys(data[0]).length : 0,
        sheetName
      };
    } catch (error) {
      console.error('⚠️ Failed to get Excel stats:', error.message);
      return {
        rowCount: 0,
        columnCount: 0,
        sheetName: 'Unknown'
      };
    }
  }

  /**
   * Save execution history to MongoDB
   */
  async saveExecutionHistory(historyData) {
    try {
      const db = getDatabase();

      const document = {
        nodeId: historyData.nodeId,
        workflowId: historyData.workflowId ? new ObjectId(historyData.workflowId) : null,
        executionId: historyData.executionId ? new ObjectId(historyData.executionId) : null,
        pythonCode: historyData.pythonCode,
        inputSize: historyData.inputSize || 0,
        outputSize: historyData.outputSize || 0,
        inputStats: historyData.inputStats || {},
        outputStats: historyData.outputStats || {},
        executionTime: historyData.executionTime || 0,
        success: historyData.success,
        error: historyData.error || null,
        stdout: historyData.stdout || null,
        stderr: historyData.stderr || null,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await db.collection('excel_transform_history').insertOne(document);

      console.log('💾 Execution history saved to MongoDB');

    } catch (error) {
      console.error('❌ Failed to save execution history:', error);
      // Don't fail the transformation if history save fails
    }
  }
}

export default new ExcelTransformService();
