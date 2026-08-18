const mongoose = require('mongoose');

const studySchema = new mongoose.Schema(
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
    type: {
      type: String,
      required: [true, 'El tipo de estudio es obligatorio'],
      trim: true
    },
    date: {
      type: Date,
      required: [true, 'La fecha es obligatoria']
    },
    result: {
      type: String,
      trim: true,
      default: ''
    },
    observations: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['Solicitado', 'En proceso', 'Completado', 'Cancelado'],
      default: 'Solicitado'
    },
    cost: {
      type: Number,
      required: [true, 'El costo es obligatorio'],
      min: 0
    }
  },
  { timestamps: true }
);

studySchema.index({ patient: 1 });
studySchema.index({ type: 1 });

module.exports = mongoose.model('Study', studySchema);