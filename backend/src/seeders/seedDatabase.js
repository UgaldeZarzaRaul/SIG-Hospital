const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('dotenv').config();

const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Specialty = require('../models/Specialty');
const Office = require('../models/Office');
const Appointment = require('../models/Appointment');
const Consultation = require('../models/Consultation');
const Diagnosis = require('../models/Diagnosis');
const Medication = require('../models/Medication');
const Treatment = require('../models/Treatment');
const Study = require('../models/Study');
const Hospitalization = require('../models/Hospitalization');
const Payment = require('../models/Payment');

const MONGODB_URI =
  process.env.MONGODB_URI;

const COUNTS = {
  patients: 500,
  doctors: 50,
  specialties: 10,
  offices: 20,
  appointments: 2000,
  consultations: 1500,
  diagnoses: 30,
  medications: 50,
  treatments: 800,
  studies: 500,
  hospitalizations: 300,
  payments: 2000
};

const FIRST_NAMES = [
  'Juan',
  'Carlos',
  'Luis',
  'Miguel',
  'José',
  'Fernando',
  'Ricardo',
  'Daniel',
  'Alejandro',
  'Jorge',
  'Roberto',
  'Eduardo',
  'Sergio',
  'Andrés',
  'Diego',
  'Gabriel',
  'Francisco',
  'Manuel',
  'Rafael',
  'Antonio',
  'María',
  'Ana',
  'Laura',
  'Sofía',
  'Fernanda',
  'Daniela',
  'Gabriela',
  'Andrea',
  'Valeria',
  'Paola',
  'Patricia',
  'Carolina',
  'Alejandra',
  'Natalia',
  'Camila',
  'Regina',
  'Victoria',
  'Lucía',
  'Diana',
  'Claudia'
];

const LAST_NAMES = [
  'García',
  'Hernández',
  'Martínez',
  'López',
  'González',
  'Pérez',
  'Rodríguez',
  'Sánchez',
  'Ramírez',
  'Cruz',
  'Flores',
  'Gómez',
  'Morales',
  'Vázquez',
  'Jiménez',
  'Reyes',
  'Torres',
  'Díaz',
  'Gutiérrez',
  'Ruiz',
  'Mendoza',
  'Aguilar',
  'Ortiz',
  'Moreno',
  'Castillo',
  'Romero',
  'Álvarez',
  'Méndez',
  'Rivera',
  'Ramos'
];

const CITIES = [
  'Ciudad de México',
  'Toluca',
  'Metepec',
  'Lerma',
  'Naucalpan',
  'Huixquilucan',
  'Tlalnepantla',
  'Cuautitlán',
  'Texcoco',
  'Ecatepec'
];

const STREETS = [
  'Av. Reforma',
  'Av. Insurgentes',
  'Av. Juárez',
  'Av. Hidalgo',
  'Calle Morelos',
  'Calle Independencia',
  'Av. Las Torres',
  'Av. Tecnológico',
  'Calle Hidalgo',
  'Av. Universidad'
];

const SPECIALTY_DATA = [
  {
    name: 'Medicina General',
    description:
      'Atención médica general y preventiva.'
  },
  {
    name: 'Cardiología',
    description:
      'Diagnóstico y tratamiento de enfermedades cardiovasculares.'
  },
  {
    name: 'Pediatría',
    description:
      'Atención médica especializada para niños.'
  },
  {
    name: 'Dermatología',
    description:
      'Diagnóstico y tratamiento de enfermedades de la piel.'
  },
  {
    name: 'Neurología',
    description:
      'Atención de enfermedades del sistema nervioso.'
  },
  {
    name: 'Ginecología',
    description:
      'Atención médica especializada de la salud femenina.'
  },
  {
    name: 'Traumatología',
    description:
      'Atención de lesiones y enfermedades musculoesqueléticas.'
  },
  {
    name: 'Oftalmología',
    description:
      'Diagnóstico y tratamiento de enfermedades oculares.'
  },
  {
    name: 'Oncología',
    description:
      'Diagnóstico y tratamiento de enfermedades oncológicas.'
  },
  {
    name: 'Endocrinología',
    description:
      'Diagnóstico y tratamiento de alteraciones hormonales.'
  }
];

