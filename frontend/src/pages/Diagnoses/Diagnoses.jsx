import React, { useState, useEffect, useCallback } from 'react';
import diagnosisService from '../../services/diagnosisService';
import DiagnosisForm from './DiagnosisForm';
import './Diagnoses.css';

function Diagnoses() {
  const [diagnoses, setDiagnoses] = useState([]);
  const [frequent, setFrequent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingFrequent, setLoadingFrequent] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showFrequent, setShowFrequent] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
  const [toast, setToast] = useState(null);

  const loadDiagnoses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.categoria = categoryFilter;

      const response = await diagnosisService.getAll(params);
      if (response.success) {
        setDiagnoses(response.data);
      } else {
        setError(response.message || 'Error al cargar diagnósticos');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  const loadFrequent = useCallback(async () => {
    setLoadingFrequent(true);
    try {
      const response = await diagnosisService.getMostFrequent({ limit: 10 });
      if (response.success) {
        setFrequent(response.data);
      }
    } catch {
      // si el endpoint aún no existe en el backend, la sección simplemente queda vacía
      setFrequent([]);
    } finally {
      setLoadingFrequent(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDiagnoses();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadDiagnoses]);

  useEffect(() => {
    if (showFrequent) loadFrequent();
  }, [showFrequent, loadFrequent]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNew = () => {
    setSelectedDiagnosis(null);
    setShowForm(true);
  };

  const handleEdit = (d) => {
    setSelectedDiagnosis(d);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await diagnosisService.update(id, formData)
        : await diagnosisService.create(formData);

      if (response.success) {
        showToast(id ? 'Diagnóstico actualizado' : 'Diagnóstico creado');
        setShowForm(false);
        loadDiagnoses();
      } else {
        showToast(response.message || 'Error al guardar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const categorias = [...new Set(diagnoses.map((d) => d.categoria))].filter(Boolean);

  return (
    <div className="diagnoses-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Diagnósticos</h1>
        <div className="header-actions">
          <button
            className={`btn ${showFrequent ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowFrequent((prev) => !prev)}
          >
            {showFrequent ? 'Ver catálogo' : 'Más frecuentes'}
          </button>
          {!showFrequent && (
            <button className="btn btn-primary" onClick={handleNew}>
              + Nuevo Diagnóstico
            </button>
          )}
        </div>
      </div>

      {showFrequent ? (
        <div className="table-container">
          {loadingFrequent ? (
            <div className="loading-state">Cargando diagnósticos frecuentes...</div>
          ) : frequent.length === 0 ? (
            <div className="empty-state">
              No hay datos suficientes de consultas para calcular frecuencias
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Diagnóstico</th>
                  <th>Categoría</th>
                  <th>Total de consultas</th>
                </tr>
              </thead>
              <tbody>
                {frequent.map((f, idx) => (
                  <tr key={f._id || f.nombre}>
                    <td>{idx + 1}</td>
                    <td>{f.nombre}</td>
                    <td>{f.categoria || '-'}</td>
                    <td>{f.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <>
          <div className="filters-bar">
            <input
              type="text"
              placeholder="Buscar por nombre o código..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="table-container">
            {loading ? (
              <div className="loading-state">Cargando diagnósticos...</div>
            ) : diagnoses.length === 0 ? (
              <div className="empty-state">No se encontraron diagnósticos</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {diagnoses.map((d) => (
                    <tr key={d._id}>
                      <td>{d.codigo}</td>
                      <td>{d.nombre}</td>
                      <td>{d.categoria}</td>
                      <td>
                        <span
                          className={`badge badge-${
                            d.estado === 'Activo' ? 'success' : 'muted'
                          }`}
                        >
                          {d.estado}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button
                          className="btn-icon"
                          title="Editar"
                          onClick={() => handleEdit(d)}
                        >
                          ✎
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {showForm && (
        <DiagnosisForm
          diagnosis={selectedDiagnosis}
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

export default Diagnoses;