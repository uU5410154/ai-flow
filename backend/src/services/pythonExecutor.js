/**
 * Python Executor Service
 * Safely execute Python code for Excel transformations
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const execPromise = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Execute Python code for Excel transformation
 * @param {string} userCode - User's Python transformation code
 * @param {string} inputPath - Path to input Excel file
 * @param {string} outputPath - Path to output Excel file
 * @param {number} timeout - Execution timeout in milliseconds (default: 30000)
 * @returns {Promise<{stdout: string, stderr: string}>}
 */
export async function executePythonCode(userCode, inputPath, outputPath, timeout = 30000) {
  console.log('🐍 Python Executor: Starting execution');
  console.log('📥 Input file:', inputPath);
  console.log('📤 Output file:', outputPath);

  // Indent user code to fit inside try block (4 spaces)
  const indentedUserCode = userCode
    .split('\n')
    .map(line => '    ' + line)
    .join('\n');

  // Create complete Python script
  const fullScript = `
import pandas as pd
import sys
import warnings
warnings.filterwarnings('ignore')

try:
    # Read input Excel file
    print("Reading input Excel file...")
    df = pd.read_excel('${inputPath.replace(/'/g, "\\'")}')
    print(f"Input: {len(df)} rows, {len(df.columns)} columns")

    # Execute user's transformation code
    print("Executing transformation...")
${indentedUserCode}

    # Write output Excel file
    print("Writing output Excel file...")
    df.to_excel('${outputPath.replace(/'/g, "\\'")}', index=False, engine='openpyxl')
    print(f"Output: {len(df)} rows, {len(df.columns)} columns")
    print("✅ Transformation completed successfully")

except Exception as e:
    print(f"❌ Error: {str(e)}", file=sys.stderr)
    sys.exit(1)
`;

  // Create temp script file
  const tempDir = path.dirname(inputPath);
  const scriptPath = path.join(tempDir, 'transform_script.py');

  try {
    // Write script to file
    fs.writeFileSync(scriptPath, fullScript, 'utf8');
    console.log('📝 Python script created:', scriptPath);

    // Execute Python script with timeout
    console.log(`⚡ Executing Python (timeout: ${timeout}ms)...`);

    const { stdout, stderr } = await execPromise(
      `python3 "${scriptPath}"`,
      {
        timeout,
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      }
    );

    console.log('📋 Python stdout:', stdout);

    if (stderr) {
      console.warn('⚠️ Python stderr:', stderr);
    }

    // Check if output file was created
    if (!fs.existsSync(outputPath)) {
      throw new Error('Output file was not created by Python script');
    }

    const outputStats = fs.statSync(outputPath);
    console.log(`✅ Output file created: ${outputStats.size} bytes`);

    // Clean up script file
    fs.unlinkSync(scriptPath);
    console.log('🧹 Cleaned up script file');

    return { stdout, stderr: stderr || '' };

  } catch (error) {
    // Clean up script file on error
    if (fs.existsSync(scriptPath)) {
      fs.unlinkSync(scriptPath);
    }

    // Handle different error types
    if (error.killed && error.signal === 'SIGTERM') {
      throw new Error(`Python execution timeout after ${timeout}ms. Code may be too complex or infinite loop.`);
    }

    if (error.code === 'ENOENT') {
      throw new Error('Python3 not found. Please ensure Python 3 is installed and in PATH.');
    }

    if (error.stderr) {
      throw new Error(`Python execution failed: ${error.stderr}`);
    }

    throw new Error(`Python execution failed: ${error.message}`);
  }
}

/**
 * Check if Python and required packages are installed
 * @returns {Promise<{python: boolean, pandas: boolean, openpyxl: boolean}>}
 */
export async function checkPythonEnvironment() {
  const results = {
    python: false,
    pandas: false,
    openpyxl: false
  };

  try {
    // Check Python
    const { stdout: pythonVersion } = await execPromise('python3 --version');
    results.python = true;
    console.log('✅ Python:', pythonVersion.trim());

    // Check pandas
    try {
      await execPromise('python3 -c "import pandas; print(pandas.__version__)"');
      results.pandas = true;
      console.log('✅ pandas installed');
    } catch (e) {
      console.warn('❌ pandas not installed');
    }

    // Check openpyxl
    try {
      await execPromise('python3 -c "import openpyxl; print(openpyxl.__version__)"');
      results.openpyxl = true;
      console.log('✅ openpyxl installed');
    } catch (e) {
      console.warn('❌ openpyxl not installed');
    }

  } catch (error) {
    console.error('❌ Python not found');
  }

  return results;
}

/**
 * Create a temporary workspace for Python execution
 * @returns {string} Path to temp directory
 */
export function createTempWorkspace() {
  const tempDir = path.join('/tmp', `excel_transform_${Date.now()}_${Math.random().toString(36).slice(2)}`);

  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  console.log('📁 Created temp workspace:', tempDir);
  return tempDir;
}

/**
 * Clean up temporary workspace
 * @param {string} tempDir - Path to temp directory
 */
export function cleanupTempWorkspace(tempDir) {
  try {
    if (fs.existsSync(tempDir)) {
      // Remove all files in directory
      const files = fs.readdirSync(tempDir);
      for (const file of files) {
        fs.unlinkSync(path.join(tempDir, file));
      }
      // Remove directory
      fs.rmdirSync(tempDir);
      console.log('🧹 Cleaned up temp workspace:', tempDir);
    }
  } catch (error) {
    console.error('⚠️ Failed to cleanup temp workspace:', error.message);
  }
}

export default {
  executePythonCode,
  checkPythonEnvironment,
  createTempWorkspace,
  cleanupTempWorkspace
};
