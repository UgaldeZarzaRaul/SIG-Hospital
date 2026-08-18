const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'El paciente es obligatorio']
    },
    concept: {
      type: String,
      required: [true, 'El concepto es obligatorio'],
      trim: true
    },
    serviceType: {
      type: String,
      required: [true, 'El tipo de servicio es obligatorio'],
      trim: true
    },
    amount: {
      type: Number,
      required: [true, 'El monto es obligatorio'],
      min: 0
    },
    paymentMethod: {
      type: String,
      enum: ['Efectivo', 'Tarjeta', 'Transferencia', 'Seguro'],
      required: [true, 'El método de pago es obligatorio']
    },
    date: {
      type: Date,
      required: [true, 'La fecha es obligatoria']
    },
    status: {
      type: String,
      enum: ['Pendiente', 'Pagado', 'Cancelado'],
      default: 'Pendiente'
    },
    reference: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

paymentSchema.index({ patient: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ date: -1 });

module.exports = mongoose.model('Payment', paymentSchema);