const express = require('express');
const router = express.Router();
const { getSummary } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/summary', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getSummary);

module.exports = router;