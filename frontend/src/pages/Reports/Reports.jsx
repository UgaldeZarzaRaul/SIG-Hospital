import {
  useEffect,
  useMemo,
  useState
} from 'react';

import api from '../../api/axiosClient';
import reportService from '../../services/reportService';

import './Reports.css';

const REPORT_OPTIONS = [
  {
    value: 'patients',
    label: 'Pacientes'
  },
  {
    value: 'appointments',
    label: 'Citas'
  },
  {
    value: 'consultations',
    label: 'Consultas'
  },
  {
    value: 'diagnoses',
    label: 'Diagnósticos'
  },
  {
    value: 'treatments',
    label: 'Tratamientos'
  },
  {
    value: 'hospitalizations',
    label: 'Hospitalización'
  },
  {
    value: 'payments',
    label: 'Pagos'
  },
  {
    value: 'occupancy',
    label: 'Ocupación'
  },
  {
    value: 'cancellations',
    label: 'Cancelaciones'
  },
  {
    value: 'demand',
    label: 'Demanda'
  }
];

const STATUS_OPTIONS = {
  patients: [
    ['Activo', 'Activos'],
    ['Inactivo', 'Inactivos']
  ],

  appointments: [
    ['Pendiente', 'Pendiente'],
    ['Confirmada', 'Confirmadas'],
    ['Atendida', 'Atendidas'],
    ['Cancelada', 'Canceladas'],
    ['No asistió', 'No asistió']
  ],

  diagnoses: [
    ['Activo', 'Activos'],
    ['Inactivo', 'Inactivos']
  ],

  treatments: [
    ['Activo', 'Activos'],
    ['Finalizado', 'Finalizados'],
    ['Suspendido', 'Suspendidos']
  ],

  hospitalizations: [
    ['Hospitalizado', 'Hospitalizados'],
    ['Alta médica', 'Altas médicas'],
    ['Cancelado', 'Cancelados']
  ],

  payments: [
    ['Pendiente', 'Pendientes'],
    ['Pagado', 'Pagados'],
    ['Cancelado', 'Cancelados']
  ]
};

const formatCurrency = (value) =>
  new Intl.NumberFormat(
    'es-MX',
    {
      style: 'currency',
      currency: 'MXN'
    }
  ).format(
    Number(value) || 0
  );

const formatNumber = (value) =>
  new Intl.NumberFormat(
    'es-MX'
  ).format(
    Number(value) || 0
  );

const formatValue = (
  value,
  column = ''
) => {
  if (
    typeof value !== 'number'
  ) {
    return value ?? '-';
  }

  if (
    column
      .toLowerCase()
      .includes('total') ||
    column
      .toLowerCase()
      .includes('monto')
  ) {
    return formatCurrency(value);
  }

  return formatNumber(value);
};

const REPORT_DESCRIPTION = {
  patients:
    'Resumen de pacientes registrados por estado.',

  appointments:
    'Distribución de citas por estado, especialidad y médico.',

  consultations:
    'Consultas realizadas y diagnósticos asociados.',

  diagnoses:
    'Diagnósticos registrados y frecuencia de uso en consultas.',

  treatments:
    'Tratamientos registrados y medicamentos utilizados.',

  hospitalizations:
    'Ingresos hospitalarios, estados y estancia promedio.',

  payments:
    'Pagos registrados, ingresos por servicio y método.',

  occupancy:
    'Estado actual de camas y ocupación hospitalaria.',

  cancellations:
    'Citas canceladas agrupadas por especialidad y médico.',

  demand:
    'Demanda de citas por fecha, especialidad y horario.'
};

const secondaryTitle = {
  patients:
    'Pacientes por sexo',

  appointments:
    'Citas por especialidad',

  consultations:
    'Diagnósticos de las consultas',

  treatments:
    'Tratamientos por estado',

  hospitalizations:
    'Hospitalizaciones por diagnóstico',

  payments:
    'Pagos por método',

  cancellations:
    'Cancelaciones por médico',

  demand:
    'Demanda por especialidad'
};

const tertiaryTitle = {
  appointments:
    'Citas por médico',

  payments:
    'Resumen por estado',

  demand:
    'Demanda por horario'
};

