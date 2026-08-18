const mongoose = require('mongoose');

const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Consultation = require('../models/Consultation');
const Diagnosis = require('../models/Diagnosis');
const Treatment = require('../models/Treatment');
const Hospitalization = require('../models/Hospitalization');
const Payment = require('../models/Payment');

const REPORT_TYPES = [
  'patients',
  'appointments',
  'consultations',
  'diagnoses',
  'treatments',
  'hospitalizations',
  'payments',
  'occupancy',
  'cancellations',
  'demand'
];

const parseDateRange = (dateFrom, dateTo) => {
  const range = {};

  if (dateFrom) {
    const start = new Date(`${dateFrom}T00:00:00`);

    if (Number.isNaN(start.getTime())) {
      throw new Error('La fecha inicial no es válida');
    }

    range.$gte = start;
  }

  if (dateTo) {
    const end = new Date(`${dateTo}T23:59:59.999`);

    if (Number.isNaN(end.getTime())) {
      throw new Error('La fecha final no es válida');
    }

    range.$lte = end;
  }

  if (
    range.$gte &&
    range.$lte &&
    range.$gte > range.$lte
  ) {
    throw new Error(
      'La fecha inicial no puede ser posterior a la fecha final'
    );
  }

  return Object.keys(range).length ? range : null;
};

const isValidObjectId = (value) =>
  mongoose.Types.ObjectId.isValid(value);

const getDoctorIdsByFilters = async ({ doctor, specialty }) => {
  if (doctor && !isValidObjectId(doctor)) {
    throw new Error('El médico seleccionado no es válido');
  }

  if (specialty && !isValidObjectId(specialty)) {
    throw new Error(
      'La especialidad seleccionada no es válida'
    );
  }

  if (!doctor && !specialty) {
    return null;
  }

  const query = {};

  if (doctor) {
    query._id = doctor;
  }

  if (specialty) {
    query.specialty = specialty;
  }

  const doctors = await Doctor.find(query).select('_id');

  return doctors.map((item) => item._id);
};

const buildCommonDateMatch = (field, dateRange) => {
  if (!dateRange) {
    return {};
  }

  return {
    [field]: dateRange
  };
};

const getPatientsReport = async ({
  dateRange,
  status
}) => {
  const match = {
    ...buildCommonDateMatch('createdAt', dateRange)
  };

  if (status) {
    match.status = status;
  }

  const [total, byStatus, bySex] = await Promise.all([
    Patient.countDocuments(match),

    Patient.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]),

    Patient.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$sex',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  return {
    columns: ['Categoría', 'Cantidad'],

    rows: byStatus.map((item) => ({
      category: item._id,
      count: item.count
    })),

    summary: {
      total,

      active:
        byStatus.find(
          (item) => item._id === 'Activo'
        )?.count || 0,

      inactive:
        byStatus.find(
          (item) => item._id === 'Inactivo'
        )?.count || 0
    },

    secondary: bySex.map((item) => ({
      category: item._id,
      count: item.count
    }))
  };
};

