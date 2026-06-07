import axios from 'axios';

// Get base URL from env, default to localhost:3001
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchLatestTelemetry = async () => {
  const response = await apiClient.get('/telemetry/latest');
  return response.data;
};

export const fetchTelemetryHistory = async (range = '1h') => {
  const response = await apiClient.get(`/telemetry/history?range=${range}`);
  return response.data;
};

export const fetchLogs = async (limit = 20) => {
  const response = await apiClient.get(`/logs?limit=${limit}`);
  return response.data;
};

export const sendControlCommand = async (mode, fan) => {
  const payload = {};
  if (mode) payload.mode = mode;
  if (fan) payload.fan = fan;
  
  const response = await apiClient.post('/control', payload);
  return response.data;
};
