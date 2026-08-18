import api from './api';

const specialtyService = {
  getAll: async (params = {}) => {
    const response = await api.get('/specialties', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/specialties/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/specialties', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/specialties/${id}`, data);
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/specialties/${id}`);
    return response.data;
  },
};

export default specialtyService;