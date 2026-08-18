from pathlib import Path
from datetime import datetime

import json
import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


BASE_DIR = Path(__file__).resolve().parent

DATASETS_DIR = BASE_DIR / "datasets"
RAW_DIR = DATASETS_DIR / "raw"
PROCESSED_DIR = DATASETS_DIR / "processed"

MODELS_DIR = BASE_DIR / "models"
PREDICTIONS_DIR = BASE_DIR / "predictions"

RAW_DATASET = (
    RAW_DIR / "appointments_cancellation.csv"
)

PROCESSED_DATASET = (
    PROCESSED_DIR
    / "appointments_cancellation_processed.csv"
)

MODEL_PATH = (
    MODELS_DIR
    / "cancellation_classifier.pkl"
)

METRICS_PATH = (
    MODELS_DIR
    / "cancellation_classifier_metrics.json"
)

PREDICTIONS_PATH = (
    PREDICTIONS_DIR
    / "cancellation_predictions.csv"
)


DATE_COLUMN_CANDIDATES = [
    "fecha",
    "date",
    "appointment_date",
    "appointmentDate",
    "fecha_cita",
    "fechaCita"
]

CREATED_DATE_COLUMN_CANDIDATES = [
    "fecha_creacion",
    "fechaCreacion",
    "created_at",
    "createdAt",
    "creation_date",
    "creationDate"
]

STATUS_COLUMN_CANDIDATES = [
    "estado",
    "status"
]

PATIENT_ID_COLUMN_CANDIDATES = [
    "paciente",
    "paciente_id",
    "pacienteId",
    "patient",
    "patient_id",
    "patientId"
]

AGE_COLUMN_CANDIDATES = [
    "edad",
    "age"
]

BIRTH_DATE_COLUMN_CANDIDATES = [
    "fecha_nacimiento",
    "fechaNacimiento",
    "birth_date",
    "birthDate"
]

SPECIALTY_COLUMN_CANDIDATES = [
    "especialidad",
    "especialidad_id",
    "especialidadId",
    "specialty",
    "specialty_id",
    "specialtyId"
]

TIME_COLUMN_CANDIDATES = [
    "hora",
    "time",
    "appointment_time",
    "appointmentTime"
]

PREVIOUS_CANCELLATIONS_CANDIDATES = [
    "cancelaciones_anteriores",
    "cancelacionesAnteriores",
    "previous_cancellations",
    "previousCancellations"
]

PREVIOUS_APPOINTMENTS_CANDIDATES = [
    "historial_citas",
    "historialCitas",
    "citas_anteriores",
    "citasAnteriores",
    "previous_appointments",
    "previousAppointments",
    "appointment_history"
]

LEAD_TIME_CANDIDATES = [
    "tiempo_entre_creacion_y_cita",
    "tiempoEntreCreacionYCita",
    "lead_time",
    "leadTime",
    "days_until_appointment",
    "daysUntilAppointment"
]

CANCELLATION_STATUSES = {
    "cancelada",
    "cancelado",
    "cancelled",
    "canceled"
}

NON_CANCELLATION_STATUSES = {
    "pendiente",
    "confirmada",
    "atendida",
    "no asistió",
    "no asistio",
    "pending",
    "confirmed",
    "attended",
    "no show",
    "no_show"
}


def ensure_directories() -> None:
    """
    Crea las carpetas necesarias.
    """

    RAW_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    PROCESSED_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    MODELS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    PREDICTIONS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )


def find_column(
    dataframe: pd.DataFrame,
    candidates: list[str]
) -> str | None:
    """
    Encuentra una columna utilizando varios
    nombres posibles.
    """

    normalized_columns = {
        str(column).strip().lower(): column
        for column in dataframe.columns
    }

    for candidate in candidates:

        normalized_candidate = (
            candidate.strip().lower()
        )

        if normalized_candidate in normalized_columns:
            return normalized_columns[
                normalized_candidate
            ]

    return None