const DIAGNOSIS_DATA = [
  [
    'Hipertensión arterial',
    'I10',
    'Elevación persistente de la presión arterial.',
    'Cardiovascular'
  ],
  [
    'Diabetes mellitus tipo 2',
    'E11',
    'Alteración metabólica caracterizada por niveles elevados de glucosa.',
    'Metabólica'
  ],
  [
    'Gastritis',
    'K29',
    'Inflamación de la mucosa gástrica.',
    'Digestiva'
  ],
  [
    'Migraña',
    'G43',
    'Trastorno caracterizado por episodios recurrentes de cefalea.',
    'Neurológica'
  ],
  [
    'Infección respiratoria aguda',
    'J06',
    'Infección que afecta las vías respiratorias.',
    'Respiratoria'
  ],
  [
    'Asma',
    'J45',
    'Enfermedad inflamatoria crónica de las vías respiratorias.',
    'Respiratoria'
  ],
  [
    'Dermatitis',
    'L30',
    'Inflamación de la piel.',
    'Dermatológica'
  ],
  [
    'Obesidad',
    'E66',
    'Acumulación excesiva de tejido adiposo.',
    'Metabólica'
  ],
  [
    'Anemia',
    'D50',
    'Disminución de la concentración de hemoglobina.',
    'Hematológica'
  ],
  [
    'Hipotiroidismo',
    'E03',
    'Disminución de la actividad de la glándula tiroides.',
    'Endocrina'
  ],
  [
    'Hipertiroidismo',
    'E05',
    'Aumento de la actividad de la glándula tiroides.',
    'Endocrina'
  ],
  [
    'Artrosis',
    'M15',
    'Enfermedad degenerativa de las articulaciones.',
    'Musculoesquelética'
  ],
  [
    'Lumbalgia',
    'M54',
    'Dolor localizado en la región lumbar.',
    'Musculoesquelética'
  ],
  [
    'Conjuntivitis',
    'H10',
    'Inflamación de la conjuntiva ocular.',
    'Oftalmológica'
  ],
  [
    'Otitis media',
    'H66',
    'Infección o inflamación del oído medio.',
    'Otorrinolaringológica'
  ],
  [
    'Rinitis alérgica',
    'J30',
    'Inflamación nasal producida por una reacción alérgica.',
    'Alérgica'
  ],
  [
    'Colesterol elevado',
    'E78',
    'Alteración de los niveles de colesterol.',
    'Metabólica'
  ],
  [
    'Arritmia cardíaca',
    'I49',
    'Alteración del ritmo normal del corazón.',
    'Cardiovascular'
  ],
  [
    'Insuficiencia venosa',
    'I87',
    'Alteración del retorno venoso.',
    'Cardiovascular'
  ],
  [
    'Neumonía',
    'J18',
    'Infección del tejido pulmonar.',
    'Respiratoria'
  ],
  [
    'Bronquitis',
    'J40',
    'Inflamación de los bronquios.',
    'Respiratoria'
  ],
  [
    'Sinusitis',
    'J32',
    'Inflamación de los senos paranasales.',
    'Respiratoria'
  ],
  [
    'Reflujo gastroesofágico',
    'K21',
    'Regreso del contenido gástrico hacia el esófago.',
    'Digestiva'
  ],
  [
    'Colitis',
    'K52',
    'Inflamación del colon.',
    'Digestiva'
  ],
  [
    'Alergia alimentaria',
    'T78',
    'Respuesta inmunológica frente a determinados alimentos.',
    'Alérgica'
  ],
  [
    'Ansiedad',
    'F41',
    'Trastorno caracterizado por preocupación y tensión excesivas.',
    'Salud mental'
  ],
  [
    'Insomnio',
    'G47',
    'Dificultad persistente para iniciar o mantener el sueño.',
    'Neurológica'
  ],
  [
    'Esguince de tobillo',
    'S93',
    'Lesión de los ligamentos del tobillo.',
    'Traumatológica'
  ],
  [
    'Fractura de radio',
    'S52',
    'Fractura localizada en el radio.',
    'Traumatológica'
  ],
  [
    'Catarata',
    'H25',
    'Opacificación progresiva del cristalino.',
    'Oftalmológica'
  ]
];

