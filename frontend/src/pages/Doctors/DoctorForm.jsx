import React, { useState, useEffect } from 'react';
import specialtyService from '../../services/specialtyService';
import officeService from '../../services/officeService';
import './Doctors.css';

const emptyForm = {
  nombre: '',
  apellidos: '',
  cedulaProfesional: '',
  especialidad: '',
  telefono: '',
  correo: '',
  consultorio: '',
  horario: '',
  estado: 'Activo',
};

function DoctorForm({ doctor, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [specialties, setSpecialties] = useState([]);
  const [offices, setOffices] = useState([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    const loadCatalogs = async () => {
      setLoadingCatalogs(true);
      setCatalogError('');
      try {
        const [specResp, officeResp] = await Promise.all([
          specialtyService.getAll(),
          officeService.getAll(),
        ]);

        if (specResp.success) setSpecialties(specResp.data);
        if (officeResp.success) setOffices(officeResp.data);

        if (!specResp.success || !officeResp.success) {
          setCatalogError('No se pudieron cargar todos los catálogos');
        }
      } catch (err) {
        setCatalogError(
          err.response?.data?.message ||
            'Error de conexión al cargar especialidades/consultorios'
        );
      } finally {
        setLoadingCatalogs(false);
      }
    };
    loadCatalogs();
  }, []);

  useEffect(() => {
    if (doctor) {
      setFormData({
        nombre: doctor.nombre || '',
        apellidos: doctor.apellidos || '',
        cedulaProfesional: doctor.cedulaProfesional || '',
        especialidad: doctor.especialidad?._id || doctor.especialidad || '',
        telefono: doctor.telefono || '',
        correo: doctor.correo || '',
        consultorio: doctor.consultorio?._id || doctor.consultorio || '',
        horario: doctor.horario || '',
        estado: doctor.estado || 'Activo',
      });
    } else {
      setFormData(emptyForm);
    }
  }, [doctor]);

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
    if (!formData.cedulaProfesional.trim())
      newErrors.cedulaProfesional = 'La cédula profesional es obligatoria';
    if (!formData.especialidad)
      newErrors.especialidad = 'Selecciona una especialidad';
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
      await onSave(formData, doctor?._id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{doctor ? 'Editar Médico' : 'Nuevo Médico'}</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        {catalogError && <div className="alert alert-error">{catalogError}</div>}

        <form onSubmit={handleSubmit} className="doctor-form">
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
              {errors.nombre && <span className="error-text">{errors.nombre}</span>}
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
              <label>Cédula profesional *</label>
              <input
                type="text"
                name="cedulaProfesional"
                value={formData.cedulaProfesional}
                onChange={handleChange}
                className={errors.cedulaProfesional ? 'input-error' : ''}
              />
              {errors.cedulaProfesional && (
                <span className="error-text">{errors.cedulaProfesional}</span>
              )}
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
                <option value="">
                  {loadingCatalogs ? 'Cargando...' : 'Selecciona una especialidad'}
                </option>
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
              {errors.correo && <span className="error-text">{errors.correo}</span>}
            </div>

            <div className="form-group">
              <label>Consultorio</label>
              <select
                name="consultorio"
                value={formData.consultorio}
                onChange={handleChange}
                disabled={loadingCatalogs}
              >
                <option value="">
                  {loadingCatalogs ? 'Cargando...' : 'Sin asignar'}
                </option>
                {offices.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.numero} - {o.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Horario</label>
              <input
                type="text"
                name="horario"
                placeholder="Ej. Lunes a Viernes 08:00-16:00"
                value={formData.horario}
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

export default DoctorForm;