def load_raw_dataset() -> pd.DataFrame:
    """
    Carga el dataset real de citas.

    No crea datos artificiales.
    """

    if not RAW_DATASET.exists():

        raise FileNotFoundError(
            "\nNo se encontró el dataset real "
            "de citas para clasificación.\n\n"
            f"Ruta esperada:\n{RAW_DATASET}\n\n"
            "Coloca allí el dataset derivado "
            "de las citas reales del sistema."
        )

    dataframe = pd.read_csv(
        RAW_DATASET
    )

    if dataframe.empty:

        raise ValueError(
            "El dataset de citas está vacío."
        )

    return dataframe


def normalize_status(
    value
) -> str:

    if pd.isna(value):
        return ""

    return (
        str(value)
        .strip()
        .lower()
    )


def create_target(
    dataframe: pd.DataFrame
) -> tuple[pd.DataFrame, str]:
    """
    Crea la variable objetivo:

        0 = No cancelación
        1 = Posible cancelación

    El estado se utiliza solamente para generar
    el target y posteriormente se elimina de
    las variables de entrada.
    """

    result = dataframe.copy()

    status_column = find_column(
        result,
        STATUS_COLUMN_CANDIDATES
    )

    if status_column is None:

        raise ValueError(
            "No se encontró la columna de estado "
            "de la cita."
        )

    normalized_status = (
        result[status_column]
        .apply(normalize_status)
    )

    known_status_mask = (
        normalized_status.isin(
            CANCELLATION_STATUSES
            |
            NON_CANCELLATION_STATUSES
        )
    )

    result = result[
        known_status_mask
    ].copy()

    if result.empty:

        raise ValueError(
            "No existen estados de cita reconocibles."
        )

    result["target_cancellation"] = (
        normalized_status[
            result.index
        ]
        .isin(CANCELLATION_STATUSES)
        .astype(int)
    )

    return result, status_column


def calculate_age(
    dataframe: pd.DataFrame,
    appointment_date_column: str
) -> pd.Series:
    """
    Obtiene la edad en la fecha de la cita.

    Si existe una columna Edad, se utiliza.
    De lo contrario, intenta calcularla a partir
    de la fecha de nacimiento.
    """

    age_column = find_column(
        dataframe,
        AGE_COLUMN_CANDIDATES
    )

    if age_column is not None:

        return pd.to_numeric(
            dataframe[age_column],
            errors="coerce"
        )

    birth_column = find_column(
        dataframe,
        BIRTH_DATE_COLUMN_CANDIDATES
    )

    if birth_column is None:

        return pd.Series(
            np.nan,
            index=dataframe.index,
            dtype=float
        )

    birth_dates = pd.to_datetime(
        dataframe[birth_column],
        errors="coerce"
    )

    appointment_dates = pd.to_datetime(
        dataframe[appointment_date_column],
        errors="coerce"
    )

    age = (
        appointment_dates.dt.year
        - birth_dates.dt.year
    )

    birthday_not_reached = (
        (
            appointment_dates.dt.month
            < birth_dates.dt.month
        )
        |
        (
            (
                appointment_dates.dt.month
                == birth_dates.dt.month
            )
            &
            (
                appointment_dates.dt.day
                < birth_dates.dt.day
            )
        )
    )

    age = (
        age
        - birthday_not_reached.astype(int)
    )

    return age.astype(float)


def extract_hour(
    dataframe: pd.DataFrame
) -> pd.Series:
    """
    Extrae la hora numérica de la cita.
    """

    time_column = find_column(
        dataframe,
        TIME_COLUMN_CANDIDATES
    )

    if time_column is None:

        return pd.Series(
            np.nan,
            index=dataframe.index,
            dtype=float
        )

    values = (
        dataframe[time_column]
        .astype(str)
        .str.strip()
    )

    parsed = pd.to_datetime(
        values,
        errors="coerce"
    )

    hour = parsed.dt.hour

    numeric_values = pd.to_numeric(
        values,
        errors="coerce"
    )

    hour = hour.fillna(
        numeric_values
    )

    return hour.astype(float)


