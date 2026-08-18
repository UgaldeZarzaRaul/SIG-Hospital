const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const {
  notFound,
  errorHandler
} = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const specialtyRoutes = require('./routes/specialtyRoutes');
const officeRoutes = require('./routes/officeRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const diagnosisRoutes = require('./routes/diagnosisRoutes');
const medicationRoutes = require('./routes/medicationRoutes');
const treatmentRoutes = require('./routes/treatmentRoutes');
const studyRoutes = require('./routes/studyRoutes');
const hospitalizationRoutes = require('./routes/hospitalizationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const mlRoutes = require('./routes/mlRoutes');

const app = express();

app.use(cors());

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true
  })
);

app.use(
  morgan('dev')
);


app.get(
  '/api/health',
  (req, res) => {

    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        timestamp:
          new Date().toISOString()
      }
    });
  }
);


app.use(
  '/api/auth',
  authRoutes
);

app.use(
  '/api/patients',
  patientRoutes
);

app.use(
  '/api/doctors',
  doctorRoutes
);

app.use(
  '/api/specialties',
  specialtyRoutes
);

app.use(
  '/api/offices',
  officeRoutes
);

app.use(
  '/api/appointments',
  appointmentRoutes
);

app.use(
  '/api/consultations',
  consultationRoutes
);

app.use(
  '/api/diagnoses',
  diagnosisRoutes
);

app.use(
  '/api/medications',
  medicationRoutes
);

app.use(
  '/api/treatments',
  treatmentRoutes
);

app.use(
  '/api/studies',
  studyRoutes
);

app.use(
  '/api/hospitalizations',
  hospitalizationRoutes
);

app.use(
  '/api/payments',
  paymentRoutes
);

app.use(
  '/api/dashboard',
  dashboardRoutes
);

app.use(
  '/api/ml',
  mlRoutes
);


app.use(
  notFound
);

app.use(
  errorHandler
);


module.exports = app;