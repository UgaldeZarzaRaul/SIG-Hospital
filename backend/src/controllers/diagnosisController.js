const Diagnosis = require('../models/Diagnosis');
const Consultation = require('../models/Consultation');

// @desc    Crear diagnóstico
// @route   POST /api/diagnoses
const createDiagnosis = async (req, res, next) => {
  try {
    const diagnosis = await Diagnosis.create(req.body);

    res.status(201).json({
      success: true,
      data: diagnosis
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar diagnósticos (búsqueda por nombre/código/categoría)
// @route   GET /api/diagnoses?search=&category=&status=
const getDiagnoses = async (req, res, next) => {
  try {
    const { search = '', category, status } = req.query;

    const query = {};

    if (status) query.status = status;
    if (category) query.category = category;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }

    const diagnoses = await Diagnosis.find(query).sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: diagnoses
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener diagnóstico por ID
// @route   GET /api/diagnoses/:id
const getDiagnosisById = async (req, res, next) => {
  try {
    const diagnosis = await Diagnosis.findById(req.params.id);

    if (!diagnosis) {
      return res.status(404).json({
        success: false,
        message: 'Diagnóstico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: diagnosis
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar diagnóstico
// @route   PUT /api/diagnoses/:id
const updateDiagnosis = async (req, res, next) => {
  try {
    const diagnosis = await Diagnosis.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!diagnosis) {
      return res.status(404).json({
        success: false,
        message: 'Diagnóstico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: diagnosis
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Desactivar diagnóstico
// @route   PATCH /api/diagnoses/:id/deactivate
const deactivateDiagnosis = async (req, res, next) => {
  try {
    const diagnosis = await Diagnosis.findByIdAndUpdate(
      req.params.id,
      { status: 'Inactivo' },
      { new: true }
    );

    if (!diagnosis) {
      return res.status(404).json({
        success: false,
        message: 'Diagnóstico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: diagnosis
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activar diagnóstico
// @route   PATCH /api/diagnoses/:id/activate
const activateDiagnosis = async (req, res, next) => {
  try {
    const diagnosis = await Diagnosis.findByIdAndUpdate(
      req.params.id,
      { status: 'Activo' },
      { new: true }
    );

    if (!diagnosis) {
      return res.status(404).json({
        success: false,
        message: 'Diagnóstico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: diagnosis
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Asignar diagnóstico a una consulta existente
// @route   PATCH /api/diagnoses/:id/assign/:consultationId
const assignToConsultation = async (req, res, next) => {
  try {
    const diagnosis = await Diagnosis.findById(req.params.id);

    if (!diagnosis) {
      return res.status(404).json({
        success: false,
        message: 'Diagnóstico no encontrado'
      });
    }

    const consultation = await Consultation.findByIdAndUpdate(
      req.params.consultationId,
      { diagnosis: diagnosis._id },
      { new: true }
    )
      .populate('diagnosis', 'name code')
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName');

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

module.exports = {
  createDiagnosis,
  getDiagnoses,
  getDiagnosisById,
  updateDiagnosis,
  deactivateDiagnosis,
  activateDiagnosis,
  assignToConsultation
};