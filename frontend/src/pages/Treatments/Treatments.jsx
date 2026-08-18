import React, { useState, useEffect, useCallback } from 'react';
import treatmentService from '../../services/treatmentService';
import TreatmentForm from './TreatmentForm';
import './Treatments.css';

function Treatments() {
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [selectedTreatment, setSelectedTreatment] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [toast, setToast] = useState(null);

  const loadTreatments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.estado = statusFilter;

      const response = await treatmentService.getAll(params);
      if (response.success) {
        setTreatments(response.data);
      } else {
        setError(response.message || 'Error al cargar tratamientos');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTreatments();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadTreatments]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNew = () => {
    setSelectedTreatment(null);
    setShowForm(true);
  };

  const handleEdit = (t) => {
    setSelectedTreatment(t);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await treatmentService.update(id, formData)
        : await treatmentService.create(formData);

      if (response.success) {
        showToast(id ? 'Tratamiento actualizado' : 'Tratamiento creado');
        setShowForm(false);
        loadTreatments();
      } else {
        showToast(response.message || 'Error al guardar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const handleStatusAction = async (id, action) => {
    try {
      const response =
        action === 'finish'
          ? await treatmentService.finish(id)
          : await treatmentService.suspend(id);

      if (response.success) {
        showToast(
          action === 'finish' ? 'Tratamiento finalizado' : 'Tratamiento suspendido'
        );
        setConfirmAction(null);
        loadTreatments();
      } else {
        showToast(response.message || 'Error al actualizar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const statusBadgeClass = (estado) => {
    switch (estado) {
      case 'Activo':
        return 'badge-success';
      case 'Finalizado':
        return 'badge-info';
      case 'Suspendido':
        return 'badge-danger';
      default:
        return 'badge-muted';
    }
  };

  return (
    <div className="treatments-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Tratamientos</h1>
        <button className="btn btn-primary" onClick={handleNew}>
          + Nuevo Tratamiento
        </button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          placeholder="Buscar por paciente o medicamento..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">Todos los estados</option>
          <option value="Activo">Activo</option>
          <option value="Finalizado">Finalizado</option>
          <option value="Suspendido">Suspendido</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">Cargando tratamientos...</div>
        ) : treatments.length === 0 ? (
          <div className="empty-state">No se encontraron tratamientos</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Médico</th>
                <th>Medicamento</th>
                <th>Dosis</th>
                <th>Duración</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {treatments.map((t) => (
                <tr key={t._id}>
                  <td>
                    {t.paciente?.nombre} {t.paciente?.apellidos}
                  </td>
                  <td>
                    {t.medico?.nombre} {t.medico?.apellidos}
                  </td>
                  <td>{t.medicamento?.nombre || '-'}</td>
                  <td>{t.dosis}</td>
                  <td>{t.duracion}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(t.estado)}`}>
                      {t.estado}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      className="btn-icon"
                      title="Editar"
                      onClick={() => handleEdit(t)}
                    >
                      ✎
                    </button>
                    {t.estado === 'Activo' && (
                      <>
                        <button
                          className="btn-icon btn-icon-success"
                          title="Finalizar"
                          onClick={() =>
                            setConfirmAction({ treatment: t, action: 'finish' })
                          }
                        >
                          ✔
                        </button>
                        <button
                          className="btn-icon btn-icon-danger"
                          title="Suspender"
                          onClick={() =>
                            setConfirmAction({ treatment: t, action: 'suspend' })
                          }
                        >
                          ⏸
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <TreatmentForm
          treatment={selectedTreatment}
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {confirmAction && (
        <div className="modal-overlay" onClick={() => setConfirmAction(null)}>
          <div
            className="modal-content modal-small"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                {confirmAction.action === 'finish'
                  ? 'Confirmar finalización'
                  : 'Confirmar suspensión'}
              </h2>
            </div>
            <p className="confirm-text">
              ¿Deseas{' '}
              {confirmAction.action === 'finish' ? 'finalizar' : 'suspender'} el
              tratamiento de{' '}
              <strong>
                {confirmAction.treatment.paciente?.nombre}{' '}
                {confirmAction.treatment.paciente?.apellidos}
              </strong>{' '}
              con <strong>{confirmAction.treatment.medicamento?.nombre}</strong>?
            </p>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmAction(null)}
              >
                Volver
              </button>
              <button
                className="btn btn-danger"
                onClick={() =>
                  handleStatusAction(
                    confirmAction.treatment._id,
                    confirmAction.action
                  )
                }
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Treatments;