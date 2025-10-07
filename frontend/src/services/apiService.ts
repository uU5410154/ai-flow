/**
 * API Service
 * Handles all backend communication
 */

import { Workflow, ExecutionState } from '../types/workflow.types';

const API_BASE_URL = 'http://localhost:3004/api';

class ApiService {
  // ========== Workflow APIs ==========

  async saveWorkflow(workflow: Workflow): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow)
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async getWorkflows(): Promise<{ success: boolean; workflows?: Workflow[]; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows`);
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async getWorkflow(id: string): Promise<{ success: boolean; workflow?: Workflow; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows/${id}`);
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async updateWorkflow(id: string, workflow: Partial<Workflow>): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow)
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async deleteWorkflow(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/workflows/${id}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  // ========== Execution APIs ==========

  async executeWorkflow(workflowId: string): Promise<{ success: boolean; executionId?: string; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/execute/${workflowId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async getExecutionStatus(executionId: string): Promise<{ success: boolean; execution?: ExecutionState; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/execute/${executionId}/status`);
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async getExecutionHistory(workflowId: string): Promise<{ success: boolean; executions?: ExecutionState[]; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/execute/history/${workflowId}`);
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async pauseExecution(executionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/execute/${executionId}/pause`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async resumeExecution(executionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/execute/${executionId}/resume`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async stopExecution(executionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/execute/${executionId}/stop`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  // ========== Node Execution APIs ==========

  async executeNode(nodeId: string, nodeType: string, input: any, config: any): Promise<{ success: boolean; output?: any; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/nodes/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId, nodeType, input, config })
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  // ========== Batch Processing APIs ==========

  async executeBatch(workflowId: string, batchNodeId: string, config: any): Promise<{ success: boolean; batchId?: string; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/execute/${workflowId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchNodeId, config })
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async getBatchStatus(batchId: string): Promise<{ success: boolean; batch?: any; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/status/${batchId}`);
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async pauseBatch(batchId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/pause/${batchId}`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async resumeBatch(batchId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/resume/${batchId}`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async stopBatch(batchId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/stop/${batchId}`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async getBatchFiles(batchId: string): Promise<{ success: boolean; files?: any[]; progress?: any; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/files/${batchId}`);
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  async deleteBatch(batchId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/batch/${batchId}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}

export default new ApiService();
