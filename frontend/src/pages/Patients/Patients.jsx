import React, { useState, useEffect, useCallback } from 'react';
import patientService from '../../services/patientService';
import PatientForm from './PatientForm';
import './Patients.css';

function Patients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(null);
  const [toast, setToast] = useState(null);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.estado = statusFilter;

      const response = await patientService.getAll(params);
      if (response.success) {
        setPatients(response.data);
      } else {
        setError(response.message || 'Error al cargar pacientes');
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
      loadPatients();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadPatients]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleNew = () => {
    setSelectedPatient(null);
    setShowForm(true);
  };

  const handleEdit = (patient) => {
    setSelectedPatient(patient);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await patientService.update(id, formData)
        : await patientService.create(formData);

      if (response.success) {
        showToast(id ? 'Paciente actualizado' : 'Paciente creado');
        setShowForm(false);
        loadPatients();
      } else {
        showToast(response.message || 'Error al guardar', 'error');
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Error de conexión',
        'error'
      );
    }
  };

  const handleDeactivate = async (id) => {
    try {
      const response = await patientService.deactivate(id);
      if (response.success) {
        showToast('Paciente desactivado');
        setConfirmDeactivate(null);
        loadPatients();
      } else {
        showToast(response.message || 'Error al desactivar', 'error');
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Error de conexión',
        'error'
      );
    }
  };

  const calculateAge = (birthDate) => {
    if (!birthDate) return '-';
    const diff = Date.now() - new Date(birthDate).getTime();
    return Math.abs(new Date(diff).getUTCFullYear() - 1970);
  };

  return (
    <div className="patients-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      <div className="page-header">
        <h1>Pacientes</h1>
        <button className="btn btn-primary" onClick={handleNew}>
          + Nuevo Paciente
        </button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          placeholder="Buscar por nombre, apellido o correo..."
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
          <option value="Inactivo">Inactivo</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="table-container">
        {loading ? (
          <div className="loading-state">Cargando pacientes...</div>
        ) : patients.length === 0 ? (
          <div className="empty-state">No se encontraron pacientes</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Edad</th>
                <th>Sexo</th>
                <th>Teléfono</th>
                <th>Correo</th>
                <th>Tipo de sangre</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p._id}>
                  <td>
                    {p.nombre} {p.apellidos}
                  </td>
                  <td>{calculateAge(p.fechaNacimiento)}</td>
                  <td>{p.sexo}</td>
                  <td>{p.telefono}</td>
                  <td>{p.correo || '-'}</td>
                  <td>{p.tipoSangre}</td>
                  <td>
                    <span
                      className={`badge badge-${
                        p.estado === 'Activo' ? 'success' : 'muted'
                      }`}
                    >
                      {p.estado}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      className="btn-icon"
                      onClick={() => handleEdit(p)}
                      title="Editar"
                    >
                      ✎
                    </button>
                    {p.estado === 'Activo' && (
                      <button
                        className="btn-icon btn-icon-danger"
                        onClick={() => setConfirmDeactivate(p)}
                        title="Desactivar"
                      >
                        ✕
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <PatientForm
          patient={selectedPatient}
          onClose={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {confirmDeactivate && (
        <div
          className="modal-overlay"
          onClick={() => setConfirmDeactivate(null)}
        >
          <div
            className="modal-content modal-small"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Confirmar desactivación</h2>
            </div>
            <p className="confirm-text">
              ¿Deseas desactivar a{' '}
              <strong>
                {confirmDeactivate.nombre} {confirmDeactivate.apellidos}
              </strong>
              ?
            </p>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmDeactivate(null)}
              >
                Cancelar
              </button>
              <button
                className="btn btn-danger"
                onClick={() => handleDeactivate(confirmDeactivate._id)}
              >
                Desactivar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Patients;