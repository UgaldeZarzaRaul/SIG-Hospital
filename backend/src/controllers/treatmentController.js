const Treatment = require('../models/Treatment');
const Medication = require('../models/Medication');

// @desc    Crear tratamiento (descuenta stock del medicamento)
// @route   POST /api/treatments
const createTreatment = async (req, res, next) => {
  try {
    const { medication: medicationId } = req.body;

    const medication = await Medication.findById(medicationId);

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medicamento no encontrado'
      });
    }

    if (medication.stock <= 0) {
      return res.status(400).json({
        success: false,
        message: 'No hay stock disponible para este medicamento'
      });
    }

    const treatment = await Treatment.create(req.body);

    medication.stock -= 1;
    await medication.save();

    const populated = await Treatment.findById(treatment._id)
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName')
      .populate('medication', 'name dose presentation')
      .populate('consultation', 'date reason');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar tratamientos (filtros y paginación)
// @route   GET /api/treatments?patient=&doctor=&medication=&status=&page=&limit=
const getTreatments = async (req, res, next) => {
  try {
    const { patient, doctor, medication, status, page = 1, limit = 20 } = req.query;

    const query = {};

    if (patient) query.patient = patient;
    if (doctor) query.doctor = doctor;
    if (medication) query.medication = medication;
    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const [treatments, total] = await Promise.all([
      Treatment.find(query)
        .populate('patient', 'firstName lastName')
        .populate('doctor', 'firstName lastName')
        .populate('medication', 'name dose presentation')
        .populate('consultation', 'date reason')
        .sort({ startDate: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Treatment.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        treatments,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener tratamiento por ID
// @route   GET /api/treatments/:id
const getTreatmentById = async (req, res, next) => {
  try {
    const treatment = await Treatment.findById(req.params.id)
      .populate('patient', 'firstName lastName phone')
      .populate('doctor', 'firstName lastName')
      .populate('medication', 'name dose presentation cost')
      .populate('consultation', 'date reason');

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Tratamiento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: treatment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar tratamiento
// @route   PUT /api/treatments/:id
const updateTreatment = async (req, res, next) => {
  try {
    const { medication, ...updatableFields } = req.body;

    const treatment = await Treatment.findByIdAndUpdate(req.params.id, updatableFields, {
      new: true,
      runValidators: true
    })
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName')
      .populate('medication', 'name dose presentation')
      .populate('consultation', 'date reason');

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Tratamiento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: treatment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Finalizar tratamiento
// @route   PATCH /api/treatments/:id/finish
const finishTreatment = async (req, res, next) => {
  try {
    const treatment = await Treatment.findByIdAndUpdate(
      req.params.id,
      { status: 'Finalizado', endDate: new Date() },
      { new: true }
    );

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Tratamiento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: treatment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Suspender tratamiento
// @route   PATCH /api/treatments/:id/suspend
const suspendTreatment = async (req, res, next) => {
  try {
    const treatment = await Treatment.findByIdAndUpdate(
      req.params.id,
      { status: 'Suspendido' },
      { new: true }
    );

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Tratamiento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: treatment
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTreatment,
  getTreatments,
  getTreatmentById,
  updateTreatment,
  finishTreatment,
  suspendTreatment
};