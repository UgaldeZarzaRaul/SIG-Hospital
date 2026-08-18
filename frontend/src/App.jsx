import {
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import ProtectedRoute
  from './components/ProtectedRoute';

import MainLayout
  from './layouts/MainLayout';

import Login
  from './pages/Login';

import Dashboard
  from './pages/Dashboard';

import Patients
  from './pages/Patients/Patients';

import Doctors
  from './pages/Doctors/Doctors';

import Appointments
  from './pages/Appointments/Appointments';

import Consultations
  from './pages/Consultations/Consultations';

import Diagnoses
  from './pages/Diagnoses/Diagnoses';

import Treatments
  from './pages/Treatments/Treatments';

import Hospitalizations
  from './pages/Hospitalizations/Hospitalizations';

import Payments
  from './pages/Payments/Payments';

import MachineLearning
  from './pages/MachineLearning/MachineLearning';


const PlaceholderPage = ({
  title
}) => (
  <div className="placeholder-page">
    <h2>{title}</h2>

    <p>
      Este módulo se construirá
      en una fase posterior.
    </p>
  </div>
);


function App() {
  return (
    <Routes>

      <Route
        path="/login"
        element={<Login />}
      />


      <Route
        element={<ProtectedRoute />}
      >

        <Route
          element={<MainLayout />}
        >

          <Route
            path="/"
            element={<Dashboard />}
          />


          <Route
            path="/pacientes"
            element={<Patients />}
          />


          <Route
            path="/medicos"
            element={<Doctors />}
          />


          <Route
            path="/citas"
            element={<Appointments />}
          />


          <Route
            path="/consultas"
            element={<Consultations />}
          />


          <Route
            path="/diagnosticos"
            element={<Diagnoses />}
          />


          <Route
            path="/tratamientos"
            element={<Treatments />}
          />


          <Route
            path="/hospitalizacion"
            element={<Hospitalizations />}
          />


          <Route
            path="/pagos"
            element={<Payments />}
          />


          <Route
            path="/reportes"
            element={
              <PlaceholderPage
                title="Reportes"
              />
            }
          />


          <Route
            path="/analisis"
            element={
              <PlaceholderPage
                title="Análisis"
              />
            }
          />


          <Route
            path="/machine-learning"
            element={
              <MachineLearning />
            }
          />

        </Route>

      </Route>


      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />

    </Routes>
  );
}


export default App;