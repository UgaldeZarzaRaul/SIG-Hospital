const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true
    },
    activeIngredient: {
      type: String,
      trim: true,
      required: [true, 'El principio activo es obligatorio']
    },
    presentation: {
      type: String,
      trim: true,
      required: [true, 'La presentación es obligatoria']
    },
    dose: {
      type: String,
      trim: true,
      required: [true, 'La dosis es obligatoria']
    },
    laboratory: {
      type: String,
      trim: true,
      default: ''
    },
    stock: {
      type: Number,
      required: [true, 'El stock es obligatorio'],
      min: 0,
      default: 0
    },
    cost: {
      type: Number,
      required: [true, 'El costo es obligatorio'],
      min: 0
    },
    status: {
      type: String,
      enum: ['Activo', 'Inactivo'],
      default: 'Activo'
    }
  },
  { timestamps: true }
);

medicationSchema.index({ name: 1 });

module.exports = mongoose.model('Medication', medicationSchema);