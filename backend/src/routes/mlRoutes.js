const express = require('express');

const {
  getMLHealth,
  predictDemand,
  predictCancellation,
  clusterPatients,
  getDataQuality
} = require('../controllers/mlController');

const {
  protect,
  authorize
} = require('../middleware/auth');

const router = express.Router();

router.get(
  '/health',
  protect,
  authorize(
    'Administrador',
    'Analista'
  ),
  getMLHealth
);

router.post(
  '/predict/demand',
  protect,
  authorize(
    'Administrador',
    'Analista'
  ),
  predictDemand
);

router.post(
  '/predict/cancellation',
  protect,
  authorize(
    'Administrador',
    'Analista'
  ),
  predictCancellation
);

router.post(
  '/clustering/patients',
  protect,
  authorize(
    'Administrador',
    'Analista'
  ),
  clusterPatients
);

router.get(
  '/data-quality',
  protect,
  authorize(
    'Administrador',
    'Analista'
  ),
  getDataQuality
);

module.exports = router;