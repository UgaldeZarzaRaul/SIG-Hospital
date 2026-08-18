import React, { useState, useEffect } from 'react';
import './Patients.css';

const emptyForm = {
  nombre: '',
  apellidos: '',
  fechaNacimiento: '',
  sexo: 'Femenino',
  telefono: '',
  correo: '',
  direccion: '',
  tipoSangre: 'O+',
  contactoEmergencia: '',
  seguroMedico: '',
  estado: 'Activo',
};

function PatientForm({ patient, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (patient) {
      setFormData({
        nombre: patient.nombre || '',
        apellidos: patient.apellidos || '',
        fechaNacimiento: patient.fechaNacimiento
          ? patient.fechaNacimiento.substring(0, 10)
          : '',
        sexo: patient.sexo || 'Femenino',
        telefono: patient.telefono || '',
        correo: patient.correo || '',
        direccion: patient.direccion || '',
        tipoSangre: patient.tipoSangre || 'O+',
        contactoEmergencia: patient.contactoEmergencia || '',
        seguroMedico: patient.seguroMedico || '',
        estado: patient.estado || 'Activo',
      });
    } else {
      setFormData(emptyForm);
    }
  }, [patient]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es obligatorio';
    if (!formData.apellidos.trim())
      newErrors.apellidos = 'Los apellidos son obligatorios';
    if (!formData.fechaNacimiento)
      newErrors.fechaNacimiento = 'La fecha de nacimiento es obligatoria';
    if (!formData.telefono.trim())
      newErrors.telefono = 'El teléfono es obligatorio';
    if (formData.correo && !/^\S+@\S+\.\S+$/.test(formData.correo)) {
      newErrors.correo = 'Correo inválido';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(formData, patient?._id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{patient ? 'Editar Paciente' : 'Nuevo Paciente'}</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="patient-form">
          <div className="form-grid">
            <div className="form-group">
              <label>Nombre *</label>
              <input
                type="text"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                className={errors.nombre ? 'input-error' : ''}
              />
              {errors.nombre && (
                <span className="error-text">{errors.nombre}</span>
              )}
            </div>

            <div className="form-group">
              <label>Apellidos *</label>
              <input
                type="text"
                name="apellidos"
                value={formData.apellidos}
                onChange={handleChange}
                className={errors.apellidos ? 'input-error' : ''}
              />
              {errors.apellidos && (
                <span className="error-text">{errors.apellidos}</span>
              )}
            </div>

            <div className="form-group">
              <label>Fecha de nacimiento *</label>
              <input
                type="date"
                name="fechaNacimiento"
                value={formData.fechaNacimiento}
                onChange={handleChange}
                className={errors.fechaNacimiento ? 'input-error' : ''}
              />
              {errors.fechaNacimiento && (
                <span className="error-text">{errors.fechaNacimiento}</span>
              )}
            </div>

            <div className="form-group">
              <label>Sexo</label>
              <select name="sexo" value={formData.sexo} onChange={handleChange}>
                <option value="Femenino">Femenino</option>
                <option value="Masculino">Masculino</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div className="form-group">
              <label>Teléfono *</label>
              <input
                type="text"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                className={errors.telefono ? 'input-error' : ''}
              />
              {errors.telefono && (
                <span className="error-text">{errors.telefono}</span>
              )}
            </div>

            <div className="form-group">
              <label>Correo</label>
              <input
                type="email"
                name="correo"
                value={formData.correo}
                onChange={handleChange}
                className={errors.correo ? 'input-error' : ''}
              />
              {errors.correo && (
                <span className="error-text">{errors.correo}</span>
              )}
            </div>

            <div className="form-group full-width">
              <label>Dirección</label>
              <input
                type="text"
                name="direccion"
                value={formData.direccion}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Tipo de sangre</label>
              <select
                name="tipoSangre"
                value={formData.tipoSangre}
                onChange={handleChange}
              >
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(
                  (tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="form-group">
              <label>Contacto de emergencia</label>
              <input
                type="text"
                name="contactoEmergencia"
                value={formData.contactoEmergencia}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Seguro médico</label>
              <input
                type="text"
                name="seguroMedico"
                value={formData.seguroMedico}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Estado</label>
              <select name="estado" value={formData.estado} onChange={handleChange}>
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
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

export default PatientForm;