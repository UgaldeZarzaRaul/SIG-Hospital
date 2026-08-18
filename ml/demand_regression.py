from pathlib import Path
from datetime import datetime

import joblib
import numpy as np
import pandas as pd

from sklearn.linear_model import LinearRegression
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


BASE_DIR = Path(__file__).resolve().parent

DATASETS_DIR = BASE_DIR / "datasets"
RAW_DIR = DATASETS_DIR / "raw"
PROCESSED_DIR = DATASETS_DIR / "processed"

MODELS_DIR = BASE_DIR / "models"
PREDICTIONS_DIR = BASE_DIR / "predictions"

RAW_DATASET = RAW_DIR / "appointments_demand.csv"
PROCESSED_DATASET = (
    PROCESSED_DIR / "appointments_demand_processed.csv"
)

MODEL_PATH = MODELS_DIR / "demand_regression.pkl"
METRICS_PATH = MODELS_DIR / "demand_regression_metrics.json"
PREDICTIONS_PATH = (
    PREDICTIONS_DIR / "demand_predictions.csv"
)


DATE_COLUMN_CANDIDATES = [
    "fecha",
    "date",
    "appointment_date",
    "appointmentDate",
    "fecha_cita",
    "fechaCita"
]


STATUS_COLUMN_CANDIDATES = [
    "estado",
    "status"
]


VALID_DEMAND_STATUSES = [
    "Pendiente",
    "Confirmada",
    "Atendida",
    "No asistió",
    "pending",
    "confirmed",
    "attended",
    "no_show"
]


def ensure_directories() -> None:
    """
    Crea las carpetas necesarias para datasets,
    modelos y predicciones.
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
    Busca una columna utilizando una lista de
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

    No genera datos automáticamente.
    """

    if not RAW_DATASET.exists():

        raise FileNotFoundError(
            "\nNo se encontró el dataset real de citas.\n\n"
            f"Ruta esperada:\n{RAW_DATASET}\n\n"
            "Coloca en esa ubicación el dataset "
            "derivado de las citas de MongoDB "
            "generadas en la Fase 28.\n"
        )

    dataframe = pd.read_csv(
        RAW_DATASET
    )

    if dataframe.empty:

        raise ValueError(
            "El dataset de citas está vacío."
        )

    return dataframe


def prepare_demand_dataset(
    dataframe: pd.DataFrame
) -> pd.DataFrame:
    """
    Convierte las citas en una serie temporal
    de demanda.

    Cada fila representa un día y la cantidad
    de citas de ese día.
    """

    result = dataframe.copy()

    date_column = find_column(
        result,
        DATE_COLUMN_CANDIDATES
    )

    if date_column is None:

        raise ValueError(
            "No se encontró una columna de fecha "
            "en el dataset de citas."
        )

    result[date_column] = pd.to_datetime(
        result[date_column],
        errors="coerce"
    )

    result = result.dropna(
        subset=[date_column]
    )

    if result.empty:

        raise ValueError(
            "No existen fechas válidas "
            "en el dataset."
        )

    status_column = find_column(
        result,
        STATUS_COLUMN_CANDIDATES
    )

    if status_column is not None:

        status_series = (
            result[status_column]
            .astype(str)
            .str.strip()
        )

        valid_status_mask = (
            status_series.isin(
                VALID_DEMAND_STATUSES
            )
        )

        if valid_status_mask.any():

            result = result[
                valid_status_mask
            ].copy()

    result["demand_date"] = (
        result[date_column]
        .dt.normalize()
    )

    demand = (
        result
        .groupby("demand_date")
        .size()
        .reset_index(
            name="demand"
        )
    )

    if demand.empty:

        raise ValueError(
            "No fue posible construir "
            "la demanda diaria."
        )

    full_date_range = pd.date_range(
        start=demand["demand_date"].min(),
        end=demand["demand_date"].max(),
        freq="D"
    )

    demand = (
        demand
        .set_index("demand_date")
        .reindex(full_date_range)
        .fillna(0)
        .rename_axis("demand_date")
        .reset_index()
    )

    demand["demand"] = (
        demand["demand"]
        .astype(float)
    )

    return demand


def create_time_features(
    demand: pd.DataFrame
) -> pd.DataFrame:
    """
    Crea variables temporales para el modelo.

    Variables:

        day_of_week
        day_of_month
        day_of_year
        week_of_year
        month
        quarter
        year
        trend

    También incorpora variables lag y medias móviles.
    """

    result = demand.copy()

    result["day_of_week"] = (
        result["demand_date"]
        .dt.dayofweek
    )

    result["day_of_month"] = (
        result["demand_date"]
        .dt.day
    )

    result["day_of_year"] = (
        result["demand_date"]
        .dt.dayofyear
    )

    result["week_of_year"] = (
        result["demand_date"]
        .dt.isocalendar()
        .week
        .astype(int)
    )

    result["month"] = (
        result["demand_date"]
        .dt.month
    )

    result["quarter"] = (
        result["demand_date"]
        .dt.quarter
    )

    result["year"] = (
        result["demand_date"]
        .dt.year
    )

    result["trend"] = np.arange(
        len(result)
    )

    result["lag_1"] = (
        result["demand"]
        .shift(1)
    )

    result["lag_7"] = (
        result["demand"]
        .shift(7)
    )

    result["rolling_mean_7"] = (
        result["demand"]
        .shift(1)
        .rolling(
            window=7,
            min_periods=1
        )
        .mean()
    )

    result["rolling_mean_14"] = (
        result["demand"]
        .shift(1)
        .rolling(
            window=14,
            min_periods=1
        )
        .mean()
    )

    return result


