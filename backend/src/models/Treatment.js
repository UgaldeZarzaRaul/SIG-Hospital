const mongoose = require('mongoose');

const treatmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'El paciente es obligatorio']
    },
    consultation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Consultation',
      required: [true, 'La consulta relacionada es obligatoria']
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'El médico es obligatorio']
    },
    medication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medication',
      required: [true, 'El medicamento es obligatorio']
    },
    dose: {
      type: String,
      required: [true, 'La dosis es obligatoria'],
      trim: true
    },
    frequency: {
      type: String,
      required: [true, 'La frecuencia es obligatoria'],
      trim: true
    },
    duration: {
      type: String,
      required: [true, 'La duración es obligatoria'],
      trim: true
    },
    instructions: {
      type: String,
      trim: true,
      default: ''
    },
    startDate: {
      type: Date,
      required: [true, 'La fecha de inicio es obligatoria']
    },
    endDate: {
      type: Date
    },
    status: {
      type: String,
      enum: ['Activo', 'Finalizado', 'Suspendido'],
      default: 'Activo'
    }
  },
  { timestamps: true }
);

treatmentSchema.index({ patient: 1 });
treatmentSchema.index({ medication: 1 });

module.exports = mongoose.model('Treatment', treatmentSchema);