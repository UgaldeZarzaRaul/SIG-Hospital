const Payment = require('../models/Payment');

// @desc    Crear pago (cargo)
// @route   POST /api/payments
const createPayment = async (req, res, next) => {
  try {
    const payment = await Payment.create(req.body);

    const populated = await Payment.findById(payment._id).populate(
      'patient',
      'firstName lastName'
    );

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar pagos (filtros y paginación)
// @route   GET /api/payments?patient=&status=&serviceType=&dateFrom=&dateTo=&page=&limit=
const getPayments = async (req, res, next) => {
  try {
    const { patient, status, serviceType, dateFrom, dateTo, page = 1, limit = 20 } = req.query;

    const query = {};

    if (patient) query.patient = patient;
    if (status) query.status = status;
    if (serviceType) query.serviceType = { $regex: serviceType, $options: 'i' };

    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) query.date.$gte = new Date(dateFrom);
      if (dateTo) query.date.$lte = new Date(dateTo);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate('patient', 'firstName lastName')
        .sort({ date: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Payment.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        payments,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener pago por ID
// @route   GET /api/payments/:id
const getPaymentById = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id).populate(
      'patient',
      'firstName lastName phone'
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Pago no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar pago
// @route   PUT /api/payments/:id
const updatePayment = async (req, res, next) => {
  try {
    const payment = await Payment.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('patient', 'firstName lastName');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Pago no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Marcar pago como pagado
// @route   PATCH /api/payments/:id/pay
const markAsPaid = async (req, res, next) => {
  try {
    const { reference } = req.body;

    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      { status: 'Pagado', reference: reference || undefined },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Pago no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancelar pago
// @route   PATCH /api/payments/:id/cancel
const cancelPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      { status: 'Cancelado' },
      { new: true }
    );

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Pago no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resumen de ingresos (pagados)
// @route   GET /api/payments/stats/revenue
const getRevenue = async (req, res, next) => {
  try {
    const { dateFrom, dateTo } = req.query;

    const match = { status: 'Pagado' };

    if (dateFrom || dateTo) {
      match.date = {};
      if (dateFrom) match.date.$gte = new Date(dateFrom);
      if (dateTo) match.date.$lte = new Date(dateTo);
    }

    const result = await Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          totalPayments: { $sum: 1 }
        }
      }
    ]);

    const revenueByService = await Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$serviceType',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: result[0]?.totalRevenue || 0,
        totalPayments: result[0]?.totalPayments || 0,
        byService: revenueByService.map((r) => ({
          serviceType: r._id,
          total: r.total,
          count: r.count
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPayment,
  getPayments,
  getPaymentById,
  updatePayment,
  markAsPaid,
  cancelPayment,
  getRevenue
};