const express = require('express');
const router = express.Router();
const {
  createMedication,
  getMedications,
  getMedicationById,
  updateMedication,
  adjustStock,
  deactivateMedication,
  activateMedication
} = require('../controllers/medicationController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getMedications);
router.get('/:id', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getMedicationById);
router.post('/', authorize('Administrador'), createMedication);
router.put('/:id', authorize('Administrador'), updateMedication);
router.patch('/:id/stock', authorize('Administrador'), adjustStock);
router.patch('/:id/deactivate', authorize('Administrador'), deactivateMedication);
router.patch('/:id/activate', authorize('Administrador'), activateMedication);

module.exports = router;