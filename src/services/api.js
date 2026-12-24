import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  withCredentials: true, // IMPORTANT for cookies/JWT
});

// Use the server's message as error.message, and keep error.response for callers that need it
api.interceptors.response.use(
  res => res,
  err => {
    err.message = err.response?.data?.message || err.message || 'Server Error';
    return Promise.reject(err);
  }
);

export default api;
