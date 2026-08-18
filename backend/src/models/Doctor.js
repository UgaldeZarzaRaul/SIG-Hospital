const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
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
    license: {
      type: String,
      required: [true, 'La cédula profesional es obligatoria'],
      unique: true,
      trim: true
    },
    specialty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialty',
      required: [true, 'La especialidad es obligatoria']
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
    office: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Office',
      default: null
    },
    schedule: {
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

doctorSchema.index({ license: 1 }, { unique: true });
doctorSchema.index({ specialty: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);