const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Consultation = require('../models/Consultation');
const Treatment = require('../models/Treatment');
const Study = require('../models/Study');
const Hospitalization = require('../models/Hospitalization');
const Payment = require('../models/Payment');

// @desc    Crear paciente
// @route   POST /api/patients
const createPatient = async (req, res, next) => {
  try {
    const patient = await Patient.create(req.body);

    res.status(201).json({
      success: true,
      data: patient
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar pacientes (con búsqueda y paginación)
// @route   GET /api/patients?search=&status=&page=&limit=
const getPatients = async (req, res, next) => {
  try {
    const { search = '', status, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [patients, total] = await Promise.all([
      Patient.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Patient.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        patients,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener paciente por ID
// @route   GET /api/patients/:id
const getPatientById = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Paciente no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: patient
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar paciente
// @route   PUT /api/patients/:id
const updatePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Paciente no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: patient
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Desactivar paciente (soft delete)
// @route   PATCH /api/patients/:id/deactivate
const deactivatePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { status: 'Inactivo' },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Paciente no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: patient
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reactivar paciente
// @route   PATCH /api/patients/:id/activate
const activatePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { status: 'Activo' },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Paciente no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: patient
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Historial completo del paciente
// @route   GET /api/patients/:id/history
const getPatientHistory = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Paciente no encontrado'
      });
    }

    const [appointments, consultations, treatments, studies, hospitalizations, payments] =
      await Promise.all([
        Appointment.find({ patient: patient._id })
          .populate('doctor', 'firstName lastName')
          .populate('specialty', 'name')
          .sort({ date: -1 }),
        Consultation.find({ patient: patient._id })
          .populate('doctor', 'firstName lastName')
          .populate('diagnosis', 'name code')
          .sort({ date: -1 }),
        Treatment.find({ patient: patient._id })
          .populate('medication', 'name dose')
          .populate('doctor', 'firstName lastName')
          .sort({ startDate: -1 }),
        Study.find({ patient: patient._id }).sort({ date: -1 }),
        Hospitalization.find({ patient: patient._id })
          .populate('doctor', 'firstName lastName')
          .populate('diagnosis', 'name code')
          .sort({ admissionDate: -1 }),
        Payment.find({ patient: patient._id }).sort({ date: -1 })
      ]);

    res.status(200).json({
      success: true,
      data: {
        patient,
        appointments,
        consultations,
        treatments,
        studies,
        hospitalizations,
        payments
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deactivatePatient,
  activatePatient,
  getPatientHistory
};