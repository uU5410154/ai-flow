/**
 * Excel Transform Service
 * AI-powered Excel transformation using local LLM
 */

import xlsx from 'xlsx';
import fetch from 'node-fetch';
import { getDatabase } from '../config/database.js';
import { ObjectId } from 'mongodb';

const DEFAULT_SYSTEM_PROMPT = `You are an Excel data transformation assistant. Your task is to analyze Excel data and provide precise transformation instructions in JSON format.

Input: You will receive Excel data as JSON (rows and columns) and a user's transformation request.

Output: Respond ONLY with a valid JSON object containing transformation instructions. Do not include explanations or markdown code blocks.

Output Format:
{
  "action": "transform",
  "operations": [
    {
      "type": "add_column" | "remove_column" | "rename_column" | "filter_rows" | "calculate" | "sort" | "group_by",
      "params": { /* operation-specific parameters */ }
    }
  ]
}

Supported operation types:
- add_column: Add a new calculated column
- remove_column: Remove specified columns
- rename_column: Rename a column
- filter_rows: Filter rows based on conditions
- calculate: Perform calculations (sum, average, etc.)
- sort: Sort by column
- group_by: Group and aggregate data

Respond ONLY with the JSON object, no additional text.`;

class ExcelTransformService {
  /**
   * Main transformation entry point
   */
  async transformExcel(inputs, config, nodeId, workflowId, executionId) {
    console.log('📊 Excel Transform: Starting transformation');

    const startTime = Date.now();

    try {
      // 1. Extract Excel file from input
      const excelBuffer = this.extractExcelFromInput(inputs);

      // 2. Parse Excel to JSON
      const excelData = await this.parseExcelToJson(excelBuffer);
      console.log(`📄 Parsed Excel: ${excelData.rowCount} rows, ${excelData.columnCount} columns`);

      // 3. Call local LLM for transformation plan
      const llmResponse = await this.callLocalLLM(
        config.transformPrompt,
        excelData,
        config
      );
      console.log('🤖 LLM Response received');

      // 4. Parse transformation plan
      const transformationPlan = this.parseTransformationPlan(llmResponse);
      console.log(`🔧 Transformation plan: ${transformationPlan.operations.length} operations`);

      // 5. Execute transformations
      const transformedData = await this.executeTransformations(
        transformationPlan,
        excelData.data
      );
      console.log(`✅ Transformation complete: ${transformedData.length} rows`);

      // 6. Generate output Excel file
      const outputBuffer = await this.generateExcelFile(
        transformedData,
        config.outputFormat || 'xlsx',
        excelData.sheetName
      );

      const executionTime = Date.now() - startTime;

      // 7. Save prompt history if enabled
      if (config.savePromptHistory !== false) {
        await this.savePromptHistory({
          nodeId,
          workflowId,
          executionId,
          prompt: {
            userPrompt: config.transformPrompt,
            systemPrompt: config.systemPrompt || DEFAULT_SYSTEM_PROMPT,
            excelSample: excelData.sample,
            timestamp: new Date()
          },
          llmResponse: {
            rawResponse: llmResponse,
            parsedPlan: transformationPlan,
            model: config.llmModel,
            temperature: config.temperature || 0.1
          },
          execution: {
            success: true,
            inputRowCount: excelData.rowCount,
            outputRowCount: transformedData.length,
            executionTime,
            transformationsApplied: transformationPlan.operations.map(op => op.type)
          }
        });
      }

      // 8. Return transformed Excel
      return {
        type: 'excel-transform',
        data: {
          message: 'Excel transformed successfully',
          transformedFile: outputBuffer.toString('base64'),
          filename: `transformed_${Date.now()}.${config.outputFormat || 'xlsx'}`,
          rowCount: transformedData.length,
          columnCount: transformedData.length > 0 ? Object.keys(transformedData[0]).length : 0,
          transformationApplied: transformationPlan,
          executionTime,
          timestamp: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('❌ Excel Transform Error:', error);

      // Save failed attempt
      if (config.savePromptHistory !== false) {
        await this.savePromptHistory({
          nodeId,
          workflowId,
          executionId,
          prompt: {
            userPrompt: config.transformPrompt,
            systemPrompt: config.systemPrompt || DEFAULT_SYSTEM_PROMPT,
            timestamp: new Date()
          },
          execution: {
            success: false,
            error: error.message,
            executionTime: Date.now() - startTime
          }
        });
      }

      throw error;
    }
  }

  /**
   * Extract Excel buffer from input data
   */
  extractExcelFromInput(inputs) {
    console.log('🔍 Extracting Excel from inputs...');
    console.log('📊 Input keys:', Object.keys(inputs));

    // Get first input
    const inputData = Object.values(inputs)[0];

    if (!inputData) {
      throw new Error('No input data provided. Make sure Input node is connected.');
    }

    console.log('📊 Input data type:', typeof inputData);
    console.log('📊 Input data structure:', JSON.stringify(inputData, null, 2).substring(0, 500));

    // Try different input formats
    if (inputData.data) {
      console.log('📂 Found data property');

      // From Input node file upload - content is base64
      if (inputData.data.content) {
        console.log('✅ Found content property (base64)');
        return Buffer.from(inputData.data.content, 'base64');
      }

      // Alternative: contentBase64
      if (inputData.data.contentBase64) {
        console.log('✅ Found contentBase64 property');
        return Buffer.from(inputData.data.contentBase64, 'base64');
      }

      // From batch processing
      if (inputData.data.excelFile) {
        console.log('✅ Found excelFile property');
        return Buffer.from(inputData.data.excelFile, 'base64');
      }

      // From another Excel Transform node
      if (inputData.data.transformedFile) {
        console.log('✅ Found transformedFile property');
        return Buffer.from(inputData.data.transformedFile, 'base64');
      }
    }

    // Try direct buffer
    if (Buffer.isBuffer(inputData)) {
      console.log('✅ Input is direct Buffer');
      return inputData;
    }

    // Debug: show what we received
    console.error('❌ Could not extract Excel file from input');
    console.error('Input data keys:', Object.keys(inputData));
    if (inputData.data) {
      console.error('Input data.data keys:', Object.keys(inputData.data));
    }

    throw new Error('Could not extract Excel file from input. Supported formats: content (base64), contentBase64, excelFile, transformedFile. Make sure Input node has inputType="file" and a file is uploaded.');
  }

  /**
   * Parse Excel file to JSON structure
   */
  async parseExcelToJson(excelBuffer) {
    try {
      const workbook = xlsx.read(excelBuffer, { type: 'buffer' });

      // Get first sheet
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // Convert to JSON
      const data = xlsx.utils.sheet_to_json(worksheet);

      if (data.length === 0) {
        throw new Error('Excel file is empty');
      }

      // Get column names
      const columns = Object.keys(data[0]);

      // Create sample (first 5 rows for LLM)
      const sample = data.slice(0, Math.min(5, data.length));

      return {
        sheetName,
        data,
        rowCount: data.length,
        columnCount: columns.length,
        columns,
        sample
      };

    } catch (error) {
      throw new Error(`Failed to parse Excel file: ${error.message}`);
    }
  }

  /**
   * Call local LLM API
   */
  async callLocalLLM(userPrompt, excelData, config) {
    const llmUrl = config.llmUrl || 'http://localhost:8000/v1/chat/completions';
    const model = config.llmModel || 'mistral:7b-instruct-v0.3-q4_K_M';
    const apiKey = config.llmApiKey || '';
    const temperature = config.temperature !== undefined ? config.temperature : 0.1;
    const systemPrompt = config.systemPrompt || DEFAULT_SYSTEM_PROMPT;

    // Build user message with Excel data
    const userMessage = this.buildUserMessage(userPrompt, excelData);

    console.log(`🌐 Calling LLM at ${llmUrl}`);
    console.log(`📝 Model: ${model}`);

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
            { role: 'user', content: userMessage }
          ],
          temperature: temperature,
          max_tokens: 2000
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`LLM API error (${response.status}): ${errorText}`);
      }

