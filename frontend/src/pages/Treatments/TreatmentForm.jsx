import React, { useState, useEffect } from 'react';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import medicationService from '../../services/medicationService';
import consultationService from '../../services/consultationService';
import './Treatments.css';

const emptyForm = {
  paciente: '',
  consulta: '',
  medico: '',
  medicamento: '',
  dosis: '',
  frecuencia: '',
  duracion: '',
  indicaciones: '',
  fechaInicio: '',
  fechaFinal: '',
  estado: 'Activo',
};

function TreatmentForm({ treatment, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [medications, setMedications] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    const loadCatalogs = async () => {
      setLoadingCatalogs(true);
      setCatalogError('');
      try {
        const [pResp, dResp, mResp, cResp] = await Promise.all([
          patientService.getAll({ estado: 'Activo' }),
          doctorService.getAll({ estado: 'Activo' }),
          medicationService.getAll({ estado: 'Activo' }),
          consultationService.getAll(),
        ]);

        if (pResp.success) setPatients(pResp.data);
        if (dResp.success) setDoctors(dResp.data);
        if (mResp.success) setMedications(mResp.data);
        if (cResp.success) setConsultations(cResp.data);

        if (![pResp, dResp, mResp, cResp].every((r) => r.success)) {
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
  }, []);

  useEffect(() => {
    if (treatment) {
      setFormData({
        paciente: treatment.paciente?._id || treatment.paciente || '',
        consulta: treatment.consulta?._id || treatment.consulta || '',
        medico: treatment.medico?._id || treatment.medico || '',
        medicamento: treatment.medicamento?._id || treatment.medicamento || '',
        dosis: treatment.dosis || '',
        frecuencia: treatment.frecuencia || '',
        duracion: treatment.duracion || '',
        indicaciones: treatment.indicaciones || '',
        fechaInicio: treatment.fechaInicio
          ? treatment.fechaInicio.substring(0, 10)
          : '',
        fechaFinal: treatment.fechaFinal
          ? treatment.fechaFinal.substring(0, 10)
          : '',
        estado: treatment.estado || 'Activo',
      });
    } else {
      setFormData(emptyForm);
    }
  }, [treatment]);

  // Al elegir consulta, autocompletar paciente y médico
  const handleConsultationChange = (e) => {
    const consultaId = e.target.value;
    const selected = consultations.find((c) => c._id === consultaId);
    setFormData((prev) => ({
      ...prev,
      consulta: consultaId,
      paciente: selected?.paciente?._id || prev.paciente,
      medico: selected?.medico?._id || prev.medico,
    }));
    if (errors.consulta) setErrors((prev) => ({ ...prev, consulta: null }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.paciente) newErrors.paciente = 'Selecciona un paciente';
    if (!formData.medico) newErrors.medico = 'Selecciona un médico';
    if (!formData.medicamento) newErrors.medicamento = 'Selecciona un medicamento';
    if (!formData.dosis.trim()) newErrors.dosis = 'La dosis es obligatoria';
    if (!formData.frecuencia.trim())
      newErrors.frecuencia = 'La frecuencia es obligatoria';
    if (!formData.duracion.trim())
      newErrors.duracion = 'La duración es obligatoria';
    if (!formData.fechaInicio)
      newErrors.fechaInicio = 'La fecha de inicio es obligatoria';
    if (
      formData.fechaFinal &&
      formData.fechaInicio &&
      new Date(formData.fechaFinal) < new Date(formData.fechaInicio)
    ) {
      newErrors.fechaFinal = 'La fecha final no puede ser anterior al inicio';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(formData, treatment?._id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{treatment ? 'Editar Tratamiento' : 'Nuevo Tratamiento'}</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        {catalogError && <div className="alert alert-error">{catalogError}</div>}

        <form onSubmit={handleSubmit} className="treatment-form">
          <div className="form-grid">
            <div className="form-group full-width">
              <label>Consulta relacionada (opcional)</label>
              <select
                value={formData.consulta}
                onChange={handleConsultationChange}
                disabled={loadingCatalogs}
              >
                <option value="">Sin consulta relacionada</option>
                {consultations.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.paciente?.nombre} {c.paciente?.apellidos} —{' '}
                    {c.fecha ? new Date(c.fecha).toLocaleDateString('es-MX') : ''} —{' '}
                    {c.diagnostico?.substring(0, 40)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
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

            <div className="form-group">
              <label>Médico *</label>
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
              <label>Medicamento *</label>
              <select
                name="medicamento"
                value={formData.medicamento}
                onChange={handleChange}
                className={errors.medicamento ? 'input-error' : ''}
                disabled={loadingCatalogs}
              >
                <option value="">
                  {loadingCatalogs ? 'Cargando...' : 'Selecciona un medicamento'}
                </option>
                {medications.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.nombre} ({m.presentacion})
                  </option>
                ))}
              </select>
              {errors.medicamento && (
                <span className="error-text">{errors.medicamento}</span>
              )}
            </div>

            <div className="form-group">
              <label>Dosis *</label>
              <input
                type="text"
                name="dosis"
                placeholder="Ej. 500 mg"
                value={formData.dosis}
                onChange={handleChange}
                className={errors.dosis ? 'input-error' : ''}
              />
              {errors.dosis && <span className="error-text">{errors.dosis}</span>}
            </div>

            <div className="form-group">
              <label>Frecuencia *</label>
              <input
                type="text"
                name="frecuencia"
                placeholder="Ej. Cada 8 horas"
                value={formData.frecuencia}
                onChange={handleChange}
                className={errors.frecuencia ? 'input-error' : ''}
              />
              {errors.frecuencia && (
                <span className="error-text">{errors.frecuencia}</span>
              )}
            </div>

            <div className="form-group">
              <label>Duración *</label>
              <input
                type="text"
                name="duracion"
                placeholder="Ej. 7 días"
                value={formData.duracion}
                onChange={handleChange}
                className={errors.duracion ? 'input-error' : ''}
              />
              {errors.duracion && (
                <span className="error-text">{errors.duracion}</span>
              )}
            </div>

            <div className="form-group">
              <label>Estado</label>
              <select name="estado" value={formData.estado} onChange={handleChange}>
                <option value="Activo">Activo</option>
                <option value="Finalizado">Finalizado</option>
                <option value="Suspendido">Suspendido</option>
              </select>
            </div>

            <div className="form-group">
              <label>Fecha de inicio *</label>
              <input
                type="date"
                name="fechaInicio"
                value={formData.fechaInicio}
                onChange={handleChange}
                className={errors.fechaInicio ? 'input-error' : ''}
              />
              {errors.fechaInicio && (
                <span className="error-text">{errors.fechaInicio}</span>
              )}
            </div>

            <div className="form-group">
              <label>Fecha final</label>
              <input
                type="date"
                name="fechaFinal"
                value={formData.fechaFinal}
                onChange={handleChange}
                className={errors.fechaFinal ? 'input-error' : ''}
              />
              {errors.fechaFinal && (
                <span className="error-text">{errors.fechaFinal}</span>
              )}
            </div>

            <div className="form-group full-width">
              <label>Indicaciones</label>
              <textarea
                name="indicaciones"
                rows="3"
                value={formData.indicaciones}
                onChange={handleChange}
              />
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
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TreatmentForm;