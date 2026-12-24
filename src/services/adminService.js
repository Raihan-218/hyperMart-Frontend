import api from './api';

export const getShopStats = (days) => api.get('/admin/stats', { params: { days } });
export const getAdminOrders = (params) => api.get('/admin/orders', { params });
export const cancelAdminOrder = (orderId, reason) => api.post(`/admin/orders/${orderId}/cancel`, { reason });
export const getUsers = (params) => api.get('/admin/users', { params });
export const updateUserRole = (userId, role) => api.patch(`/admin/users/${userId}/role`, { role });