def prepare_training_data(
    demand: pd.DataFrame
) -> tuple[pd.DataFrame, pd.Series]:
    """
    Prepara X e y para el entrenamiento.
    """

    dataset = create_time_features(
        demand
    )

    feature_columns = [
        "day_of_week",
        "day_of_month",
        "day_of_year",
        "week_of_year",
        "month",
        "quarter",
        "year",
        "trend",
        "lag_1",
        "lag_7",
        "rolling_mean_7",
        "rolling_mean_14"
    ]

    dataset = dataset.dropna(
        subset=[
            "lag_1",
            "lag_7"
        ]
    )

    if len(dataset) < 20:

        raise ValueError(
            "No existen suficientes registros "
            "para entrenar el modelo. "
            "Se requieren al menos 20 registros "
            "diarios después de preparar los lags."
        )

    X = dataset[
        feature_columns
    ].copy()

    y = dataset[
        "demand"
    ].copy()

    return X, y


def split_time_series(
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
    Divide los datos respetando el orden temporal.

    No mezcla aleatoriamente el pasado y el futuro.
    """

    if len(X) < 2:

        raise ValueError(
            "No existen suficientes registros "
            "para dividir el dataset."
        )

    split_index = int(
        len(X) * (1 - test_size)
    )

    if split_index <= 0:
        split_index = 1

    if split_index >= len(X):
        split_index = len(X) - 1

    X_train = X.iloc[
        :split_index
    ].copy()

    X_test = X.iloc[
        split_index:
    ].copy()

    y_train = y.iloc[
        :split_index
    ].copy()

    y_test = y.iloc[
        split_index:
    ].copy()

    return (
        X_train,
        X_test,
        y_train,
        y_test
    )


def create_model() -> Pipeline:
    """
    Crea el pipeline de regresión.

    Se utiliza:

        StandardScaler
        +
        LinearRegression
    """

    model = Pipeline(
        steps=[
            (
                "scaler",
                StandardScaler()
            ),
            (
                "regressor",
                LinearRegression()
            )
        ]
    )

    return model


def train_model(
    X_train: pd.DataFrame,
    y_train: pd.Series
) -> Pipeline:
    """
    Entrena el modelo de regresión.
    """

    model = create_model()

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
    Evalúa el modelo utilizando:

        MAE
        RMSE
        R²
    """

    predictions = model.predict(
        X_test
    )

    mae = mean_absolute_error(
        y_test,
        predictions
    )

    rmse = np.sqrt(
        mean_squared_error(
            y_test,
            predictions
        )
    )

    r2 = r2_score(
        y_test,
        predictions
    )

    return {
        "mae": float(mae),
        "rmse": float(rmse),
        "r2": float(r2),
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

    MODELS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    joblib.dump(
        model,
        MODEL_PATH
    )


def save_metrics(
    metrics: dict
) -> None:
    """
    Guarda las métricas del modelo.
    """

    import json

    metrics_to_save = {
        **metrics,
        "generated_at":
            datetime.now().isoformat(),
        "model":
            "LinearRegression",
        "target":
            "demand"
    }

    with open(
        METRICS_PATH,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            metrics_to_save,
            file,
            indent=4,
            ensure_ascii=False
        )


def save_processed_dataset(
    demand: pd.DataFrame
) -> None:
    """
    Guarda la serie de demanda procesada.
    """

    PROCESSED_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    demand.to_csv(
        PROCESSED_DATASET,
        index=False
    )


def load_model() -> Pipeline:
    """
    Carga el modelo entrenado desde disco.
    """

    if not MODEL_PATH.exists():

        raise FileNotFoundError(
            f"No existe el modelo entrenado: "
            f"{MODEL_PATH}"
        )

    model = joblib.load(
        MODEL_PATH
    )

    return model


def create_future_features(
    demand: pd.DataFrame,
    days: int
) -> pd.DataFrame:
    """
    Genera las características necesarias
    para predecir días futuros.

    Las predicciones se generan de forma
    autoregresiva: cada predicción pasa a
    formar parte de los lags siguientes.
    """

    if days <= 0:

        raise ValueError(
            "El número de días debe ser mayor que cero."
        )

    history = demand.copy()

    history = history.sort_values(
        "demand_date"
    ).reset_index(
        drop=True
    )

    if len(history) < 14:

        raise ValueError(
            "Se requieren al menos 14 días "
            "históricos para generar predicciones."
        )

    future_rows = []

    for _ in range(days):

        next_date = (
            history["demand_date"].iloc[-1]
            + pd.Timedelta(days=1)
        )

        next_index = len(history)

        lag_1 = (
            history["demand"]
            .iloc[-1]
        )

        lag_7 = (
            history["demand"]
            .iloc[-7]
        )

        previous_values_7 = (
            history["demand"]
            .iloc[-7:]
        )

        previous_values_14 = (
            history["demand"]
            .iloc[-14:]
        )

        rolling_mean_7 = (
            previous_values_7.mean()
        )

        rolling_mean_14 = (
            previous_values_14.mean()
        )

        row = {
            "demand_date": next_date,

            "day_of_week":
                next_date.dayofweek,

            "day_of_month":
                next_date.day,

            "day_of_year":
                next_date.dayofyear,

            "week_of_year":
                int(
                    next_date.isocalendar().week
                ),

            "month":
                next_date.month,

            "quarter":
                next_date.quarter,

            "year":
                next_date.year,

            "trend":
                next_index,

            "lag_1":
                lag_1,

            "lag_7":
                lag_7,

            "rolling_mean_7":
                rolling_mean_7,

            "rolling_mean_14":
                rolling_mean_14
        }

        future_features = pd.DataFrame(
            [row]
        )

        future_rows.append(
            future_features
        )

        model = load_model()

        feature_columns = [
            "day_of_week",
            "day_of_month",
            "day_of_year",
            "week_of_year",
            "month",
            "quarter",
            "year",
            "trend",
            "lag_1",
            "lag_7",
            "rolling_mean_7",
            "rolling_mean_14"
        ]

        prediction = model.predict(
            future_features[
                feature_columns
            ]
        )[0]

        prediction = max(
            0,
            float(prediction)
        )

        history = pd.concat(
            [
                history,
                pd.DataFrame(
                    [
                        {
                            "demand_date":
                                next_date,
                            "demand":
                                prediction
                        }
                    ]
                )
            ],
            ignore_index=True
        )

    predictions = pd.concat(
        future_rows,
        ignore_index=True
    )

    predictions["predicted_demand"] = (
        history[
            "demand"
        ]
        .iloc[-days:]
        .to_numpy()
    )

    return predictions


def generate_predictions(
    days: int = 7
) -> pd.DataFrame:
    """
    Genera predicciones para los próximos días.
    """

    demand = pd.read_csv(
        PROCESSED_DATASET
    )

    demand["demand_date"] = (
        pd.to_datetime(
            demand["demand_date"]
        )
    )

    predictions = create_future_features(
        demand,
        days
    )

    predictions = predictions[
        [
            "demand_date",
            "predicted_demand"
        ]
    ]

    predictions[
        "predicted_demand"
    ] = (
        predictions[
            "predicted_demand"
        ]
        .round(2)
    )

    PREDICTIONS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    predictions.to_csv(
        PREDICTIONS_PATH,
        index=False
    )

    return predictions


def train_and_evaluate() -> dict:
    """
    Ejecuta el flujo completo:

        cargar
        preparar
        entrenar
        evaluar
        guardar
    """

    ensure_directories()

    raw_data = load_raw_dataset()

    demand = prepare_demand_dataset(
        raw_data
    )

    save_processed_dataset(
        demand
    )

    X, y = prepare_training_data(
        demand
    )

    (
        X_train,
        X_test,
        y_train,
        y_test
    ) = split_time_series(
        X,
        y
    )

    model = train_model(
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

    return {
        "model": "LinearRegression",
        "target": "demand",
        "training_samples":
            len(X_train),
        "test_samples":
            len(X_test),
        "metrics": metrics,
        "model_path":
            str(MODEL_PATH),
        "metrics_path":
            str(METRICS_PATH),
        "processed_dataset":
            str(PROCESSED_DATASET)
    }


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
        "       REGRESIÓN DE DEMANDA"
    )

    print(
        "========================================"
    )

    print(
        f"Modelo: "
        f"{result['model']}"
    )

    print(
        f"Variable objetivo: "
        f"{result['target']}"
    )

    print(
        f"Registros de entrenamiento: "
        f"{result['training_samples']}"
    )

    print(
        f"Registros de prueba: "
        f"{result['test_samples']}"
    )

    print(
        "\nMétricas"
    )

    print(
        f"MAE:  "
        f"{metrics['mae']:.4f}"
    )

    print(
        f"RMSE: "
        f"{metrics['rmse']:.4f}"
    )

    print(
        f"R²:   "
        f"{metrics['r2']:.4f}"
    )

    print(
        "\nArchivos"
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
            "Generando predicción para "
            "los próximos 7 días..."
        )

        predictions = generate_predictions(
            days=7
        )

        print(
            "\nPredicciones:"
        )

        print(
            predictions.to_string(
                index=False
            )
        )

        print(
            f"\nPredicciones guardadas en:"
        )

        print(
            PREDICTIONS_PATH
        )

    except Exception as error:

        print(
            "\n========================================"
        )

        print(
            "ERROR EN REGRESIÓN"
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