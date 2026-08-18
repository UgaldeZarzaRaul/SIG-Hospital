const mongoose = require('mongoose');

const diagnosisSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del diagnóstico es obligatorio'],
      trim: true
    },
    code: {
      type: String,
      required: [true, 'El código es obligatorio'],
      unique: true,
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    category: {
      type: String,
      trim: true,
      default: 'General'
    },
    status: {
      type: String,
      enum: ['Activo', 'Inactivo'],
      default: 'Activo'
    }
  },
  { timestamps: true }
);

diagnosisSchema.index({ code: 1 }, { unique: true });
diagnosisSchema.index({ name: 1 });

module.exports = mongoose.model('Diagnosis', diagnosisSchema);