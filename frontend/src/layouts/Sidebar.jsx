import {
  NavLink
} from 'react-router-dom';

import {
  useAuth
} from '../context/AuthContext';


const menuItems = [

  {
    label: 'Dashboard',
    path: '/',
    roles: [
      'Administrador',
      'Médico',
      'Recepción',
      'Analista'
    ]
  },

  {
    label: 'Pacientes',
    path: '/pacientes',
    roles: [
      'Administrador',
      'Médico',
      'Recepción',
      'Analista'
    ]
  },

  {
    label: 'Médicos',
    path: '/medicos',
    roles: [
      'Administrador',
      'Médico',
      'Recepción',
      'Analista'
    ]
  },

  {
    label: 'Citas',
    path: '/citas',
    roles: [
      'Administrador',
      'Médico',
      'Recepción',
      'Analista'
    ]
  },

  {
    label: 'Consultas',
    path: '/consultas',
    roles: [
      'Administrador',
      'Médico',
      'Analista'
    ]
  },

  {
    label: 'Diagnósticos',
    path: '/diagnosticos',
    roles: [
      'Administrador',
      'Médico',
      'Analista'
    ]
  },

  {
    label: 'Tratamientos',
    path: '/tratamientos',
    roles: [
      'Administrador',
      'Médico',
      'Analista'
    ]
  },

  {
    label: 'Hospitalización',
    path: '/hospitalizacion',
    roles: [
      'Administrador',
      'Médico',
      'Analista'
    ]
  },

  {
    label: 'Pagos',
    path: '/pagos',
    roles: [
      'Administrador',
      'Recepción',
      'Analista'
    ]
  },

  {
    label: 'Reportes',
    path: '/reportes',
    roles: [
      'Administrador',
      'Analista'
    ]
  },

  {
    label: 'Análisis',
    path: '/analisis',
    roles: [
      'Administrador',
      'Analista'
    ]
  },

  {
    label: 'Machine Learning',
    path: '/machine-learning',
    roles: [
      'Administrador',
      'Analista'
    ]
  }

];


const Sidebar = () => {

  const {
    user
  } = useAuth();


  const visibleItems =
    menuItems.filter(
      (item) =>
        !user ||
        item.roles.includes(
          user.role
        )
    );


  return (

    <aside className="sidebar">

      <div className="sidebar-brand">
        SIG-Hospital
      </div>


      <nav className="sidebar-nav">

        {visibleItems.map(
          (item) => (

            <NavLink
              key={item.path}
              to={item.path}
              end={
                item.path === '/'
              }
              className={
                ({ isActive }) =>
                  'sidebar-link' +
                  (
                    isActive
                      ? ' active'
                      : ''
                  )
              }
            >

              {item.label}

            </NavLink>

          )
        )}

      </nav>

    </aside>

  );

};


export default Sidebar;