const getSummaryCards = (
  type,
  summary = {}
) => {
  const definitions = {
    patients: [
      ['Total', summary.total],
      ['Activos', summary.active],
      ['Inactivos', summary.inactive]
    ],

    appointments: [
      ['Total', summary.total],
      ['Atendidas', summary.attended],
      ['Canceladas', summary.cancelled],
      ['No asistió', summary.noShow]
    ],

    consultations: [
      [
        'Total de consultas',
        summary.total
      ]
    ],

    diagnoses: [
      [
        'Diagnósticos registrados',
        summary.totalRegistered
      ],
      [
        'Diagnósticos utilizados',
        summary.totalUsed
      ]
    ],

    treatments: [
      ['Total', summary.total],
      ['Activos', summary.active],
      ['Finalizados', summary.finished],
      ['Suspendidos', summary.suspended]
    ],

    hospitalizations: [
      [
        'Total de ingresos',
        summary.total
      ],
      [
        'Hospitalizados',
        summary.hospitalized
      ],
      [
        'Estancia promedio',
        `${summary.averageStay || 0} días`
      ],
      [
        'Ocupación',
        `${summary.occupancyRate || 0}%`
      ]
    ],

    payments: [
      [
        'Registros',
        summary.totalRecords
      ],
      [
        'Monto registrado',
        formatCurrency(
          summary.totalAmount
        )
      ],
      [
        'Total pagado',
        formatCurrency(
          summary.paidAmount
        )
      ]
    ],

    occupancy: [
      [
        'Camas totales',
        summary.totalBeds
      ],
      [
        'Camas ocupadas',
        summary.occupied
      ],
      [
        'Camas disponibles',
        summary.available
      ],
      [
        'Ocupación',
        `${summary.occupancyRate || 0}%`
      ]
    ],

    cancellations: [
      [
        'Cancelaciones',
        summary.total
      ]
    ],

    demand: [
      [
        'Citas',
        summary.total
      ],
      [
        'Hora de mayor demanda',
        summary.peakHour
      ],
      [
        'Citas en hora pico',
        summary.peakHourCount
      ]
    ]
  };

  return definitions[type] || [];
};