def calculate_lead_time(
    dataframe: pd.DataFrame,
    appointment_date_column: str
) -> pd.Series:
    """
    Calcula los días entre creación de la cita
    y la fecha de la cita.

    Si ya existe lead_time, se utiliza.
    """

    lead_column = find_column(
        dataframe,
        LEAD_TIME_CANDIDATES
    )

    if lead_column is not None:

        return pd.to_numeric(
            dataframe[lead_column],
            errors="coerce"
        )

    created_column = find_column(
        dataframe,
        CREATED_DATE_COLUMN_CANDIDATES
    )

    if created_column is None:

        return pd.Series(
            np.nan,
            index=dataframe.index,
            dtype=float
        )

    created_dates = pd.to_datetime(
        dataframe[created_column],
        errors="coerce"
    )

    appointment_dates = pd.to_datetime(
        dataframe[appointment_date_column],
        errors="coerce"
    )

    lead_time = (
        appointment_dates
        - created_dates
    ).dt.total_seconds() / (
        60 * 60 * 24
    )

    return lead_time.astype(float)


def calculate_previous_history(
    dataframe: pd.DataFrame,
    appointment_date_column: str,
    patient_column: str
) -> tuple[pd.Series, pd.Series]:
    """
    Calcula, para cada cita, información histórica
    disponible antes de esa cita:

        previous_appointments
        previous_cancellations

    El cálculo se hace únicamente utilizando
    registros anteriores a la cita actual.
    """

    result = dataframe.copy()

    dates = pd.to_datetime(
        result[appointment_date_column],
        errors="coerce"
    )

    result["_appointment_date_internal"] = dates

    result["_original_index"] = result.index

    result = result.sort_values(
        [
            patient_column,
            "_appointment_date_internal"
        ]
    )

    previous_appointments = pd.Series(
        0.0,
        index=result.index
    )

    previous_cancellations = pd.Series(
        0.0,
        index=result.index
    )

    for _, group in result.groupby(
        patient_column,
        sort=False,
        dropna=False
    ):

        cumulative_cancellations = (
            group["target_cancellation"]
            .shift(1)
            .fillna(0)
            .cumsum()
        )

        previous_count = (
            pd.Series(
                np.arange(
                    len(group)
                ),
                index=group.index,
                dtype=float
            )
        )

        previous_appointments.loc[
            group.index
        ] = previous_count

        previous_cancellations.loc[
            group.index
        ] = cumulative_cancellations

    previous_appointments = (
        previous_appointments
        .reindex(dataframe.index)
        .fillna(0)
    )

    previous_cancellations = (
        previous_cancellations
        .reindex(dataframe.index)
        .fillna(0)
    )

    return (
        previous_appointments,
        previous_cancellations
    )


