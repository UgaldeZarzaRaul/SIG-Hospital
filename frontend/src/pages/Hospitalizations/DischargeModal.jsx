import React, { useState } from 'react';
import './Hospitalizations.css';

function DischargeModal({ hospitalization, onClose, onConfirm }) {
  const [fechaAlta, setFechaAlta] = useState(
    new Date().toISOString().substring(0, 10)
  );
  const [notas, setNotas] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fechaAlta) {
      setError('La fecha de alta es obligatoria');
      return;
    }
    if (new Date(fechaAlta) < new Date(hospitalization.fechaIngreso)) {
      setError('La fecha de alta no puede ser anterior al ingreso');
      return;
    }
    setSaving(true);
    try {
      await onConfirm(hospitalization._id, { fechaAlta, notas });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content modal-small"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Registrar Alta Médica</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        <p className="confirm-text">
          Paciente:{' '}
          <strong>
            {hospitalization.paciente?.nombre} {hospitalization.paciente?.apellidos}
          </strong>
          <br />
          Ingreso:{' '}
          {new Date(hospitalization.fechaIngreso).toLocaleDateString('es-MX')}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Fecha de alta *</label>
            <input
              type="date"
              value={fechaAlta}
              onChange={(e) => setFechaAlta(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label>Notas de alta</label>
            <textarea
              rows="3"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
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
              {saving ? 'Guardando...' : 'Confirmar alta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DischargeModal;