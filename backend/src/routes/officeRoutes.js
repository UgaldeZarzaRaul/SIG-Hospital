const express = require('express');
const router = express.Router();
const {
  createOffice,
  getOffices,
  getOfficeById,
  updateOffice,
  changeOfficeStatus,
  deleteOffice
} = require('../controllers/officeController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getOffices);
router.get('/:id', authorize('Administrador', 'Médico', 'Recepción', 'Analista'), getOfficeById);
router.post('/', authorize('Administrador'), createOffice);
router.put('/:id', authorize('Administrador'), updateOffice);
router.patch('/:id/status', authorize('Administrador'), changeOfficeStatus);
router.delete('/:id', authorize('Administrador'), deleteOffice);

module.exports = router;