def prepare_features(
    dataframe: pd.DataFrame,
    status_column: str
) -> tuple[
    pd.DataFrame,
    pd.Series,
    list[str],
    list[str]
]:
    """
    Prepara las variables para clasificación.

    Variables principales:

        Edad
        Especialidad
        Hora
        Día
        Historial de citas
        Cancelaciones anteriores
        Tiempo entre creación y cita
    """

    result = dataframe.copy()

    date_column = find_column(
        result,
        DATE_COLUMN_CANDIDATES
    )

    if date_column is None:

        raise ValueError(
            "No se encontró la fecha de la cita."
        )

    result[date_column] = pd.to_datetime(
        result[date_column],
        errors="coerce"
    )

    result = result.dropna(
        subset=[date_column]
    ).copy()

    result["feature_age"] = calculate_age(
        result,
        date_column
    )

    result["feature_hour"] = extract_hour(
        result
    )

    result["feature_day_of_week"] = (
        result[date_column]
        .dt.dayofweek
    )

    result["feature_day_of_month"] = (
        result[date_column]
        .dt.day
    )

    result["feature_month"] = (
        result[date_column]
        .dt.month
    )

    result["feature_lead_time"] = (
        calculate_lead_time(
            result,
            date_column
        )
    )

    patient_column = find_column(
        result,
        PATIENT_ID_COLUMN_CANDIDATES
    )

    if patient_column is not None:

        (
            previous_appointments,
            previous_cancellations
        ) = calculate_previous_history(
            result,
            date_column,
            patient_column
        )

        result[
            "feature_previous_appointments"
        ] = previous_appointments

        result[
            "feature_previous_cancellations"
        ] = previous_cancellations

    else:

        previous_appointments_column = (
            find_column(
                result,
                PREVIOUS_APPOINTMENTS_CANDIDATES
            )
        )

        previous_cancellations_column = (
            find_column(
                result,
                PREVIOUS_CANCELLATIONS_CANDIDATES
            )
        )

        if previous_appointments_column is not None:

            result[
                "feature_previous_appointments"
            ] = pd.to_numeric(
                result[
                    previous_appointments_column
                ],
                errors="coerce"
            )

        else:

            result[
                "feature_previous_appointments"
            ] = np.nan

        if previous_cancellations_column is not None:

            result[
                "feature_previous_cancellations"
            ] = pd.to_numeric(
                result[
                    previous_cancellations_column
                ],
                errors="coerce"
            )

        else:

            result[
                "feature_previous_cancellations"
            ] = np.nan

    specialty_column = find_column(
        result,
        SPECIALTY_COLUMN_CANDIDATES
    )

    if specialty_column is not None:

        result[
            "feature_specialty"
        ] = (
            result[
                specialty_column
            ]
            .astype(str)
            .replace(
                "nan",
                np.nan
            )
        )

    else:

        result[
            "feature_specialty"
        ] = np.nan

    numeric_features = [
        "feature_age",
        "feature_hour",
        "feature_day_of_week",
        "feature_day_of_month",
        "feature_month",
        "feature_lead_time",
        "feature_previous_appointments",
        "feature_previous_cancellations"
    ]

    categorical_features = [
        "feature_specialty"
    ]

    feature_columns = (
        numeric_features
        +
        categorical_features
    )

    X = result[
        feature_columns
    ].copy()

    y = result[
        "target_cancellation"
    ].astype(int)

    return (
        X,
        y,
        numeric_features,
        categorical_features
    )


def validate_target(
    y: pd.Series
) -> None:
    """
    Comprueba que existan ambas clases.
    """

    unique_classes = sorted(
        y.dropna()
        .unique()
        .tolist()
    )

    if 0 not in unique_classes:
        raise ValueError(
            "El dataset no contiene citas "
            "sin cancelación."
        )

    if 1 not in unique_classes:
        raise ValueError(
            "El dataset no contiene citas "
            "canceladas. No es posible entrenar "
            "un clasificador binario."
        )


def split_dataset(
    X: pd.DataFrame,
    y: pd.Series,
    test_size: float = 0.2
) -> tuple[
    pd.DataFrame,
    pd.DataFrame,
    pd.Series,
    pd.Series
]:
    """
    Divide el dataset manteniendo la proporción
    de las clases.
    """

    from sklearn.model_selection import train_test_split

    if len(X) < 10:

        raise ValueError(
            "Se requieren al menos 10 registros "
            "para entrenar el clasificador."
        )

    if y.value_counts().min() < 2:

        raise ValueError(
            "Cada clase debe tener al menos "
            "2 registros para realizar la división."
        )

    (
        X_train,
        X_test,
        y_train,
        y_test
    ) = train_test_split(
        X,
        y,
        test_size=test_size,
        random_state=42,
        stratify=y
    )

    return (
        X_train,
        X_test,
        y_train,
        y_test
    )


def create_model(
    numeric_features: list[str],
    categorical_features: list[str]
) -> Pipeline:
    """
    Crea el pipeline completo.

    Numéricas:
        imputación por mediana.

    Categóricas:
        imputación por moda
        +
        OneHotEncoder.

    Modelo:
        RandomForestClassifier.
    """

    numeric_pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(
                    strategy="median"
                )
            )
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(
                    strategy="most_frequent"
                )
            ),
            (
                "onehot",
                OneHotEncoder(
                    handle_unknown="ignore"
                )
            )
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "numeric",
                numeric_pipeline,
                numeric_features
            ),
            (
                "categorical",
                categorical_pipeline,
                categorical_features
            )
        ]
    )

    classifier = RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_split=2,
        min_samples_leaf=1,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )

    model = Pipeline(
        steps=[
            (
                "preprocessor",
                preprocessor
            ),
            (
                "classifier",
                classifier
            )
        ]
    )

    return model