const ReportTable = ({
  title,
  columns,
  rows
}) => {
  if (!rows?.length) {
    return (
      <section className="report-section">
        <div className="report-section-header">
          <h2>{title}</h2>
        </div>

        <div className="report-empty">
          Sin datos para los filtros seleccionados.
        </div>
      </section>
    );
  }

  return (
    <section className="report-section">
      <div className="report-section-header">
        <h2>{title}</h2>
      </div>

      <div className="report-table-wrapper">
        <table className="report-table">
          <thead>
            <tr>
              {columns.map(
                (column) => (
                  <th key={column}>
                    {column}
                  </th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {rows.map(
              (row, index) => (
                <tr
                  key={`${
                    row.category ||
                    row.code ||
                    index
                  }-${index}`}
                >
                  {columns.map(
                    (column) => {
                      let value;

                      if (
                        column ===
                          'Categoría' ||
                        column === 'Fecha'
                      ) {
                        value =
                          row.category;
                      } else if (
                        column ===
                        'Diagnóstico'
                      ) {
                        value =
                          row.category;
                      } else if (
                        column ===
                        'Código'
                      ) {
                        value =
                          row.code;
                      } else if (
                        column ===
                          'Cantidad' ||
                        column ===
                          'Consultas'
                      ) {
                        value =
                          row.count;
                      } else if (
                        column ===
                        'Cancelaciones'
                      ) {
                        value =
                          row.count;
                      } else if (
                        column === 'Citas'
                      ) {
                        value =
                          row.count;
                      } else if (
                        column === 'Pagos'
                      ) {
                        value =
                          row.count;
                      } else if (
                        column ===
                        'Total pagado'
                      ) {
                        value =
                          row.total;
                      } else {
                        value =
                          row[column];
                      }

                      return (
                        <td key={column}>
                          {formatValue(
                            value,
                            column
                          )}
                        </td>
                      );
                    }
                  )}
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const Reports = () => {
  const [
    reportType,
    setReportType
  ] = useState(
    'appointments'
  );

  const [
    dateFrom,
    setDateFrom
  ] = useState('');

  const [
    dateTo,
    setDateTo
  ] = useState('');

  const [
    specialty,
    setSpecialty
  ] = useState('');

  const [
    doctor,
    setDoctor
  ] = useState('');

  const [
    status,
    setStatus
  ] = useState('');

  const [
    specialties,
    setSpecialties
  ] = useState([]);

  const [
    doctors,
    setDoctors
  ] = useState([]);

  const [
    report,
    setReport
  ] = useState(null);

  const [
    loadingOptions,
    setLoadingOptions
  ] = useState(true);

  const [
    loadingReport,
    setLoadingReport
  ] = useState(false);

  const [
    error,
    setError
  ] = useState('');

  const loadOptions =
    async () => {
      setLoadingOptions(true);

      try {
        const [
          specialtiesResponse,
          doctorsResponse
        ] = await Promise.all([
          api.get(
            '/specialties',
            {
              params: {
                status: 'Activo'
              }
            }
          ),

          api.get(
            '/doctors',
            {
              params: {
                status: 'Activo',
                page: 1,
                limit: 1000
              }
            }
          )
        ]);

        setSpecialties(
          specialtiesResponse.data.data ||
            []
        );

        setDoctors(
          doctorsResponse.data.data
            ?.doctors || []
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            'No se pudieron cargar los filtros del reporte'
        );
      } finally {
        setLoadingOptions(false);
      }
    };

  const loadReport =
    async () => {
      if (
        dateFrom &&
        dateTo &&
        dateFrom > dateTo
      ) {
        setError(
          'La fecha inicial no puede ser posterior a la fecha final.'
        );

        return;
      }

      setLoadingReport(true);
      setError('');

      try {
        const response =
          await reportService.getReport({
            type: reportType,
            dateFrom:
              dateFrom || undefined,
            dateTo:
              dateTo || undefined,
            specialty:
              specialty || undefined,
            doctor:
              doctor || undefined,
            status:
              status || undefined
          });

        setReport(
          response.data
        );
      } catch (err) {
        setReport(null);

        setError(
          err.response?.data?.message ||
            'No se pudo generar el reporte'
        );
      } finally {
        setLoadingReport(false);
      }
    };

  useEffect(() => {
    loadOptions();
  }, []);

  useEffect(() => {
    setStatus('');
    setReport(null);
  }, [reportType]);

  useEffect(() => {
    loadReport();
  }, [reportType]);

  const availableStatuses =
    STATUS_OPTIONS[
      reportType
    ] || [];

  const selectedSpecialty =
    useMemo(
      () =>
        specialties.find(
          (item) =>
            item._id ===
            specialty
        ),
      [
        specialties,
        specialty
      ]
    );

  const selectedDoctor =
    useMemo(
      () =>
        doctors.find(
          (item) =>
            item._id ===
            doctor
        ),
      [
        doctors,
        doctor
      ]
    );

  const summaryCards =
    getSummaryCards(
      reportType,
      report?.summary || {}
    );

  const showDoctorFilter =
    [
      'appointments',
      'consultations',
      'treatments',
      'hospitalizations',
      'cancellations',
      'demand'
    ].includes(reportType);

  const showSpecialtyFilter =
    [
      'appointments',
      'cancellations',
      'demand'
    ].includes(reportType);

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <h1>Reportes</h1>

          <p>
            Genera reportes dinámicos utilizando la información almacenada en MongoDB.
          </p>
        </div>
      </div>

      <section className="report-filters-card">
        <div className="report-filters-title">
          <div>
            <h2>
              Configuración del reporte
            </h2>

            <span>
              {
                REPORT_DESCRIPTION[
                  reportType
                ]
              }
            </span>
          </div>

          <button
            type="button"
            className="report-clear-button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
              setSpecialty('');
              setDoctor('');
              setStatus('');
            }}
          >
            Limpiar filtros
          </button>
        </div>

        <div className="report-filters-grid">
          <label>
            <span>
              Tipo de reporte
            </span>

            <select
              value={reportType}
              onChange={(event) =>
                setReportType(
                  event.target.value
                )
              }
            >
              {REPORT_OPTIONS.map(
                (option) => (
                  <option
                    key={
                      option.value
                    }
                    value={
                      option.value
                    }
                  >
                    {option.label}
                  </option>
                )
              )}
            </select>
          </label>

          <label>
            <span>
              Fecha inicial
            </span>

            <input
              type="date"
              value={dateFrom}
              onChange={(event) =>
                setDateFrom(
                  event.target.value
                )
              }
            />
          </label>

          <label>
            <span>
              Fecha final
            </span>

            <input
              type="date"
              value={dateTo}
              onChange={(event) =>
                setDateTo(
                  event.target.value
                )
              }
            />
          </label>

          <label>
            <span>
              Estado
            </span>

            <select
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value
                )
              }
              disabled={
                !availableStatuses.length
              }
            >
              <option value="">
                Todos los estados
              </option>

              {availableStatuses.map(
                ([value, label]) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {label}
                  </option>
                )
              )}
            </select>
          </label>

          <label>
            <span>
              Especialidad
            </span>

            <select
              value={specialty}
              onChange={(event) => {
                setSpecialty(
                  event.target.value
                );

                setDoctor('');
              }}
              disabled={
                !showSpecialtyFilter ||
                loadingOptions
              }
            >
              <option value="">
                Todas las especialidades
              </option>

              {specialties.map(
                (item) => (
                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.name}
                  </option>
                )
              )}
            </select>
          </label>

          <label>
            <span>
              Médico
            </span>

            <select
              value={doctor}
              onChange={(event) =>
                setDoctor(
                  event.target.value
                )
              }
              disabled={
                !showDoctorFilter ||
                loadingOptions
              }
            >
              <option value="">
                Todos los médicos
              </option>

              {doctors
                .filter(
                  (item) =>
                    !specialty ||
                    item.specialty?._id ===
                      specialty
                )
                .map(
                  (item) => (
                    <option
                      key={item._id}
                      value={item._id}
                    >
                      Dr.{' '}
                      {
                        item.firstName
                      }{' '}
                      {
                        item.lastName
                      }
                    </option>
                  )
                )}
            </select>
          </label>
        </div>

        {(selectedSpecialty ||
          selectedDoctor) && (
          <div className="selected-filters">
            {selectedSpecialty && (
              <span>
                Especialidad:{' '}
                {
                  selectedSpecialty.name
                }
              </span>
            )}

            {selectedDoctor && (
              <span>
                Médico: Dr.{' '}
                {
                  selectedDoctor.firstName
                }{' '}
                {
                  selectedDoctor.lastName
                }
              </span>
            )}
          </div>
        )}

        <div className="report-filter-actions">
          <button
            type="button"
            className="report-generate-button"
            onClick={loadReport}
            disabled={
              loadingReport ||
              loadingOptions
            }
          >
            {loadingReport
              ? 'Generando...'
              : 'Generar reporte'}
          </button>
        </div>
      </section>

      {error && (
        <div className="report-alert">
          {error}
        </div>
      )}

      {loadingReport ? (
        <div className="report-loading">
          Consultando información...
        </div>
      ) : report ? (
        <>
          <div className="report-summary-grid">
            {summaryCards.map(
              ([label, value]) => (
                <div
                  className="report-summary-card"
                  key={label}
                >
                  <span>
                    {label}
                  </span>

                  <strong>
                    {value ?? '-'}
                  </strong>
                </div>
              )
            )}
          </div>

          <ReportTable
            title={
              REPORT_OPTIONS.find(
                (item) =>
                  item.value ===
                  reportType
              )?.label ||
              'Reporte'
            }
            columns={
              report.columns || []
            }
            rows={
              report.rows || []
            }
          />

          {report.secondary
            ?.length > 0 && (
            <ReportTable
              title={
                secondaryTitle[
                  reportType
                ] || 'Desglose'
              }
              columns={[
                'Categoría',
                reportType ===
                'payments'
                  ? 'Pagos'
                  : 'Cantidad'
              ]}
              rows={
                report.secondary
              }
            />
          )}

          {report.tertiary
            ?.length > 0 && (
            <ReportTable
              title={
                tertiaryTitle[
                  reportType
                ] ||
                'Detalle adicional'
              }
              columns={[
                'Categoría',
                reportType ===
                'payments'
                  ? 'Pagos'
                  : 'Cantidad'
              ]}
              rows={
                report.tertiary
              }
            />
          )}
        </>
      ) : (
        <div className="report-empty report-empty-main">
          Configura los filtros y genera un reporte.
        </div>
      )}
    </div>
  );
};

export default Reports;