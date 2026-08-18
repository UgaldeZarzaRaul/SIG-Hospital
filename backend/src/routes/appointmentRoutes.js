const express = require('express');
const router = express.Router();
const {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  rescheduleAppointment,
  confirmAppointment,
  attendAppointment,
  cancelAppointment,
  noShowAppointment
} = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getAppointments);
router.get('/:id', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getAppointmentById);
router.post('/', authorize('Administrador', 'Recepción'), createAppointment);
router.put('/:id', authorize('Administrador', 'Recepción'), updateAppointment);
router.patch('/:id/reschedule', authorize('Administrador', 'Recepción'), rescheduleAppointment);
router.patch('/:id/confirm', authorize('Administrador', 'Recepción'), confirmAppointment);
router.patch('/:id/attend', authorize('Administrador', 'Médico'), attendAppointment);
router.patch('/:id/cancel', authorize('Administrador', 'Recepción'), cancelAppointment);
router.patch('/:id/no-show', authorize('Administrador', 'Recepción', 'Médico'), noShowAppointment);

module.exports = router;