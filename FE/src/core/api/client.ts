import axios from 'axios';
import Constants from 'expo-constants';

/**
 * Dynamically gets the development machine's IP address from the Expo manifest.
 * This allows the app to connect to a local backend server without manual IP configuration.
 */
const getDevHostIp = () => {
  // `Constants.expoConfig.hostUri` is the recommended way for modern Expo projects.
  // It includes the port number, so we need to split it.
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    return hostUri.split(':')[0];
  }

  // Fallback for older "classic" manifest environments.
  if (Constants.manifest?.debuggerHost) {
    return Constants.manifest.debuggerHost.split(':')[0];
  }

  // A final fallback that might work in some edge cases.
  if (Constants.manifest2?.extra?.expoClient?.hostUri) {
    return Constants.manifest2.extra.expoClient.hostUri.split(':')[0];
  }

  return null;
};

const explicitApiUrl = process.env.EXPO_PUBLIC_API_URL;
const devHostIp = getDevHostIp();

// Prefer explicit override, otherwise use original working logic (dev host IP -> localhost)
export const baseURL = explicitApiUrl
  ? explicitApiUrl
  : (devHostIp ? `http://${devHostIp}:3000/api` : 'http://localhost:3000/api');


/**
 * A pre-configured instance of axios for making API requests.
 * It automatically handles using your local IP for Android development.
 */
const apiClient = axios.create({
  baseURL,
  // Tăng timeout và thêm headers
  timeout: 20000, // Tăng timeout lên 20 giây
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  // Retry configuration
  validateStatus: function (status) {
    return status < 500; // Chấp nhận status code < 500
  }
});

// Add request interceptor for better error handling
apiClient.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Tạo error message tiếng Việt dựa trên loại lỗi
    let vietnameseError;

    if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      vietnameseError = new Error('Không thể kết nối tới server. Vui lòng kiểm tra kết nối mạng.');
      vietnameseError.name = 'NetworkError';
    } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      vietnameseError = new Error('Kết nối quá chậm! Server không phản hồi. Vui lòng thử lại sau.');
      vietnameseError.name = 'TimeoutError';
    } else if (error.response?.status === 404) {
      vietnameseError = new Error('Không tìm thấy dữ liệu yêu cầu.');
      vietnameseError.name = 'NotFoundError';
    } else if (error.response?.status >= 500) {
      vietnameseError = new Error('Lỗi server. Vui lòng thử lại sau.');
      vietnameseError.name = 'ServerError';
    } else {
      vietnameseError = error;
    }

    return Promise.reject(vietnameseError);
  }
);

export default apiClient;
