import {
  useEffect,
  useRef,
  useState
} from 'react';

import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
  Title
} from 'chart.js';

import api from '../../api/axiosClient';
import analyticsService from '../../services/analyticsService';

import './Analysis.css';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
  Title
);

const ChartCard = ({
  title,
  type,
  labels,
  values,
  label,
  format = 'number'
}) => {
  const canvasRef =
    useRef(null);

  const chartRef =
    useRef(null);

  useEffect(() => {
    if (
      !canvasRef.current
    ) {
      return;
    }

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const context =
      canvasRef.current.getContext(
        '2d'
      );

    const formattedValues =
      values.map(
        (value) =>
          Number(value) || 0
      );

    const dataset = {
      label,

      data: formattedValues,

      borderWidth: 2,

      borderRadius:
        type === 'bar'
          ? 5
          : 0,

      tension: 0.3,

      fill:
        type === 'line'
          ? false
          : undefined
    };

    chartRef.current =
      new Chart(
        context,
        {
          type,

          data: {
            labels,

            datasets: [
              dataset
            ]
          },

          options: {
            responsive: true,

            maintainAspectRatio: false,

            interaction: {
              intersect: false,

              mode: 'index'
            },

            plugins: {
              legend: {
                display:
                  type !==
                  'doughnut'
              },

              tooltip: {
                callbacks: {
                  label:
                    (tooltipItem) => {
                      const value =
                        tooltipItem
                          .raw || 0;

                      if (
                        format ===
                        'currency'
                      ) {
                        return `${label}: ${new Intl.NumberFormat(
                          'es-MX',
                          {
                            style:
                              'currency',
                            currency:
                              'MXN'
                          }
                        ).format(
                          value
                        )}`;
                      }

                      return `${label}: ${new Intl.NumberFormat(
                        'es-MX'
                      ).format(
                        value
                      )}`;
                    }
                }
              }
            },

            scales:
              type ===
                'doughnut'
                ? {}
                : {
                    y: {
                      beginAtZero: true,

                      ticks: {
                        precision: 0
                      }
                    }
                  }
          }
        }
      );

    return () => {
      if (
        chartRef.current
      ) {
        chartRef.current.destroy();
      }
    };
  }, [
    labels,
    values,
    type,
    label,
    format
  ]);

  return (
    <section className="analysis-chart-card">
      <div className="analysis-chart-header">
        <h2>{title}</h2>
      </div>

      <div className="analysis-chart-container">
        <canvas
          ref={canvasRef}
        />
      </div>
    </section>
  );
};

