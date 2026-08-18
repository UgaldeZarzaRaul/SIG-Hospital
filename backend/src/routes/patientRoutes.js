const express = require('express');
const router = express.Router();
const {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deactivatePatient,
  activatePatient,
  getPatientHistory
} = require('../controllers/patientController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getPatients);
router.get('/:id', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getPatientById);
router.get('/:id/history', authorize('Administrador', 'Médico', 'Analista'), getPatientHistory);
router.post('/', authorize('Administrador', 'Recepción'), createPatient);
router.put('/:id', authorize('Administrador', 'Recepción'), updatePatient);
router.patch('/:id/deactivate', authorize('Administrador', 'Recepción'), deactivatePatient);
router.patch('/:id/activate', authorize('Administrador', 'Recepción'), activatePatient);

module.exports = router;