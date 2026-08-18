const express = require('express');
const router = express.Router();
const {
  createPayment,
  getPayments,
  getPaymentById,
  updatePayment,
  markAsPaid,
  cancelPayment,
  getRevenue
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats/revenue', authorize('Administrador', 'Analista'), getRevenue);
router.get('/', authorize('Administrador', 'Recepción', 'Analista'), getPayments);
router.get('/:id', authorize('Administrador', 'Recepción', 'Analista'), getPaymentById);
router.post('/', authorize('Administrador', 'Recepción'), createPayment);
router.put('/:id', authorize('Administrador', 'Recepción'), updatePayment);
router.patch('/:id/pay', authorize('Administrador', 'Recepción'), markAsPaid);
router.patch('/:id/cancel', authorize('Administrador', 'Recepción'), cancelPayment);

module.exports = router;