const getAppointmentsReport = async ({
  dateRange,
  doctorIds,
  specialty,
  status
}) => {
  const match = {
    ...buildCommonDateMatch('date', dateRange)
  };

  if (doctorIds) {
    match.doctor = {
      $in: doctorIds
    };
  }

  if (specialty) {
    match.specialty = specialty;
  }

  if (status) {
    match.status = status;
  }

  const [
    summary,
    byStatus,
    bySpecialty,
    byDoctor
  ] = await Promise.all([
    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: 1 }
        }
      }
    ]),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$specialty',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'specialties',
          localField: '_id',
          foreignField: '_id',
          as: 'specialty'
        }
      },
      { $unwind: '$specialty' },
      {
        $project: {
          _id: 0,
          category: '$specialty.name',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ]),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$doctor',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'doctors',
          localField: '_id',
          foreignField: '_id',
          as: 'doctor'
        }
      },
      { $unwind: '$doctor' },
      {
        $project: {
          _id: 0,
          category: {
            $concat: [
              '$doctor.firstName',
              ' ',
              '$doctor.lastName'
            ]
          },
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  return {
    columns: ['Categoría', 'Cantidad'],

    rows: byStatus.map((item) => ({
      category: item._id,
      count: item.count
    })),

    summary: {
      total: summary[0]?.total || 0,

      pending:
        byStatus.find(
          (item) => item._id === 'Pendiente'
        )?.count || 0,

      confirmed:
        byStatus.find(
          (item) => item._id === 'Confirmada'
        )?.count || 0,

      attended:
        byStatus.find(
          (item) => item._id === 'Atendida'
        )?.count || 0,

      cancelled:
        byStatus.find(
          (item) => item._id === 'Cancelada'
        )?.count || 0,

      noShow:
        byStatus.find(
          (item) => item._id === 'No asistió'
        )?.count || 0
    },

    secondary: bySpecialty,

    tertiary: byDoctor
  };
};

const getConsultationsReport = async ({
  dateRange,
  doctorIds
}) => {
  const match = {
    ...buildCommonDateMatch('date', dateRange)
  };

  if (doctorIds) {
    match.doctor = {
      $in: doctorIds
    };
  }

  const [
    summary,
    byDoctor,
    byDiagnosis
  ] = await Promise.all([
    Consultation.countDocuments(match),

    Consultation.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$doctor',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'doctors',
          localField: '_id',
          foreignField: '_id',
          as: 'doctor'
        }
      },
      { $unwind: '$doctor' },
      {
        $project: {
          _id: 0,
          category: {
            $concat: [
              '$doctor.firstName',
              ' ',
              '$doctor.lastName'
            ]
          },
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ]),

    Consultation.aggregate([
      {
        $match: {
          ...match,
          diagnosis: {
            $ne: null
          }
        }
      },
      {
        $group: {
          _id: '$diagnosis',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'diagnoses',
          localField: '_id',
          foreignField: '_id',
          as: 'diagnosis'
        }
      },
      { $unwind: '$diagnosis' },
      {
        $project: {
          _id: 0,
          category: '$diagnosis.name',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  return {
    columns: ['Categoría', 'Cantidad'],

    rows: byDoctor,

    summary: {
      total: summary
    },

    secondary: byDiagnosis
  };
};

const getDiagnosesReport = async ({
  dateRange,
  status
}) => {
  const match = {};

  if (status) {
    match.status = status;
  }

  if (dateRange) {
    match.createdAt = dateRange;
  }

  const [
    total,
    diagnoses
  ] = await Promise.all([
    Diagnosis.countDocuments(match),

    Consultation.aggregate([
      {
        $match: {
          diagnosis: {
            $ne: null
          },

          ...buildCommonDateMatch(
            'date',
            dateRange
          )
        }
      },
      {
        $group: {
          _id: '$diagnosis',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'diagnoses',
          localField: '_id',
          foreignField: '_id',
          as: 'diagnosis'
        }
      },
      { $unwind: '$diagnosis' },
      {
        $project: {
          _id: 0,
          category: '$diagnosis.name',
          code: '$diagnosis.code',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  return {
    columns: [
      'Diagnóstico',
      'Código',
      'Consultas'
    ],

    rows: diagnoses,

    summary: {
      totalRegistered: total,

      totalUsed: diagnoses.reduce(
        (sum, item) => sum + item.count,
        0
      )
    }
  };
};

const getTreatmentsReport = async ({
  dateRange,
  doctorIds,
  status
}) => {
  const match = {
    ...buildCommonDateMatch(
      'startDate',
      dateRange
    )
  };

  if (doctorIds) {
    match.doctor = {
      $in: doctorIds
    };
  }

  if (status) {
    match.status = status;
  }

  const [
    total,
    byStatus,
    byMedication
  ] = await Promise.all([
    Treatment.countDocuments(match),

    Treatment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]),

    Treatment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$medication',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'medications',
          localField: '_id',
          foreignField: '_id',
          as: 'medication'
        }
      },
      { $unwind: '$medication' },
      {
        $project: {
          _id: 0,
          category: '$medication.name',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  return {
    columns: [
      'Medicamento',
      'Tratamientos'
    ],

    rows: byMedication,

    summary: {
      total,

      active:
        byStatus.find(
          (item) => item._id === 'Activo'
        )?.count || 0,

      finished:
        byStatus.find(
          (item) => item._id === 'Finalizado'
        )?.count || 0,

      suspended:
        byStatus.find(
          (item) => item._id === 'Suspendido'
        )?.count || 0
    },

    secondary: byStatus.map((item) => ({
      category: item._id,
      count: item.count
    }))
  };
};

const getHospitalizationsReport = async ({
  dateRange,
  doctorIds,
  status
}) => {
  const match = {
    ...buildCommonDateMatch(
      'admissionDate',
      dateRange
    )
  };

  if (doctorIds) {
    match.doctor = {
      $in: doctorIds
    };
  }

  if (status) {
    match.status = status;
  }

  const [
    summary,
    byStatus,
    byDiagnosis
  ] = await Promise.all([
    Hospitalization.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,

          total: {
            $sum: 1
          },

          averageStay: {
            $avg: {
              $cond: [
                {
                  $ne: [
                    '$dischargeDate',
                    null
                  ]
                },
                {
                  $divide: [
                    {
                      $subtract: [
                        '$dischargeDate',
                        '$admissionDate'
                      ]
                    },
                    86400000
                  ]
                },
                {
                  $divide: [
                    {
                      $subtract: [
                        new Date(),
                        '$admissionDate'
                      ]
                    },
                    86400000
                  ]
                }
              ]
            }
          }
        }
      }
    ]),

    Hospitalization.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]),

    Hospitalization.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$diagnosis',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'diagnoses',
          localField: '_id',
          foreignField: '_id',
          as: 'diagnosis'
        }
      },
      { $unwind: '$diagnosis' },
      {
        $project: {
          _id: 0,
          category: '$diagnosis.name',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  const totalBeds = 100;

  const hospitalized =
    byStatus.find(
      (item) =>
        item._id === 'Hospitalizado'
    )?.count || 0;

  return {
    columns: [
      'Categoría',
      'Cantidad'
    ],

    rows: byStatus.map((item) => ({
      category: item._id,
      count: item.count
    })),

    summary: {
      total: summary[0]?.total || 0,

      averageStay: Number(
        (
          summary[0]?.averageStay || 0
        ).toFixed(2)
      ),

      hospitalized,

      availableBeds: Math.max(
        totalBeds - hospitalized,
        0
      ),

      occupancyRate: Number(
        (
          (hospitalized / totalBeds) *
          100
        ).toFixed(2)
      )
    },

    secondary: byDiagnosis
  };
};

const getPaymentsReport = async ({
  dateRange,
  status
}) => {
  const match = {
    ...buildCommonDateMatch(
      'date',
      dateRange
    )
  };

  if (status) {
    match.status = status;
  }

  const [
    summary,
    byService,
    byMethod,
    byStatus
  ] = await Promise.all([
    Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: {
            $sum: '$amount'
          },
          count: {
            $sum: 1
          }
        }
      }
    ]),

    Payment.aggregate([
      {
        $match: {
          ...match,
          status: 'Pagado'
        }
      },
      {
        $group: {
          _id: '$serviceType',
          total: {
            $sum: '$amount'
          },
          count: {
            $sum: 1
          }
        }
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          total: 1,
          count: 1
        }
      },
      {
        $sort: {
          total: -1
        }
      }
    ]),

    Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$paymentMethod',
          count: {
            $sum: 1
          },
          total: {
            $sum: '$amount'
          }
        }
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          total: 1,
          count: 1
        }
      },
      {
        $sort: {
          total: -1
        }
      }
    ]),

    Payment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: {
            $sum: 1
          },
          total: {
            $sum: '$amount'
          }
        }
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          total: 1,
          count: 1
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ])
  ]);

  const paidTotal = byService.reduce(
    (sum, item) =>
      sum + item.total,
    0
  );

  return {
    columns: [
      'Servicio',
      'Pagos',
      'Total pagado'
    ],

    rows: byService,

    summary: {
      totalRecords:
        summary[0]?.count || 0,

      totalAmount:
        summary[0]?.total || 0,

      paidAmount: paidTotal
    },

    secondary: byMethod,

    tertiary: byStatus
  };
};

