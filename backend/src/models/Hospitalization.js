const mongoose = require('mongoose');

const hospitalizationSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'El paciente es obligatorio']
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'El médico responsable es obligatorio']
    },
    diagnosis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Diagnosis',
      required: [true, 'El diagnóstico es obligatorio']
    },
    room: {
      type: String,
      required: [true, 'La habitación es obligatoria'],
      trim: true
    },
    bed: {
      type: String,
      required: [true, 'La cama es obligatoria'],
      trim: true
    },
    admissionDate: {
      type: Date,
      required: [true, 'La fecha de ingreso es obligatoria']
    },
    dischargeDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['Hospitalizado', 'Alta médica', 'Cancelado'],
      default: 'Hospitalizado'
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

hospitalizationSchema.virtual('stayDays').get(function () {
  const end = this.dischargeDate || new Date();
  const diffMs = end - this.admissionDate;
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
});

hospitalizationSchema.set('toJSON', { virtuals: true });
hospitalizationSchema.set('toObject', { virtuals: true });

hospitalizationSchema.index({ status: 1 });
hospitalizationSchema.index({ patient: 1 });

module.exports = mongoose.model('Hospitalization', hospitalizationSchema);