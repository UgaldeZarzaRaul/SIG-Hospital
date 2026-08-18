import React, { useState, useEffect, useCallback } from 'react';
import appointmentService from '../../services/appointmentService';
import doctorService from '../../services/doctorService';
import specialtyService from '../../services/specialtyService';
import AppointmentForm from './AppointmentForm';
import RescheduleModal from './RescheduleModal';
import './Appointments.css';

const ESTADOS = ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada', 'No asistió'];

function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const [dResp, sResp] = await Promise.all([
          doctorService.getAll({ estado: 'Activo' }),
          specialtyService.getAll(),
        ]);
        if (dResp.success) setDoctors(dResp.data);
        if (sResp.success) setSpecialties(sResp.data);
      } catch {
        // filtros quedan vacíos si falla, no bloquea la página
      }
    };
    loadFilters();
  }, []);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (dateFrom) params.fechaInicio = dateFrom;
      if (dateTo) params.fechaFin = dateTo;
      if (doctorFilter) params.medico = doctorFilter;
      if (specialtyFilter) params.especialidad = specialtyFilter;
      if (statusFilter) params.estado = statusFilter;

      const response = await appointmentService.getAll(params);
      if (response.success) {
        setAppointments(response.data);
      } else {
        setError(response.message || 'Error al cargar citas');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, doctorFilter, specialtyFilter, statusFilter]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNew = () => {
    setSelectedAppointment(null);
    setShowForm(true);
  };

  const handleEdit = (appt) => {
    setSelectedAppointment(appt);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await appointmentService.update(id, formData)
        : await appointmentService.create(formData);

      if (response.success) {
        showToast(id ? 'Cita actualizada' : 'Cita creada');
        setShowForm(false);
        loadAppointments();
      } else {
        showToast(response.message || 'Error al guardar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const runAction = async (actionFn, successMessage) => {
    try {
      const response = await actionFn();
      if (response.success) {
        showToast(successMessage);
        loadAppointments();
      } else {
        showToast(response.message || 'Error al actualizar la cita', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const handleConfirmAppt = (id) =>
    runAction(() => appointmentService.confirm(id), 'Cita confirmada');

  const handleAttended = (id) =>
    runAction(() => appointmentService.markAttended(id), 'Cita marcada como atendida');

  const handleNoShow = (id) =>
    runAction(() => appointmentService.markNoShow(id), 'Cita marcada como no asistió');

  const handleCancel = async (id) => {
    await runAction(() => appointmentService.cancel(id), 'Cita cancelada');
    setConfirmCancel(null);
  };

  const handleReschedule = async (id, data) => {
    await runAction(
      () => appointmentService.reschedule(id, data),
      'Cita reprogramada'
    );
    setRescheduleTarget(null);
  };

  const statusBadgeClass = (estado) => {
    switch (estado) {
      case 'Confirmada':
        return 'badge-info';
      case 'Atendida':
        return 'badge-success';
      case 'Cancelada':
        return 'badge-danger';
      case 'No asistió':
        return 'badge-warning';
      default:
        return 'badge-muted';
    }
  };

  return (
    <div className="appointments-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Citas</h1>
        <button className="btn btn-primary" onClick={handleNew}>
          + Nueva Cita
        </button>
      </div>

      <div className="filters-bar">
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
        <select
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">Todos los médicos</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.nombre} {d.apellidos}
            </option>
          ))}
        </select>
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">Todas las especialidades</option>
          {specialties.map((s) => (
            <option key={s._id} value={s._id}>
              {s.nombre}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">Cargando citas...</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">No se encontraron citas</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Médico</th>
                <th>Especialidad</th>
                <th>Fecha</th>
                <th>Hora</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a._id}>
                  <td>
                    {a.paciente?.nombre} {a.paciente?.apellidos}
                  </td>
                  <td>
                    {a.medico?.nombre} {a.medico?.apellidos}
                  </td>
                  <td>{a.especialidad?.nombre || '-'}</td>
                  <td>
                    {a.fecha ? new Date(a.fecha).toLocaleDateString('es-MX') : '-'}
                  </td>
                  <td>{a.hora}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(a.estado)}`}>
                      {a.estado}
                    </span>
                  </td>
                  <td className="actions-cell">
                    {a.estado === 'Pendiente' && (
                      <button
                        className="btn-icon btn-icon-success"
                        title="Confirmar"
                        onClick={() => handleConfirmAppt(a._id)}
                      >
                        ✓
                      </button>
                    )}
                    {(a.estado === 'Pendiente' || a.estado === 'Confirmada') && (
                      <>
                        <button
                          className="btn-icon"
                          title="Editar"
                          onClick={() => handleEdit(a)}
                        >
                          ✎
                        </button>
                        <button
                          className="btn-icon"
                          title="Reprogramar"
                          onClick={() => setRescheduleTarget(a)}
                        >
                          ⏰
                        </button>
                        <button
                          className="btn-icon btn-icon-success"
                          title="Marcar atendida"
                          onClick={() => handleAttended(a._id)}
                        >
                          ✔
                        </button>
                        <button
                          className="btn-icon btn-icon-warning"
                          title="Marcar no asistió"
                          onClick={() => handleNoShow(a._id)}
                        >
                          ⊘
                        </button>
                        <button
                          className="btn-icon btn-icon-danger"
                          title="Cancelar"
                          onClick={() => setConfirmCancel(a)}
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
        <AppointmentForm
          appointment={selectedAppointment}
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {rescheduleTarget && (
        <RescheduleModal
          appointment={rescheduleTarget}
          onClose={() => setRescheduleTarget(null)}
          onConfirm={handleReschedule}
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
              ¿Deseas cancelar la cita de{' '}
              <strong>
                {confirmCancel.paciente?.nombre} {confirmCancel.paciente?.apellidos}
              </strong>{' '}
              el {new Date(confirmCancel.fecha).toLocaleDateString('es-MX')} a las{' '}
              {confirmCancel.hora}?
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
                Cancelar cita
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Appointments;