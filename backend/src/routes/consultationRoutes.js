const express = require('express');
const router = express.Router();
const {
  createConsultation,
  getConsultations,
  getConsultationById,
  updateConsultation,
  getTopDiagnoses
} = require('../controllers/consultationController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats/top-diagnoses', authorize('Administrador', 'Médico', 'Analista'), getTopDiagnoses);
router.get('/', authorize('Administrador', 'Médico', 'Analista'), getConsultations);
router.get('/:id', authorize('Administrador', 'Médico', 'Analista'), getConsultationById);
router.post('/', authorize('Administrador', 'Médico'), createConsultation);
router.put('/:id', authorize('Administrador', 'Médico'), updateConsultation);

module.exports = router;