const getOccupancyReport = async ({
  dateRange
}) => {
  const match = {
    ...buildCommonDateMatch(
      'admissionDate',
      dateRange
    )
  };

  const [
    statusData,
    totalAdmissions
  ] = await Promise.all([
    Hospitalization.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: {
            $sum: 1
          }
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ]),

    Hospitalization.countDocuments(match)
  ]);

  const totalBeds = 100;

  const occupied =
    statusData.find(
      (item) =>
        item._id === 'Hospitalizado'
    )?.count || 0;

  return {
    columns: [
      'Indicador',
      'Valor'
    ],

    rows: [
      {
        category: 'Camas totales',
        count: totalBeds
      },
      {
        category: 'Camas ocupadas',
        count: occupied
      },
      {
        category: 'Camas disponibles',
        count: Math.max(
          totalBeds - occupied,
          0
        )
      },
      {
        category: 'Porcentaje de ocupación',
        count: Number(
          (
            (occupied / totalBeds) *
            100
          ).toFixed(2)
        )
      },
      {
        category: 'Ingresos hospitalarios',
        count: totalAdmissions
      }
    ],

    summary: {
      totalBeds,

      occupied,

      available: Math.max(
        totalBeds - occupied,
        0
      ),

      occupancyRate: Number(
        (
          (occupied / totalBeds) *
          100
        ).toFixed(2)
      )
    }
  };
};

