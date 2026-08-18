import React, { useCallback, useEffect, useState } from 'react';
import paymentService from '../../services/paymentService';
import PaymentForm from './PaymentForm';
import './Payments.css';

function Payments() {
  const [payments, setPayments] = useState([]);
  const [revenue, setRevenue] = useState({
    totalRevenue: 0,
    totalPayments: 0,
    byService: []
  });

  const [loading, setLoading] = useState(true);
  const [loadingRevenue, setLoadingRevenue] = useState(true);

  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const [confirmAction, setConfirmAction] = useState(null);
  const [paymentReference, setPaymentReference] = useState('');

  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const limit = 20;

  const showToast = useCallback((message, type = 'success') => {
    setToast({
      message,
      type
    });

    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page,
        limit
      };

      if (statusFilter) {
        params.status = statusFilter;
      }

      if (serviceFilter.trim()) {
        params.serviceType = serviceFilter.trim();
      }

      if (dateFrom) {
        params.dateFrom = dateFrom;
      }

      if (dateTo) {
        params.dateTo = `${dateTo}T23:59:59`;
      }

      const response = await paymentService.getAll(params);

      if (response.success) {
        const data = response.data || {};

        setPayments(data.payments || []);
        setPages(data.pages || 1);
      } else {
        setError(response.message || 'Error al cargar pagos');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Error de conexión con el servidor'
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, serviceFilter, dateFrom, dateTo]);

  const loadRevenue = useCallback(async () => {
    setLoadingRevenue(true);

    try {
      const params = {};

      if (dateFrom) {
        params.dateFrom = dateFrom;
      }

      if (dateTo) {
        params.dateTo = `${dateTo}T23:59:59`;
      }

      const response = await paymentService.getRevenue(params);

      if (response.success) {
        setRevenue(
          response.data || {
            totalRevenue: 0,
            totalPayments: 0,
            byService: []
          }
        );
      }
    } catch {
      setRevenue({
        totalRevenue: 0,
        totalPayments: 0,
        byService: []
      });
    } finally {
      setLoadingRevenue(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPayments();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadPayments]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRevenue();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadRevenue]);

  const handleNew = () => {
    setSelectedPayment(null);
    setShowForm(true);
  };

  const handleEdit = (payment) => {
    setSelectedPayment(payment);
    setShowForm(true);
  };

  const handleSave = async (formData, id) => {
    try {
      const response = id
        ? await paymentService.update(id, formData)
        : await paymentService.create(formData);

      if (response.success) {
        showToast(
          id ? 'Pago actualizado correctamente' : 'Pago registrado correctamente'
        );

        setShowForm(false);
        setSelectedPayment(null);

        await Promise.all([
          loadPayments(),
          loadRevenue()
        ]);
      } else {
        showToast(
          response.message || 'No se pudo guardar el pago',
          'error'
        );
      }
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          'Error de conexión con el servidor',
        'error'
      );
    }
  };

  const openPayConfirmation = (payment) => {
    setConfirmAction({
      type: 'pay',
      payment
    });

    setPaymentReference(payment.reference || '');
  };

  const openCancelConfirmation = (payment) => {
    setConfirmAction({
      type: 'cancel',
      payment
    });

    setPaymentReference('');
  };

  const closeConfirmation = () => {
    setConfirmAction(null);
    setPaymentReference('');
  };

  const executeAction = async () => {
    if (!confirmAction?.payment?._id) {
      return;
    }

    try {
      if (confirmAction.type === 'pay') {
        const response = await paymentService.markAsPaid(
          confirmAction.payment._id,
          paymentReference
        );

        if (!response.success) {
          showToast(
            response.message || 'No se pudo marcar el pago',
            'error'
          );
          return;
        }

        showToast('Pago marcado como pagado');
      }

      if (confirmAction.type === 'cancel') {
        const response = await paymentService.cancel(
          confirmAction.payment._id
        );

        if (!response.success) {
          showToast(
            response.message || 'No se pudo cancelar el pago',
            'error'
          );
          return;
        }

        showToast('Pago cancelado correctamente');
      }

      closeConfirmation();

      await Promise.all([
        loadPayments(),
        loadRevenue()
      ]);
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          'Error de conexión con el servidor',
        'error'
      );
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(Number(value) || 0);
  };

  const formatDate = (value) => {
    if (!value) {
      return '-';
    }

    return new Date(value).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getPatientName = (patient) => {
    if (!patient) {
      return 'Paciente no disponible';
    }

    return `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Pagado':
        return 'success';

      case 'Pendiente':
        return 'warning';

      case 'Cancelado':
        return 'danger';

      default:
        return 'muted';
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setServiceFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const filteredPayments = payments.filter((payment) => {
    if (!search.trim()) {
      return true;
    }

    const searchValue = search.toLowerCase();

    const patientName = getPatientName(payment.patient).toLowerCase();
    const concept = (payment.concept || '').toLowerCase();
    const reference = (payment.reference || '').toLowerCase();
    const service = (payment.serviceType || '').toLowerCase();

    return (
      patientName.includes(searchValue) ||
      concept.includes(searchValue) ||
      reference.includes(searchValue) ||
      service.includes(searchValue)
    );
  });

  return (
    <div className="payments-page">
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="page-header">
        <div>
          <h1>Pagos</h1>
          <p className="page-description">
            Administración de cargos, pagos e ingresos hospitalarios
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={handleNew}
        >
          + Nuevo pago
        </button>
      </div>

      <div className="revenue-grid">
        <div className="revenue-card revenue-card-primary">
          <div className="revenue-card-icon">$</div>

          <div>
            <span className="revenue-card-label">
              Ingresos registrados
            </span>

            <strong className="revenue-card-value">
              {loadingRevenue
                ? 'Cargando...'
                : formatCurrency(revenue.totalRevenue)}
            </strong>
          </div>
        </div>

        <div className="revenue-card">
          <div className="revenue-card-icon">✓</div>

          <div>
            <span className="revenue-card-label">
              Pagos realizados
            </span>

            <strong className="revenue-card-value">
              {loadingRevenue
                ? '...'
                : revenue.totalPayments}
            </strong>
          </div>
        </div>

        <div className="revenue-card">
          <div className="revenue-card-icon">▤</div>

          <div>
            <span className="revenue-card-label">
              Servicios registrados
            </span>

            <strong className="revenue-card-value">
              {loadingRevenue
                ? '...'
                : revenue.byService?.length || 0}
            </strong>
          </div>
        </div>
      </div>

      {revenue.byService?.length > 0 && (
        <div className="service-summary">
          <div className="section-title">
            <h2>Ingresos por servicio</h2>
          </div>

          <div className="service-summary-grid">
            {revenue.byService.map((service) => (
              <div
                className="service-summary-item"
                key={service.serviceType}
              >
                <span>{service.serviceType}</span>

                <strong>
                  {formatCurrency(service.total)}
                </strong>

                <small>
                  {service.count}{' '}
                  {service.count === 1
                    ? 'pago'
                    : 'pagos'}
                </small>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="filters-card">
        <div className="filters-header">
          <h2>Filtros</h2>

          <button
            type="button"
            className="clear-filters"
            onClick={clearFilters}
          >
            Limpiar filtros
          </button>
        </div>

        <div className="filters-bar">
          <input
            type="text"
            placeholder="Buscar paciente, concepto o referencia..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="search-input"
          />

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="filter-select"
          >
            <option value="">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Pagado">Pagado</option>
            <option value="Cancelado">Cancelado</option>
          </select>

          <input
            type="text"
            placeholder="Tipo de servicio"
            value={serviceFilter}
            onChange={(event) => {
              setServiceFilter(event.target.value);
              setPage(1);
            }}
            className="filter-input"
          />

          <input
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              setPage(1);
            }}
            className="date-input"
            title="Fecha inicial"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              setPage(1);
            }}
            className="date-input"
            title="Fecha final"
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <div className="table-container payments-table-container">
        {loading ? (
          <div className="loading-state">
            Cargando pagos...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">$</div>
            <h3>No se encontraron pagos</h3>
            <p>
              No existen registros que coincidan con los filtros
              seleccionados.
            </p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Paciente</th>
                <th>Concepto</th>
                <th>Servicio</th>
                <th>Monto</th>
                <th>Método</th>
                <th>Estado</th>
                <th>Referencia</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {filteredPayments.map((payment) => (
                <tr key={payment._id}>
                  <td>
                    {formatDate(payment.date)}
                  </td>

                  <td>
                    <div className="patient-cell">
                      <strong>
                        {getPatientName(payment.patient)}
                      </strong>

                      {payment.patient?.phone && (
                        <small>
                          {payment.patient.phone}
                        </small>
                      )}
                    </div>
                  </td>

                  <td>
                    {payment.concept}
                  </td>

                  <td>
                    <span className="service-badge">
                      {payment.serviceType}
                    </span>
                  </td>

                  <td>
                    <strong className="amount-cell">
                      {formatCurrency(payment.amount)}
                    </strong>
                  </td>

                  <td>
                    {payment.paymentMethod}
                  </td>

                  <td>
                    <span
                      className={`badge badge-${getStatusClass(
                        payment.status
                      )}`}
                    >
                      {payment.status}
                    </span>
                  </td>

                  <td>
                    {payment.reference || '-'}
                  </td>

                  <td className="actions-cell">
                    <button
                      className="btn-icon"
                      title="Editar"
                      onClick={() => handleEdit(payment)}
                    >
                      ✎
                    </button>

                    {payment.status === 'Pendiente' && (
                      <>
                        <button
                          className="btn-icon btn-icon-success"
                          title="Marcar como pagado"
                          onClick={() =>
                            openPayConfirmation(payment)
                          }
                        >
                          ✓
                        </button>

                        <button
                          className="btn-icon btn-icon-danger"
                          title="Cancelar pago"
                          onClick={() =>
                            openCancelConfirmation(payment)
                          }
                        >
                          ✕
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="pagination">
          <button
            className="pagination-button"
            disabled={page <= 1}
            onClick={() =>
              setPage((current) => Math.max(1, current - 1))
            }
          >
            ← Anterior
          </button>

          <span className="pagination-info">
            Página {page} de {pages}
          </span>

          <button
            className="pagination-button"
            disabled={page >= pages}
            onClick={() =>
              setPage((current) =>
                Math.min(pages, current + 1)
              )
            }
          >
            Siguiente →
          </button>
        </div>
      )}

      {showForm && (
        <PaymentForm
          payment={selectedPayment}
          onClose={() => {
            setShowForm(false);
            setSelectedPayment(null);
          }}
          onSave={handleSave}
        />
      )}

      {confirmAction && (
        <div
          className="modal-overlay"
          onClick={closeConfirmation}
        >
          <div
            className="modal-content modal-small"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="modal-header">
              <h2>
                {confirmAction.type === 'pay'
                  ? 'Confirmar pago'
                  : 'Cancelar pago'}
              </h2>

              <button
                className="modal-close"
                onClick={closeConfirmation}
              >
                &times;
              </button>
            </div>

            <p className="confirm-text">
              {confirmAction.type === 'pay'
                ? `¿Deseas marcar como pagado el cargo de ${formatCurrency(
                    confirmAction.payment.amount
                  )} correspondiente a ${
                    getPatientName(
                      confirmAction.payment.patient
                    )
                  }?`
                : `¿Deseas cancelar el pago de ${formatCurrency(
                    confirmAction.payment.amount
                  )} correspondiente a ${
                    getPatientName(
                      confirmAction.payment.patient
                    )
                  }?`}
            </p>

            {confirmAction.type === 'pay' && (
              <div className="form-group confirmation-reference">
                <label htmlFor="payment-reference">
                  Referencia de pago
                </label>

                <input
                  id="payment-reference"
                  type="text"
                  placeholder="Opcional"
                  value={paymentReference}
                  onChange={(event) =>
                    setPaymentReference(
                      event.target.value
                    )
                  }
                />
              </div>
            )}

            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={closeConfirmation}
              >
                Volver
              </button>

              <button
                className={`btn ${
                  confirmAction.type === 'pay'
                    ? 'btn-success'
                    : 'btn-danger'
                }`}
                onClick={executeAction}
              >
                {confirmAction.type === 'pay'
                  ? 'Marcar como pagado'
                  : 'Cancelar pago'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payments;