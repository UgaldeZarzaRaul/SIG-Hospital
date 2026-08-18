const express = require('express');
const router = express.Router();
const {
  createStudy,
  getStudies,
  getStudyById,
  updateStudy,
  registerResult,
  changeStudyStatus
} = require('../controllers/studyController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', authorize('Administrador', 'Médico', 'Analista'), getStudies);
router.get('/:id', authorize('Administrador', 'Médico', 'Analista'), getStudyById);
router.post('/', authorize('Administrador', 'Médico'), createStudy);
router.put('/:id', authorize('Administrador', 'Médico'), updateStudy);
router.patch('/:id/result', authorize('Administrador', 'Médico'), registerResult);
router.patch('/:id/status', authorize('Administrador', 'Médico'), changeStudyStatus);

module.exports = router;