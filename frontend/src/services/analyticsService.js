import api from './api';

const analyticsService = {
  getAnalytics: async (
    params = {}
  ) => {
    const response =
      await api.get(
        '/analytics',
        {
          params
        }
      );

    return response.data;
  }
};

export default analyticsService;