import React, { useState, useEffect } from 'react';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import specialtyService from '../../services/specialtyService';
import officeService from '../../services/officeService';
import './Appointments.css';

const emptyForm = {
  paciente: '',
  medico: '',
  especialidad: '',
  consultorio: '',
  fecha: '',
  hora: '',
  motivo: '',
};

function AppointmentForm({ appointment, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [offices, setOffices] = useState([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    const loadCatalogs = async () => {
      setLoadingCatalogs(true);
      setCatalogError('');
      try {
        const [pResp, dResp, sResp, oResp] = await Promise.all([
          patientService.getAll({ estado: 'Activo' }),
          doctorService.getAll({ estado: 'Activo' }),
          specialtyService.getAll(),
          officeService.getAll(),
        ]);

        if (pResp.success) setPatients(pResp.data);
        if (dResp.success) setDoctors(dResp.data);
        if (sResp.success) setSpecialties(sResp.data);
        if (oResp.success) setOffices(oResp.data);

        if (![pResp, dResp, sResp, oResp].every((r) => r.success)) {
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
    if (appointment) {
      setFormData({
        paciente: appointment.paciente?._id || appointment.paciente || '',
        medico: appointment.medico?._id || appointment.medico || '',
        especialidad:
          appointment.especialidad?._id || appointment.especialidad || '',
        consultorio:
          appointment.consultorio?._id || appointment.consultorio || '',
        fecha: appointment.fecha ? appointment.fecha.substring(0, 10) : '',
        hora: appointment.hora || '',
        motivo: appointment.motivo || '',
      });
    } else {
      setFormData(emptyForm);
    }
  }, [appointment]);

  // Al elegir médico, autocompletar especialidad y consultorio si el médico los trae
  const handleDoctorChange = (e) => {
    const medicoId = e.target.value;
    const selectedDoctor = doctors.find((d) => d._id === medicoId);
    setFormData((prev) => ({
      ...prev,
      medico: medicoId,
      especialidad: selectedDoctor?.especialidad?._id || prev.especialidad,
      consultorio: selectedDoctor?.consultorio?._id || prev.consultorio,
    }));
    if (errors.medico) setErrors((prev) => ({ ...prev, medico: null }));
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
    if (!formData.especialidad)
      newErrors.especialidad = 'Selecciona una especialidad';
    if (!formData.consultorio)
      newErrors.consultorio = 'Selecciona un consultorio';
    if (!formData.fecha) newErrors.fecha = 'La fecha es obligatoria';
    if (!formData.hora) newErrors.hora = 'La hora es obligatoria';
    if (!formData.motivo.trim()) newErrors.motivo = 'El motivo es obligatorio';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(formData, appointment?._id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{appointment ? 'Editar Cita' : 'Nueva Cita'}</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        {catalogError && <div className="alert alert-error">{catalogError}</div>}

        <form onSubmit={handleSubmit} className="appointment-form">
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

            <div className="form-group">
              <label>Médico *</label>
              <select
                name="medico"
                value={formData.medico}
                onChange={handleDoctorChange}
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

            <div className="form-group">
              <label>Especialidad *</label>
              <select
                name="especialidad"
                value={formData.especialidad}
                onChange={handleChange}
                className={errors.especialidad ? 'input-error' : ''}
                disabled={loadingCatalogs}
              >
                <option value="">Selecciona una especialidad</option>
                {specialties.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
              {errors.especialidad && (
                <span className="error-text">{errors.especialidad}</span>
              )}
            </div>

            <div className="form-group">
              <label>Consultorio *</label>
              <select
                name="consultorio"
                value={formData.consultorio}
                onChange={handleChange}
                className={errors.consultorio ? 'input-error' : ''}
                disabled={loadingCatalogs}
              >
                <option value="">Selecciona un consultorio</option>
                {offices.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.numero} - {o.nombre}
                  </option>
                ))}
              </select>
              {errors.consultorio && (
                <span className="error-text">{errors.consultorio}</span>
              )}
            </div>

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

            <div className="form-group">
              <label>Hora *</label>
              <input
                type="time"
                name="hora"
                value={formData.hora}
                onChange={handleChange}
                className={errors.hora ? 'input-error' : ''}
              />
              {errors.hora && <span className="error-text">{errors.hora}</span>}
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

export default AppointmentForm;