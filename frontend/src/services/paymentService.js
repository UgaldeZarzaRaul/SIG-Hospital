import api from './api';

const paymentService = {
  getAll: async (params = {}) => {
    const response = await api.get('/payments', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/payments/${id}`);
    return response.data;
  },

  create: async (paymentData) => {
    const response = await api.post('/payments', paymentData);
    return response.data;
  },

  update: async (id, paymentData) => {
    const response = await api.put(`/payments/${id}`, paymentData);
    return response.data;
  },

  markAsPaid: async (id, reference = '') => {
    const response = await api.patch(`/payments/${id}/pay`, {
      reference
    });

    return response.data;
  },

  cancel: async (id) => {
    const response = await api.patch(`/payments/${id}/cancel`);
    return response.data;
  },

  getRevenue: async (params = {}) => {
    const response = await api.get('/payments/stats/revenue', {
      params
    });

    return response.data;
  }
};

export default paymentService;