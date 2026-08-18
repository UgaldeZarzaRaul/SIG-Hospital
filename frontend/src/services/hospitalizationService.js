import api from './api';

const hospitalizationService = {
  getAll: async (params = {}) => {
    const response = await api.get('/hospitalizations', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/hospitalizations/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/hospitalizations', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/hospitalizations/${id}`, data);
    return response.data;
  },

  discharge: async (id, data) => {
    const response = await api.patch(`/hospitalizations/${id}/discharge`, data);
    return response.data;
  },

  cancel: async (id) => {
    const response = await api.patch(`/hospitalizations/${id}/cancel`);
    return response.data;
  },

  getOccupancy: async () => {
    const response = await api.get('/hospitalizations/occupancy');
    return response.data;
  },
};

export default hospitalizationService;