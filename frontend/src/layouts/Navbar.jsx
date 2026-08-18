import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-title">Sistema Integral de Gestión y Análisis Hospitalario</div>
      <div className="navbar-user">
        <span className="navbar-user-name">{user?.name}</span>
        <span className="navbar-user-role">{user?.role}</span>
        <button className="navbar-logout-btn" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
};

export default Navbar;