const MEDICATION_NAMES = [
  ['Paracetamol', 'Paracetamol', 'Tabletas', '500 mg', 'Genérico'],
  ['Ibuprofeno', 'Ibuprofeno', 'Tabletas', '400 mg', 'Genérico'],
  ['Amoxicilina', 'Amoxicilina', 'Cápsulas', '500 mg', 'Genérico'],
  ['Losartán', 'Losartán', 'Tabletas', '50 mg', 'Genérico'],
  ['Metformina', 'Metformina', 'Tabletas', '850 mg', 'Genérico'],
  ['Omeprazol', 'Omeprazol', 'Cápsulas', '20 mg', 'Genérico'],
  ['Amlodipino', 'Amlodipino', 'Tabletas', '5 mg', 'Genérico'],
  ['Atorvastatina', 'Atorvastatina', 'Tabletas', '20 mg', 'Genérico'],
  ['Salbutamol', 'Salbutamol', 'Inhalador', '100 mcg', 'Genérico'],
  ['Loratadina', 'Loratadina', 'Tabletas', '10 mg', 'Genérico'],
  ['Diclofenaco', 'Diclofenaco', 'Tabletas', '50 mg', 'Genérico'],
  ['Naproxeno', 'Naproxeno', 'Tabletas', '500 mg', 'Genérico'],
  ['Azitromicina', 'Azitromicina', 'Tabletas', '500 mg', 'Genérico'],
  ['Ciprofloxacino', 'Ciprofloxacino', 'Tabletas', '500 mg', 'Genérico'],
  ['Enalapril', 'Enalapril', 'Tabletas', '10 mg', 'Genérico'],
  ['Insulina humana', 'Insulina humana', 'Frasco', '100 UI/ml', 'Genérico'],
  ['Levotiroxina', 'Levotiroxina', 'Tabletas', '100 mcg', 'Genérico'],
  ['Prednisona', 'Prednisona', 'Tabletas', '5 mg', 'Genérico'],
  ['Clonazepam', 'Clonazepam', 'Tabletas', '0.5 mg', 'Genérico'],
  ['Sertralina', 'Sertralina', 'Tabletas', '50 mg', 'Genérico'],
  ['Metoclopramida', 'Metoclopramida', 'Tabletas', '10 mg', 'Genérico'],
  ['Ondansetrón', 'Ondansetrón', 'Tabletas', '8 mg', 'Genérico'],
  ['Salbutamol + Ipratropio', 'Salbutamol/Ipratropio', 'Inhalador', '100/20 mcg', 'Genérico'],
  ['Budesonida', 'Budesonida', 'Inhalador', '200 mcg', 'Genérico'],
  ['Montelukast', 'Montelukast', 'Tabletas', '10 mg', 'Genérico'],
  ['Cetirizina', 'Cetirizina', 'Tabletas', '10 mg', 'Genérico'],
  ['Hidroclorotiazida', 'Hidroclorotiazida', 'Tabletas', '25 mg', 'Genérico'],
  ['Furosemida', 'Furosemida', 'Tabletas', '40 mg', 'Genérico'],
  ['Clopidogrel', 'Clopidogrel', 'Tabletas', '75 mg', 'Genérico'],
  ['Ácido acetilsalicílico', 'Ácido acetilsalicílico', 'Tabletas', '100 mg', 'Genérico'],
  ['Gabapentina', 'Gabapentina', 'Cápsulas', '300 mg', 'Genérico'],
  ['Pregabalina', 'Pregabalina', 'Cápsulas', '75 mg', 'Genérico'],
  ['Carbamazepina', 'Carbamazepina', 'Tabletas', '200 mg', 'Genérico'],
  ['Amoxicilina + ácido clavulánico', 'Amoxicilina/Clavulanato', 'Tabletas', '875/125 mg', 'Genérico'],
  ['Cefalexina', 'Cefalexina', 'Cápsulas', '500 mg', 'Genérico'],
  ['Clindamicina', 'Clindamicina', 'Cápsulas', '300 mg', 'Genérico'],
  ['Fluconazol', 'Fluconazol', 'Cápsulas', '150 mg', 'Genérico'],
  ['Aciclovir', 'Aciclovir', 'Tabletas', '400 mg', 'Genérico'],
  ['Ketorolaco', 'Ketorolaco', 'Tabletas', '10 mg', 'Genérico'],
  ['Meloxicam', 'Meloxicam', 'Tabletas', '15 mg', 'Genérico'],
  ['Tramadol', 'Tramadol', 'Cápsulas', '50 mg', 'Genérico'],
  ['Dexametasona', 'Dexametasona', 'Tabletas', '4 mg', 'Genérico'],
  ['Clotrimazol', 'Clotrimazol', 'Crema', '1%', 'Genérico'],
  ['Miconazol', 'Miconazol', 'Crema', '2%', 'Genérico'],
  ['Timolol', 'Timolol', 'Gotas oftálmicas', '0.5%', 'Genérico'],
  ['Latanoprost', 'Latanoprost', 'Gotas oftálmicas', '0.005%', 'Genérico'],
  ['Propranolol', 'Propranolol', 'Tabletas', '40 mg', 'Genérico'],
  ['Verapamilo', 'Verapamilo', 'Tabletas', '80 mg', 'Genérico'],
  ['Pantoprazol', 'Pantoprazol', 'Tabletas', '40 mg', 'Genérico'],
  ['Sucralfato', 'Sucralfato', 'Tabletas', '1 g', 'Genérico']
];

const STUDY_TYPES = [
  'Análisis de sangre',
  'Radiografía',
  'Ultrasonido',
  'Tomografía',
  'Resonancia',
  'Electrocardiograma'
];

