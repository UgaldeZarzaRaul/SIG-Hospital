import api from './api';

const consultationService = {
  getAll: async (params = {}) => {
    const response = await api.get('/consultations', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/consultations/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/consultations', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/consultations/${id}`, data);
    return response.data;
  },

  // Citas ya atendidas que aún no tienen consulta registrada
  getPendingAppointments: async () => {
    const response = await api.get('/appointments', {
      params: { estado: 'Atendida', sinConsulta: true },
    });
    return response.data;
  },
};

export default consultationService;