import React, { useState, useEffect } from 'react';
import consultationService from '../../services/consultationService';
import appointmentService from '../../services/appointmentService';
import './Consultations.css';

const emptyForm = {
  cita: '',
  paciente: '',
  medico: '',
  fecha: '',
  motivo: '',
  sintomas: '',
  temperatura: '',
  presionArterial: '',
  frecuenciaCardiaca: '',
  peso: '',
  altura: '',
  observaciones: '',
  diagnostico: '',
  tratamiento: '',
  estudiosSolicitados: '',
  notasMedicas: '',
};

function ConsultationForm({ consultation, preselectedAppointment, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(!consultation);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    if (consultation || preselectedAppointment) return;

    const loadPending = async () => {
      setLoadingAppointments(true);
      setCatalogError('');
      try {
        const resp = await consultationService.getPendingAppointments();
        if (resp.success) {
          setPendingAppointments(resp.data);
        } else {
          setCatalogError(resp.message || 'No se pudieron cargar las citas');
        }
      } catch (err) {
        setCatalogError(
          err.response?.data?.message || 'Error de conexión al cargar citas'
        );
      } finally {
        setLoadingAppointments(false);
      }
    };
    loadPending();
  }, [consultation, preselectedAppointment]);

  useEffect(() => {
    if (consultation) {
      setFormData({
        cita: consultation.cita?._id || consultation.cita || '',
        paciente: consultation.paciente?._id || consultation.paciente || '',
        medico: consultation.medico?._id || consultation.medico || '',
        fecha: consultation.fecha ? consultation.fecha.substring(0, 10) : '',
        motivo: consultation.motivo || '',
        sintomas: consultation.sintomas || '',
        temperatura: consultation.temperatura ?? '',
        presionArterial: consultation.presionArterial || '',
        frecuenciaCardiaca: consultation.frecuenciaCardiaca ?? '',
        peso: consultation.peso ?? '',
        altura: consultation.altura ?? '',
        observaciones: consultation.observaciones || '',
        diagnostico: consultation.diagnostico || '',
        tratamiento: consultation.tratamiento || '',
        estudiosSolicitados: consultation.estudiosSolicitados || '',
        notasMedicas: consultation.notasMedicas || '',
      });
    } else if (preselectedAppointment) {
      setFormData({
        ...emptyForm,
        cita: preselectedAppointment._id,
        paciente: preselectedAppointment.paciente?._id || '',
        medico: preselectedAppointment.medico?._id || '',
        fecha: new Date().toISOString().substring(0, 10),
        motivo: preselectedAppointment.motivo || '',
      });
    } else {
      setFormData(emptyForm);
    }
  }, [consultation, preselectedAppointment]);

  const handleAppointmentSelect = (e) => {
    const citaId = e.target.value;
    const appt = pendingAppointments.find((a) => a._id === citaId);
    setFormData((prev) => ({
      ...prev,
      cita: citaId,
      paciente: appt?.paciente?._id || '',
      medico: appt?.medico?._id || '',
      fecha: new Date().toISOString().substring(0, 10),
      motivo: appt?.motivo || '',
    }));
    if (errors.cita) setErrors((prev) => ({ ...prev, cita: null }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.cita) newErrors.cita = 'Selecciona una cita';
    if (!formData.fecha) newErrors.fecha = 'La fecha es obligatoria';
    if (!formData.motivo.trim()) newErrors.motivo = 'El motivo es obligatorio';
    if (!formData.diagnostico.trim())
      newErrors.diagnostico = 'El diagnóstico es obligatorio';
    if (
      formData.temperatura !== '' &&
      (isNaN(formData.temperatura) || formData.temperatura < 30 || formData.temperatura > 45)
    ) {
      newErrors.temperatura = 'Temperatura fuera de rango (30-45 °C)';
    }
    if (
      formData.frecuenciaCardiaca !== '' &&
      (isNaN(formData.frecuenciaCardiaca) ||
        formData.frecuenciaCardiaca < 20 ||
        formData.frecuenciaCardiaca > 250)
    ) {
      newErrors.frecuenciaCardiaca = 'Frecuencia cardíaca fuera de rango';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(formData, consultation?._id);
    } finally {
      setSaving(false);
    }
  };

  const isCitaLocked = Boolean(consultation) || Boolean(preselectedAppointment);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{consultation ? 'Editar Consulta' : 'Nueva Consulta'}</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        {catalogError && <div className="alert alert-error">{catalogError}</div>}

        <form onSubmit={handleSubmit} className="consultation-form">
          <div className="form-grid">
            {!isCitaLocked ? (
              <div className="form-group full-width">
                <label>Cita (atendida, sin consulta registrada) *</label>
                <select
                  value={formData.cita}
                  onChange={handleAppointmentSelect}
                  className={errors.cita ? 'input-error' : ''}
                  disabled={loadingAppointments}
                >
                  <option value="">
                    {loadingAppointments
                      ? 'Cargando citas...'
                      : 'Selecciona una cita'}
                  </option>
                  {pendingAppointments.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.paciente?.nombre} {a.paciente?.apellidos} —{' '}
                      {new Date(a.fecha).toLocaleDateString('es-MX')} {a.hora} —{' '}
                      {a.medico?.nombre} {a.medico?.apellidos}
                    </option>
                  ))}
                </select>
                {errors.cita && <span className="error-text">{errors.cita}</span>}
              </div>
            ) : (
              <div className="form-group full-width">
                <label>Cita vinculada</label>
                <input
                  type="text"
                  value={
                    preselectedAppointment
                      ? `${preselectedAppointment.paciente?.nombre || ''} ${
                          preselectedAppointment.paciente?.apellidos || ''
                        } — ${new Date(
                          preselectedAppointment.fecha
                        ).toLocaleDateString('es-MX')} ${preselectedAppointment.hora}`
                      : 'Cita ya registrada'
                  }
                  disabled
                />
              </div>
            )}

            <div className="form-group">
              <label>Fecha *</label>
              <input
                type="date"
                name="fecha"
                value={formData.fecha}
                onChange={handleChange}
                className={errors.fecha ? 'input-error' : ''}
              />
              {errors.fecha && <span className="error-text">{errors.fecha}</span>}
            </div>

            <div className="form-group full-width">
              <label>Motivo *</label>
              <input
                type="text"
                name="motivo"
                value={formData.motivo}
                onChange={handleChange}
                className={errors.motivo ? 'input-error' : ''}
              />
              {errors.motivo && <span className="error-text">{errors.motivo}</span>}
            </div>

            <div className="form-group full-width">
              <label>Síntomas</label>
              <textarea
                name="sintomas"
                rows="2"
                value={formData.sintomas}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Temperatura (°C)</label>
              <input
                type="number"
                step="0.1"
                name="temperatura"
                value={formData.temperatura}
                onChange={handleChange}
                className={errors.temperatura ? 'input-error' : ''}
              />
              {errors.temperatura && (
                <span className="error-text">{errors.temperatura}</span>
              )}
            </div>

            <div className="form-group">
              <label>Presión arterial</label>
              <input
                type="text"
                name="presionArterial"
                placeholder="Ej. 120/80"
                value={formData.presionArterial}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Frecuencia cardíaca (lpm)</label>
              <input
                type="number"
                name="frecuenciaCardiaca"
                value={formData.frecuenciaCardiaca}
                onChange={handleChange}
                className={errors.frecuenciaCardiaca ? 'input-error' : ''}
              />
              {errors.frecuenciaCardiaca && (
                <span className="error-text">{errors.frecuenciaCardiaca}</span>
              )}
            </div>

            <div className="form-group">
              <label>Peso (kg)</label>
              <input
                type="number"
                step="0.1"
                name="peso"
                value={formData.peso}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Altura (cm)</label>
              <input
                type="number"
                step="0.1"
                name="altura"
                value={formData.altura}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full-width">
              <label>Observaciones</label>
              <textarea
                name="observaciones"
                rows="2"
                value={formData.observaciones}
                onChange={handleChange}
              />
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

            <div className="form-group full-width">
              <label>Tratamiento</label>
              <textarea
                name="tratamiento"
                rows="2"
                value={formData.tratamiento}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full-width">
              <label>Estudios solicitados</label>
              <input
                type="text"
                name="estudiosSolicitados"
                placeholder="Ej. Radiografía de tórax, análisis de sangre"
                value={formData.estudiosSolicitados}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full-width">
              <label>Notas médicas</label>
              <textarea
                name="notasMedicas"
                rows="2"
                value={formData.notasMedicas}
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
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ConsultationForm;