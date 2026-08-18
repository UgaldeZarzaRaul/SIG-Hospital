const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true
    },
    lastName: {
      type: String,
      required: [true, 'Los apellidos son obligatorios'],
      trim: true
    },
    birthDate: {
      type: Date,
      required: [true, 'La fecha de nacimiento es obligatoria']
    },
    sex: {
      type: String,
      enum: ['Masculino', 'Femenino'],
      required: [true, 'El sexo es obligatorio']
    },
    phone: {
      type: String,
      required: [true, 'El teléfono es obligatorio'],
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    address: {
      type: String,
      trim: true
    },
    bloodType: {
      type: String,
      enum: ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Desconocido'],
      default: 'Desconocido'
    },
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relationship: { type: String, trim: true }
    },
    insurance: {
      type: String,
      trim: true,
      default: 'Ninguno'
    },
    status: {
      type: String,
      enum: ['Activo', 'Inactivo'],
      default: 'Activo'
    }
  },
  { timestamps: true }
);

patientSchema.index({ firstName: 1, lastName: 1 });
patientSchema.index({ status: 1 });

module.exports = mongoose.model('Patient', patientSchema);