const SERVICE_TYPES = [
  'Consulta general',
  'Consulta especializada',
  'Estudio clínico',
  'Hospitalización',
  'Medicamentos'
];

const REASONS = [
  'Consulta de seguimiento',
  'Dolor y malestar general',
  'Control preventivo',
  'Revisión de síntomas',
  'Control de tratamiento',
  'Evaluación médica',
  'Consulta de rutina',
  'Seguimiento de diagnóstico'
];

const SYMPTOMS = [
  'Dolor de cabeza y cansancio.',
  'Fiebre y malestar general.',
  'Dolor abdominal y náuseas.',
  'Tos y dificultad respiratoria.',
  'Dolor muscular y debilidad.',
  'Mareo y sensación de fatiga.',
  'Dolor localizado y sensibilidad.',
  'Alteraciones del sueño y cansancio.'
];

const TREATMENT_FREQUENCIES = [
  'Cada 8 horas',
  'Cada 12 horas',
  'Cada 24 horas',
  'Cada 6 horas'
];

const TREATMENT_DURATIONS = [
  '5 días',
  '7 días',
  '10 días',
  '14 días',
  '30 días'
];

const PAYMENT_METHODS = [
  'Efectivo',
  'Tarjeta',
  'Transferencia',
  'Seguro'
];

const randomItem = (array) => {
  return array[
    Math.floor(
      Math.random() * array.length
    )
  ];
};

const randomInt = (
  min,
  max
) => {
  return Math.floor(
    Math.random() *
      (max - min + 1)
  ) + min;
};

const randomFloat = (
  min,
  max,
  decimals = 1
) => {
  const value =
    Math.random() *
      (max - min) +
    min;

  return Number(
    value.toFixed(decimals)
  );
};

const randomDate = (
  start,
  end
) => {
  const timestamp =
    start.getTime() +
    Math.random() *
      (end.getTime() -
        start.getTime());

  return new Date(timestamp);
};

const dateWithoutTime = (
  date
) => {
  const result =
    new Date(date);

  result.setHours(
    0,
    0,
    0,
    0
  );

  return result;
};

const addDays = (
  date,
  days
) => {
  const result =
    new Date(date);

  result.setDate(
    result.getDate() + days
  );

  return result;
};

const randomTime = () => {
  const hours =
    randomInt(7, 18);

  const minutes =
    randomItem([
      '00',
      '15',
      '30',
      '45'
    ]);

  return `${String(
    hours
  ).padStart(2, '0')}:${minutes}`;
};

const createEmail = (
  firstName,
  lastName,
  index
) => {
  const normalized =
    `${firstName}.${lastName}`
      .toLowerCase()
      .normalize('NFD')
      .replace(
        /[\u0300-\u036f]/g,
        ''
      )
      .replace(
        /[^a-z0-9.]/g,
        ''
      );

  return `${normalized}${index}@example.com`;
};

const createPhone = (
  index
) => {
  return `55${String(
    10000000 + index
  ).padStart(8, '0')}`;
};

const createAddress = (
  index
) => {
  return `${randomItem(
    STREETS
  )} ${randomInt(
    10,
    999
  )}, ${randomItem(
    CITIES
  )}`;
};

const createBirthDate = () => {
  const now =
    new Date();

  const minimum =
    new Date(
      now.getFullYear() - 85,
      now.getMonth(),
      now.getDate()
    );

  const maximum =
    new Date(
      now.getFullYear() - 1,
      now.getMonth(),
      now.getDate()
    );

  return randomDate(
    minimum,
    maximum
  );
};

const createPatientData = (
  index
) => {
  const firstName =
    randomItem(
      FIRST_NAMES
    );

  const lastName =
    `${randomItem(
      LAST_NAMES
    )} ${randomItem(
      LAST_NAMES
    )}`;

  return {
    firstName,
    lastName,
    birthDate:
      createBirthDate(),
    sex: randomItem([
      'Masculino',
      'Femenino'
    ]),
    phone:
      createPhone(index),
    email:
      createEmail(
        firstName,
        lastName.split(
          ' '
        )[0],
        index
      ),
    address:
      createAddress(index),
    bloodType:
      randomItem([
        'O+',
        'O+',
        'O+',
        'A+',
        'A+',
        'B+',
        'AB+',
        'O-',
        'A-',
        'Desconocido'
      ]),
    emergencyContact: {
      name: `${randomItem(
        FIRST_NAMES
      )} ${randomItem(
        LAST_NAMES
      )}`,
      phone:
        createPhone(
          index + 10000
        ),
      relationship:
        randomItem([
          'Padre',
          'Madre',
          'Esposo',
          'Esposa',
          'Hermano',
          'Hermana',
          'Hijo',
          'Hija',
          'Familiar'
        ])
    },
    insurance:
      randomItem([
        'Ninguno',
        'Ninguno',
        'Ninguno',
        'Seguro privado',
        'Seguro privado',
        'IMSS',
        'ISSSTE'
      ]),
    status: randomItem([
      'Activo',
      'Activo',
      'Activo',
      'Inactivo'
    ])
  };
};

