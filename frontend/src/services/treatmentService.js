import api from './api';

const treatmentService = {
  getAll: async (params = {}) => {
    const response = await api.get('/treatments', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/treatments/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/treatments', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/treatments/${id}`, data);
    return response.data;
  },

  finish: async (id) => {
    const response = await api.patch(`/treatments/${id}/finish`);
    return response.data;
  },

  suspend: async (id) => {
    const response = await api.patch(`/treatments/${id}/suspend`);
    return response.data;
  },
};

export default treatmentService;