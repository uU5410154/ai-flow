/**
 * Python Code Validator
 * Validate and sanitize Python code before execution
 */

/**
 * Validate Python code for security threats
 * @param {string} code - Python code to validate
 * @returns {object} - {valid: boolean, issues: string[]}
 */
export function validatePythonCode(code) {
  console.log('🔍 Validating Python code...');

  const issues = [];

  // Dangerous imports and modules
  const dangerousPatterns = [
    {
      pattern: /import\s+os(?:\s|$|;|,)/i,
      message: 'os module is not allowed (file system access)'
    },
    {
      pattern: /from\s+os\s+import/i,
      message: 'os module is not allowed (file system access)'
    },
    {
      pattern: /import\s+subprocess/i,
      message: 'subprocess module is not allowed (system command execution)'
    },
    {
      pattern: /from\s+subprocess\s+import/i,
      message: 'subprocess module is not allowed (system command execution)'
    },
    {
      pattern: /import\s+sys(?:\s|$|;|,)/i,
      message: 'sys module is not allowed (system access)'
    },
    {
      pattern: /from\s+sys\s+import/i,
      message: 'sys module is not allowed (system access)'
    },
    {
      pattern: /__import__\s*\(/,
      message: '__import__ is not allowed (dynamic imports)'
    },
    {
      pattern: /eval\s*\(/,
      message: 'eval() is not allowed (code injection risk)'
    },
    {
      pattern: /exec\s*\(/,
      message: 'exec() is not allowed (code injection risk)'
    },
    {
      pattern: /compile\s*\(/,
      message: 'compile() is not allowed (code injection risk)'
    },
    {
      pattern: /open\s*\(/,
      message: 'open() is not allowed (arbitrary file access). Use pd.read_excel() instead.'
    },
    {
      pattern: /file\s*\(/,
      message: 'file() is not allowed (arbitrary file access)'
    },
    {
      pattern: /input\s*\(/,
      message: 'input() is not allowed (cannot accept user input in non-interactive mode)'
    },
    {
      pattern: /raw_input\s*\(/,
      message: 'raw_input() is not allowed (cannot accept user input in non-interactive mode)'
    },
    {
      pattern: /\bimport\s+socket\b/i,
      message: 'socket module is not allowed (network access)'
    },
    {
      pattern: /\bimport\s+urllib/i,
      message: 'urllib is not allowed (network access)'
    },
    {
      pattern: /\bimport\s+requests/i,
      message: 'requests module is not allowed (network access)'
    },
    {
      pattern: /\bimport\s+http/i,
      message: 'http modules are not allowed (network access)'
    },
    {
      pattern: /globals\s*\(\s*\)/,
      message: 'globals() is not allowed (access to global scope)'
    },
    {
      pattern: /locals\s*\(\s*\)/,
      message: 'locals() is not allowed (access to local scope)'
    },
    {
      pattern: /vars\s*\(/,
      message: 'vars() is not allowed (access to object attributes)'
    },
    {
      pattern: /dir\s*\(/,
      message: 'dir() is potentially dangerous (object introspection)'
    },
    {
      pattern: /setattr\s*\(/,
      message: 'setattr() is not allowed (dynamic attribute modification)'
    },
    {
      pattern: /getattr\s*\(/,
      message: 'getattr() is not allowed (dynamic attribute access)'
    },
    {
      pattern: /delattr\s*\(/,
      message: 'delattr() is not allowed (dynamic attribute deletion)'
    }
  ];

  // Check each dangerous pattern
  for (const { pattern, message } of dangerousPatterns) {
    if (pattern.test(code)) {
      issues.push(message);
    }
  }

  // Check for shell command execution attempts
  const shellPatterns = [
    /os\.system/,
    /os\.popen/,
    /subprocess\./,
    /commands\./,
    /popen/i
  ];

  for (const pattern of shellPatterns) {
    if (pattern.test(code)) {
      issues.push('Shell command execution is not allowed');
      break;
    }
  }

  // Warning patterns (not blocking, but logged)
  const warningPatterns = [
    {
      pattern: /while\s+True\s*:/,
      message: 'Potential infinite loop detected (while True)'
    },
    {
      pattern: /for\s+\w+\s+in\s+range\s*\(\s*\d{6,}\s*\)/,
      message: 'Very large loop detected (may cause timeout)'
    }
  ];

  for (const { pattern, message } of warningPatterns) {
    if (pattern.test(code)) {
      console.warn(`⚠️ Warning: ${message}`);
    }
  }

  // Return validation result
  if (issues.length > 0) {
    console.error('❌ Python code validation failed:');
    issues.forEach(issue => console.error(`  - ${issue}`));

    return {
      valid: false,
      issues
    };
  }

  console.log('✅ Python code validation passed');
  return {
    valid: true,
    issues: []
  };
}

/**
 * Extract Python code from LLM response
 * Handles markdown code blocks and plain code
 * @param {string} llmResponse - Raw LLM response
 * @returns {string} - Extracted Python code
 */
export function extractPythonCode(llmResponse) {
  console.log('📄 Extracting Python code from LLM response...');

  // Try to extract from markdown code block (```python ... ```)
  const pythonBlockMatch = llmResponse.match(/```python\s*([\s\S]*?)\s*```/);
  if (pythonBlockMatch) {
    console.log('✅ Found Python code in markdown block');
    return pythonBlockMatch[1].trim();
  }

  // Try to extract from generic code block (``` ... ```)
  const codeBlockMatch = llmResponse.match(/```\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    console.log('✅ Found code in generic markdown block');
    return codeBlockMatch[1].trim();
  }

  // No code block found, return trimmed response
  console.log('✅ Using raw response as Python code');
  return llmResponse.trim();
}

/**
 * Sanitize code by removing comments and extra whitespace
 * @param {string} code - Python code
 * @returns {string} - Sanitized code
 */
export function sanitizeCode(code) {
  // Remove Python comments
  let sanitized = code.replace(/#.*$/gm, '');

  // Remove empty lines
  sanitized = sanitized.split('\n')
    .filter(line => line.trim().length > 0)
    .join('\n');

  return sanitized.trim();
}

export default {
  validatePythonCode,
  extractPythonCode,
  sanitizeCode
};
