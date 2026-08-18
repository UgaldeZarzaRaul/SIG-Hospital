import React, { useState, useEffect } from 'react';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import './Hospitalizations.css';

const emptyForm = {
  paciente: '',
  medico: '',
  diagnostico: '',
  habitacion: '',
  cama: '',
  fechaIngreso: '',
};

function HospitalizationForm({ onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    const loadCatalogs = async () => {
      setLoadingCatalogs(true);
      setCatalogError('');
      try {
        const [pResp, dResp] = await Promise.all([
          patientService.getAll({ estado: 'Activo' }),
          doctorService.getAll({ estado: 'Activo' }),
        ]);
        if (pResp.success) setPatients(pResp.data);
        if (dResp.success) setDoctors(dResp.data);
        if (!pResp.success || !dResp.success) {
          setCatalogError('No se pudieron cargar todos los catálogos');
        }
      } catch (err) {
        setCatalogError(
          err.response?.data?.message || 'Error de conexión al cargar catálogos'
        );
      } finally {
        setLoadingCatalogs(false);
      }
    };
    loadCatalogs();

    setFormData((prev) => ({
      ...prev,
      fechaIngreso: new Date().toISOString().substring(0, 10),
    }));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.paciente) newErrors.paciente = 'Selecciona un paciente';
    if (!formData.medico) newErrors.medico = 'Selecciona un médico';
    if (!formData.diagnostico.trim())
      newErrors.diagnostico = 'El diagnóstico es obligatorio';
    if (!formData.habitacion.trim())
      newErrors.habitacion = 'La habitación es obligatoria';
    if (!formData.cama.trim()) newErrors.cama = 'La cama es obligatoria';
    if (!formData.fechaIngreso)
      newErrors.fechaIngreso = 'La fecha de ingreso es obligatoria';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(formData);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Registrar Ingreso Hospitalario</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        {catalogError && <div className="alert alert-error">{catalogError}</div>}

        <form onSubmit={handleSubmit} className="hospitalization-form">
          <div className="form-grid">
            <div className="form-group full-width">
              <label>Paciente *</label>
              <select
                name="paciente"
                value={formData.paciente}
                onChange={handleChange}
                className={errors.paciente ? 'input-error' : ''}
                disabled={loadingCatalogs}
              >
                <option value="">
                  {loadingCatalogs ? 'Cargando...' : 'Selecciona un paciente'}
                </option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.nombre} {p.apellidos}
                  </option>
                ))}
              </select>
              {errors.paciente && (
                <span className="error-text">{errors.paciente}</span>
              )}
            </div>

            <div className="form-group full-width">
              <label>Médico responsable *</label>
              <select
                name="medico"
                value={formData.medico}
                onChange={handleChange}
                className={errors.medico ? 'input-error' : ''}
                disabled={loadingCatalogs}
              >
                <option value="">
                  {loadingCatalogs ? 'Cargando...' : 'Selecciona un médico'}
                </option>
                {doctors.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.nombre} {d.apellidos}
                  </option>
                ))}
              </select>
              {errors.medico && <span className="error-text">{errors.medico}</span>}
            </div>

            <div className="form-group full-width">
              <label>Diagnóstico *</label>
              <textarea
                name="diagnostico"
                rows="2"
                value={formData.diagnostico}
                onChange={handleChange}
                className={errors.diagnostico ? 'input-error' : ''}
              />
              {errors.diagnostico && (
                <span className="error-text">{errors.diagnostico}</span>
              )}
            </div>

            <div className="form-group">
              <label>Habitación *</label>
              <input
                type="text"
                name="habitacion"
                value={formData.habitacion}
                onChange={handleChange}
                className={errors.habitacion ? 'input-error' : ''}
              />
              {errors.habitacion && (
                <span className="error-text">{errors.habitacion}</span>
              )}
            </div>

            <div className="form-group">
              <label>Cama *</label>
              <input
                type="text"
                name="cama"
                value={formData.cama}
                onChange={handleChange}
                className={errors.cama ? 'input-error' : ''}
              />
              {errors.cama && <span className="error-text">{errors.cama}</span>}
            </div>

            <div className="form-group full-width">
              <label>Fecha de ingreso *</label>
              <input
                type="date"
                name="fechaIngreso"
                value={formData.fechaIngreso}
                onChange={handleChange}
                className={errors.fechaIngreso ? 'input-error' : ''}
              />
              {errors.fechaIngreso && (
                <span className="error-text">{errors.fechaIngreso}</span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || loadingCatalogs}
            >
              {saving ? 'Guardando...' : 'Registrar ingreso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default HospitalizationForm;