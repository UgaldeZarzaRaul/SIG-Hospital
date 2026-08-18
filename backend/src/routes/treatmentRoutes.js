const express = require('express');
const router = express.Router();
const {
  createTreatment,
  getTreatments,
  getTreatmentById,
  updateTreatment,
  finishTreatment,
  suspendTreatment
} = require('../controllers/treatmentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Analista'), getTreatments);
router.get('/:id', authorize('Administrador', 'Médico', 'Analista'), getTreatmentById);
router.post('/', authorize('Administrador', 'Médico'), createTreatment);
router.put('/:id', authorize('Administrador', 'Médico'), updateTreatment);
router.patch('/:id/finish', authorize('Administrador', 'Médico'), finishTreatment);
router.patch('/:id/suspend', authorize('Administrador', 'Médico'), suspendTreatment);

module.exports = router;