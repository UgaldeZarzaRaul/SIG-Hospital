const Appointment = require('../models/Appointment');
const Consultation = require('../models/Consultation');
const Diagnosis = require('../models/Diagnosis');
const Treatment = require('../models/Treatment');
const Hospitalization = require('../models/Hospitalization');
const Payment = require('../models/Payment');

const parseDateRange = (
  dateFrom,
  dateTo
) => {
  const range = {};

  if (dateFrom) {
    const start = new Date(
      `${dateFrom}T00:00:00`
    );

    if (Number.isNaN(start.getTime())) {
      throw new Error(
        'La fecha inicial no es válida'
      );
    }

    range.$gte = start;
  }

  if (dateTo) {
    const end = new Date(
      `${dateTo}T23:59:59.999`
    );

    if (Number.isNaN(end.getTime())) {
      throw new Error(
        'La fecha final no es válida'
      );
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

  return Object.keys(range).length
    ? range
    : null;
};

const getDateMatch = (
  field,
  dateRange
) => {
  if (!dateRange) {
    return {};
  }

  return {
    [field]: dateRange
  };
};

const getAnalytics = async (
  req,
  res,
  next
) => {
  try {
    const {
      dateFrom,
      dateTo,
      specialty,
      doctor
    } = req.query;

    const dateRange =
      parseDateRange(
        dateFrom,
        dateTo
      );

    const appointmentMatch = {
      ...getDateMatch(
        'date',
        dateRange
      )
    };

    if (specialty) {
      appointmentMatch.specialty =
        specialty;
    }

    if (doctor) {
      appointmentMatch.doctor =
        doctor;
    }

    const consultationMatch = {
      ...getDateMatch(
        'date',
        dateRange
      )
    };

    if (doctor) {
      consultationMatch.doctor =
        doctor;
    }

    const treatmentMatch = {
      ...getDateMatch(
        'startDate',
        dateRange
      )
    };

    if (doctor) {
      treatmentMatch.doctor =
        doctor;
    }

    const hospitalizationMatch = {
      ...getDateMatch(
        'admissionDate',
        dateRange
      )
    };

    if (doctor) {
      hospitalizationMatch.doctor =
        doctor;
    }

    const paymentMatch = {
      ...getDateMatch(
        'date',
        dateRange
      )
    };

    const [
      appointmentsByMonth,
      appointmentsBySpecialty,
      appointmentsByHour,
      cancellations,
      frequentDiagnoses,
      usedMedications,
      hospitalOccupancy,
      consultationsByDoctor,
      patientsByAge,
      costsByService,
      appointmentsByDay
    ] = await Promise.all([
      Appointment.aggregate([
        {
          $match:
            appointmentMatch
        },

        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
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
        {
          $match:
            appointmentMatch
        },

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
            as: 'specialtyData'
          }
        },

        {
          $unwind: {
            path: '$specialtyData',
            preserveNullAndEmptyArrays: true
          }
        },

        {
          $project: {
            _id: 0,

            name: {
              $ifNull: [
                '$specialtyData.name',
                'Sin especialidad'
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
      ]),

      Appointment.aggregate([
        {
          $match:
            appointmentMatch
        },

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
      ]),

      Appointment.aggregate([
        {
          $match: {
            ...appointmentMatch,
            status: 'Cancelada'
          }
        },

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

      Consultation.aggregate([
        {
          $match: {
            ...consultationMatch,

            diagnosis: {
              $ne: null
            }
          }
        },

        {
          $group: {
            _id: '$diagnosis',
            count: {
              $sum: 1
            }
          }
        },

        {
          $lookup: {
            from: 'diagnoses',
            localField: '_id',
            foreignField: '_id',
            as: 'diagnosisData'
          }
        },

        {
          $unwind: {
            path: '$diagnosisData',
            preserveNullAndEmptyArrays: true
          }
        },

        {
          $project: {
            _id: 0,

            name: {
              $ifNull: [
                '$diagnosisData.name',
                'Sin diagnóstico'
              ]
            },

            count: 1
          }
        },

        {
          $sort: {
            count: -1
          }
        },

        {
          $limit: 10
        }
      ]),

      Treatment.aggregate([
        {
          $match:
            treatmentMatch
        },

        {
          $group: {
            _id: '$medication',
            count: {
              $sum: 1
            }
          }
        },

        {
          $lookup: {
            from: 'medications',
            localField: '_id',
            foreignField: '_id',
            as: 'medicationData'
          }
        },

        {
          $unwind: {
            path: '$medicationData',
            preserveNullAndEmptyArrays: true
          }
        },

        {
          $project: {
            _id: 0,

            name: {
              $ifNull: [
                '$medicationData.name',
                'Sin medicamento'
              ]
            },

            count: 1
          }
        },

        {
          $sort: {
            count: -1
          }
        },

        {
          $limit: 10
        }
      ]),

      Hospitalization.aggregate([
        {
          $match:
            hospitalizationMatch
        },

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

      Consultation.aggregate([
        {
          $match:
            consultationMatch
        },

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
            as: 'doctorData'
          }
        },

        {
          $unwind: {
            path: '$doctorData',
            preserveNullAndEmptyArrays: true
          }
        },

        {
          $project: {
            _id: 0,

            name: {
              $concat: [
                {
                  $ifNull: [
                    '$doctorData.firstName',
                    ''
                  ]
                },

                ' ',

                {
                  $ifNull: [
                    '$doctorData.lastName',
                    ''
                  ]
                }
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
      ]),

      Appointment.aggregate([
        {
          $match:
            appointmentMatch
        },

        {
          $lookup: {
            from: 'patients',
            localField: 'patient',
            foreignField: '_id',
            as: 'patientData'
          }
        },

        {
          $unwind: {
            path: '$patientData',
            preserveNullAndEmptyArrays: false
          }
        },

        {
          $project: {
            age: {
              $floor: {
                $divide: [
                  {
                    $subtract: [
                      '$date',
                      '$patientData.birthDate'
                    ]
                  },
                  31557600000
                ]
              }
            }
          }
        },

        {
          $group: {
            _id: {
              $switch: {
                branches: [
                  {
                    case: {
                      $lt: [
                        '$age',
                        18
                      ]
                    },

                    then: '0-17'
                  },

                  {
                    case: {
                      $lt: [
                        '$age',
                        30
                      ]
                    },

                    then: '18-29'
                  },

                  {
                    case: {
                      $lt: [
                        '$age',
                        45
                      ]
                    },

                    then: '30-44'
                  },

                  {
                    case: {
                      $lt: [
                        '$age',
                        60
                      ]
                    },

                    then: '45-59'
                  }
                ],

                default: '60+'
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

      Payment.aggregate([
        {
          $match:
            paymentMatch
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

            name: {
              $ifNull: [
                '$_id',
                'Sin servicio'
              ]
            },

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

      Appointment.aggregate([
        {
          $match:
            appointmentMatch
        },

        {
          $group: {
            _id: {
              $dayOfWeek: '$date'
            },

            count: {
              $sum: 1
            }
          }
        },

        {
          $project: {
            _id: 0,

            dayNumber: '$_id',

            count: 1
          }
        },

        {
          $sort: {
            dayNumber: 1
          }
        }
      ])
    ]);

    const dayNames = [
      'Domingo',
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado'
    ];

    const appointmentsByDayFormatted =
      appointmentsByDay.map(
        (item) => ({
          name:
            dayNames[
              item.dayNumber - 1
            ],

          count: item.count
        })
      );

    const totalAppointments =
      appointmentsByMonth.reduce(
        (sum, item) =>
          sum + item.count,
        0
      );

    const totalCancellations =
      cancellations.reduce(
        (sum, item) =>
          sum + item.count,
        0
      );

    const cancellationRate =
      totalAppointments > 0
        ? Number(
            (
              (totalCancellations /
                totalAppointments) *
              100
            ).toFixed(2)
          )
        : 0;

    const totalBeds = 100;

    const occupiedBeds =
      hospitalOccupancy.find(
        (item) =>
          item._id ===
          'Hospitalizado'
      )?.count || 0;

    const occupancyRate =
      Number(
        (
          (occupiedBeds /
            totalBeds) *
          100
        ).toFixed(2)
      );

    const totalPaid =
      costsByService.reduce(
        (sum, item) =>
          sum + item.total,
        0
      );

    const totalPayments =
      costsByService.reduce(
        (sum, item) =>
          sum + item.count,
        0
      );

    const averageCost =
      totalPayments > 0
        ? Number(
            (
              totalPaid /
              totalPayments
            ).toFixed(2)
          )
        : 0;

    const analysis = {
      topSpecialty:
        appointmentsBySpecialty[0]
          ?.name ||
        'Sin datos',

      topSpecialtyCount:
        appointmentsBySpecialty[0]
          ?.count || 0,

      peakHour:
        appointmentsByHour[0]
          ?._id ||
        'Sin datos',

      peakHourCount:
        appointmentsByHour[0]
          ?.count || 0,

      topDay:
        appointmentsByDayFormatted.reduce(
          (best, item) =>
            item.count >
            best.count
              ? item
              : best,
          {
            name: 'Sin datos',
            count: 0
          }
        ),

      topDiagnosis:
        frequentDiagnoses[0]
          ?.name ||
        'Sin datos',

      topDiagnosisCount:
        frequentDiagnoses[0]
          ?.count || 0,

      topMedication:
        usedMedications[0]
          ?.name ||
        'Sin datos',

      topMedicationCount:
        usedMedications[0]
          ?.count || 0,

      topDoctor:
        consultationsByDoctor[0]
          ?.name ||
        'Sin datos',

      topDoctorCount:
        consultationsByDoctor[0]
          ?.count || 0,

      cancellationRate,

      occupiedBeds,

      totalBeds,

      availableBeds: Math.max(
        totalBeds -
          occupiedBeds,
        0
      ),

      occupancyRate,

      averageCost
    };

    res.status(200).json({
      success: true,

      data: {
        filters: {
          dateFrom:
            dateFrom || '',

          dateTo:
            dateTo || '',

          specialty:
            specialty || '',

          doctor:
            doctor || ''
        },

        charts: {
          appointmentsByMonth,

          appointmentsBySpecialty,

          appointmentsByHour,

          cancellations,

          frequentDiagnoses,

          usedMedications,

          hospitalOccupancy,

          consultationsByDoctor,

          patientsByAge,

          costsByService,

          appointmentsByDay:
            appointmentsByDayFormatted
        },

        analysis
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnalytics
};