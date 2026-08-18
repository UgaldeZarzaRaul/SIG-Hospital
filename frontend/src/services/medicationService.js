import api from './api';

const medicationService = {
  getAll: async (params = {}) => {
    const response = await api.get('/medications', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/medications/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/medications', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/medications/${id}`, data);
    return response.data;
  },
};

export default medicationService;