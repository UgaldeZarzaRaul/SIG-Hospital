const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

// @desc    Crear médico
// @route   POST /api/doctors
const createDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.create(req.body);

    const populated = await Doctor.findById(doctor._id)
      .populate('specialty', 'name')
      .populate('office', 'number name');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Listar médicos (con búsqueda, filtro por especialidad y paginación)
// @route   GET /api/doctors?search=&specialty=&status=&page=&limit=
const getDoctors = async (req, res, next) => {
  try {
    const { search = '', specialty, status, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (specialty) {
      query.specialty = specialty;
    }

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { license: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [doctors, total] = await Promise.all([
      Doctor.find(query)
        .populate('specialty', 'name')
        .populate('office', 'number name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Doctor.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        doctors,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener médico por ID
// @route   GET /api/doctors/:id
const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('specialty', 'name')
      .populate('office', 'number name floor');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Médico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar médico
// @route   PUT /api/doctors/:id
const updateDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
      .populate('specialty', 'name')
      .populate('office', 'number name');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Médico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Desactivar médico
// @route   PATCH /api/doctors/:id/deactivate
const deactivateDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { status: 'Inactivo' },
      { new: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Médico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activar médico
// @route   PATCH /api/doctors/:id/activate
const activateDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { status: 'Activo' },
      { new: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Médico no encontrado'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener citas de un médico
// @route   GET /api/doctors/:id/appointments
const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Médico no encontrado'
      });
    }

    const { status, dateFrom, dateTo } = req.query;
    const query = { doctor: doctor._id };

    if (status) {
      query.status = status;
    }

    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) query.date.$gte = new Date(dateFrom);
      if (dateTo) query.date.$lte = new Date(dateTo);
    }

    const appointments = await require('../models/Appointment')
      .find(query)
      .populate('patient', 'firstName lastName phone')
      .populate('office', 'number name')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDoctor,
  getDoctors,
  getDoctorById,
  updateDoctor,
  deactivateDoctor,
  activateDoctor,
  getDoctorAppointments
};