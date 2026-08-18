from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.preprocessing import MinMaxScaler


BASE_DIR = Path(__file__).resolve().parent.parent

RAW_DIR = BASE_DIR / "datasets" / "raw"
PROCESSED_DIR = BASE_DIR / "datasets" / "processed"


def load_csv(file_name: str) -> pd.DataFrame:
    """
    Carga un archivo CSV desde ml/datasets/raw.
    """

    file_path = RAW_DIR / file_name

    if not file_path.exists():
        raise FileNotFoundError(
            f"No se encontró el archivo: {file_path}"
        )

    dataframe = pd.read_csv(file_path)

    return dataframe


def remove_duplicates(
    dataframe: pd.DataFrame
) -> pd.DataFrame:
    """
    Elimina registros completamente duplicados.
    """

    result = dataframe.copy()

    result = result.drop_duplicates()

    return result.reset_index(drop=True)


def handle_missing_values(
    dataframe: pd.DataFrame
) -> pd.DataFrame:
    """
    Maneja valores nulos.

    Variables numéricas:
        Se reemplazan por la mediana.

    Variables de texto/categóricas:
        Se reemplazan por la moda.

    Si una columna categórica no tiene moda,
    se utiliza 'Desconocido'.
    """

    result = dataframe.copy()

    numeric_columns = result.select_dtypes(
        include=np.number
    ).columns

    categorical_columns = result.select_dtypes(
        exclude=np.number
    ).columns

    for column in numeric_columns:

        if result[column].isna().any():

            median = result[column].median()

            if pd.isna(median):
                median = 0

            result[column] = result[column].fillna(
                median
            )

    for column in categorical_columns:

        if result[column].isna().any():

            mode = result[column].mode()

            if not mode.empty:
                replacement = mode.iloc[0]
            else:
                replacement = "Desconocido"

            result[column] = result[column].fillna(
                replacement
            )

    return result


def convert_types(
    dataframe: pd.DataFrame
) -> pd.DataFrame:
    """
    Convierte automáticamente columnas de fecha
    cuando su nombre indica que contienen fechas.

    También intenta convertir columnas numéricas
    representadas como texto.
    """

    result = dataframe.copy()

    date_keywords = (
        "date",
        "fecha",
        "created",
        "updated",
        "start",
        "end"
    )

    for column in result.columns:

        column_name = str(
            column
        ).lower()

        if any(
            keyword in column_name
            for keyword in date_keywords
        ):

            converted = pd.to_datetime(
                result[column],
                errors="coerce"
            )

            valid_values = converted.notna().sum()

            if valid_values > 0:
                result[column] = converted

    for column in result.columns:

        if pd.api.types.is_object_dtype(
            result[column]
        ):

            converted = pd.to_numeric(
                result[column],
                errors="coerce"
            )

            original_non_null = (
                result[column].notna().sum()
            )

            converted_non_null = (
                converted.notna().sum()
            )

            if (
                original_non_null > 0
                and converted_non_null
                >= original_non_null * 0.9
            ):
                result[column] = converted

    return result


def remove_invalid_values(
    dataframe: pd.DataFrame
) -> pd.DataFrame:
    """
    Detecta y elimina valores claramente inválidos.

    Reglas generales:
    - edades negativas
    - costos negativos
    - cantidades negativas
    - frecuencias negativas
    """

    result = dataframe.copy()

    for column in result.columns:

        normalized_name = str(
            column
        ).lower()

        if (
            "edad" in normalized_name
            or normalized_name == "age"
        ):

            if pd.api.types.is_numeric_dtype(
                result[column]
            ):
                result = result[
                    (
                        result[column] >= 0
                    )
                    &
                    (
                        result[column] <= 120
                    )
                ]

        if (
            "cost" in normalized_name
            or "costo" in normalized_name
            or "amount" in normalized_name
            or "monto" in normalized_name
            or "price" in normalized_name
        ):

            if pd.api.types.is_numeric_dtype(
                result[column]
            ):
                result = result[
                    result[column] >= 0
                ]

        if (
            "quantity" in normalized_name
            or "cantidad" in normalized_name
            or "stock" in normalized_name
            or "consultas" in normalized_name
        ):

            if pd.api.types.is_numeric_dtype(
                result[column]
            ):
                result = result[
                    result[column] >= 0
                ]

    return result.reset_index(drop=True)