      const result = await response.json();

      // Extract message from response
      if (result.choices && result.choices[0] && result.choices[0].message) {
        return result.choices[0].message.content;
      }

      throw new Error('Invalid LLM response format');

    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        throw new Error(`Cannot connect to local LLM at ${llmUrl}. Ensure it is running.`);
      }
      throw error;
    }
  }

  /**
   * Build user message with Excel data structure
   */
  buildUserMessage(userPrompt, excelData) {
    return `Excel Data Structure:
{
  "sheet": "${excelData.sheetName}",
  "rows": ${excelData.rowCount},
  "columns": ${JSON.stringify(excelData.columns)},
  "sample_data": ${JSON.stringify(excelData.sample, null, 2)}
}

User Request: ${userPrompt}

Provide transformation instructions in JSON format only.`;
  }

  /**
   * Parse LLM response into transformation plan
   */
  parseTransformationPlan(llmResponse) {
    try {
      // Try direct JSON parse
      return JSON.parse(llmResponse);

    } catch (error) {
      // LLM might have wrapped JSON in markdown code blocks
      const jsonMatch = llmResponse.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }

      // Try to extract any JSON object
      const objectMatch = llmResponse.match(/\{[\s\S]*\}/);
      if (objectMatch) {
        return JSON.parse(objectMatch[0]);
      }

      throw new Error(`LLM response is not valid JSON. Response: ${llmResponse.substring(0, 200)}...`);
    }
  }

  /**
   * Execute transformation operations on data
   */
  async executeTransformations(plan, data) {
    let transformedData = [...data];

    for (const operation of plan.operations) {
      console.log(`  🔧 Executing: ${operation.type}`);

      switch (operation.type) {
        case 'add_column':
          transformedData = this.addColumn(transformedData, operation.params);
          break;

        case 'remove_column':
          transformedData = this.removeColumns(transformedData, operation.params);
          break;

        case 'rename_column':
          transformedData = this.renameColumn(transformedData, operation.params);
          break;

        case 'filter_rows':
          transformedData = this.filterRows(transformedData, operation.params);
          break;

        case 'sort':
          transformedData = this.sortData(transformedData, operation.params);
          break;

        case 'calculate':
          transformedData = this.calculateAggregate(transformedData, operation.params);
          break;

        case 'group_by':
          transformedData = this.groupBy(transformedData, operation.params);
          break;

        default:
          console.warn(`  ⚠️ Unknown operation type: ${operation.type}`);
      }
    }

    return transformedData;
  }

  /**
   * Add a calculated column
   */
  addColumn(data, params) {
    const { name, formula, sourceColumn, operation } = params;

    return data.map(row => {
      let value;

      if (formula) {
        // Simple formula evaluation (e.g., "Amount * 1.07")
        try {
          // Create a safe evaluation context with row data
          const context = { ...row };
          // Replace column names in formula with context values
          let evalFormula = formula;
          Object.keys(row).forEach(col => {
            evalFormula = evalFormula.replace(new RegExp(`\\b${col}\\b`, 'g'), `context["${col}"]`);
          });
          value = eval(evalFormula);
        } catch (e) {
          console.error(`Formula error: ${e.message}`);
          value = null;
        }
      } else if (sourceColumn && operation) {
        // Apply operation to source column
        const sourceValue = row[sourceColumn];
        switch (operation) {
          case 'multiply':
            value = sourceValue * (params.factor || 1);
            break;
          case 'add':
            value = sourceValue + (params.value || 0);
            break;
          default:
            value = sourceValue;
        }
      }

      return { ...row, [name]: value };
    });
  }

  /**
   * Remove columns
   */
  removeColumns(data, params) {
    const columnsToRemove = params.columns || [params.column];

    return data.map(row => {
      const newRow = { ...row };
      columnsToRemove.forEach(col => delete newRow[col]);
      return newRow;
    });
  }

  /**
   * Rename column
   */
  renameColumn(data, params) {
    const { from, to } = params;

    return data.map(row => {
      const newRow = {};
      Object.keys(row).forEach(key => {
        newRow[key === from ? to : key] = row[key];
      });
      return newRow;
    });
  }

  /**
   * Filter rows based on condition
   */
  filterRows(data, params) {
    const { column, operator, value, condition } = params;

    return data.filter(row => {
      if (condition) {
        // Direct condition string (e.g., "Status === 'Paid'")
        try {
          const context = { ...row };
          let evalCondition = condition;
          Object.keys(row).forEach(col => {
            evalCondition = evalCondition.replace(new RegExp(`\\b${col}\\b`, 'g'), `context["${col}"]`);
          });
          return eval(evalCondition);
        } catch (e) {
          console.error(`Filter condition error: ${e.message}`);
          return true;
        }
      }

      // Operator-based filtering
      const rowValue = row[column];

      switch (operator) {
        case 'equals':
        case '===':
          return rowValue == value;
        case 'not_equals':
        case '!==':
          return rowValue != value;
        case 'greater_than':
        case '>':
          return rowValue > value;
        case 'less_than':
        case '<':
          return rowValue < value;
        case 'contains':
          return String(rowValue).includes(value);
        default:
          return true;
      }
    });
  }

  /**
   * Sort data
   */
  sortData(data, params) {
    const { column, order } = params;
    const direction = order === 'desc' ? -1 : 1;

    return [...data].sort((a, b) => {
      const aVal = a[column];
      const bVal = b[column];

      if (aVal < bVal) return -1 * direction;
      if (aVal > bVal) return 1 * direction;
      return 0;
    });
  }

  /**
   * Calculate aggregate
   */
  calculateAggregate(data, params) {
    const { operation, column, groupBy } = params;

    if (!groupBy) {
      // Simple aggregate
      let result;
      const values = data.map(row => row[column]).filter(v => v !== null && v !== undefined);

      switch (operation) {
        case 'sum':
          result = values.reduce((sum, val) => sum + Number(val), 0);
          break;
        case 'average':
        case 'avg':
          result = values.reduce((sum, val) => sum + Number(val), 0) / values.length;
          break;
        case 'count':
          result = values.length;
          break;
        case 'min':
          result = Math.min(...values.map(Number));
          break;
        case 'max':
          result = Math.max(...values.map(Number));
          break;
        default:
          result = null;
      }

      return [{ [operation]: result }];
    }

    // Grouped aggregate (handled by groupBy operation)
    return data;
  }

  /**
   * Group by column and aggregate
   */
  groupBy(data, params) {
    const { column, aggregations } = params;

    const groups = {};

    // Group data
    data.forEach(row => {
      const key = row[column];
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(row);
    });

    // Apply aggregations
    return Object.keys(groups).map(key => {
      const group = groups[key];
      const result = { [column]: key };

      if (aggregations) {
        aggregations.forEach(agg => {
          const values = group.map(row => row[agg.column]).filter(v => v !== null);

          switch (agg.operation) {
            case 'sum':
              result[`${agg.column}_sum`] = values.reduce((sum, val) => sum + Number(val), 0);
              break;
            case 'average':
            case 'avg':
              result[`${agg.column}_avg`] = values.reduce((sum, val) => sum + Number(val), 0) / values.length;
              break;
            case 'count':
              result[`${agg.column}_count`] = values.length;
              break;
          }
        });
      } else {
        result.count = group.length;
      }

      return result;
    });
  }

  /**
   * Generate Excel file from JSON data
   */
  async generateExcelFile(data, format, sheetName = 'Sheet1') {
    try {
      // Create new workbook
      const workbook = xlsx.utils.book_new();

      // Convert JSON to worksheet
      const worksheet = xlsx.utils.json_to_sheet(data);

      // Add worksheet to workbook
      xlsx.utils.book_append_sheet(workbook, worksheet, sheetName);

      // Generate buffer
      const buffer = xlsx.write(workbook, {
        type: 'buffer',
        bookType: format === 'csv' ? 'csv' : 'xlsx'
      });

      return buffer;

    } catch (error) {
      throw new Error(`Failed to generate Excel file: ${error.message}`);
    }
  }

  /**
   * Save prompt history to MongoDB
   */
  async savePromptHistory(historyData) {
    try {
      const db = getDatabase();

      const document = {
        nodeId: historyData.nodeId,
        workflowId: historyData.workflowId ? new ObjectId(historyData.workflowId) : null,
        executionId: historyData.executionId ? new ObjectId(historyData.executionId) : null,
        prompt: historyData.prompt,
        llmResponse: historyData.llmResponse || {},
        execution: historyData.execution,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await db.collection('excel_transform_prompts').insertOne(document);

      console.log('💾 Prompt history saved to MongoDB');

    } catch (error) {
      console.error('❌ Failed to save prompt history:', error);
      // Don't fail the transformation if history save fails
    }
  }
}

export default new ExcelTransformService();
