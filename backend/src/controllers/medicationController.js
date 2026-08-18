const Medication = require('../models/Medication');

// @desc    Crear medicamento
// @route   POST /api/medications
const createMedication = async (req, res, next) => {
  try {
    const medication = await Medication.create(req.body);

    res.status(201).json({
      success: true,
      data: medication
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar medicamentos (búsqueda y filtro por estado)
// @route   GET /api/medications?search=&status=
const getMedications = async (req, res, next) => {
  try {
    const { search = '', status } = req.query;

    const query = {};

    if (status) query.status = status;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { activeIngredient: { $regex: search, $options: 'i' } },
        { laboratory: { $regex: search, $options: 'i' } }
      ];
    }

    const medications = await Medication.find(query).sort({ name: 1 });

    res.status(200).json({
      success: true,
      data: medications
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener medicamento por ID
// @route   GET /api/medications/:id
const getMedicationById = async (req, res, next) => {
  try {
    const medication = await Medication.findById(req.params.id);

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medicamento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: medication
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar medicamento
// @route   PUT /api/medications/:id
const updateMedication = async (req, res, next) => {
  try {
    const medication = await Medication.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medicamento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: medication
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Ajustar stock (entradas/salidas manuales)
// @route   PATCH /api/medications/:id/stock
const adjustStock = async (req, res, next) => {
  try {
    const { quantity } = req.body;

    if (typeof quantity !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'quantity debe ser un número (positivo para entrada, negativo para salida)'
      });
    }

    const medication = await Medication.findById(req.params.id);

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medicamento no encontrado'
      });
    }

    const newStock = medication.stock + quantity;

    if (newStock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock insuficiente para esta operación'
      });
    }

    medication.stock = newStock;
    await medication.save();

    res.status(200).json({
      success: true,
      data: medication
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Desactivar medicamento
// @route   PATCH /api/medications/:id/deactivate
const deactivateMedication = async (req, res, next) => {
  try {
    const medication = await Medication.findByIdAndUpdate(
      req.params.id,
      { status: 'Inactivo' },
      { new: true }
    );

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medicamento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: medication
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activar medicamento
// @route   PATCH /api/medications/:id/activate
const activateMedication = async (req, res, next) => {
  try {
    const medication = await Medication.findByIdAndUpdate(
      req.params.id,
      { status: 'Activo' },
      { new: true }
    );

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medicamento no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: medication
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMedication,
  getMedications,
  getMedicationById,
  updateMedication,
  adjustStock,
  deactivateMedication,
  activateMedication
};