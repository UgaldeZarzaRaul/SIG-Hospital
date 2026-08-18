const Study = require('../models/Study');
const Consultation = require('../models/Consultation');

// @desc    Crear estudio (a partir de una consulta existente)
// @route   POST /api/studies
const createStudy = async (req, res, next) => {
  try {
    const { consultation: consultationId } = req.body;

    if (!consultationId) {
      return res.status(400).json({
        success: false,
        message: 'La consulta relacionada es obligatoria'
      });
    }

    const consultation = await Consultation.findById(consultationId);

    if (!consultation) {
      return res.status(404).json({
        success: false,
        message: 'La consulta relacionada no existe'
      });
    }

    const study = await Study.create({
      ...req.body,
      patient: consultation.patient
    });

    const populated = await Study.findById(study._id)
      .populate('patient', 'firstName lastName')
      .populate('consultation', 'date reason');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar estudios (filtros y paginación)
// @route   GET /api/studies?patient=&type=&status=&dateFrom=&dateTo=&page=&limit=
const getStudies = async (req, res, next) => {
  try {
    const { patient, type, status, dateFrom, dateTo, page = 1, limit = 20 } = req.query;

    const query = {};

    if (patient) query.patient = patient;
    if (type) query.type = { $regex: type, $options: 'i' };
    if (status) query.status = status;

    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) query.date.$gte = new Date(dateFrom);
      if (dateTo) query.date.$lte = new Date(dateTo);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [studies, total] = await Promise.all([
      Study.find(query)
        .populate('patient', 'firstName lastName')
        .populate('consultation', 'date reason')
        .sort({ date: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Study.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        studies,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener estudio por ID
// @route   GET /api/studies/:id
const getStudyById = async (req, res, next) => {
  try {
    const study = await Study.findById(req.params.id)
      .populate('patient', 'firstName lastName phone')
      .populate('consultation', 'date reason doctor');

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Estudio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: study
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar estudio
// @route   PUT /api/studies/:id
const updateStudy = async (req, res, next) => {
  try {
    const { patient, consultation, ...updatableFields } = req.body;

    const study = await Study.findByIdAndUpdate(req.params.id, updatableFields, {
      new: true,
      runValidators: true
    })
      .populate('patient', 'firstName lastName')
      .populate('consultation', 'date reason');

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Estudio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: study
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Registrar resultado y completar estudio
// @route   PATCH /api/studies/:id/result
const registerResult = async (req, res, next) => {
  try {
    const { result, observations } = req.body;

    if (!result) {
      return res.status(400).json({
        success: false,
        message: 'El resultado es obligatorio'
      });
    }

    const study = await Study.findByIdAndUpdate(
      req.params.id,
      { result, observations, status: 'Completado' },
      { new: true }
    );

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Estudio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: study
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cambiar estado del estudio (En proceso, Cancelado)
// @route   PATCH /api/studies/:id/status
const changeStudyStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['Solicitado', 'En proceso', 'Completado', 'Cancelado'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado inválido'
      });
    }

    const study = await Study.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (!study) {
      return res.status(404).json({
        success: false,
        message: 'Estudio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: study
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStudy,
  getStudies,
  getStudyById,
  updateStudy,
  registerResult,
  changeStudyStatus
};