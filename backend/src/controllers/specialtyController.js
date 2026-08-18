const Specialty = require('../models/Specialty');
const Doctor = require('../models/Doctor');

// @desc    Crear especialidad
// @route   POST /api/specialties
const createSpecialty = async (req, res, next) => {
  try {
    const specialty = await Specialty.create(req.body);

    res.status(201).json({
      success: true,
      data: specialty
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar especialidades
// @route   GET /api/specialties?search=&status=
const getSpecialties = async (req, res, next) => {
  try {
    const { search = '', status } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const specialties = await Specialty.find(query).sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: specialties
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener especialidad por ID
// @route   GET /api/specialties/:id
const getSpecialtyById = async (req, res, next) => {
  try {
    const specialty = await Specialty.findById(req.params.id);

    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Especialidad no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: specialty
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar especialidad
// @route   PUT /api/specialties/:id
const updateSpecialty = async (req, res, next) => {
  try {
    const specialty = await Specialty.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Especialidad no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: specialty
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Desactivar especialidad
// @route   PATCH /api/specialties/:id/deactivate
const deactivateSpecialty = async (req, res, next) => {
  try {
    const specialty = await Specialty.findByIdAndUpdate(
      req.params.id,
      { status: 'Inactivo' },
      { new: true }
    );

    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Especialidad no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: specialty
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activar especialidad
// @route   PATCH /api/specialties/:id/activate
const activateSpecialty = async (req, res, next) => {
  try {
    const specialty = await Specialty.findByIdAndUpdate(
      req.params.id,
      { status: 'Activo' },
      { new: true }
    );

    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Especialidad no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: specialty
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar especialidad (solo si no tiene médicos asociados)
// @route   DELETE /api/specialties/:id
const deleteSpecialty = async (req, res, next) => {
  try {
    const doctorsCount = await Doctor.countDocuments({ specialty: req.params.id });

    if (doctorsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'No se puede eliminar: existen médicos asociados a esta especialidad'
      });
    }

    const specialty = await Specialty.findByIdAndDelete(req.params.id);

    if (!specialty) {
      return res.status(404).json({
        success: false,
        message: 'Especialidad no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSpecialty,
  getSpecialties,
  getSpecialtyById,
  updateSpecialty,
  deactivateSpecialty,
  activateSpecialty,
  deleteSpecialty
};