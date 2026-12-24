import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  withCredentials: true, // IMPORTANT for cookies/JWT
});

let onSessionEnd = () => {};
// Runs when the server says that nobody is signed in any more.
export const setSessionEndHandler = (handler) => { onSessionEnd = handler; };

// Use the server's message as error.message, and keep error.response for callers that need it
api.interceptors.response.use(
  res => res,
  err => {
    err.message = err.response?.data?.message || err.message || 'Server Error';
    if (err.response?.status === 401 && err.config?.url !== '/users/login') onSessionEnd();
    return Promise.reject(err);
  }
);

export default api;
