import React, { useState, useEffect, useCallback } from 'react';
import doctorService from '../../services/doctorService';
import specialtyService from '../../services/specialtyService';
import DoctorForm from './DoctorForm';
import './Doctors.css';

function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const loadSpecialties = async () => {
      try {
        const resp = await specialtyService.getAll();
        if (resp.success) setSpecialties(resp.data);
      } catch {
        // filtro de especialidad queda vacío si falla, no bloquea la página
      }
    };
    loadSpecialties();
  }, []);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (specialtyFilter) params.especialidad = specialtyFilter;
      if (statusFilter) params.estado = statusFilter;

      const response = await doctorService.getAll(params);
      if (response.success) {
        setDoctors(response.data);
      } else {
        setError(response.message || 'Error al cargar médicos');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [search, specialtyFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDoctors();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadDoctors]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNew = () => {
    setSelectedDoctor(null);
    setShowForm(true);
  };

  const handleEdit = (doctor) => {
    setSelectedDoctor(doctor);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await doctorService.update(id, formData)
        : await doctorService.create(formData);

      if (response.success) {
        showToast(id ? 'Médico actualizado' : 'Médico creado');
        setShowForm(false);
        loadDoctors();
      } else {
        showToast(response.message || 'Error al guardar', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      const response = await doctorService.toggleStatus(id);
      if (response.success) {
        showToast('Estado del médico actualizado');
        setConfirmToggle(null);
        loadDoctors();
      } else {
        showToast(response.message || 'Error al actualizar estado', 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error de conexión', 'error');
    }
  };

  return (
    <div className="doctors-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Médicos</h1>
        <button className="btn btn-primary" onClick={handleNew}>
          + Nuevo Médico
        </button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          placeholder="Buscar por nombre, apellido o cédula..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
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
          <option value="Activo">Activo</option>
          <option value="Inactivo">Inactivo</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">Cargando médicos...</div>
        ) : doctors.length === 0 ? (
          <div className="empty-state">No se encontraron médicos</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Cédula</th>
                <th>Especialidad</th>
                <th>Consultorio</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d._id}>
                  <td>
                    {d.nombre} {d.apellidos}
                  </td>
                  <td>{d.cedulaProfesional}</td>
                  <td>{d.especialidad?.nombre || '-'}</td>
                  <td>
                    {d.consultorio
                      ? `${d.consultorio.numero} - ${d.consultorio.nombre}`
                      : '-'}
                  </td>
                  <td>{d.telefono}</td>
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
                      onClick={() => handleEdit(d)}
                      title="Editar"
                    >
                      ✎
                    </button>
                    <button
                      className={`btn-icon ${
                        d.estado === 'Activo' ? 'btn-icon-danger' : 'btn-icon-success'
                      }`}
                      onClick={() => setConfirmToggle(d)}
                      title={d.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                    >
                      {d.estado === 'Activo' ? '✕' : '✓'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <DoctorForm
          doctor={selectedDoctor}
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {confirmToggle && (
        <div className="modal-overlay" onClick={() => setConfirmToggle(null)}>
          <div
            className="modal-content modal-small"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>
                {confirmToggle.estado === 'Activo'
                  ? 'Confirmar desactivación'
                  : 'Confirmar activación'}
              </h2>
            </div>
            <p className="confirm-text">
              ¿Deseas{' '}
              {confirmToggle.estado === 'Activo' ? 'desactivar' : 'activar'} a{' '}
              <strong>
                {confirmToggle.nombre} {confirmToggle.apellidos}
              </strong>
              ?
            </p>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmToggle(null)}
              >
                Cancelar
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleToggleStatus(confirmToggle._id)}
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

export default Doctors;