const Analysis = () => {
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
    specialties,
    setSpecialties
  ] = useState([]);

  const [
    doctors,
    setDoctors
  ] = useState([]);

  const [
    data,
    setData
  ] = useState(null);

  const [
    loading,
    setLoading
  ] = useState(true);

  const [
    error,
    setError
  ] = useState('');

  const loadOptions =
    async () => {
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
          specialtiesResponse
            .data
            .data || []
        );

        setDoctors(
          doctorsResponse
            .data
            .data
            ?.doctors || []
        );
      } catch (err) {
        setError(
          err.response?.data
            ?.message ||
            'No se pudieron cargar los filtros'
        );
      }
    };

  const loadAnalytics =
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

      setLoading(true);
      setError('');

      try {
        const response =
          await analyticsService.getAnalytics(
            {
              dateFrom:
                dateFrom ||
                undefined,

              dateTo:
                dateTo ||
                undefined,

              specialty:
                specialty ||
                undefined,

              doctor:
                doctor ||
                undefined
            }
          );

        setData(
          response.data
        );
      } catch (err) {
        setData(null);

        setError(
          err.response?.data
            ?.message ||
            'No se pudieron obtener los datos de análisis'
        );
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    loadOptions();
    loadAnalytics();
  }, []);

  const charts =
    data?.charts || {};

  const analysis =
    data?.analysis || {};

  return (
    <div className="analysis-page">
      <div className="analysis-header">
        <div>
          <h1>
            Gráficas y análisis
          </h1>

          <p>
            Visualización y análisis de información obtenida directamente de MongoDB.
          </p>
        </div>
      </div>

      <section className="analysis-filters">
        <div className="analysis-filter">
          <label>
            Fecha inicial
          </label>

          <input
            type="date"
            value={dateFrom}
            onChange={(event) =>
              setDateFrom(
                event.target.value
              )
            }
          />
        </div>

        <div className="analysis-filter">
          <label>
            Fecha final
          </label>

          <input
            type="date"
            value={dateTo}
            onChange={(event) =>
              setDateTo(
                event.target.value
              )
            }
          />
        </div>

        <div className="analysis-filter">
          <label>
            Especialidad
          </label>

          <select
            value={specialty}
            onChange={(event) => {
              setSpecialty(
                event.target.value
              );

              setDoctor('');
            }}
          >
            <option value="">
              Todas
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
        </div>

        <div className="analysis-filter">
          <label>
            Médico
          </label>

          <select
            value={doctor}
            onChange={(event) =>
              setDoctor(
                event.target.value
              )
            }
          >
            <option value="">
              Todos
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
        </div>

        <button
          type="button"
          onClick={
            loadAnalytics
          }
          disabled={loading}
        >
          {loading
            ? 'Cargando...'
            : 'Actualizar análisis'}
        </button>
      </section>

      {error && (
        <div className="analysis-alert">
          {error}
        </div>
      )}

      {!loading &&
        data && (
          <>
            <section className="analysis-indicators">
              <div className="analysis-indicator">
                <span>
                  Mayor demanda
                </span>

                <strong>
                  {
                    analysis.topSpecialty
                  }
                </strong>

                <small>
                  {
                    analysis.topSpecialtyCount
                  }{' '}
                  citas
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Hora de mayor demanda
                </span>

                <strong>
                  {
                    analysis.peakHour
                  }
                </strong>

                <small>
                  {
                    analysis.peakHourCount
                  }{' '}
                  citas
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Día con más citas
                </span>

                <strong>
                  {
                    analysis.topDay
                      ?.name
                  }
                </strong>

                <small>
                  {
                    analysis.topDay
                      ?.count || 0
                  }{' '}
                  citas
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Diagnóstico frecuente
                </span>

                <strong>
                  {
                    analysis.topDiagnosis
                  }
                </strong>

                <small>
                  {
                    analysis.topDiagnosisCount
                  }{' '}
                  consultas
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Medicamento utilizado
                </span>

                <strong>
                  {
                    analysis.topMedication
                  }
                </strong>

                <small>
                  {
                    analysis.topMedicationCount
                  }{' '}
                  tratamientos
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Médico con más consultas
                </span>

                <strong>
                  {
                    analysis.topDoctor
                  }
                </strong>

                <small>
                  {
                    analysis.topDoctorCount
                  }{' '}
                  consultas
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Cancelaciones
                </span>

                <strong>
                  {
                    analysis.cancellationRate
                  }
                  %
                </strong>

                <small>
                  porcentaje
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Ocupación hospitalaria
                </span>

                <strong>
                  {
                    analysis.occupancyRate
                  }
                  %
                </strong>

                <small>
                  {
                    analysis.occupiedBeds
                  }{' '}
                  /{' '}
                  {
                    analysis.totalBeds
                  }{' '}
                  camas
                </small>
              </div>

              <div className="analysis-indicator">
                <span>
                  Costo promedio
                </span>

                <strong>
                  {new Intl.NumberFormat(
                    'es-MX',
                    {
                      style:
                        'currency',
                      currency:
                        'MXN'
                    }
                  ).format(
                    analysis.averageCost ||
                      0
                  )}
                </strong>

                <small>
                  por servicio
                </small>
              </div>
            </section>

            <section className="analysis-charts-grid">
              <ChartCard
                title="Citas por mes"
                type="line"
                labels={
                  charts.appointmentsByMonth?.map(
                    (item) =>
                      item._id
                  ) || []
                }
                values={
                  charts.appointmentsByMonth?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Citas"
              />

              <ChartCard
                title="Citas por especialidad"
                type="bar"
                labels={
                  charts.appointmentsBySpecialty?.map(
                    (item) =>
                      item.name
                  ) || []
                }
                values={
                  charts.appointmentsBySpecialty?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Citas"
              />

              <ChartCard
                title="Citas por hora"
                type="bar"
                labels={
                  charts.appointmentsByHour?.map(
                    (item) =>
                      item._id
                  ) || []
                }
                values={
                  charts.appointmentsByHour?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Citas"
              />

              <ChartCard
                title="Cancelaciones"
                type="line"
                labels={
                  charts.cancellations?.map(
                    (item) =>
                      item._id
                  ) || []
                }
                values={
                  charts.cancellations?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Cancelaciones"
              />

              <ChartCard
                title="Diagnósticos frecuentes"
                type="bar"
                labels={
                  charts.frequentDiagnoses?.map(
                    (item) =>
                      item.name
                  ) || []
                }
                values={
                  charts.frequentDiagnoses?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Consultas"
              />

              <ChartCard
                title="Medicamentos utilizados"
                type="bar"
                labels={
                  charts.usedMedications?.map(
                    (item) =>
                      item.name
                  ) || []
                }
                values={
                  charts.usedMedications?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Tratamientos"
              />

              <ChartCard
                title="Ocupación hospitalaria"
                type="doughnut"
                labels={
                  charts.hospitalOccupancy?.map(
                    (item) =>
                      item._id
                  ) || []
                }
                values={
                  charts.hospitalOccupancy?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Hospitalización"
              />

              <ChartCard
                title="Consultas por médico"
                type="bar"
                labels={
                  charts.consultationsByDoctor?.map(
                    (item) =>
                      item.name
                  ) || []
                }
                values={
                  charts.consultationsByDoctor?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Consultas"
              />

              <ChartCard
                title="Pacientes por edad"
                type="bar"
                labels={
                  charts.patientsByAge?.map(
                    (item) =>
                      item._id
                  ) || []
                }
                values={
                  charts.patientsByAge?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Pacientes"
              />

              <ChartCard
                title="Costos por servicio"
                type="bar"
                labels={
                  charts.costsByService?.map(
                    (item) =>
                      item.name
                  ) || []
                }
                values={
                  charts.costsByService?.map(
                    (item) =>
                      item.total
                  ) || []
                }
                label="Costo"
                format="currency"
              />

              <ChartCard
                title="Citas por día de la semana"
                type="bar"
                labels={
                  charts.appointmentsByDay?.map(
                    (item) =>
                      item.name
                  ) || []
                }
                values={
                  charts.appointmentsByDay?.map(
                    (item) =>
                      item.count
                  ) || []
                }
                label="Citas"
              />
            </section>
          </>
        )}

      {loading && (
        <div className="analysis-loading">
          Consultando datos reales...
        </div>
      )}
    </div>
  );
};

export default Analysis;