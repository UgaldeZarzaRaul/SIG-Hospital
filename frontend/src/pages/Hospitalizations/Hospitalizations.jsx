import React, { useState, useEffect, useCallback } from 'react';
import hospitalizationService from '../../services/hospitalizationService';
import HospitalizationForm from './HospitalizationForm';
import DischargeModal from './DischargeModal';
import OccupancyPanel from './OccupancyPanel';
import './Hospitalizations.css';

function Hospitalizations() {
  const [hospitalizations, setHospitalizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('Hospitalizado');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [dischargeTarget, setDischargeTarget] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [toast, setToast] = useState(null);
  const [occupancyKey, setOccupancyKey] = useState(0);

  const loadHospitalizations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.estado = statusFilter;
      if (search.trim()) params.search = search.trim();

      const response = await hospitalizationService.getAll(params);
      if (response.success) {
        setHospitalizations(response.data);
      } else {
        setError(response.message || 'Error al cargar hospitalizaciones');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHospitalizations();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadHospitalizations]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const refreshAll = () => {
    loadHospitalizations();
    setOccupancyKey((k) => k + 1);
  };

  const handleNew = () => setShowForm(true);

  const handleSave = async (formData) => {
    try {
      const response = await hospitalizationService.create(formData);
      if (response.success) {
        showToast('Ingreso registrado');
        setShowForm(false);
        refreshAll();
      } else {
        showToast(response.message || 'Error al registrar ingreso', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const handleDischarge = async (id, data) => {
    try {
      const response = await hospitalizationService.discharge(id, data);
      if (response.success) {
        showToast('Alta médica registrada');
        setDischargeTarget(null);
        refreshAll();
      } else {
        showToast(response.message || 'Error al registrar alta', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const handleCancel = async (id) => {
    try {
      const response = await hospitalizationService.cancel(id);
      if (response.success) {
        showToast('Hospitalización cancelada');
        setConfirmCancel(null);
        refreshAll();
      } else {
        showToast(response.message || 'Error al cancelar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const calculateStayDays = (fechaIngreso, fechaAlta) => {
    if (!fechaIngreso) return '-';
    const end = fechaAlta ? new Date(fechaAlta) : new Date();
    const start = new Date(fechaIngreso);
    const diffDays = Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );
    return diffDays;
  };

  const statusBadgeClass = (estado) => {
    switch (estado) {
      case 'Hospitalizado':
        return 'badge-info';
      case 'Alta médica':
        return 'badge-success';
      case 'Cancelado':
        return 'badge-danger';
      default:
        return 'badge-muted';
    }
  };

  return (
    <div className="hospitalizations-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Hospitalización</h1>
        <button className="btn btn-primary" onClick={handleNew}>
          + Registrar Ingreso
        </button>
      </div>

      <OccupancyPanel refreshKey={occupancyKey} />

      <div className="filters-bar">
        <input
          type="text"
          placeholder="Buscar por paciente..."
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
          <option value="Hospitalizado">Hospitalizado</option>
          <option value="Alta médica">Alta médica</option>
          <option value="Cancelado">Cancelado</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">Cargando hospitalizaciones...</div>
        ) : hospitalizations.length === 0 ? (
          <div className="empty-state">No se encontraron registros</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Médico</th>
                <th>Habitación</th>
                <th>Cama</th>
                <th>Ingreso</th>
                <th>Alta</th>
                <th>Días</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {hospitalizations.map((h) => (
                <tr key={h._id}>
                  <td>
                    {h.paciente?.nombre} {h.paciente?.apellidos}
                  </td>
                  <td>
                    {h.medico?.nombre} {h.medico?.apellidos}
                  </td>
                  <td>{h.habitacion}</td>
                  <td>{h.cama}</td>
                  <td>
                    {h.fechaIngreso
                      ? new Date(h.fechaIngreso).toLocaleDateString('es-MX')
                      : '-'}
                  </td>
                  <td>
                    {h.fechaAlta
                      ? new Date(h.fechaAlta).toLocaleDateString('es-MX')
                      : '-'}
                  </td>
                  <td>{calculateStayDays(h.fechaIngreso, h.fechaAlta)}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(h.estado)}`}>
                      {h.estado}
                    </span>
                  </td>
                  <td className="actions-cell">
                    {h.estado === 'Hospitalizado' && (
                      <>
                        <button
                          className="btn-icon btn-icon-success"
                          title="Registrar alta"
                          onClick={() => setDischargeTarget(h)}
                        >
                          ✔
                        </button>
                        <button
                          className="btn-icon btn-icon-danger"
                          title="Cancelar"
                          onClick={() => setConfirmCancel(h)}
                        >
                          ✕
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
        <HospitalizationForm
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {dischargeTarget && (
        <DischargeModal
          hospitalization={dischargeTarget}
          onClose={() => setDischargeTarget(null)}
          onConfirm={handleDischarge}
        />
      )}

      {confirmCancel && (
        <div className="modal-overlay" onClick={() => setConfirmCancel(null)}>
          <div
            className="modal-content modal-small"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Confirmar cancelación</h2>
            </div>
            <p className="confirm-text">
              ¿Deseas cancelar la hospitalización de{' '}
              <strong>
                {confirmCancel.paciente?.nombre} {confirmCancel.paciente?.apellidos}
              </strong>
              ?
            </p>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmCancel(null)}
              >
                Volver
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleCancel(confirmCancel._id)}
              >
                Cancelar hospitalización
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Hospitalizations;