const getDateRange = () => {
  const end =
    dateWithoutTime(
      new Date()
    );

  const start =
    addDays(
      end,
      -365
    );

  return {
    start,
    end
  };
};

const seedSpecialties =
  async () => {
    const documents =
      SPECIALTY_DATA.map(
        (specialty) => ({
          ...specialty,
          status: 'Activo'
        })
      );

    return Specialty.insertMany(
      documents
    );
  };

const seedOffices = async (
  specialties
) => {
  const offices = [];

  for (
    let index = 0;
    index < COUNTS.offices;
    index++
  ) {
    const specialty =
      specialties[
        index %
          specialties.length
      ];

    offices.push({
      number: String(
        101 + index
      ),

      name: `Consultorio ${101 + index}`,

      floor: String(
        Math.floor(
          index / 5
        ) + 1
      ),

      area:
        'Área de consulta externa',

      specialty:
        specialty._id,

      status:
        'Disponible'
    });
  }

  return Office.insertMany(
    offices
  );
};

const seedDoctors = async (
  specialties,
  offices
) => {
  const doctors = [];

  for (
    let index = 0;
    index < COUNTS.doctors;
    index++
  ) {
    const firstName =
      randomItem(
        FIRST_NAMES
      );

    const lastName =
      `${randomItem(
        LAST_NAMES
      )} ${randomItem(
        LAST_NAMES
      )}`;

    const specialty =
      specialties[
        index %
          specialties.length
      ];

    const office =
      offices[
        index %
          offices.length
      ];

    doctors.push({
      firstName,

      lastName,

      license:
        `CED-${String(
          index + 1
        ).padStart(6, '0')}`,

      specialty:
        specialty._id,

      phone:
        createPhone(
          index + 2000
        ),

      email:
        `doctor${index + 1}@sighospital.com`,

      office:
        office._id,

      schedule:
        'Lunes a Viernes, 08:00 - 18:00',

      status:
        'Activo'
    });
  }

  return Doctor.insertMany(
    doctors
  );
};

const seedUsers = async (
  doctors
) => {
  const password =
    await bcrypt.hash(
      'Hospital123',
      10
    );

  const users = [
    {
      name: 'Administrador del Sistema',
      email:
        'admin@sighospital.com',
      password,
      role: 'Administrador',
      doctor: null,
      status: 'Activo'
    },

    {
      name: 'Analista del Sistema',
      email:
        'analista@sighospital.com',
      password,
      role: 'Analista',
      doctor: null,
      status: 'Activo'
    },

    {
      name: 'Recepción Principal',
      email:
        'recepcion@sighospital.com',
      password,
      role: 'Recepción',
      doctor: null,
      status: 'Activo'
    }
  ];

  const doctorUsers =
    doctors.slice(
      0,
      5
    );

  doctorUsers.forEach(
    (
      doctor,
      index
    ) => {
      users.push({
        name: `Dr. ${doctor.firstName} ${doctor.lastName}`,

        email:
          `medico${index + 1}@sighospital.com`,

        password,

        role: 'Médico',

        doctor:
          doctor._id,

        status: 'Activo'
      });
    }
  );

  return User.insertMany(
    users
  );
};

const seedPatients =
  async () => {
    const patients = [];

    for (
      let index = 0;
      index < COUNTS.patients;
      index++
    ) {
      patients.push(
        createPatientData(
          index + 1
        )
      );
    }

    return Patient.insertMany(
      patients
    );
  };

const seedDiagnoses =
  async () => {
    const diagnoses =
      DIAGNOSIS_DATA.map(
        (
          item
        ) => ({
          name: item[0],
          code: item[1],
          description: item[2],
          category: item[3],
          status: 'Activo'
        })
      );

    return Diagnosis.insertMany(
      diagnoses
    );
  };

const seedMedications =
  async () => {
    const medications =
      MEDICATION_NAMES.map(
        (
          item,
          index
        ) => ({
          name: item[0],

          activeIngredient:
            item[1],

          presentation:
            item[2],

          dose: item[3],

          laboratory:
            item[4],

          stock:
            randomInt(
              50,
              500
            ),

          cost:
            randomFloat(
              25,
              1200,
              2
            ),

          status: 'Activo'
        })
      );

    return Medication.insertMany(
      medications
    );
  };

