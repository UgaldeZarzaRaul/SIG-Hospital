const express = require('express');

const router = express.Router();

const {
  getReport
} = require('../controllers/reportController');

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
  getReport
);

module.exports = router;