const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'El paciente es obligatorio']
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'El médico es obligatorio']
    },
    specialty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialty',
      required: [true, 'La especialidad es obligatoria']
    },
    office: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Office',
      required: [true, 'El consultorio es obligatorio']
    },
    date: {
      type: Date,
      required: [true, 'La fecha es obligatoria']
    },
    time: {
      type: String,
      required: [true, 'La hora es obligatoria']
    },
    status: {
      type: String,
      enum: ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada', 'No asistió'],
      default: 'Pendiente'
    },
    reason: {
      type: String,
      trim: true,
      required: [true, 'El motivo es obligatorio']
    }
  },
  { timestamps: true }
);

appointmentSchema.index({ date: 1, time: 1 });
appointmentSchema.index({ doctor: 1, date: 1 });
appointmentSchema.index({ status: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);