const seedAppointments =
  async (
    patients,
    doctors,
    specialties,
    offices
  ) => {
    const {
      start,
      end
    } =
      getDateRange();

    const appointments = [];

    for (
      let index = 0;
      index <
      COUNTS.appointments;
      index++
    ) {
      const doctor =
        doctors[
          index %
            doctors.length
        ];

      const patient =
        randomItem(
          patients
        );

      const specialty =
        specialties.find(
          (
            item
          ) =>
            item._id.equals(
              doctor.specialty
            )
        ) ||
        randomItem(
          specialties
        );

      const office =
        offices.find(
          (
            item
          ) =>
            item._id.equals(
              doctor.office
            )
        ) ||
        randomItem(
          offices
        );

      const date =
        randomDate(
          start,
          end
        );

      const status =
        randomItem([
          'Atendida',
          'Atendida',
          'Atendida',
          'Atendida',
          'Confirmada',
          'Pendiente',
          'Cancelada',
          'No asistió'
        ]);

      appointments.push({
        patient:
          patient._id,

        doctor:
          doctor._id,

        specialty:
          specialty._id,

        office:
          office._id,

        date,

        time:
          randomTime(),

        status,

        reason:
          randomItem(
            REASONS
          )
      });
    }

    return Appointment.insertMany(
      appointments
    );
  };

const seedConsultations =
  async (
    appointments,
    diagnoses
  ) => {
    const eligibleAppointments =
      appointments.filter(
        (
          appointment
        ) =>
          appointment.status ===
            'Atendida'
      );

    const selected =
      eligibleAppointments
        .slice(
          0,
          COUNTS.consultations
        );

    const consultations =
      selected.map(
        (
          appointment
        ) => ({
          appointment:
            appointment._id,

          patient:
            appointment.patient,

          doctor:
            appointment.doctor,

          date:
            appointment.date,

          reason:
            appointment.reason,

          symptoms:
            randomItem(
              SYMPTOMS
            ),

          vitals: {
            temperature:
              randomFloat(
                36,
                39,
                1
              ),

            bloodPressure:
              `${randomInt(
                100,
                150
              )}/${randomInt(
                60,
                95
              )}`,

            heartRate:
              randomInt(
                60,
                110
              ),

            weight:
              randomFloat(
                45,
                120,
                1
              ),

            height:
              randomFloat(
                1.45,
                1.95,
                2
              )
          },

          observations:
            'Paciente evaluado durante consulta médica.',

          diagnosis:
            randomItem(
              diagnoses
            )._id,

          treatmentNotes:
            'Se indica tratamiento y seguimiento según evolución.',

          requestedStudies:
            randomItem(
              STUDY_TYPES
            ),

          medicalNotes:
            'Continuar seguimiento médico y acudir a revisión.'
        })
      );

    return Consultation.insertMany(
      consultations
    );
  };

const seedTreatments =
  async (
    consultations,
    medications,
    doctors
  ) => {
    const treatments =
      [];

    for (
      let index = 0;
      index <
      COUNTS.treatments;
      index++
    ) {
      const consultation =
        randomItem(
          consultations
        );

      const doctor =
        doctors.find(
          (
            item
          ) =>
            item._id.equals(
              consultation.doctor
            )
        ) ||
        randomItem(
          doctors
        );

      const medication =
        randomItem(
          medications
        );

      const startDate =
        new Date(
          consultation.date
        );

      const duration =
        randomItem(
          TREATMENT_DURATIONS
        );

      const durationDays =
        Number(
          duration.split(
            ' '
          )[0]
        );

      const endDate =
        addDays(
          startDate,
          durationDays
        );

      treatments.push({
        patient:
          consultation.patient,

        consultation:
          consultation._id,

        doctor:
          doctor._id,

        medication:
          medication._id,

        dose:
          medication.dose,

        frequency:
          randomItem(
            TREATMENT_FREQUENCIES
          ),

        duration,

        instructions:
          'Tomar según indicaciones médicas.',

        startDate,

        endDate,

        status:
          randomItem([
            'Activo',
            'Finalizado',
            'Finalizado',
            'Suspendido'
          ])
      });
    }

    return Treatment.insertMany(
      treatments
    );
  };

const seedStudies =
  async (
    consultations
  ) => {
    const studies =
      [];

    for (
      let index = 0;
      index <
      COUNTS.studies;
      index++
    ) {
      const consultation =
        randomItem(
          consultations
        );

      const date =
        new Date(
          consultation.date
        );

      date.setHours(
        date.getHours() +
          randomInt(
            1,
            72
          )
      );

      const status =
        randomItem([
          'Completado',
          'Completado',
          'En proceso',
          'Solicitado',
          'Cancelado'
        ]);

      studies.push({
        patient:
          consultation.patient,

        consultation:
          consultation._id,

        type:
          randomItem(
            STUDY_TYPES
          ),

        date,

        result:
          status ===
          'Completado'
            ? 'Resultado dentro de parámetros de referencia.'
            : '',

        observations:
          status ===
          'Completado'
            ? 'Sin observaciones relevantes.'
            : '',

        status,

        cost:
          randomFloat(
            300,
            4500,
            2
          )
      });
    }

    return Study.insertMany(
      studies
    );
  };

