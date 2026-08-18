const Hospitalization = require('../models/Hospitalization');

// Capacidad total de camas del hospital simulado.
// Se usa únicamente para calcular el porcentaje de ocupación.
const TOTAL_BEDS = 100;

// @desc    Registrar ingreso hospitalario
// @route   POST /api/hospitalizations
const createHospitalization = async (req, res, next) => {
  try {
    const { room, bed } = req.body;

    const occupiedBed = await Hospitalization.findOne({
      room,
      bed,
      status: 'Hospitalizado'
    });

    if (occupiedBed) {
      return res.status(400).json({
        success: false,
        message: 'La cama seleccionada ya está ocupada'
      });
    }

    const hospitalization = await Hospitalization.create(req.body);

    const populated = await Hospitalization.findById(hospitalization._id)
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName')
      .populate('diagnosis', 'name code');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar hospitalizaciones (filtros y paginación)
// @route   GET /api/hospitalizations?status=&patient=&doctor=&page=&limit=
const getHospitalizations = async (req, res, next) => {
  try {
    const { status, patient, doctor, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) query.status = status;
    if (patient) query.patient = patient;
    if (doctor) query.doctor = doctor;

    const skip = (Number(page) - 1) * Number(limit);

    const [hospitalizations, total] = await Promise.all([
      Hospitalization.find(query)
        .populate('patient', 'firstName lastName')
        .populate('doctor', 'firstName lastName')
        .populate('diagnosis', 'name code')
        .sort({ admissionDate: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Hospitalization.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        hospitalizations,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener hospitalización por ID
// @route   GET /api/hospitalizations/:id
const getHospitalizationById = async (req, res, next) => {
  try {
    const hospitalization = await Hospitalization.findById(req.params.id)
      .populate('patient', 'firstName lastName phone')
      .populate('doctor', 'firstName lastName')
      .populate('diagnosis', 'name code description');

    if (!hospitalization) {
      return res.status(404).json({
        success: false,
        message: 'Hospitalización no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: hospitalization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar hospitalización
// @route   PUT /api/hospitalizations/:id
const updateHospitalization = async (req, res, next) => {
  try {
    const hospitalization = await Hospitalization.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName')
      .populate('diagnosis', 'name code');

    if (!hospitalization) {
      return res.status(404).json({
        success: false,
        message: 'Hospitalización no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: hospitalization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Registrar alta médica
// @route   PATCH /api/hospitalizations/:id/discharge
const dischargePatient = async (req, res, next) => {
  try {
    const hospitalization = await Hospitalization.findById(req.params.id);

    if (!hospitalization) {
      return res.status(404).json({
        success: false,
        message: 'Hospitalización no encontrada'
      });
    }

    if (hospitalization.status !== 'Hospitalizado') {
      return res.status(400).json({
        success: false,
        message: 'Este registro ya no está en estado Hospitalizado'
      });
    }

    hospitalization.status = 'Alta médica';
    hospitalization.dischargeDate = new Date();
    await hospitalization.save();

    res.status(200).json({
      success: true,
      data: hospitalization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancelar registro de hospitalización
// @route   PATCH /api/hospitalizations/:id/cancel
const cancelHospitalization = async (req, res, next) => {
  try {
    const hospitalization = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { status: 'Cancelado' },
      { new: true }
    );

    if (!hospitalization) {
      return res.status(404).json({
        success: false,
        message: 'Hospitalización no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: hospitalization
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Indicadores de ocupación hospitalaria
// @route   GET /api/hospitalizations/stats/occupancy
const getOccupancy = async (req, res, next) => {
  try {
    const occupiedBeds = await Hospitalization.countDocuments({ status: 'Hospitalizado' });
    const availableBeds = Math.max(0, TOTAL_BEDS - occupiedBeds);
    const occupancyRate = Number(((occupiedBeds / TOTAL_BEDS) * 100).toFixed(2));

    res.status(200).json({
      success: true,
      data: {
        totalBeds: TOTAL_BEDS,
        occupiedBeds,
        availableBeds,
        occupancyRate
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createHospitalization,
  getHospitalizations,
  getHospitalizationById,
  updateHospitalization,
  dischargePatient,
  cancelHospitalization,
  getOccupancy
};