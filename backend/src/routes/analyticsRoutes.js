const express = require('express');

const router = express.Router();

const {
  getAnalytics
} = require('../controllers/analyticsController');

const {
  protect,
  authorize
} = require('../middleware/auth');

router.use(protect);

router.get(
  '/',
  authorize(
    'Administrador',
    'Analista'
  ),
  getAnalytics
);

module.exports = router;