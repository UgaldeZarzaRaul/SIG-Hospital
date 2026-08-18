import React, { useEffect, useState } from 'react';
import api from '../../api/axiosClient';

const emptyForm = {
  patient: '',
  concept: '',
  serviceType: '',
  amount: '',
  paymentMethod: 'Efectivo',
  date: new Date().toISOString().substring(0, 10),
  status: 'Pendiente',
  reference: ''
};

function PaymentForm({ payment, onClose, onSave }) {
  const [formData, setFormData] = useState(emptyForm);
  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [saving, setSaving] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (payment) {
      setFormData({
        patient: payment.patient?._id || payment.patient || '',
        concept: payment.concept || '',
        serviceType: payment.serviceType || '',
        amount:
          payment.amount !== undefined && payment.amount !== null
            ? payment.amount
            : '',
        paymentMethod: payment.paymentMethod || 'Efectivo',
        date: payment.date
          ? new Date(payment.date).toISOString().substring(0, 10)
          : new Date().toISOString().substring(0, 10),
        status: payment.status || 'Pendiente',
        reference: payment.reference || ''
      });
    } else {
      setFormData(emptyForm);
    }
  }, [payment]);

  useEffect(() => {
    const loadPatients = async () => {
      setLoadingPatients(true);
      setCatalogError('');

      try {
        const response = await api.get('/patients', {
          params: {
            status: 'Activo',
            limit: 1000
          }
        });

        if (response.data.success) {
          const data = response.data.data;

          if (Array.isArray(data)) {
            setPatients(data);
          } else {
            setPatients(data?.patients || []);
          }
        } else {
          setCatalogError(
            response.data.message || 'No se pudieron cargar los pacientes'
          );
        }
      } catch (error) {
        setCatalogError(
          error.response?.data?.message ||
            'Error de conexión al cargar pacientes'
        );
      } finally {
        setLoadingPatients(false);
      }
    };

    loadPatients();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    if (errors[name]) {
      setErrors((previous) => ({
        ...previous,
        [name]: ''
      }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.patient) {
      newErrors.patient = 'Selecciona un paciente';
    }

    if (!formData.concept.trim()) {
      newErrors.concept = 'El concepto es obligatorio';
    }

    if (!formData.serviceType.trim()) {
      newErrors.serviceType = 'El tipo de servicio es obligatorio';
    }

    if (
      formData.amount === '' ||
      formData.amount === null ||
      Number(formData.amount) < 0
    ) {
      newErrors.amount = 'Ingresa un monto válido';
    }

    if (!formData.paymentMethod) {
      newErrors.paymentMethod = 'Selecciona un método de pago';
    }

    if (!formData.date) {
      newErrors.date = 'La fecha es obligatoria';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    setSaving(true);

    try {
      await onSave(
        {
          ...formData,
          amount: Number(formData.amount)
        },
        payment?._id
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content payment-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>{payment ? 'Editar pago' : 'Nuevo pago'}</h2>
            <p className="modal-subtitle">
              {payment
                ? 'Actualiza la información del pago'
                : 'Registra un nuevo cargo o pago hospitalario'}
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={saving}
          >
            &times;
          </button>
        </div>

        {catalogError && (
          <div className="alert alert-error">{catalogError}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group full-width">
              <label htmlFor="patient">Paciente *</label>

              <select
                id="patient"
                name="patient"
                value={formData.patient}
                onChange={handleChange}
                disabled={loadingPatients || saving}
                className={errors.patient ? 'input-error' : ''}
              >
                <option value="">
                  {loadingPatients
                    ? 'Cargando pacientes...'
                    : 'Selecciona un paciente'}
                </option>

                {patients.map((patient) => (
                  <option key={patient._id} value={patient._id}>
                    {patient.firstName} {patient.lastName}
                  </option>
                ))}
              </select>

              {errors.patient && (
                <span className="error-text">{errors.patient}</span>
              )}
            </div>

            <div className="form-group full-width">
              <label htmlFor="concept">Concepto *</label>

              <input
                id="concept"
                type="text"
                name="concept"
                placeholder="Ej. Consulta médica"
                value={formData.concept}
                onChange={handleChange}
                disabled={saving}
                className={errors.concept ? 'input-error' : ''}
              />

              {errors.concept && (
                <span className="error-text">{errors.concept}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Tipo de servicio *</label>

              <select
                id="serviceType"
                name="serviceType"
                value={formData.serviceType}
                onChange={handleChange}
                disabled={saving}
                className={errors.serviceType ? 'input-error' : ''}
              >
                <option value="">Selecciona un servicio</option>
                <option value="Consulta médica">Consulta médica</option>
                <option value="Estudio clínico">Estudio clínico</option>
                <option value="Hospitalización">Hospitalización</option>
                <option value="Tratamiento">Tratamiento</option>
                <option value="Medicamentos">Medicamentos</option>
                <option value="Cirugía">Cirugía</option>
                <option value="Urgencias">Urgencias</option>
                <option value="Otro">Otro</option>
              </select>

              {errors.serviceType && (
                <span className="error-text">{errors.serviceType}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="amount">Monto *</label>

              <div className="currency-input">
                <span>$</span>

                <input
                  id="amount"
                  type="number"
                  name="amount"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={handleChange}
                  disabled={saving}
                  className={errors.amount ? 'input-error' : ''}
                />
              </div>

              {errors.amount && (
                <span className="error-text">{errors.amount}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="paymentMethod">Método de pago *</label>

              <select
                id="paymentMethod"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                disabled={saving}
                className={errors.paymentMethod ? 'input-error' : ''}
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
                <option value="Seguro">Seguro</option>
              </select>

              {errors.paymentMethod && (
                <span className="error-text">{errors.paymentMethod}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="date">Fecha *</label>

              <input
                id="date"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                disabled={saving}
                className={errors.date ? 'input-error' : ''}
              />

              {errors.date && (
                <span className="error-text">{errors.date}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="status">Estado</label>

              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={saving}
              >
                <option value="Pendiente">Pendiente</option>
                <option value="Pagado">Pagado</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="reference">Referencia</label>

              <input
                id="reference"
                type="text"
                name="reference"
                placeholder="Folio, transferencia, autorización..."
                value={formData.reference}
                onChange={handleChange}
                disabled={saving}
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
              disabled={saving || loadingPatients}
            >
              {saving ? 'Guardando...' : 'Guardar pago'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PaymentForm;