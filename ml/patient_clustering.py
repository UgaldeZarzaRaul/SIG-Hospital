from pathlib import Path
from datetime import datetime

import json
import joblib
import numpy as np
import pandas as pd

from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler


BASE_DIR = Path(__file__).resolve().parent

DATASETS_DIR = BASE_DIR / "datasets"
RAW_DIR = DATASETS_DIR / "raw"
PROCESSED_DIR = DATASETS_DIR / "processed"

MODELS_DIR = BASE_DIR / "models"
PREDICTIONS_DIR = BASE_DIR / "predictions"

PATIENTS_DATASET = RAW_DIR / "patients.csv"
APPOINTMENTS_DATASET = RAW_DIR / "appointments.csv"

PROCESSED_DATASET = (
    PROCESSED_DIR
    / "patients_clustering_processed.csv"
)

MODEL_PATH = (
    MODELS_DIR
    / "patient_clustering.pkl"
)

PREDICTIONS_PATH = (
    PREDICTIONS_DIR
    / "patient_clusters.csv"
)

METRICS_PATH = (
    MODELS_DIR
    / "patient_clustering_metrics.json"
)


PATIENT_ID_COLUMNS = [
    "paciente",
    "paciente_id",
    "pacienteId",
    "patient",
    "patient_id",
    "patientId",
    "_id",
    "id"
]

BIRTH_DATE_COLUMNS = [
    "fecha_nacimiento",
    "fechaNacimiento",
    "birth_date",
    "birthDate"
]

AGE_COLUMNS = [
    "edad",
    "age"
]

APPOINTMENT_PATIENT_COLUMNS = [
    "paciente",
    "paciente_id",
    "pacienteId",
    "patient",
    "patient_id",
    "patientId"
]

APPOINTMENT_DATE_COLUMNS = [
    "fecha",
    "date",
    "appointment_date",
    "appointmentDate",
    "fecha_cita",
    "fechaCita"
]

SPECIALTY_COLUMNS = [
    "especialidad",
    "especialidad_id",
    "especialidadId",
    "specialty",
    "specialty_id",
    "specialtyId"
]

STATUS_COLUMNS = [
    "estado",
    "status"
]

