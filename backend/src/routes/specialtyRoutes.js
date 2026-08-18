const express = require('express');
const router = express.Router();
const {
  createSpecialty,
  getSpecialties,
  getSpecialtyById,
  updateSpecialty,
  deactivateSpecialty,
  activateSpecialty,
  deleteSpecialty
} = require('../controllers/specialtyController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getSpecialties);
router.get('/:id', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getSpecialtyById);
router.post('/', authorize('Administrador'), createSpecialty);
router.put('/:id', authorize('Administrador'), updateSpecialty);
router.patch('/:id/deactivate', authorize('Administrador'), deactivateSpecialty);
router.patch('/:id/activate', authorize('Administrador'), activateSpecialty);
router.delete('/:id', authorize('Administrador'), deleteSpecialty);

module.exports = router;