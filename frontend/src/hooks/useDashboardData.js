import { useState, useEffect, useCallback } from 'react';
import { fetchLatestTelemetry, fetchTelemetryHistory, fetchLogs } from '../api/client';

export function useDashboardData() {
  const [isConnected, setIsConnected] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState('offline'); // online/offline
  const [telemetry, setTelemetry] = useState({
    temperature: 0,
    humidity: 0,
    air_quality_raw: 0,
    fan_status: false,
  });
  const [historyRange, setHistoryRange] = useState('1h');
  const [historyData, setHistoryData] = useState([]);
  const [logs, setLogs] = useState([]);
  const [mode, setMode] = useState('MANUAL');
  const [ws, setWs] = useState(null);

  // Initialize data from REST API
  const initData = useCallback(async () => {
    try {
      const [latestRes, historyRes, logsRes] = await Promise.all([
        fetchLatestTelemetry().catch(() => null),
        fetchTelemetryHistory(historyRange).catch(() => ({ data: [] })),
        fetchLogs(20).catch(() => ({ data: [] })),
      ]);

      if (latestRes && latestRes.data) {
        setTelemetry({
          temperature: latestRes.data.temperature || 0,
          humidity: latestRes.data.humidity || 0,
          air_quality_raw: latestRes.data.air_quality_raw || latestRes.data.airQualityRaw || 0,
          fan_status: latestRes.data.fan_status !== undefined ? latestRes.data.fan_status : !!latestRes.data.fanStatus,
        });
        // Set device status from REST API response on first load
        if (latestRes.data.deviceStatus) {
          setDeviceStatus(latestRes.data.deviceStatus);
        }
        if (latestRes.data.mode) {
          setMode(latestRes.data.mode);
        }
      }

      if (historyRes && historyRes.data) {
        setHistoryData(historyRes.data);
      }

      if (logsRes && logsRes.data) {
        setLogs(logsRes.data);
      }
    } catch (err) {
      console.error('Failed to initialize dashboard data:', err);
    }
  }, [historyRange]);


  useEffect(() => {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
    let socket = new WebSocket(wsUrl);

    const connectWs = () => {
      socket.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          switch (data.type) {
            case 'connected':
              // Initial connection confirmed
              break;
            case 'sensor_data':
              setTelemetry((prev) => ({
                ...prev,
                temperature: data.payload.temperature,
                humidity: data.payload.humidity,
                air_quality_raw: data.payload.airQualityRaw,
                fan_status: data.payload.fanStatus,
              }));
              if (data.payload.mode) setMode(data.payload.mode);
              break;
            case 'device_status':
              setDeviceStatus(data.payload.status);
              break;
            case 'activity_log':
              setLogs((prevLogs) => [data.payload, ...prevLogs].slice(0, 20));
              break;
            default:
              break;
          }
        } catch (err) {
          console.error('Error parsing WS message:', err);
        }
      };

      socket.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          socket = new WebSocket(wsUrl);
          connectWs();
        }, 3000);
      };

      socket.onerror = (err) => {
        console.error('WebSocket error:', err);
        socket.close();
      };
      
      setWs(socket);
    };

    connectWs();
    initData();

    return () => {
      if (socket) socket.close();
    };
  }, [initData]);

  // Update history when range changes
  useEffect(() => {
    fetchTelemetryHistory(historyRange).then(res => {
      if (res && res.data) setHistoryData(res.data);
    }).catch(console.error);
  }, [historyRange]);

  return {
    isConnected,
    deviceStatus,
    telemetry,
    historyData,
    historyRange,
    setHistoryRange,
    logs,
    mode,
    setMode,
  };
}