COMPLETED_STATUSES = {
    "atendida",
    "atendido",
    "attended",
    "completed",
    "completada",
    "completado"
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
    Encuentra una columna usando distintos
    nombres posibles.
    """

    normalized = {
        str(column)
        .strip()
        .lower(): column
        for column in dataframe.columns
    }

    for candidate in candidates:

        key = (
            candidate
            .strip()
            .lower()
        )

        if key in normalized:

            return normalized[key]

    return None


def load_datasets() -> tuple[
    pd.DataFrame,
    pd.DataFrame
]:
    """
    Carga los datasets reales de pacientes y citas.

    No genera datos artificiales.
    """

    if not PATIENTS_DATASET.exists():

        raise FileNotFoundError(
            "\nNo se encontró el dataset de pacientes.\n\n"
            f"Ruta esperada:\n{PATIENTS_DATASET}\n"
        )

    if not APPOINTMENTS_DATASET.exists():

        raise FileNotFoundError(
            "\nNo se encontró el dataset de citas.\n\n"
            f"Ruta esperada:\n{APPOINTMENTS_DATASET}\n"
        )

    patients = pd.read_csv(
        PATIENTS_DATASET
    )

    appointments = pd.read_csv(
        APPOINTMENTS_DATASET
    )

    if patients.empty:

        raise ValueError(
            "El dataset de pacientes está vacío."
        )

    if appointments.empty:

        raise ValueError(
            "El dataset de citas está vacío."
        )

    return (
        patients,
        appointments
    )


def normalize_id(
    series: pd.Series
) -> pd.Series:
    """
    Normaliza identificadores para poder relacionar
    pacientes con citas aunque provengan de CSV.
    """

    return (
        series
        .astype(str)
        .str.strip()
    )


def calculate_patient_age(
    patients: pd.DataFrame
) -> pd.Series:
    """
    Obtiene la edad del paciente.

    Primero intenta utilizar una columna Edad.
    Si no existe, calcula la edad utilizando
    la fecha de nacimiento.
    """

    age_column = find_column(
        patients,
        AGE_COLUMNS
    )

    if age_column is not None:

        return pd.to_numeric(
            patients[age_column],
            errors="coerce"
        )

    birth_column = find_column(
        patients,
        BIRTH_DATE_COLUMNS
    )

    if birth_column is None:

        raise ValueError(
            "No se encontró ni edad ni fecha "
            "de nacimiento en pacientes.csv."
        )

    birth_dates = pd.to_datetime(
        patients[birth_column],
        errors="coerce"
    )

    reference_date = pd.Timestamp.now()

    ages = (
        reference_date.year
        - birth_dates.dt.year
    )

    birthday_not_reached = (
        (
            birth_dates.dt.month
            > reference_date.month
        )
        |
        (
            (
                birth_dates.dt.month
                == reference_date.month
            )
            &
            (
                birth_dates.dt.day
                > reference_date.day
            )
        )
    )

    ages = (
        ages
        - birthday_not_reached.astype(int)
    )

    return ages.astype(float)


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


def prepare_patient_features(
    patients: pd.DataFrame,
    appointments: pd.DataFrame
) -> pd.DataFrame:
    """
    Construye las características de cada paciente:

        Edad
        Número de consultas
        Frecuencia de visitas
        Especialidades utilizadas
    """

    patient_id_column = find_column(
        patients,
        PATIENT_ID_COLUMNS
    )

    if patient_id_column is None:

        raise ValueError(
            "No se encontró el identificador "
            "del paciente en patients.csv."
        )

    appointment_patient_column = find_column(
        appointments,
        APPOINTMENT_PATIENT_COLUMNS
    )

    if appointment_patient_column is None:

        raise ValueError(
            "No se encontró el identificador "
            "del paciente en appointments.csv."
        )

    appointment_date_column = find_column(
        appointments,
        APPOINTMENT_DATE_COLUMNS
    )

    if appointment_date_column is None:

        raise ValueError(
            "No se encontró la fecha de la cita "
            "en appointments.csv."
        )

    patients_work = patients.copy()
    appointments_work = appointments.copy()

    patients_work["_patient_id"] = (
        normalize_id(
            patients_work[
                patient_id_column
            ]
        )
    )

    appointments_work["_patient_id"] = (
        normalize_id(
            appointments_work[
                appointment_patient_column
            ]
        )
    )

    appointments_work[
        "_appointment_date"
    ] = pd.to_datetime(
        appointments_work[
            appointment_date_column
        ],
        errors="coerce"
    )

    appointments_work = appointments_work[
        appointments_work[
            "_appointment_date"
        ].notna()
    ].copy()

    patients_work[
        "feature_age"
    ] = calculate_patient_age(
        patients_work
    )

    appointments_work[
        "_status_normalized"
    ] = (
        appointments_work[
            find_column(
                appointments_work,
                STATUS_COLUMNS
            )
        ]
        .apply(normalize_status)
        if find_column(
            appointments_work,
            STATUS_COLUMNS
        ) is not None
        else ""
    )

    # Todas las citas representan visitas del paciente.
    # Se excluyen solamente aquellas sin fecha válida.
    appointment_counts = (
        appointments_work
        .groupby(
            "_patient_id"
        )
        .size()
        .rename(
            "feature_appointment_count"
        )
    )

    # Primera y última visita de cada paciente.
    visit_dates = (
        appointments_work
        .groupby(
            "_patient_id"
        )[
            "_appointment_date"
        ]
        .agg(
            first_visit="min",
            last_visit="max"
        )
    )

    # Frecuencia de visitas:
    #
    # número de citas /
    # semanas transcurridas entre primera
    # y última cita.
    #
    # Para pacientes con una sola visita
    # se utiliza 1 como frecuencia mínima.
    date_span_days = (
        (
            visit_dates["last_visit"]
            - visit_dates["first_visit"]
        )
        .dt.total_seconds()
        / (
            60 * 60 * 24
        )
    )

    date_span_weeks = (
        date_span_days / 7
    )

    frequency = (
        appointment_counts
        / date_span_weeks.clip(
            lower=1 / 7
        )
    )

    frequency.name = (
        "feature_visit_frequency"
    )

    specialty_column = find_column(
        appointments_work,
        SPECIALTY_COLUMNS
    )

    if specialty_column is not None:

        specialty_counts = (
            appointments_work[
                [
                    "_patient_id",
                    specialty_column
                ]
            ]
            .dropna()
            .drop_duplicates()
            .groupby(
                "_patient_id"
            )
            .size()
            .rename(
                "feature_specialties_used"
            )
        )

    else:

        specialty_counts = pd.Series(
            dtype=float,
            name="feature_specialties_used"
        )

    features = (
        patients_work[
            [
                "_patient_id",
                "feature_age"
            ]
        ]
        .merge(
            appointment_counts,
            left_on="_patient_id",
            right_index=True,
            how="left"
        )
        .merge(
            frequency,
            left_on="_patient_id",
            right_index=True,
            how="left"
        )
        .merge(
            specialty_counts,
            left_on="_patient_id",
            right_index=True,
            how="left"
        )
    )

    features[
        "feature_appointment_count"
    ] = features[
        "feature_appointment_count"
    ].fillna(0)

    features[
        "feature_visit_frequency"
    ] = features[
        "feature_visit_frequency"
    ].fillna(0)

    features[
        "feature_specialties_used"
    ] = features[
        "feature_specialties_used"
    ].fillna(0)

    features[
        "feature_age"
    ] = pd.to_numeric(
        features[
            "feature_age"
        ],
        errors="coerce"
    )

    # Los pacientes sin una edad válida no pueden
    # utilizarse directamente en K-Means.
    features = features.dropna(
        subset=[
            "feature_age"
        ]
    ).copy()

    # Filtrado básico de edades inválidas.
    features = features[
        (
            features[
                "feature_age"
            ] >= 0
        )
        &
        (
            features[
                "feature_age"
            ] <= 120
        )
    ].copy()

    if features.empty:

        raise ValueError(
            "No quedaron pacientes con edad válida "
            "para realizar clustering."
        )

    return features


def select_cluster_count(
    X_scaled: np.ndarray,
    minimum_clusters: int = 2,
    maximum_clusters: int = 6
) -> tuple[
    int,
    dict[str, float]
]:
    """
    Selecciona automáticamente el número de clusters
    utilizando Silhouette Score.

    Se prueban entre 2 y 6 grupos, o menos si el
    dataset no contiene suficientes pacientes.
    """

    sample_count = len(
        X_scaled
    )

    maximum_allowed = min(
        maximum_clusters,
        sample_count - 1
    )

    if maximum_allowed < minimum_clusters:

        raise ValueError(
            "No existen suficientes pacientes "
            "para seleccionar el número de clusters."
        )

    scores = {}

    best_k = None
    best_score = -1

    for k in range(
        minimum_clusters,
        maximum_allowed + 1
    ):

        model = KMeans(
            n_clusters=k,
            random_state=42,
            n_init=20
        )

        labels = model.fit_predict(
            X_scaled
        )

        score = silhouette_score(
            X_scaled,
            labels
        )

        scores[
            str(k)
        ] = float(score)

        if score > best_score:

            best_score = score
            best_k = k

    return (
        int(best_k),
        scores
    )


def train_clustering(
    features: pd.DataFrame
) -> tuple[
    KMeans,
    StandardScaler,
    pd.DataFrame,
    dict
]:
    """
    Entrena K-Means sobre las variables especificadas
    por el proyecto.
    """

    feature_columns = [
        "feature_age",
        "feature_appointment_count",
        "feature_visit_frequency",
        "feature_specialties_used"
    ]

    X = features[
        feature_columns
    ].copy()

    scaler = StandardScaler()

    X_scaled = scaler.fit_transform(
        X
    )

    (
        n_clusters,
        silhouette_scores
    ) = select_cluster_count(
        X_scaled
    )

    model = KMeans(
        n_clusters=n_clusters,
        random_state=42,
        n_init=20
    )

    labels = model.fit_predict(
        X_scaled
    )

    result = features.copy()

    result[
        "cluster"
    ] = labels.astype(int)

    final_silhouette = silhouette_score(
        X_scaled,
        labels
    )

    metrics = {
        "n_clusters": int(
            n_clusters
        ),

        "silhouette_score": float(
            final_silhouette
        ),

        "tested_cluster_scores":
            silhouette_scores,

        "training_samples": int(
            len(result)
        ),

        "features": feature_columns
    }

    return (
        model,
        scaler,
        result,
        metrics
    )


def create_cluster_summary(
    clustered_data: pd.DataFrame
) -> pd.DataFrame:
    """
    Genera un resumen de cada grupo.
    """

    summary = (
        clustered_data
        .groupby(
            "cluster"
        )
        .agg(
            patients=(
                "_patient_id",
                "count"
            ),

            average_age=(
                "feature_age",
                "mean"
            ),

            average_appointments=(
                "feature_appointment_count",
                "mean"
            ),

            average_visit_frequency=(
                "feature_visit_frequency",
                "mean"
            ),

            average_specialties=(
                "feature_specialties_used",
                "mean"
            )
        )
        .reset_index()
    )

    return summary


def save_model(
    model: KMeans,
    scaler: StandardScaler
) -> None:
    """
    Guarda el modelo y el scaler juntos.
    """

    artifact = {
        "model": model,
        "scaler": scaler,

        "features": [
            "feature_age",
            "feature_appointment_count",
            "feature_visit_frequency",
            "feature_specialties_used"
        ]
    }

    joblib.dump(
        artifact,
        MODEL_PATH
    )


def save_processed_data(
    clustered_data: pd.DataFrame
) -> None:
    """
    Guarda los datos procesados y sus clusters.
    """

    columns = [
        "_patient_id",
        "feature_age",
        "feature_appointment_count",
        "feature_visit_frequency",
        "feature_specialties_used",
        "cluster"
    ]

    clustered_data[
        columns
    ].to_csv(
        PROCESSED_DATASET,
        index=False
    )


def save_predictions(
    clustered_data: pd.DataFrame
) -> None:
    """
    Guarda los grupos obtenidos.
    """

    columns = [
        "_patient_id",
        "cluster"
    ]

    clustered_data[
        columns
    ].rename(
        columns={
            "_patient_id":
                "patient_id"
        }
    ).to_csv(
        PREDICTIONS_PATH,
        index=False
    )


def save_metrics(
    metrics: dict
) -> None:
    """
    Guarda las métricas del clustering.
    """

    data = {
        **metrics,

        "model":
            "KMeans",

        "generated_at":
            datetime.now().isoformat()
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


def train_and_save() -> dict:
    """
    Ejecuta todo el proceso:

        cargar datos
        preparar características
        normalizar
        seleccionar K
        entrenar K-Means
        generar grupos
        guardar resultados
    """

    ensure_directories()

    (
        patients,
        appointments
    ) = load_datasets()

    features = prepare_patient_features(
        patients,
        appointments
    )

    (
        model,
        scaler,
        clustered_data,
        metrics
    ) = train_clustering(
        features
    )

    save_model(
        model,
        scaler
    )

    save_processed_data(
        clustered_data
    )

    save_predictions(
        clustered_data
    )

    save_metrics(
        metrics
    )

    summary = create_cluster_summary(
        clustered_data
    )

    return {
        "model": model,
        "scaler": scaler,
        "clustered_data":
            clustered_data,
        "metrics":
            metrics,
        "summary":
            summary
    }


def print_result(
    result: dict
) -> None:
    """
    Muestra el resultado del clustering.
    """

    metrics = result[
        "metrics"
    ]

    summary = result[
        "summary"
    ]

    print(
        "\n========================================"
    )

    print(
        "          CLUSTERING DE PACIENTES"
    )

    print(
        "========================================"
    )

    print(
        "\nModelo: KMeans"
    )

    print(
        f"Pacientes utilizados: "
        f"{metrics['training_samples']}"
    )

    print(
        f"Clusters seleccionados: "
        f"{metrics['n_clusters']}"
    )

    print(
        f"Silhouette Score: "
        f"{metrics['silhouette_score']:.4f}"
    )

    print(
        "\nVariables utilizadas:"
    )

    print(
        " - Edad"
    )

    print(
        " - Número de consultas"
    )

    print(
        " - Frecuencia de visitas"
    )

    print(
        " - Especialidades utilizadas"
    )

    print(
        "\nGrupos obtenidos:"
    )

    print(
        summary.to_string(
            index=False
        )
    )

    print(
        "\nResultados guardados:"
    )

    print(
        f"Modelo: "
        f"{MODEL_PATH}"
    )

    print(
        f"Procesado: "
        f"{PROCESSED_DATASET}"
    )

    print(
        f"Clusters: "
        f"{PREDICTIONS_PATH}"
    )

    print(
        f"Métricas: "
        f"{METRICS_PATH}"
    )

    print(
        "========================================\n"
    )


if __name__ == "__main__":

    try:

        result = train_and_save()

        print_result(
            result
        )

        print(
            "Primeros pacientes clasificados:"
        )

        print(
            result[
                "clustered_data"
            ][
                [
                    "_patient_id",
                    "feature_age",
                    "feature_appointment_count",
                    "feature_visit_frequency",
                    "feature_specialties_used",
                    "cluster"
                ]
            ]
            .head(15)
            .to_string(
                index=False
            )
        )

    except Exception as error:

        print(
            "\n========================================"
        )

        print(
            "ERROR EN CLUSTERING"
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