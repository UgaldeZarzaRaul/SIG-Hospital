const Appointment = require('../models/Appointment');

const VALID_STATUSES = ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada', 'No asistió'];

// @desc    Crear cita
// @route   POST /api/appointments
const createAppointment = async (req, res, next) => {
  try {
    const { doctor, date, time } = req.body;

    const conflict = await Appointment.findOne({
      doctor,
      date: new Date(date),
      time,
      status: { $in: ['Pendiente', 'Confirmada'] }
    });

    if (conflict) {
      return res.status(400).json({
        success: false,
        message: 'El médico ya tiene una cita programada en esa fecha y hora'
      });
    }

    const appointment = await Appointment.create(req.body);

    const populated = await Appointment.findById(appointment._id)
      .populate('patient', 'firstName lastName phone')
      .populate('doctor', 'firstName lastName')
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

// @desc    Listar citas (búsqueda y filtros)
// @route   GET /api/appointments?status=&doctor=&patient=&specialty=&dateFrom=&dateTo=&page=&limit=
const getAppointments = async (req, res, next) => {
  try {
    const {
      status,
      doctor,
      patient,
      specialty,
      office,
      dateFrom,
      dateTo,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    if (status) query.status = status;
    if (doctor) query.doctor = doctor;
    if (patient) query.patient = patient;
    if (specialty) query.specialty = specialty;
    if (office) query.office = office;

    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) query.date.$gte = new Date(dateFrom);
      if (dateTo) query.date.$lte = new Date(dateTo);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [appointments, total] = await Promise.all([
      Appointment.find(query)
        .populate('patient', 'firstName lastName phone')
        .populate('doctor', 'firstName lastName')
        .populate('specialty', 'name')
        .populate('office', 'number name')
        .sort({ date: -1, time: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Appointment.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        appointments,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Obtener cita por ID
// @route   GET /api/appointments/:id
const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'firstName lastName phone email')
      .populate('doctor', 'firstName lastName')
      .populate('specialty', 'name')
      .populate('office', 'number name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Cita no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Editar cita (datos generales)
// @route   PUT /api/appointments/:id
const updateAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })
      .populate('patient', 'firstName lastName phone')
      .populate('doctor', 'firstName lastName')
      .populate('specialty', 'name')
      .populate('office', 'number name');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Cita no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reprogramar cita (cambia fecha/hora, vuelve a Pendiente)
// @route   PATCH /api/appointments/:id/reschedule
const rescheduleAppointment = async (req, res, next) => {
  try {
    const { date, time } = req.body;

    if (!date || !time) {
      return res.status(400).json({
        success: false,
        message: 'Fecha y hora son obligatorias para reprogramar'
      });
    }

    const existing = await Appointment.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Cita no encontrada'
      });
    }

    const conflict = await Appointment.findOne({
      _id: { $ne: existing._id },
      doctor: existing.doctor,
      date: new Date(date),
      time,
      status: { $in: ['Pendiente', 'Confirmada'] }
    });

    if (conflict) {
      return res.status(400).json({
        success: false,
        message: 'El médico ya tiene una cita programada en esa fecha y hora'
      });
    }

    existing.date = date;
    existing.time = time;
    existing.status = 'Pendiente';
    await existing.save();

    res.status(200).json({
      success: true,
      data: existing
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cambiar estado genérico (confirmar, atender, cancelar, no asistió)
const changeStatus = (newStatus) => async (req, res, next) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status: newStatus },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Cita no encontrada'
      });
    }

    res.status(200).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    next(error);
  }
};

const confirmAppointment = changeStatus('Confirmada');
const attendAppointment = changeStatus('Atendida');
const cancelAppointment = changeStatus('Cancelada');
const noShowAppointment = changeStatus('No asistió');

module.exports = {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  rescheduleAppointment,
  confirmAppointment,
  attendAppointment,
  cancelAppointment,
  noShowAppointment,
  VALID_STATUSES
};