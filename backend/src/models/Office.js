const mongoose = require('mongoose');

const officeSchema = new mongoose.Schema(
  {
    number: {
      type: String,
      required: [true, 'El número de consultorio es obligatorio'],
      unique: true,
      trim: true
    },
    name: {
      type: String,
      trim: true,
      default: ''
    },
    floor: {
      type: String,
      required: [true, 'El piso es obligatorio'],
      trim: true
    },
    area: {
      type: String,
      trim: true,
      default: ''
    },
    specialty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialty',
      default: null
    },
    status: {
      type: String,
      enum: ['Disponible', 'Ocupado', 'Mantenimiento'],
      default: 'Disponible'
    }
  },
  { timestamps: true }
);

officeSchema.index({ number: 1 }, { unique: true });

module.exports = mongoose.model('Office', officeSchema);