def normalize_numeric_columns(
    dataframe: pd.DataFrame
) -> tuple[
    pd.DataFrame,
    MinMaxScaler | None
]:
    """
    Normaliza las variables numéricas mediante
    Min-Max Scaling.

    Fórmula:

        x' = (x - min) / (max - min)

    Las columnas numéricas se transforman al rango
    0-1.

    Devuelve:
        - DataFrame normalizado.
        - Scaler utilizado.
    """

    result = dataframe.copy()

    numeric_columns = result.select_dtypes(
        include=np.number
    ).columns.tolist()

    if not numeric_columns:
        return result, None

    scaler = MinMaxScaler()

    result[numeric_columns] = scaler.fit_transform(
        result[numeric_columns]
    )

    return result, scaler


def prepare_dataframe(
    dataframe: pd.DataFrame,
    normalize: bool = True
) -> tuple[
    pd.DataFrame,
    dict
]:
    """
    Ejecuta el proceso completo de preparación.

    Orden:

        1. Duplicados
        2. Valores nulos
        3. Conversión de tipos
        4. Valores inválidos
        5. Normalización opcional
    """

    if dataframe.empty:
        raise ValueError(
            "El DataFrame recibido está vacío."
        )

    original_rows = len(
        dataframe
    )

    original_columns = len(
        dataframe.columns
    )

    result = remove_duplicates(
        dataframe
    )

    rows_after_duplicates = len(
        result
    )

    result = handle_missing_values(
        result
    )

    result = convert_types(
        result
    )

    result = remove_invalid_values(
        result
    )

    rows_after_invalid_values = len(
        result
    )

    scaler = None

    if normalize:

        result, scaler = (
            normalize_numeric_columns(
                result
            )
        )

    result = result.reset_index(
        drop=True
    )

    statistics = {
        "original_rows": original_rows,
        "original_columns": original_columns,
        "final_rows": len(result),
        "final_columns": len(
            result.columns
        ),
        "duplicates_removed": (
            original_rows
            - rows_after_duplicates
        ),
        "invalid_rows_removed": (
            rows_after_duplicates
            - rows_after_invalid_values
        ),
        "null_values_remaining": int(
            result.isna().sum().sum()
        ),
        "numeric_columns": (
            result.select_dtypes(
                include=np.number
            )
            .columns
            .tolist()
        ),
        "categorical_columns": (
            result.select_dtypes(
                exclude=np.number
            )
            .columns
            .tolist()
        ),
        "normalized": normalize,
        "scaler_created": (
            scaler is not None
        )
    }

    return result, statistics


def prepare_csv(
    input_file: str,
    output_file: str | None = None,
    normalize: bool = True
) -> dict:
    """
    Carga un CSV, lo prepara y guarda el resultado.

    Ejemplo:

        prepare_csv(
            "patients.csv",
            "patients_prepared.csv"
        )
    """

    dataframe = load_csv(
        input_file
    )

    prepared_dataframe, statistics = (
        prepare_dataframe(
            dataframe,
            normalize=normalize
        )
    )

    if output_file is None:

        input_path = Path(
            input_file
        )

        output_file = (
            f"{input_path.stem}_prepared.csv"
        )

    output_path = (
        PROCESSED_DIR /
        output_file
    )

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    prepared_dataframe.to_csv(
        output_path,
        index=False
    )

    statistics[
        "output_file"
    ] = str(
        output_path
    )

    return statistics


def print_statistics(
    statistics: dict
) -> None:
    """
    Muestra en consola las estadísticas
    del proceso de preparación.
    """

    print(
        "\n========================================"
    )

    print(
        "     PREPARACIÓN DE DATOS"
    )

    print(
        "========================================"
    )

    print(
        f"Filas originales:       "
        f"{statistics['original_rows']}"
    )

    print(
        f"Columnas originales:    "
        f"{statistics['original_columns']}"
    )

    print(
        f"Filas finales:           "
        f"{statistics['final_rows']}"
    )

    print(
        f"Columnas finales:        "
        f"{statistics['final_columns']}"
    )

    print(
        f"Duplicados eliminados:  "
        f"{statistics['duplicates_removed']}"
    )

    print(
        f"Filas inválidas:         "
        f"{statistics['invalid_rows_removed']}"
    )

    print(
        f"Nulos restantes:        "
        f"{statistics['null_values_remaining']}"
    )

    print(
        f"Normalización:          "
        f"{statistics['normalized']}"
    )

    print(
        "========================================"
    )

    print(
        f"Archivo generado:"
    )

    print(
        statistics["output_file"]
    )

    print(
        "========================================\n"
    )


if __name__ == "__main__":

    print(
        "Módulo de preparación de datos"
    )

    print(
        "No se ejecutó ningún dataset."
    )

    print(
        "Los datos reales se incorporarán "
        "en la integración posterior."
    )