const getCancellationsReport = async ({
  dateRange,
  doctorIds,
  specialty
}) => {
  const match = {
    status: 'Cancelada',

    ...buildCommonDateMatch(
      'date',
      dateRange
    )
  };

  if (doctorIds) {
    match.doctor = {
      $in: doctorIds
    };
  }

  if (specialty) {
    match.specialty = specialty;
  }

  const [
    total,
    bySpecialty,
    byDoctor
  ] = await Promise.all([
    Appointment.countDocuments(match),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$specialty',
          count: {
            $sum: 1
          }
        }
      },
      {
        $lookup: {
          from: 'specialties',
          localField: '_id',
          foreignField: '_id',
          as: 'specialty'
        }
      },
      { $unwind: '$specialty' },
      {
        $project: {
          _id: 0,
          category: '$specialty.name',
          count: 1
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ]),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$doctor',
          count: {
            $sum: 1
          }
        }
      },
      {
        $lookup: {
          from: 'doctors',
          localField: '_id',
          foreignField: '_id',
          as: 'doctor'
        }
      },
      { $unwind: '$doctor' },
      {
        $project: {
          _id: 0,
          category: {
            $concat: [
              '$doctor.firstName',
              ' ',
              '$doctor.lastName'
            ]
          },
          count: 1
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ])
  ]);

  return {
    columns: [
      'Categoría',
      'Cancelaciones'
    ],

    rows: bySpecialty,

    summary: {
      total
    },

    secondary: byDoctor
  };
};

const getDemandReport = async ({
  dateRange,
  doctorIds,
  specialty
}) => {
  const match = {
    ...buildCommonDateMatch(
      'date',
      dateRange
    )
  };

  if (doctorIds) {
    match.doctor = {
      $in: doctorIds
    };
  }

  if (specialty) {
    match.specialty = specialty;
  }

  const [
    byDate,
    bySpecialty,
    byHour
  ] = await Promise.all([
    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$date'
            }
          },
          count: {
            $sum: 1
          }
        }
      },
      {
        $sort: {
          _id: 1
        }
      }
    ]),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$specialty',
          count: {
            $sum: 1
          }
        }
      },
      {
        $lookup: {
          from: 'specialties',
          localField: '_id',
          foreignField: '_id',
          as: 'specialty'
        }
      },
      { $unwind: '$specialty' },
      {
        $project: {
          _id: 0,
          category: '$specialty.name',
          count: 1
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ]),

    Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$time',
          count: {
            $sum: 1
          }
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ])
  ]);

  return {
    columns: [
      'Fecha',
      'Citas'
    ],

    rows: byDate.map((item) => ({
      category: item._id,
      count: item.count
    })),

    summary: {
      total: byDate.reduce(
        (sum, item) =>
          sum + item.count,
        0
      ),

      peakHour:
        byHour[0]?._id ||
        'Sin datos',

      peakHourCount:
        byHour[0]?.count || 0
    },

    secondary: bySpecialty,

    tertiary: byHour.map((item) => ({
      category: item._id,
      count: item.count
    }))
  };
};

// @desc Generar reportes desde MongoDB
// @route GET /api/reports
const getReport = async (
  req,
  res,
  next
) => {
  try {
    const {
      type = 'appointments',
      dateFrom,
      dateTo,
      specialty,
      doctor,
      status
    } = req.query;

    if (!REPORT_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message:
          `Tipo de reporte no válido. Tipos disponibles: ${REPORT_TYPES.join(', ')}`
      });
    }

    const dateRange = parseDateRange(
      dateFrom,
      dateTo
    );

    const doctorIds =
      await getDoctorIdsByFilters({
        doctor,
        specialty
      });

    let report;

    switch (type) {
      case 'patients':
        report = await getPatientsReport({
          dateRange,
          status
        });
        break;

      case 'appointments':
        report =
          await getAppointmentsReport({
            dateRange,
            doctorIds,
            specialty,
            status
          });
        break;

      case 'consultations':
        report =
          await getConsultationsReport({
            dateRange,
            doctorIds
          });
        break;

      case 'diagnoses':
        report =
          await getDiagnosesReport({
            dateRange,
            status
          });
        break;

      case 'treatments':
        report =
          await getTreatmentsReport({
            dateRange,
            doctorIds,
            status
          });
        break;

      case 'hospitalizations':
        report =
          await getHospitalizationsReport({
            dateRange,
            doctorIds,
            status
          });
        break;

      case 'payments':
        report =
          await getPaymentsReport({
            dateRange,
            status
          });
        break;

      case 'occupancy':
        report =
          await getOccupancyReport({
            dateRange
          });
        break;

      case 'cancellations':
        report =
          await getCancellationsReport({
            dateRange,
            doctorIds,
            specialty
          });
        break;

      case 'demand':
        report =
          await getDemandReport({
            dateRange,
            doctorIds,
            specialty
          });
        break;

      default:
        report = null;
    }

    res.status(200).json({
      success: true,

      data: {
        type,

        filters: {
          dateFrom: dateFrom || '',
          dateTo: dateTo || '',
          specialty: specialty || '',
          doctor: doctor || '',
          status: status || ''
        },

        ...report
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReport
};