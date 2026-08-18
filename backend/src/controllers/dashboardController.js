const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Consultation = require('../models/Consultation');
const Hospitalization = require('../models/Hospitalization');
const Payment = require('../models/Payment');
const Treatment = require('../models/Treatment');

const TOTAL_BEDS = 100;

const getStartOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfDay = (date) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

const getStartOfMonth = (date) => {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

const getEndOfMonth = (date) => {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
};

// @desc    Resumen de indicadores del Dashboard (todo calculado desde MongoDB)
// @route   GET /api/dashboard/summary
const getSummary = async (req, res, next) => {
  try {
    const now = new Date();
    const todayStart = getStartOfDay(now);
    const todayEnd = getEndOfDay(now);
    const monthStart = getStartOfMonth(now);
    const monthEnd = getEndOfMonth(now);

    const [
      totalPatients,
      appointmentsToday,
      consultationsThisMonth,
      hospitalizedCount,
      cancelledThisMonth,
      revenueResult,
      topSpecialtyResult,
      topDiagnosisResult,
      topMedicationResult
    ] = await Promise.all([
      Patient.countDocuments({ status: 'Activo' }),

      Appointment.countDocuments({
        date: { $gte: todayStart, $lte: todayEnd }
      }),

      Consultation.countDocuments({
        date: { $gte: monthStart, $lte: monthEnd }
      }),

      Hospitalization.countDocuments({ status: 'Hospitalizado' }),

      Appointment.countDocuments({
        status: 'Cancelada',
        updatedAt: { $gte: monthStart, $lte: monthEnd }
      }),

      Payment.aggregate([
        {
          $match: {
            status: 'Pagado',
            date: { $gte: monthStart, $lte: monthEnd }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),

      Appointment.aggregate([
        { $group: { _id: '$specialty', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
        {
          $lookup: {
            from: 'specialties',
            localField: '_id',
            foreignField: '_id',
            as: 'specialty'
          }
        },
        { $unwind: '$specialty' },
        { $project: { _id: 0, name: '$specialty.name', count: 1 } }
      ]),

      Consultation.aggregate([
        { $match: { diagnosis: { $ne: null } } },
        { $group: { _id: '$diagnosis', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
        {
          $lookup: {
            from: 'diagnoses',
            localField: '_id',
            foreignField: '_id',
            as: 'diagnosis'
          }
        },
        { $unwind: '$diagnosis' },
        { $project: { _id: 0, name: '$diagnosis.name', count: 1 } }
      ]),

      Treatment.aggregate([
        { $group: { _id: '$medication', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
        {
          $lookup: {
            from: 'medications',
            localField: '_id',
            foreignField: '_id',
            as: 'medication'
          }
        },
        { $unwind: '$medication' },
        { $project: { _id: 0, name: '$medication.name', count: 1 } }
      ])
    ]);

    const occupancyRate = Number(((hospitalizedCount / TOTAL_BEDS) * 100).toFixed(2));

    res.status(200).json({
      success: true,
      data: {
        totalPatients,
        appointmentsToday,
        consultationsThisMonth,
        hospitalizedCount,
        occupancyRate,
        cancelledThisMonth,
        revenueThisMonth: revenueResult[0]?.total || 0,
        topSpecialty: topSpecialtyResult[0]?.name || 'Sin datos',
        topDiagnosis: topDiagnosisResult[0]?.name || 'Sin datos',
        topMedication: topMedicationResult[0]?.name || 'Sin datos'
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary };