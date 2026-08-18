const express = require('express');
const router = express.Router();
const {
  createHospitalization,
  getHospitalizations,
  getHospitalizationById,
  updateHospitalization,
  dischargePatient,
  cancelHospitalization,
  getOccupancy
} = require('../controllers/hospitalizationController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats/occupancy', authorize('Administrador', 'Médico', 'Analista'), getOccupancy);
router.get('/', authorize('Administrador', 'Médico', 'Analista'), getHospitalizations);
router.get('/:id', authorize('Administrador', 'Médico', 'Analista'), getHospitalizationById);
router.post('/', authorize('Administrador', 'Médico'), createHospitalization);
router.put('/:id', authorize('Administrador', 'Médico'), updateHospitalization);
router.patch('/:id/discharge', authorize('Administrador', 'Médico'), dischargePatient);
router.patch('/:id/cancel', authorize('Administrador', 'Médico'), cancelHospitalization);

module.exports = router;