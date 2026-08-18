import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value || 0);

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSummary = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await axiosClient.get('/dashboard/summary');
        setSummary(response.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'No se pudo cargar el Dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  if (loading) {
    return <div className="dashboard-loading">Cargando indicadores...</div>;
  }

  if (error) {
    return <div className="dashboard-error">{error}</div>;
  }

  const cards = [
    { label: 'Total de pacientes', value: summary.totalPatients },
    { label: 'Citas del día', value: summary.appointmentsToday },
    { label: 'Consultas del mes', value: summary.consultationsThisMonth },
    { label: 'Hospitalizados', value: summary.hospitalizedCount },
    { label: 'Ocupación hospitalaria', value: `${summary.occupancyRate}%` },
    { label: 'Citas canceladas (mes)', value: summary.cancelledThisMonth },
    { label: 'Ingresos del mes', value: formatCurrency(summary.revenueThisMonth) },
    { label: 'Especialidad más solicitada', value: summary.topSpecialty },
    { label: 'Diagnóstico más frecuente', value: summary.topDiagnosis },
    { label: 'Medicamento más utilizado', value: summary.topMedication }
  ];

  return (
    <div className="dashboard">
      <h2 className="dashboard-title">Dashboard</h2>
      <div className="dashboard-grid">
        {cards.map((card) => (
          <div className="dashboard-card" key={card.label}>
            <div className="dashboard-card-label">{card.label}</div>
            <div className="dashboard-card-value">{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;