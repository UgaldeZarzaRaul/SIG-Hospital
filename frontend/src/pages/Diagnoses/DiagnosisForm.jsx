import React, { useState, useEffect } from 'react';
import './Diagnoses.css';

const emptyForm = {
  nombre: '',
  codigo: '',
  descripcion: '',
  categoria: '',
  estado: 'Activo',
};

const CATEGORIAS = [
  'Respiratorio',
  'Cardiovascular',
  'Digestivo',
  'Neurológico',
  'Musculoesquelético',
  'Dermatológico',
  'Endocrino',
  'Infeccioso',
  'Psiquiátrico',
  'Otro',
];

function DiagnosisForm({ diagnosis, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (diagnosis) {
      setFormData({
        nombre: diagnosis.nombre || '',
        codigo: diagnosis.codigo || '',
        descripcion: diagnosis.descripcion || '',
        categoria: diagnosis.categoria || '',
        estado: diagnosis.estado || 'Activo',
      });
    } else {
      setFormData(emptyForm);
    }
  }, [diagnosis]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es obligatorio';
    if (!formData.codigo.trim()) newErrors.codigo = 'El código es obligatorio';
    if (!formData.categoria) newErrors.categoria = 'Selecciona una categoría';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave(formData, diagnosis?._id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{diagnosis ? 'Editar Diagnóstico' : 'Nuevo Diagnóstico'}</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="diagnosis-form">
          <div className="form-grid">
            <div className="form-group full-width">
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
              <label>Código *</label>
              <input
                type="text"
                name="codigo"
                placeholder="Ej. CIE-J45"
                value={formData.codigo}
                onChange={handleChange}
                className={errors.codigo ? 'input-error' : ''}
              />
              {errors.codigo && <span className="error-text">{errors.codigo}</span>}
            </div>

            <div className="form-group">
              <label>Categoría *</label>
              <select
                name="categoria"
                value={formData.categoria}
                onChange={handleChange}
                className={errors.categoria ? 'input-error' : ''}
              >
                <option value="">Selecciona una categoría</option>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.categoria && (
                <span className="error-text">{errors.categoria}</span>
              )}
            </div>

            <div className="form-group full-width">
              <label>Descripción</label>
              <textarea
                name="descripcion"
                rows="3"
                value={formData.descripcion}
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

export default DiagnosisForm;