import React, { useState, useEffect, useCallback } from 'react';
import consultationService from '../../services/consultationService';
import ConsultationForm from './ConsultationForm';
import ConsultationDetail from './ConsultationDetail';
import './Consultations.css';

function Consultations() {
  const [consultations, setConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [detailConsultation, setDetailConsultation] = useState(null);
  const [toast, setToast] = useState(null);

  const loadConsultations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (dateFrom) params.fechaInicio = dateFrom;
      if (dateTo) params.fechaFin = dateTo;

      const response = await consultationService.getAll(params);
      if (response.success) {
        setConsultations(response.data);
      } else {
        setError(response.message || 'Error al cargar consultas');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [search, dateFrom, dateTo]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadConsultations();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadConsultations]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNew = () => {
    setSelectedConsultation(null);
    setShowForm(true);
  };

  const handleEdit = (c) => {
    setSelectedConsultation(c);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await consultationService.update(id, formData)
        : await consultationService.create(formData);

      if (response.success) {
        showToast(id ? 'Consulta actualizada' : 'Consulta registrada');
        setShowForm(false);
        loadConsultations();
      } else {
        showToast(response.message || 'Error al guardar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  return (
    <div className="consultations-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Consultas</h1>
        <button className="btn btn-primary" onClick={handleNew}>
          + Nueva Consulta
        </button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          placeholder="Buscar por paciente o médico..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <div className="filter-group">
          <label>Desde</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Hasta</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">Cargando consultas...</div>
        ) : consultations.length === 0 ? (
          <div className="empty-state">No se encontraron consultas</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Médico</th>
                <th>Fecha</th>
                <th>Motivo</th>
                <th>Diagnóstico</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {consultations.map((c) => (
                <tr key={c._id}>
                  <td>
                    {c.paciente?.nombre} {c.paciente?.apellidos}
                  </td>
                  <td>
                    {c.medico?.nombre} {c.medico?.apellidos}
                  </td>
                  <td>
                    {c.fecha ? new Date(c.fecha).toLocaleDateString('es-MX') : '-'}
                  </td>
                  <td>{c.motivo}</td>
                  <td className="truncate-cell">{c.diagnostico}</td>
                  <td className="actions-cell">
                    <button
                      className="btn-icon"
                      title="Ver detalle"
                      onClick={() => setDetailConsultation(c)}
                    >
                      👁
                    </button>
                    <button
                      className="btn-icon"
                      title="Editar"
                      onClick={() => handleEdit(c)}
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

      {showForm && (
        <ConsultationForm
          consultation={selectedConsultation}
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {detailConsultation && (
        <ConsultationDetail
          consultation={detailConsultation}
          onClose={() => setDetailConsultation(null)}
        />
      )}
    </div>
  );
}

export default Consultations;