const seedHospitalizations =
  async (
    patients,
    doctors,
    diagnoses
  ) => {
    const {
      start,
      end
    } =
      getDateRange();

    const hospitalizations =
      [];

    for (
      let index = 0;
      index <
      COUNTS.hospitalizations;
      index++
    ) {
      const patient =
        randomItem(
          patients
        );

      const doctor =
        randomItem(
          doctors
        );

      const diagnosis =
        randomItem(
          diagnoses
        );

      const admissionDate =
        randomDate(
          start,
          end
        );

      const status =
        randomItem([
          'Alta médica',
          'Alta médica',
          'Alta médica',
          'Hospitalizado',
          'Hospitalizado',
          'Cancelado'
        ]);

      let dischargeDate =
        null;

      if (
        status ===
        'Alta médica'
      ) {
        dischargeDate =
          addDays(
            admissionDate,
            randomInt(
              1,
              14
            )
          );

        if (
          dischargeDate >
          end
        ) {
          dischargeDate =
            end;
        }
      }

      hospitalizations.push({
        patient:
          patient._id,

        doctor:
          doctor._id,

        diagnosis:
          diagnosis._id,

        room:
          `H-${randomInt(
            1,
            50
          )}`,

        bed:
          `C-${randomInt(
            1,
            4
          )}`,

        admissionDate,

        dischargeDate,

        status,

        notes:
          status ===
          'Alta médica'
            ? 'Paciente egresado con seguimiento ambulatorio.'
            : status ===
                'Hospitalizado'
              ? 'Paciente permanece bajo observación.'
              : 'Registro cancelado.'
      });
    }

    return Hospitalization.insertMany(
      hospitalizations
    );
  };

const seedPayments =
  async (
    patients
  ) => {
    const {
      start,
      end
    } =
      getDateRange();

    const payments =
      [];

    for (
      let index = 0;
      index <
      COUNTS.payments;
      index++
    ) {
      const patient =
        randomItem(
          patients
        );

      const status =
        randomItem([
          'Pagado',
          'Pagado',
          'Pagado',
          'Pendiente',
          'Cancelado'
        ]);

      payments.push({
        patient:
          patient._id,

        concept:
          randomItem([
            'Consulta médica',
            'Consulta especializada',
            'Estudio clínico',
            'Hospitalización',
            'Medicamentos'
          ]),

        serviceType:
          randomItem(
            SERVICE_TYPES
          ),

        amount:
          randomFloat(
            200,
            10000,
            2
          ),

        paymentMethod:
          randomItem(
            PAYMENT_METHODS
          ),

        date:
          randomDate(
            start,
            end
          ),

        status,

        reference:
          status ===
          'Pagado'
            ? `PAY-${Date.now()}-${index + 1}`
            : ''
      });
    }

    return Payment.insertMany(
      payments
    );
  };

const clearDatabase =
  async () => {
    console.log(
      '\nLimpiando colecciones...'
    );

    await Promise.all([
      User.deleteMany({}),
      Patient.deleteMany({}),
      Doctor.deleteMany({}),
      Specialty.deleteMany({}),
      Office.deleteMany({}),
      Appointment.deleteMany({}),
      Consultation.deleteMany({}),
      Diagnosis.deleteMany({}),
      Medication.deleteMany({}),
      Treatment.deleteMany({}),
      Study.deleteMany({}),
      Hospitalization.deleteMany({}),
      Payment.deleteMany({})
    ]);

    console.log(
      'Colecciones limpiadas.'
    );
  };

