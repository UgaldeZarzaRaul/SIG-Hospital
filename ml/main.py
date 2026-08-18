from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware


BASE_DIR = Path(__file__).resolve().parent

MODELS_DIR = BASE_DIR / "models"

DEMAND_MODEL_PATH = (
    MODELS_DIR / "demand_regression.pkl"
)

CANCELLATION_MODEL_PATH = (
    MODELS_DIR / "cancellation_classifier.pkl"
)

CLUSTERING_MODEL_PATH = (
    MODELS_DIR / "patient_clustering.pkl"
)


app = FastAPI(
    title="SIG-Hospital Machine Learning API",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


def load_model(path: Path):
    """
    Carga un modelo previamente entrenado.
    """

    if not path.exists():
        raise HTTPException(
            status_code=503,
            detail=(
                f"No se encontró el modelo: "
                f"{path.name}"
            )
        )

    try:
        return joblib.load(path)

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=(
                f"No se pudo cargar el modelo "
                f"{path.name}: {str(error)}"
            )
        )


def extract_model(artifact):
    """
    Permite trabajar tanto con modelos guardados
    directamente como con diccionarios que contienen
    el modelo.
    """

    if isinstance(artifact, dict):

        if "model" in artifact:
            return artifact["model"]

    return artifact


def extract_scaler(artifact):
    """
    Obtiene el scaler cuando el modelo lo guarda
    dentro de un diccionario.
    """

    if isinstance(artifact, dict):

        return artifact.get("scaler")

    return None


def extract_features(artifact):
    """
    Obtiene el orden de características cuando fue
    almacenado junto con el modelo.
    """

    if isinstance(artifact, dict):

        return artifact.get("features")

    return None


def convert_numpy(value: Any):
    """
    Convierte valores NumPy/Pandas a tipos JSON.
    """

    if isinstance(
        value,
        (
            np.integer,
            np.int64,
            np.int32
        )
    ):
        return int(value)

    if isinstance(
        value,
        (
            np.floating,
            np.float64,
            np.float32
        )
    ):
        return float(value)

    if isinstance(
        value,
        np.ndarray
    ):
        return value.tolist()

    if isinstance(
        value,
        pd.Series
    ):
        return value.tolist()

    if isinstance(
        value,
        pd.DataFrame
    ):
        return value.to_dict(
            orient="records"
        )

    return value


def prepare_input(
    artifact,
    features: Any
):
    """
    Prepara los datos recibidos por la API.

    Admite:

    [
        10,
        20,
        30
    ]

    o:

    {
        "edad": 40,
        "consultas": 5
    }
    """

    if features is None:

        raise HTTPException(
            status_code=400,
            detail="Debe proporcionar 'features'."
        )

    expected_features = extract_features(
        artifact
    )

    if isinstance(features, dict):

        if expected_features:

            missing = [
                feature
                for feature in expected_features
                if feature not in features
            ]

            if missing:

                raise HTTPException(
                    status_code=400,
                    detail={
                        "message": (
                            "Faltan características "
                            "requeridas."
                        ),
                        "missing": missing
                    }
                )

            values = [
                features[feature]
                for feature in expected_features
            ]

        else:

            values = list(
                features.values()
            )

    elif isinstance(features, list):

        values = features

    else:

        raise HTTPException(
            status_code=400,
            detail=(
                "'features' debe ser una lista "
                "o un objeto."
            )
        )

    try:

        return np.asarray(
            values,
            dtype=float
        ).reshape(1, -1)

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=(
                "Las características deben "
                f"ser numéricas: {str(error)}"
            )
        )


@app.get("/")
def root():

    return {
        "success": True,
        "service": "SIG-Hospital ML API",
        "status": "running"
    }


@app.get("/health")
def health():

    return {
        "success": True,
        "service": "machine-learning",
        "status": "ok"
    }


@app.get("/ml/health")
def ml_health():

    return {
        "success": True,
        "data": {
            "python": True,
            "fastapi": True,
            "models": {
                "demand": DEMAND_MODEL_PATH.exists(),
                "cancellation": (
                    CANCELLATION_MODEL_PATH.exists()
                ),
                "clustering": (
                    CLUSTERING_MODEL_PATH.exists()
                )
            }
        }
    }


@app.post("/ml/predict/demand")
def predict_demand(payload: dict):

    artifact = load_model(
        DEMAND_MODEL_PATH
    )

    model = extract_model(
        artifact
    )

    scaler = extract_scaler(
        artifact
    )

    X = prepare_input(
        artifact,
        payload.get("features")
    )

    try:

        if scaler is not None:

            X = scaler.transform(X)

        prediction = model.predict(X)

        return {
            "success": True,
            "data": {
                "prediction":
                    convert_numpy(
                        prediction
                    )
            }
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=(
                "Error al realizar la predicción "
                f"de demanda: {str(error)}"
            )
        )


@app.post("/ml/predict/cancellation")
def predict_cancellation(payload: dict):

    artifact = load_model(
        CANCELLATION_MODEL_PATH
    )

    model = extract_model(
        artifact
    )

    scaler = extract_scaler(
        artifact
    )

    X = prepare_input(
        artifact,
        payload.get("features")
    )

    try:

        if scaler is not None:

            X = scaler.transform(X)

        prediction = model.predict(X)

        result = {
            "prediction":
                convert_numpy(
                    prediction
                )
        }

        if hasattr(
            model,
            "predict_proba"
        ):

            probabilities = (
                model.predict_proba(X)
            )

            result[
                "probabilities"
            ] = convert_numpy(
                probabilities
            )

        return {
            "success": True,
            "data": result
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=(
                "Error al realizar la "
                "clasificación: "
                f"{str(error)}"
            )
        )


@app.post("/ml/clustering/patients")
def cluster_patients(payload: dict):

    artifact = load_model(
        CLUSTERING_MODEL_PATH
    )

    model = extract_model(
        artifact
    )

    scaler = extract_scaler(
        artifact
    )

    X = prepare_input(
        artifact,
        payload.get("features")
    )

    try:

        if scaler is not None:

            X = scaler.transform(X)

        clusters = model.predict(
            X
        )

        return {
            "success": True,
            "data": {
                "clusters":
                    convert_numpy(
                        clusters
                    )
            }
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=(
                "Error al realizar el "
                f"clustering: {str(error)}"
            )
        )


@app.get("/ml/data-quality")
def data_quality():

    return {
        "success": True,
        "data": {
            "status": "available",
            "message": (
                "Endpoint disponible para "
                "los resultados de calidad "
                "de datos."
            )
        }
    }