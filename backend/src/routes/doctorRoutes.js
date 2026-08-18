const express = require('express');
const router = express.Router();
const {
  createDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deactivateDoctor,
  activateDoctor,
  getDoctorAppointments
} = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getDoctors);
router.get('/:id', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getDoctorById);
router.get('/:id/appointments', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getDoctorAppointments);
router.post('/', authorize('Administrador'), createDoctor);
router.put('/:id', authorize('Administrador'), updateDoctor);
router.patch('/:id/deactivate', authorize('Administrador'), deactivateDoctor);
router.patch('/:id/activate', authorize('Administrador'), activateDoctor);

module.exports = router;