import React, { useState } from 'react';
import './Appointments.css';

function RescheduleModal({ appointment, onClose, onConfirm }) {
  const [fecha, setFecha] = useState(
    appointment.fecha ? appointment.fecha.substring(0, 10) : ''
  );
  const [hora, setHora] = useState(appointment.hora || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fecha || !hora) {
      setError('Fecha y hora son obligatorias');
      return;
    }
    setSaving(true);
    try {
      await onConfirm(appointment._id, { fecha, hora });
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
          <h2>Reprogramar Cita</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nueva fecha</label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label>Nueva hora</label>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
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
              {saving ? 'Guardando...' : 'Reprogramar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RescheduleModal;