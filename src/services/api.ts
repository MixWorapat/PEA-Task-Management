import { User, Job, ApiResponse, JobDetail } from '../types';
import { API_URL } from '../constants';

const request = async <T = any>(action: string, params: any = {}): Promise<ApiResponse<T>> => {
  const url = API_URL.trim();
  
  if (!url || url === '') {
    return {
      status: 'error',
      message: 'API URL is not configured. Please check constants.ts',
    };
  }

  try {
    // We use a simple fetch without complex headers to avoid CORS preflight issues with GAS
    const response = await fetch(url, {
      method: 'POST',
      // Note: We don't set Content-Type to application/json to avoid preflight
      // GAS doPost(e) will still receive the string in e.postData.contents
      body: JSON.stringify({ action, ...params }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error(`API Error (${action}):`, error);
    
    // Provide a more helpful message for 'Failed to fetch'
    let msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'Failed to fetch') {
      msg = 'ไม่สามารถเชื่อมต่อกับ Server ได้ (Failed to fetch). กรุณาตรวจสอบว่าได้ Deploy Google Apps Script เป็น Web App และตั้งค่า Access เป็น "Anyone" แล้ว';
    }
    
    return {
      status: 'error',
      message: msg,
    };
  }
};

export const api = {
  login: async (username: string, pass: string): Promise<ApiResponse> => {
    return request('login', { username, pass });
  },

  getAllJobs: async (): Promise<ApiResponse<Job[]>> => {
    return request('getAllJobs');
  },

  getAllUsers: async (): Promise<ApiResponse<User[]>> => {
    return request('getAllUsers');
  },

  getFullSyncData: async (): Promise<ApiResponse<{ jobs: Job[], operations: any[], parts: any[] }>> => {
    return request('getFullSyncData');
  },

  getJobDetail: async (jobId: string): Promise<ApiResponse<JobDetail>> => {
    return request('getJobDetail', { jobId });
  },

  updateJobStatus: async (jobId: string, status: string): Promise<ApiResponse> => {
    return request('updateJobStatus', { jobId, status });
  },

  updateJobDetails: async (jobId: string, data: Partial<Job>): Promise<ApiResponse> => {
    return request('updateJobDetails', { jobId, data });
  },

  saveOperation: async (jobId: string, data: any): Promise<ApiResponse> => {
    return request('saveOperation', { jobId, data });
  },

  deleteOperation: async (opId: string): Promise<ApiResponse> => {
    return request('deleteOperation', { opId });
  },

  updateUser: async (userId: string, data: Partial<User>): Promise<ApiResponse> => {
    return request('updateUser', { userId, data });
  },

  createJob: async (data: any): Promise<ApiResponse> => {
    return request('createJob', { data });
  },

  savePart: async (jobId: string, data: any): Promise<ApiResponse> => {
    return request('savePart', { jobId, data });
  },

  deletePart: async (partId: string): Promise<ApiResponse> => {
    return request('deletePart', { partId });
  },

  uploadFile: async (fileData: string, fileName: string, mimeType: string): Promise<ApiResponse<{ url: string }>> => {
    return request('uploadFile', { fileData, fileName, mimeType });
  }
};

