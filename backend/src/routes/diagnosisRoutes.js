const express = require('express');
const router = express.Router();
const {
  createDiagnosis,
  getDiagnoses,
  getDiagnosisById,
  updateDiagnosis,
  deactivateDiagnosis,
  activateDiagnosis,
  assignToConsultation
} = require('../controllers/diagnosisController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Analista'), getDiagnoses);
router.get('/:id', authorize('Administrador', 'Médico', 'Analista'), getDiagnosisById);
router.post('/', authorize('Administrador', 'Médico'), createDiagnosis);
router.put('/:id', authorize('Administrador', 'Médico'), updateDiagnosis);
router.patch('/:id/deactivate', authorize('Administrador'), deactivateDiagnosis);
router.patch('/:id/activate', authorize('Administrador'), activateDiagnosis);
router.patch('/:id/assign/:consultationId', authorize('Administrador', 'Médico'), assignToConsultation);

module.exports = router;