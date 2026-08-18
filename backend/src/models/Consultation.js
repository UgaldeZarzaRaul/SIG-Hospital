const mongoose = require('mongoose');

const consultationSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: [true, 'La cita relacionada es obligatoria']
    },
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
    date: {
      type: Date,
      required: [true, 'La fecha es obligatoria']
    },
    reason: {
      type: String,
      trim: true,
      required: [true, 'El motivo es obligatorio']
    },
    symptoms: {
      type: String,
      trim: true,
      default: ''
    },
    vitals: {
      temperature: { type: Number },
      bloodPressure: { type: String },
      heartRate: { type: Number },
      weight: { type: Number },
      height: { type: Number }
    },
    observations: {
      type: String,
      trim: true,
      default: ''
    },
    diagnosis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Diagnosis',
      default: null
    },
    treatmentNotes: {
      type: String,
      trim: true,
      default: ''
    },
    requestedStudies: {
      type: String,
      trim: true,
      default: ''
    },
    medicalNotes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

consultationSchema.index({ patient: 1, date: -1 });
consultationSchema.index({ doctor: 1, date: -1 });

module.exports = mongoose.model('Consultation', consultationSchema);