def train_model(
    model: Pipeline,
    X_train: pd.DataFrame,
    y_train: pd.Series
) -> Pipeline:
    """
    Entrena el clasificador.
    """

    model.fit(
        X_train,
        y_train
    )

    return model


def evaluate_model(
    model: Pipeline,
    X_test: pd.DataFrame,
    y_test: pd.Series
) -> dict:
    """
    Evalúa el clasificador.

    Métricas:

        Accuracy
        Precision
        Recall
        F1
        ROC-AUC
        Confusion Matrix
    """

    predictions = model.predict(
        X_test
    )

    probabilities = model.predict_proba(
        X_test
    )[:, 1]

    accuracy = accuracy_score(
        y_test,
        predictions
    )

    precision = precision_score(
        y_test,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        y_test,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        y_test,
        predictions,
        zero_division=0
    )

    if len(
        np.unique(y_test)
    ) == 2:

        roc_auc = roc_auc_score(
            y_test,
            probabilities
        )

    else:

        roc_auc = None

    matrix = confusion_matrix(
        y_test,
        predictions,
        labels=[0, 1]
    )

    report = classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=[
            "No cancelación",
            "Posible cancelación"
        ],
        output_dict=True,
        zero_division=0
    )

    return {
        "accuracy": float(
            accuracy
        ),

        "precision": float(
            precision
        ),

        "recall": float(
            recall
        ),

        "f1": float(
            f1
        ),

        "roc_auc": (
            float(roc_auc)
            if roc_auc is not None
            else None
        ),

        "confusion_matrix": (
            matrix.tolist()
        ),

        "classification_report": report,

        "test_samples": int(
            len(y_test)
        )
    }


def save_model(
    model: Pipeline
) -> None:
    """
    Guarda el modelo entrenado.
    """

    joblib.dump(
        model,
        MODEL_PATH
    )


def save_metrics(
    metrics: dict
) -> None:
    """
    Guarda las métricas.
    """

    data = {
        **metrics,
        "generated_at":
            datetime.now().isoformat(),
        "model":
            "RandomForestClassifier",
        "target":
            "target_cancellation",
        "classes": {
            "0":
                "No cancelación",
            "1":
                "Posible cancelación"
        }
    }

    with open(
        METRICS_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            data,
            file,
            indent=4,
            ensure_ascii=False
        )


def save_processed_dataset(
    X: pd.DataFrame,
    y: pd.Series
) -> None:
    """
    Guarda el dataset procesado.
    """

    processed = X.copy()

    processed[
        "target_cancellation"
    ] = y.values

    PROCESSED_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    processed.to_csv(
        PROCESSED_DATASET,
        index=False
    )


def load_model() -> Pipeline:
    """
    Carga el modelo guardado.
    """

    if not MODEL_PATH.exists():

        raise FileNotFoundError(
            f"No existe el modelo entrenado:\n"
            f"{MODEL_PATH}"
        )

    return joblib.load(
        MODEL_PATH
    )


def predict_cancellation(
    model: Pipeline,
    dataframe: pd.DataFrame,
    status_column: str | None = None
) -> pd.DataFrame:
    """
    Genera predicciones para nuevas citas.

    Resultado:

        prediction:
            0 = No cancelación
            1 = Posible cancelación

        probability:
            probabilidad estimada de cancelación.
    """

    result = dataframe.copy()

    if status_column is not None:
        result = result.drop(
            columns=[
                status_column
            ],
            errors="ignore"
        )

    fake_target = pd.Series(
        0,
        index=result.index,
        name="target_cancellation"
    )

    (
        features,
        _,
        _,
        _
    ) = prepare_features_for_prediction(
        result,
        fake_target
    )

    predictions = model.predict(
        features
    )

    probabilities = model.predict_proba(
        features
    )[:, 1]

    output = pd.DataFrame(
        {
            "prediction":
                predictions.astype(int),

            "cancellation_probability":
                probabilities
        },
        index=result.index
    )

    output[
        "prediction_label"
    ] = np.where(
        output["prediction"] == 1,
        "Posible cancelación",
        "No cancelación"
    )

    return output.reset_index(
        drop=True
    )


