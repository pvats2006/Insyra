import axios from 'axios';

// Environment-based URLs
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';
const FALLBACK_API_URL = 'http://localhost:8001';
const FALLBACK_WS_URL = 'ws://localhost:8001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
});
const fallbackApi = axios.create({
  baseURL: `${FALLBACK_API_URL}/api`,
  timeout: 30000,
});
let activeApiUrl = API_URL;
let activeWsUrl = WS_URL;

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.detail) return error.response.data.detail;
  if (error?.message) return error.message;
  return fallback;
};

const isLocalhostUrl = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url);
const canUseLocalFallback = isLocalhostUrl(API_URL) && !import.meta.env.VITE_API_URL;

const withFallbackRequest = async (requestFn) => {
  const preferFallback = canUseLocalFallback && activeApiUrl === FALLBACK_API_URL;
  const primaryClient = preferFallback ? fallbackApi : api;
  const secondaryClient = preferFallback ? api : fallbackApi;
  const primaryApiUrl = preferFallback ? FALLBACK_API_URL : API_URL;
  const secondaryApiUrl = preferFallback ? API_URL : FALLBACK_API_URL;
  const primaryWsUrl = preferFallback ? FALLBACK_WS_URL : WS_URL;
  const secondaryWsUrl = preferFallback ? WS_URL : FALLBACK_WS_URL;

  try {
    const response = await requestFn(primaryClient);
    activeApiUrl = primaryApiUrl;
    activeWsUrl = primaryWsUrl;
    return response;
  } catch (primaryError) {
    // Retry only for network/connectivity failures; keep HTTP errors as-is.
    if (canUseLocalFallback && !primaryError?.response) {
      const response = await requestFn(secondaryClient);
      activeApiUrl = secondaryApiUrl;
      activeWsUrl = secondaryWsUrl;
      return response;
    }
    throw primaryError;
  }
};

const normalizeUploadResponse = (data = {}) => {
  if (data.file_info) return data;
  return {
    ...data,
    file_info: {
      file_name: data.file_name,
      file_path: data.file_path,
      columns: Array.isArray(data.columns)
        ? data.columns.map((name) =>
            typeof name === 'string' ? { name, type: 'unknown' } : name
          )
        : [],
      size_bytes:
        typeof data.file_size_mb === 'number'
          ? Math.round(data.file_size_mb * 1024 * 1024)
          : null,
    },
  };
};

export const uploadFile = async (file, onUploadProgress) => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const response = await withFallbackRequest((client) =>
      client.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress,
      })
    );
    return normalizeUploadResponse(response.data);
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Upload failed.'));
  }
};

export const startAnalysis = async (jobId, filePath, targetColumn, forceFull, cleaningOptions = null) => {
  try {
    const response = await withFallbackRequest((client) =>
      client.post('/analyze', {
        job_id: jobId,
        file_path: filePath,
        target_column: targetColumn,
        force_full: forceFull,
        cleaning_options: cleaningOptions,
      })
    );
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to start analysis.'));
  }
};

export const getJobStatus = async (jobId) => {
  try {
    const response = await withFallbackRequest((client) =>
      client.get(`/jobs/${jobId}`)
    );
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to fetch job status.'));
  }
};

export const downloadReport = async (jobId, format) => {
  try {
    const response = await withFallbackRequest((client) =>
      client.get(`/download/${jobId}/${format}`, {
        responseType: 'blob',
      })
    );
    const blob = new Blob([response.data]);
    return URL.createObjectURL(blob);
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to download report.'));
  }
};

const getFilenameFromContentDisposition = (contentDisposition) => {
  if (!contentDisposition) return null;
  // Examples:
  // attachment; filename="report_x.json"
  // attachment; filename*=UTF-8''report_x.json
  const utf8Match = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1].replace(/"/g, ''));
  const simpleMatch = contentDisposition.match(/filename\s*=\s*"?([^"]+)"?/i);
  return simpleMatch?.[1] || null;
};

export const downloadCleanedDataset = async (jobId) => {
  try {
    const response = await withFallbackRequest((client) =>
      client.get(`/cleaned-dataset/${jobId}`, {
        responseType: 'blob',
      })
    );
    const blob = new Blob([response.data]);
    const url = URL.createObjectURL(blob);
    const filename =
      getFilenameFromContentDisposition(response.headers?.['content-disposition']) ||
      `maida_cleaned_${jobId.slice(0, 8)}.csv`;
    return { url, filename };
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to download cleaned dataset.'));
  }
};

export const deleteJob = async (jobId) => {
  try {
    const response = await withFallbackRequest((client) =>
      client.delete(`/jobs/${jobId}`)
    );
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to delete job.'));
  }
};

  export const connectWebSocket = (
      jobId,
      onMessage,
      onError,
      onClose
  ) => {
      const WS_URL = import.meta.env.VITE_WS_URL
                     || 'ws://localhost:8000'
      const url = `${WS_URL}/ws/${jobId}`

      let ws = null
      let isClosed = false

      ws = new WebSocket(url)

      ws.onopen = () => {
          console.log(`[WS] Connected: ${url}`)
      }

      ws.onmessage = (event) => {
          try {
              const data = JSON.parse(event.data)
              onMessage(data)
          } catch (e) {
              console.error('[WS] Parse error:', e)
          }
      }

      ws.onerror = (error) => {
          console.error('[WS] Error:', error)
          if (onError) onError(error)
      }

      ws.onclose = (event) => {
          if (!isClosed) {
              console.log(`[WS] Closed code=${event.code}`)
              if (onClose) onClose(event)
          }
      }

      return {
          close: () => {
              isClosed = true
              if (ws && ws.readyState === WebSocket.OPEN) {
                  ws.close(1000, 'Client closed')
              }
          },
          getState: () => ws?.readyState,
      }
  }