const printSummary = (
  data
) => {
  console.log(
    '\n========================================'
  );

  console.log(
    '       SIG-HOSPITAL - SEED COMPLETADO'
  );

  console.log(
    '========================================'
  );

  console.log(
    `Usuarios:          ${data.users.length}`
  );

  console.log(
    `Pacientes:         ${data.patients.length}`
  );

  console.log(
    `Médicos:           ${data.doctors.length}`
  );

  console.log(
    `Especialidades:    ${data.specialties.length}`
  );

  console.log(
    `Consultorios:      ${data.offices.length}`
  );

  console.log(
    `Citas:             ${data.appointments.length}`
  );

  console.log(
    `Consultas:         ${data.consultations.length}`
  );

  console.log(
    `Diagnósticos:      ${data.diagnoses.length}`
  );

  console.log(
    `Medicamentos:      ${data.medications.length}`
  );

  console.log(
    `Tratamientos:      ${data.treatments.length}`
  );

  console.log(
    `Estudios:          ${data.studies.length}`
  );

  console.log(
    `Hospitalizaciones: ${data.hospitalizations.length}`
  );

  console.log(
    `Pagos:             ${data.payments.length}`
  );

  console.log(
    '========================================'
  );

  console.log(
    '\nUsuarios creados para pruebas:'
  );

  console.log(
    'Administrador: admin@sighospital.com'
  );

  console.log(
    'Analista:      analista@sighospital.com'
  );

  console.log(
    'Recepción:     recepcion@sighospital.com'
  );

  console.log(
    'Médico:        medico1@sighospital.com'
  );

  console.log(
    'Contraseña:    Hospital123'
  );

  console.log(
    '========================================\n'
  );
};

const seedDatabase =
  async () => {
    if (
      !MONGODB_URI
    ) {
      throw new Error(
        'No se encontró MONGODB_URI en el archivo .env'
      );
    }

    console.log(
      '\nConectando a MongoDB...'
    );

    await mongoose.connect(
      MONGODB_URI
    );

    console.log(
      'Conexión establecida.'
    );

    await clearDatabase();

    console.log(
      '\nCreando especialidades...'
    );

    const specialties =
      await seedSpecialties();

    console.log(
      `✓ ${specialties.length} especialidades`
    );

    console.log(
      'Creando consultorios...'
    );

    const offices =
      await seedOffices(
        specialties
      );

    console.log(
      `✓ ${offices.length} consultorios`
    );

    console.log(
      'Creando médicos...'
    );

    const doctors =
      await seedDoctors(
        specialties,
        offices
      );

    console.log(
      `✓ ${doctors.length} médicos`
    );

    console.log(
      'Creando usuarios...'
    );

    const users =
      await seedUsers(
        doctors
      );

    console.log(
      `✓ ${users.length} usuarios`
    );

    console.log(
      'Creando pacientes...'
    );

    const patients =
      await seedPatients();

    console.log(
      `✓ ${patients.length} pacientes`
    );

    console.log(
      'Creando diagnósticos...'
    );

    const diagnoses =
      await seedDiagnoses();

    console.log(
      `✓ ${diagnoses.length} diagnósticos`
    );

    console.log(
      'Creando medicamentos...'
    );

    const medications =
      await seedMedications();

    console.log(
      `✓ ${medications.length} medicamentos`
    );

    console.log(
      'Creando citas...'
    );

    const appointments =
      await seedAppointments(
        patients,
        doctors,
        specialties,
        offices
      );

    console.log(
      `✓ ${appointments.length} citas`
    );

    console.log(
      'Creando consultas...'
    );

    const consultations =
      await seedConsultations(
        appointments,
        diagnoses
      );

    console.log(
      `✓ ${consultations.length} consultas`
    );

    if (
      consultations.length <
      COUNTS.consultations
    ) {
      console.warn(
        `⚠ Solo se pudieron crear ${consultations.length} consultas porque no existen suficientes citas atendidas.`
      );
    }

    console.log(
      'Creando tratamientos...'
    );

    const treatments =
      await seedTreatments(
        consultations,
        medications,
        doctors
      );

    console.log(
      `✓ ${treatments.length} tratamientos`
    );

    console.log(
      'Creando estudios...'
    );

    const studies =
      await seedStudies(
        consultations
      );

    console.log(
      `✓ ${studies.length} estudios`
    );

    console.log(
      'Creando hospitalizaciones...'
    );

    const hospitalizations =
      await seedHospitalizations(
        patients,
        doctors,
        diagnoses
      );

    console.log(
      `✓ ${hospitalizations.length} hospitalizaciones`
    );

    console.log(
      'Creando pagos...'
    );

    const payments =
      await seedPayments(
        patients
      );

    console.log(
      `✓ ${payments.length} pagos`
    );

    printSummary({
      users,
      patients,
      doctors,
      specialties,
      offices,
      appointments,
      consultations,
      diagnoses,
      medications,
      treatments,
      studies,
      hospitalizations,
      payments
    });

    await mongoose.disconnect();

    console.log(
      'Conexión cerrada.'
    );
  };

seedDatabase()
  .catch(
    async (error) => {
      console.error(
        '\nERROR DURANTE EL SEED:'
      );

      console.error(
        error
      );

      try {
        await mongoose.disconnect();
      } catch (
        disconnectError
      ) {
        console.error(
          disconnectError
        );
      }

      process.exit(1);
    }
  );