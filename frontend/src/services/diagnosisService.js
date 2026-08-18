import api from './api';

const diagnosisService = {
  getAll: async (params = {}) => {
    const response = await api.get('/diagnoses', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/diagnoses/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/diagnoses', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/diagnoses/${id}`, data);
    return response.data;
  },

  getMostFrequent: async (params = {}) => {
    const response = await api.get('/diagnoses/frequent', { params });
    return response.data;
  },
};

export default diagnosisService;