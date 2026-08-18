import {
  useCallback,
  useEffect,
  useState
} from 'react';

import mlService from '../../services/mlService';

import './MachineLearning.css';


const MachineLearning = () => {
  const [health, setHealth] = useState(null);

  const [loadingHealth, setLoadingHealth] =
    useState(true);

  const [healthError, setHealthError] =
    useState('');

  const [activeSection, setActiveSection] =
    useState('health');

  const [demandInput, setDemandInput] =
    useState('');

  const [cancellationInput, setCancellationInput] =
    useState('');

  const [clusterInput, setClusterInput] =
    useState(
      JSON.stringify(
        {
          feature_age: 40,
          feature_appointment_count: 5,
          feature_visit_frequency: 1,
          feature_specialties_used: 2
        },
        null,
        2
      )
    );

  const [demandResult, setDemandResult] =
    useState(null);

  const [
    cancellationResult,
    setCancellationResult
  ] = useState(null);

  const [
    clusterResult,
    setClusterResult
  ] = useState(null);

  const [
    dataQualityResult,
    setDataQualityResult
  ] = useState(null);

  const [loadingAction, setLoadingAction] =
    useState(false);

  const [actionError, setActionError] =
    useState('');


  const loadHealth = useCallback(
    async () => {
      setLoadingHealth(true);
      setHealthError('');

      try {
        const result =
          await mlService.getHealth();

        setHealth(
          result?.data || result
        );

      } catch (error) {
        setHealth(null);

        setHealthError(
          error.response?.data?.message ||
          error.response?.data?.detail ||
          'No se pudo conectar con Machine Learning.'
        );

      } finally {
        setLoadingHealth(false);
      }
    },
    []
  );


  useEffect(() => {
    loadHealth();
  }, [loadHealth]);


  const parseJson = (value) => {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error(
        'El JSON introducido no es válido.'
      );
    }
  };


  const executeAction = async (
    action
  ) => {
    setLoadingAction(true);
    setActionError('');

    try {
      await action();

    } catch (error) {
      setActionError(
        error.response?.data?.message ||
        error.response?.data?.detail ||
        error.message ||
        'Ocurrió un error.'
      );

    } finally {
      setLoadingAction(false);
    }
  };


  const handleDemand = () => {
    executeAction(
      async () => {
        const features =
          parseJson(demandInput);

        const result =
          await mlService.predictDemand(
            features
          );

        setDemandResult(result);
      }
    );
  };


  const handleCancellation = () => {
    executeAction(
      async () => {
        const features =
          parseJson(cancellationInput);

        const result =
          await mlService.predictCancellation(
            features
          );

        setCancellationResult(result);
      }
    );
  };


  const handleClustering = () => {
    executeAction(
      async () => {
        const features =
          parseJson(clusterInput);

        const result =
          await mlService.clusterPatients(
            features
          );

        setClusterResult(result);
      }
    );
  };


  const handleDataQuality = () => {
    executeAction(
      async () => {
        const result =
          await mlService.getDataQuality();

        setDataQualityResult(result);
      }
    );
  };


  const renderJsonResult = (
    result
  ) => {
    if (!result) {
      return (
        <div className="ml-empty">
          Todavía no hay resultados.
        </div>
      );
    }

    return (
      <pre className="ml-result">
        {JSON.stringify(
          result,
          null,
          2
        )}
      </pre>
    );
  };


  const models =
    health?.data?.models ||
    health?.models ||
    {};


  return (
    <div className="ml-page">

      <div className="ml-header">
        <div>
          <h2>
            Machine Learning
          </h2>

          <p>
            Modelos predictivos y análisis
            inteligente del sistema hospitalario.
          </p>
        </div>

        <button
          type="button"
          className="ml-refresh-button"
          onClick={loadHealth}
          disabled={loadingHealth}
        >
          {loadingHealth
            ? 'Comprobando...'
            : 'Comprobar conexión'}
        </button>
      </div>


      {healthError && (
        <div className="ml-alert ml-alert-error">
          <strong>
            Error de conexión
          </strong>

          <span>
            {healthError}
          </span>
        </div>
      )}


      <div className="ml-status-grid">

        <div className="ml-status-card">
          <span className="ml-status-label">
            FastAPI
          </span>

          <strong
            className={
              health?.python
                ? 'ml-status-ok'
                : 'ml-status-off'
            }
          >
            {loadingHealth
              ? 'Comprobando'
              : health?.python
                ? 'Conectado'
                : 'No disponible'}
          </strong>
        </div>


        <div className="ml-status-card">
          <span className="ml-status-label">
            Python
          </span>

          <strong
            className={
              health?.python
                ? 'ml-status-ok'
                : 'ml-status-off'
            }
          >
            {health?.python
              ? 'Activo'
              : 'No disponible'}
          </strong>
        </div>


        <div className="ml-status-card">
          <span className="ml-status-label">
            Regresión
          </span>

          <strong
            className={
              models.demand
                ? 'ml-status-ok'
                : 'ml-status-off'
            }
          >
            {models.demand
              ? 'Disponible'
              : 'No disponible'}
          </strong>
        </div>


        <div className="ml-status-card">
          <span className="ml-status-label">
            Clasificación
          </span>

          <strong
            className={
              models.cancellation
                ? 'ml-status-ok'
                : 'ml-status-off'
            }
          >
            {models.cancellation
              ? 'Disponible'
              : 'No disponible'}
          </strong>
        </div>


        <div className="ml-status-card">
          <span className="ml-status-label">
            Clustering
          </span>

          <strong
            className={
              models.clustering
                ? 'ml-status-ok'
                : 'ml-status-off'
            }
          >
            {models.clustering
              ? 'Disponible'
              : 'No disponible'}
          </strong>
        </div>

      </div>


      <div className="ml-tabs">

        <button
          type="button"
          className={
            activeSection === 'health'
              ? 'ml-tab active'
              : 'ml-tab'
          }
          onClick={() =>
            setActiveSection('health')
          }
        >
          Estado
        </button>


        <button
          type="button"
          className={
            activeSection === 'demand'
              ? 'ml-tab active'
              : 'ml-tab'
          }
          onClick={() =>
            setActiveSection('demand')
          }
        >
          Demanda
        </button>


        <button
          type="button"
          className={
            activeSection === 'cancellation'
              ? 'ml-tab active'
              : 'ml-tab'
          }
          onClick={() =>
            setActiveSection(
              'cancellation'
            )
          }
        >
          Cancelaciones
        </button>


        <button
          type="button"
          className={
            activeSection === 'clustering'
              ? 'ml-tab active'
              : 'ml-tab'
          }
          onClick={() =>
            setActiveSection(
              'clustering'
            )
          }
        >
          Pacientes
        </button>


        <button
          type="button"
          className={
            activeSection === 'quality'
              ? 'ml-tab active'
              : 'ml-tab'
          }
          onClick={() =>
            setActiveSection('quality')
          }
        >
          Calidad de datos
        </button>

      </div>


      {actionError && (
        <div className="ml-alert ml-alert-error">
          <strong>
            Error
          </strong>

          <span>
            {actionError}
          </span>
        </div>
      )}


      {activeSection === 'health' && (

        <section className="ml-section">

          <div className="ml-section-header">
            <div>
              <h3>
                Estado del sistema ML
              </h3>

              <p>
                Estado actual de FastAPI y
                de los modelos disponibles.
              </p>
            </div>
          </div>


          <div className="ml-health-panel">

            <div>
              <span>
                Servicio
              </span>

              <strong>
                SIG-Hospital ML API
              </strong>
            </div>


            <div>
              <span>
                Estado
              </span>

              <strong>
                {health
                  ? 'Operativo'
                  : 'No disponible'}
              </strong>
            </div>


            <div>
              <span>
                Python
              </span>

              <strong>
                {health?.python
                  ? 'Conectado'
                  : 'No conectado'}
              </strong>
            </div>


            <div>
              <span>
                FastAPI
              </span>

              <strong>
                {health?.fastapi
                  ? 'Activo'
                  : 'No disponible'}
              </strong>
            </div>

          </div>

        </section>
      )}


      {activeSection === 'demand' && (

        <section className="ml-section">

          <div className="ml-section-header">
            <div>
              <h3>
                Predicción de demanda
              </h3>

              <p>
                Envía las características
                requeridas por el modelo de
                regresión.
              </p>
            </div>
          </div>


          <div className="ml-form">

            <label>
              Características del modelo
            </label>

            <textarea
              value={demandInput}
              onChange={(event) =>
                setDemandInput(
                  event.target.value
                )
              }
              placeholder={
                '{ "feature": 10 }'
              }
              rows={8}
            />

            <button
              type="button"
              onClick={handleDemand}
              disabled={loadingAction}
            >
              {loadingAction
                ? 'Procesando...'
                : 'Predecir demanda'}
            </button>

          </div>


          {demandResult && (
            <div className="ml-result-container">

              <h4>
                Resultado
              </h4>

              {renderJsonResult(
                demandResult
              )}

            </div>
          )}

        </section>
      )}


      {activeSection === 'cancellation' && (

        <section className="ml-section">

          <div className="ml-section-header">
            <div>
              <h3>
                Predicción de cancelación
              </h3>

              <p>
                Predice si una cita podría
                presentar una cancelación.
              </p>
            </div>
          </div>


          <div className="ml-form">

            <label>
              Características de la cita
            </label>

            <textarea
              value={
                cancellationInput
              }
              onChange={(event) =>
                setCancellationInput(
                  event.target.value
                )
              }
              placeholder={
                '{ "feature": 10 }'
              }
              rows={8}
            />

            <button
              type="button"
              onClick={
                handleCancellation
              }
              disabled={loadingAction}
            >
              {loadingAction
                ? 'Procesando...'
                : 'Predecir cancelación'}
            </button>

          </div>


          {cancellationResult && (
            <div className="ml-result-container">

              <h4>
                Resultado
              </h4>

              {renderJsonResult(
                cancellationResult
              )}

            </div>
          )}

        </section>
      )}


      {activeSection === 'clustering' && (

        <section className="ml-section">

          <div className="ml-section-header">

            <div>
              <h3>
                Clustering de pacientes
              </h3>

              <p>
                Agrupa pacientes utilizando
                edad, consultas, frecuencia
                de visitas y especialidades.
              </p>
            </div>

          </div>


          <div className="ml-feature-info">

            <div>
              <strong>
                Edad
              </strong>

              <span>
                feature_age
              </span>
            </div>


            <div>
              <strong>
                Número de consultas
              </strong>

              <span>
                feature_appointment_count
              </span>
            </div>


            <div>
              <strong>
                Frecuencia de visitas
              </strong>

              <span>
                feature_visit_frequency
              </span>
            </div>


            <div>
              <strong>
                Especialidades utilizadas
              </strong>

              <span>
                feature_specialties_used
              </span>
            </div>

          </div>


          <div className="ml-form">

            <label>
              Características del paciente
            </label>

            <textarea
              value={clusterInput}
              onChange={(event) =>
                setClusterInput(
                  event.target.value
                )
              }
              rows={10}
            />

            <button
              type="button"
              onClick={
                handleClustering
              }
              disabled={loadingAction}
            >
              {loadingAction
                ? 'Procesando...'
                : 'Obtener grupo'}
            </button>

          </div>


          {clusterResult && (
            <div className="ml-result-container">

              <h4>
                Grupo obtenido
              </h4>

              {renderJsonResult(
                clusterResult
              )}

            </div>
          )}

        </section>
      )}


      {activeSection === 'quality' && (

        <section className="ml-section">

          <div className="ml-section-header">

            <div>
              <h3>
                Calidad de datos
              </h3>

              <p>
                Consulta el estado de los
                resultados de calidad de datos.
              </p>
            </div>

          </div>


          <button
            type="button"
            className="ml-primary-button"
            onClick={
              handleDataQuality
            }
            disabled={loadingAction}
          >
            {loadingAction
              ? 'Consultando...'
              : 'Consultar calidad'}
          </button>


          {dataQualityResult && (
            <div className="ml-result-container">

              <h4>
                Resultado
              </h4>

              {renderJsonResult(
                dataQualityResult
              )}

            </div>
          )}

        </section>
      )}

    </div>
  );
};


export default MachineLearning;