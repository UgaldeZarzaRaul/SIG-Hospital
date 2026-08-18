import axiosClient from '../api/axiosClient';

const mlService = {
  getHealth: async () => {
    const response = await axiosClient.get('/ml/health');

    return response.data;
  },

  predictDemand: async (features) => {
    const response = await axiosClient.post(
      '/ml/predict/demand',
      {
        features
      }
    );

    return response.data;
  },

  predictCancellation: async (features) => {
    const response = await axiosClient.post(
      '/ml/predict/cancellation',
      {
        features
      }
    );

    return response.data;
  },

  clusterPatients: async (features) => {
    const response = await axiosClient.post(
      '/ml/clustering/patients',
      {
        features
      }
    );

    return response.data;
  },

  getDataQuality: async () => {
    const response = await axiosClient.get(
      '/ml/data-quality'
    );

    return response.data;
  }
};

export default mlService;