def prepare_features_for_prediction(
    dataframe: pd.DataFrame,
    fake_target: pd.Series
) -> tuple[
    pd.DataFrame,
    pd.Series,
    list[str],
    list[str]
]:
    """
    Prepara nuevas citas para predicción.

    No calcula cancelaciones históricas usando
    el estado actual de la cita.

    Si existen campos históricos ya preparados,
    los utiliza.
    """

    result = dataframe.copy()

    date_column = find_column(
        result,
        DATE_COLUMN_CANDIDATES
    )

    if date_column is None:

        raise ValueError(
            "No se encontró la fecha de la cita."
        )

    result[date_column] = pd.to_datetime(
        result[date_column],
        errors="coerce"
    )

    result["feature_age"] = calculate_age(
        result,
        date_column
    )

    result["feature_hour"] = extract_hour(
        result
    )

    result["feature_day_of_week"] = (
        result[date_column]
        .dt.dayofweek
    )

    result["feature_day_of_month"] = (
        result[date_column]
        .dt.day
    )

    result["feature_month"] = (
        result[date_column]
        .dt.month
    )

    result["feature_lead_time"] = (
        calculate_lead_time(
            result,
            date_column
        )
    )

    previous_appointments_column = (
        find_column(
            result,
            PREVIOUS_APPOINTMENTS_CANDIDATES
        )
    )

    previous_cancellations_column = (
        find_column(
            result,
            PREVIOUS_CANCELLATIONS_CANDIDATES
        )
    )

    if previous_appointments_column is not None:

        result[
            "feature_previous_appointments"
        ] = pd.to_numeric(
            result[
                previous_appointments_column
            ],
            errors="coerce"
        )

    else:

        result[
            "feature_previous_appointments"
        ] = np.nan

    if previous_cancellations_column is not None:

        result[
            "feature_previous_cancellations"
        ] = pd.to_numeric(
            result[
                previous_cancellations_column
            ],
            errors="coerce"
        )

    else:

        result[
            "feature_previous_cancellations"
        ] = np.nan

    specialty_column = find_column(
        result,
        SPECIALTY_COLUMN_CANDIDATES
    )

    if specialty_column is not None:

        result[
            "feature_specialty"
        ] = (
            result[
                specialty_column
            ]
            .astype(str)
            .replace(
                "nan",
                np.nan
            )
        )

    else:

        result[
            "feature_specialty"
        ] = np.nan

    numeric_features = [
        "feature_age",
        "feature_hour",
        "feature_day_of_week",
        "feature_day_of_month",
        "feature_month",
        "feature_lead_time",
        "feature_previous_appointments",
        "feature_previous_cancellations"
    ]

    categorical_features = [
        "feature_specialty"
    ]

    feature_columns = (
        numeric_features
        +
        categorical_features
    )

    X = result[
        feature_columns
    ].copy()

    return (
        X,
        fake_target,
        numeric_features,
        categorical_features
    )


def save_predictions(
    predictions: pd.DataFrame
) -> None:
    """
    Guarda las predicciones.
    """

    PREDICTIONS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    predictions.to_csv(
        PREDICTIONS_PATH,
        index=False
    )


