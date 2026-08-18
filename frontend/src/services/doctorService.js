import api from './api';

const doctorService = {
  getAll: async (params = {}) => {
    const response = await api.get('/doctors', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/doctors/${id}`);
    return response.data;
  },

  create: async (doctorData) => {
    const response = await api.post('/doctors', doctorData);
    return response.data;
  },

  update: async (id, doctorData) => {
    const response = await api.put(`/doctors/${id}`, doctorData);
    return response.data;
  },

  toggleStatus: async (id) => {
    const response = await api.patch(`/doctors/${id}/toggle-status`);
    return response.data;
  },

  getAppointments: async (id, params = {}) => {
    const response = await api.get(`/doctors/${id}/appointments`, { params });
    return response.data;
  },
};

export default doctorService;