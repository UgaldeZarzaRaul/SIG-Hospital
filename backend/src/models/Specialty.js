const mongoose = require('mongoose');

const specialtySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre de la especialidad es obligatorio'],
      unique: true,
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['Activo', 'Inactivo'],
      default: 'Activo'
    }
  },
  { timestamps: true }
);

specialtySchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Specialty', specialtySchema);