import api from './api';

const appointmentService = {
  getAll: async (params = {}) => {
    const response = await api.get('/appointments', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/appointments/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/appointments', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/appointments/${id}`, data);
    return response.data;
  },

  reschedule: async (id, data) => {
    const response = await api.patch(`/appointments/${id}/reschedule`, data);
    return response.data;
  },

  cancel: async (id) => {
    const response = await api.patch(`/appointments/${id}/cancel`);
    return response.data;
  },

  confirm: async (id) => {
    const response = await api.patch(`/appointments/${id}/confirm`);
    return response.data;
  },

  markAttended: async (id) => {
    const response = await api.patch(`/appointments/${id}/attended`);
    return response.data;
  },

  markNoShow: async (id) => {
    const response = await api.patch(`/appointments/${id}/no-show`);
    return response.data;
  },
};

export default appointmentService;