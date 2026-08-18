const Consultation = require('../models/Consultation');
const Appointment = require('../models/Appointment');

// @desc    Crear consulta (a partir de una cita existente)
// @route   POST /api/consultations
const createConsultation = async (req, res, next) => {
  try {
    const { appointment: appointmentId } = req.body;

    if (!appointmentId) {
      return res.status(400).json({
        success: false,
        message: 'La cita relacionada es obligatoria'
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'La cita relacionada no existe'
      });
    }

    const existingConsultation = await Consultation.findOne({ appointment: appointmentId });

    if (existingConsultation) {
      return res.status(400).json({
        success: false,
        message: 'Esta cita ya tiene una consulta registrada'
      });
    }

    const consultation = await Consultation.create({
      ...req.body,
      patient: appointment.patient,
      doctor: appointment.doctor
    });

    appointment.status = 'Atendida';
    await appointment.save();

    const populated = await Consultation.findById(consultation._id)
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName')
      .populate('diagnosis', 'name code')
      .populate('appointment', 'date time reason');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar consultas (filtros y paginación)
// @route   GET /api/consultations?patient=&doctor=&diagnosis=&dateFrom=&dateTo=&page=&limit=
const getConsultations = async (req, res, next) => {
  try {
    const { patient, doctor, diagnosis, dateFrom, dateTo, page = 1, limit = 20 } = req.query;

    const query = {};

    if (patient) query.patient = patient;
    if (doctor) query.doctor = doctor;
    if (diagnosis) query.diagnosis = diagnosis;

    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) query.date.$gte = new Date(dateFrom);
      if (dateTo) query.date.$lte = new Date(dateTo);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [consultations, total] = await Promise.all([
      Consultation.find(query)
        .populate('patient', 'firstName lastName')
        .populate('doctor', 'firstName lastName')
        .populate('diagnosis', 'name code')
        .populate('appointment', 'date time reason')
        .sort({ date: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Consultation.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        consultations,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener consulta por ID
// @route   GET /api/consultations/:id
const getConsultationById = async (req, res, next) => {
  try {
    const consultation = await Consultation.findById(req.params.id)
      .populate('patient', 'firstName lastName phone')
      .populate('doctor', 'firstName lastName')
      .populate('diagnosis', 'name code description')
      .populate('appointment', 'date time reason status');

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'Consulta no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: consultation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar consulta
// @route   PUT /api/consultations/:id
const updateConsultation = async (req, res, next) => {
  try {
    const { appointment, patient, doctor, ...updatableFields } = req.body;

    const consultation = await Consultation.findByIdAndUpdate(
      req.params.id,
      updatableFields,
      { new: true, runValidators: true }
    )
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName')
      .populate('diagnosis', 'name code')
      .populate('appointment', 'date time reason');

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'Consulta no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: consultation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Diagnósticos más frecuentes (a partir de consultas reales)
// @route   GET /api/consultations/stats/top-diagnoses
const getTopDiagnoses = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const result = await Consultation.aggregate([
      { $match: { diagnosis: { $ne: null } } },
      { $group: { _id: '$diagnosis', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: Number(limit) },
      {
        $lookup: {
          from: 'diagnoses',
          localField: '_id',
          foreignField: '_id',
          as: 'diagnosis'
        }
      },
      { $unwind: '$diagnosis' },
      {
        $project: {
          _id: 0,
          diagnosisId: '$diagnosis._id',
          name: '$diagnosis.name',
          code: '$diagnosis.code',
          count: 1
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createConsultation,
  getConsultations,
  getConsultationById,
  updateConsultation,
  getTopDiagnoses
};