def train_and_evaluate() -> dict:
    """
    Ejecuta el flujo completo:

        cargar
        generar target
        preparar variables
        dividir
        entrenar
        evaluar
        guardar
    """

    ensure_directories()

    raw_data = load_raw_dataset()

    data_with_target, status_column = (
        create_target(
            raw_data
        )
    )

    (
        X,
        y,
        numeric_features,
        categorical_features
    ) = prepare_features(
        data_with_target,
        status_column
    )

    validate_target(
        y
    )

    (
        X_train,
        X_test,
        y_train,
        y_test
    ) = split_dataset(
        X,
        y
    )

    model = create_model(
        numeric_features,
        categorical_features
    )

    model = train_model(
        model,
        X_train,
        y_train
    )

    metrics = evaluate_model(
        model,
        X_test,
        y_test
    )

    save_model(
        model
    )

    save_metrics(
        metrics
    )

    save_processed_dataset(
        X,
        y
    )

    return {
        "model":
            "RandomForestClassifier",

        "target":
            "target_cancellation",

        "training_samples":
            len(X_train),

        "test_samples":
            len(X_test),

        "metrics":
            metrics,

        "model_path":
            str(MODEL_PATH),

        "metrics_path":
            str(METRICS_PATH),

        "processed_dataset":
            str(PROCESSED_DATASET)
    }


def generate_test_predictions() -> pd.DataFrame:
    """
    Genera predicciones sobre las citas del dataset
    para comprobar el funcionamiento del modelo.

    Estas predicciones son una prueba del modelo;
    las predicciones operativas posteriormente
    se realizarán sobre citas que aún no tienen
    resultado.
    """

    raw_data = load_raw_dataset()

    data_with_target, status_column = (
        create_target(
            raw_data
        )
    )

    model = load_model()

    predictions = predict_cancellation(
        model,
        data_with_target,
        status_column
    )

    save_predictions(
        predictions
    )

    return predictions


def print_training_result(
    result: dict
) -> None:
    """
    Muestra el resultado del entrenamiento.
    """

    metrics = result[
        "metrics"
    ]

    print(
        "\n========================================"
    )

    print(
        "     CLASIFICACIÓN DE CANCELACIONES"
    )

    print(
        "========================================"
    )

    print(
        f"Modelo: "
        f"{result['model']}"
    )

    print(
        "Objetivo: "
        "predecir posible cancelación"
    )

    print(
        "\nClases:"
    )

    print(
        "0 = No cancelación"
    )

    print(
        "1 = Posible cancelación"
    )

    print(
        f"\nRegistros entrenamiento: "
        f"{result['training_samples']}"
    )

    print(
        f"Registros prueba: "
        f"{result['test_samples']}"
    )

    print(
        "\nMétricas:"
    )

    print(
        f"Accuracy:  "
        f"{metrics['accuracy']:.4f}"
    )

    print(
        f"Precision: "
        f"{metrics['precision']:.4f}"
    )

    print(
        f"Recall:    "
        f"{metrics['recall']:.4f}"
    )

    print(
        f"F1:        "
        f"{metrics['f1']:.4f}"
    )

    if metrics["roc_auc"] is not None:

        print(
            f"ROC-AUC:   "
            f"{metrics['roc_auc']:.4f}"
        )

    print(
        "\nMatriz de confusión:"
    )

    for row in metrics[
        "confusion_matrix"
    ]:

        print(
            row
        )

    print(
        "\nArchivos:"
    )

    print(
        f"Modelo: "
        f"{result['model_path']}"
    )

    print(
        f"Métricas: "
        f"{result['metrics_path']}"
    )

    print(
        f"Dataset: "
        f"{result['processed_dataset']}"
    )

    print(
        "========================================\n"
    )


if __name__ == "__main__":

    try:

        result = train_and_evaluate()

        print_training_result(
            result
        )

        print(
            "Generando predicciones de prueba..."
        )

        predictions = (
            generate_test_predictions()
        )

        print(
            "\nPrimeras predicciones:"
        )

        print(
            predictions.head(
                10
            ).to_string(
                index=False
            )
        )

        print(
            "\nPredicciones guardadas en:"
        )

        print(
            PREDICTIONS_PATH
        )

    except Exception as error:

        print(
            "\n========================================"
        )

        print(
            "ERROR EN CLASIFICACIÓN"
        )

        print(
            "========================================"
        )

        print(
            str(error)
        )

        print(
            "========================================\n"
        )

        raise