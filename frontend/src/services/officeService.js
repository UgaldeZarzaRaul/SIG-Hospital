import api from './api';

const officeService = {
  getAll: async (params = {}) => {
    const response = await api.get('/offices', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/offices/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/offices', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/offices/${id}`, data);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/offices/${id}`);
    return response.data;
  },
};

export default officeService;