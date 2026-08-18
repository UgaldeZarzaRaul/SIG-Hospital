const Office = require('../models/Office');
const Doctor = require('../models/Doctor');

// @desc    Crear consultorio
// @route   POST /api/offices
const createOffice = async (req, res, next) => {
  try {
    const office = await Office.create(req.body);

    const populated = await Office.findById(office._id).populate('specialty', 'name');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar consultorios
// @route   GET /api/offices?search=&status=&specialty=
const getOffices = async (req, res, next) => {
  try {
    const { search = '', status, specialty } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (specialty) {
      query.specialty = specialty;
    }

    if (search) {
      query.$or = [
        { number: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { floor: { $regex: search, $options: 'i' } }
      ];
    }

    const offices = await Office.find(query).populate('specialty', 'name').sort({ number: 1 });

    res.status(200).json({
      success: true,
      data: offices
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener consultorio por ID
// @route   GET /api/offices/:id
const getOfficeById = async (req, res, next) => {
  try {
    const office = await Office.findById(req.params.id).populate('specialty', 'name');

    if (!office) {
      return res.status(404).json({
        success: false,
        message: 'Consultorio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: office
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar consultorio
// @route   PUT /api/offices/:id
const updateOffice = async (req, res, next) => {
  try {
    const office = await Office.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('specialty', 'name');

    if (!office) {
      return res.status(404).json({
        success: false,
        message: 'Consultorio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: office
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cambiar estado del consultorio
// @route   PATCH /api/offices/:id/status
const changeOfficeStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['Disponible', 'Ocupado', 'Mantenimiento'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Estado inválido'
      });
    }

    const office = await Office.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (!office) {
      return res.status(404).json({
        success: false,
        message: 'Consultorio no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: office
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Eliminar consultorio (solo si no tiene médicos asociados)
// @route   DELETE /api/offices/:id
const deleteOffice = async (req, res, next) => {
  try {
    const doctorsCount = await Doctor.countDocuments({ office: req.params.id });

    if (doctorsCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'No se puede eliminar: existen médicos asignados a este consultorio'
      });
    }

    const office = await Office.findByIdAndDelete(req.params.id);

    if (!office) {
      return res.status(404).json({
        success: false,
        message: 'Consultorio no encontrado'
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
  createOffice,
  getOffices,
  getOfficeById,
  updateOffice,
  changeOfficeStatus,
  deleteOffice
};