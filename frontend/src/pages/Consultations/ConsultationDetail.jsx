import React from 'react';
import './Consultations.css';

function ConsultationDetail({ consultation, onClose }) {
  if (!consultation) return null;

  const row = (label, value) => (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value || '-'}</span>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Detalle de Consulta</h2>
          <button className="modal-close" onClick={onClose} type="button">
            &times;
          </button>
        </div>

        <div className="detail-section">
          <h3>General</h3>
          {row(
            'Paciente',
            `${consultation.paciente?.nombre || ''} ${
              consultation.paciente?.apellidos || ''
            }`
          )}
          {row(
            'Médico',
            `${consultation.medico?.nombre || ''} ${
              consultation.medico?.apellidos || ''
            }`
          )}
          {row(
            'Fecha',
            consultation.fecha
              ? new Date(consultation.fecha).toLocaleDateString('es-MX')
              : '-'
          )}
          {row('Motivo', consultation.motivo)}
          {row('Síntomas', consultation.sintomas)}
        </div>

        <div className="detail-section">
          <h3>Signos vitales</h3>
          {row('Temperatura', consultation.temperatura ? `${consultation.temperatura} °C` : '-')}
          {row('Presión arterial', consultation.presionArterial)}
          {row(
            'Frecuencia cardíaca',
            consultation.frecuenciaCardiaca ? `${consultation.frecuenciaCardiaca} lpm` : '-'
          )}
          {row('Peso', consultation.peso ? `${consultation.peso} kg` : '-')}
          {row('Altura', consultation.altura ? `${consultation.altura} cm` : '-')}
        </div>

        <div className="detail-section">
          <h3>Diagnóstico y tratamiento</h3>
          {row('Diagnóstico', consultation.diagnostico)}
          {row('Tratamiento', consultation.tratamiento)}
          {row('Estudios solicitados', consultation.estudiosSolicitados)}
          {row('Observaciones', consultation.observaciones)}
          {row('Notas médicas', consultation.notasMedicas)}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConsultationDetail;