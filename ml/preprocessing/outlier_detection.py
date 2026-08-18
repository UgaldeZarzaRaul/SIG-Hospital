from pathlib import Path

import numpy as np
import pandas as pd


BASE_DIR = Path(__file__).resolve().parent.parent

PROCESSED_DIR = (
    BASE_DIR
    / "datasets"
    / "processed"
)

REPORTS_DIR = (
    BASE_DIR
    / "datasets"
    / "processed"
    / "quality_reports"
)


def detect_iqr(
    dataframe: pd.DataFrame,
    columns: list[str] | None = None,
    multiplier: float = 1.5
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Detecta valores atípicos utilizando el método IQR.

    IQR = Q3 - Q1

    Límite inferior:
        Q1 - 1.5 * IQR

    Límite superior:
        Q3 + 1.5 * IQR

    Devuelve:

        outlier_flags:
            DataFrame booleano indicando si cada valor
            es atípico.

        limits:
            Límites calculados para cada columna.
    """

    if dataframe.empty:
        raise ValueError(
            "El DataFrame recibido está vacío."
        )

    result = dataframe.copy()

    if columns is None:
        columns = (
            result
            .select_dtypes(
                include=np.number
            )
            .columns
            .tolist()
        )

    valid_columns = [
        column
        for column in columns
        if column in result.columns
        and pd.api.types.is_numeric_dtype(
            result[column]
        )
    ]

    flags = pd.DataFrame(
        False,
        index=result.index,
        columns=result.columns
    )

    limits = []

    for column in valid_columns:

        series = result[column].dropna()

        if len(series) < 4:
            continue

        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)

        iqr = q3 - q1

        lower_limit = (
            q1 - multiplier * iqr
        )

        upper_limit = (
            q3 + multiplier * iqr
        )

        column_flags = (
            (result[column] < lower_limit)
            |
            (result[column] > upper_limit)
        )

        flags.loc[
            column_flags.fillna(False),
            column
        ] = True

        limits.append(
            {
                "column": column,
                "method": "IQR",
                "q1": float(q1),
                "q3": float(q3),
                "iqr": float(iqr),
                "lower_limit": float(
                    lower_limit
                ),
                "upper_limit": float(
                    upper_limit
                ),
                "outliers": int(
                    column_flags.sum()
                )
            }
        )

    limits_dataframe = pd.DataFrame(
        limits
    )

    return flags, limits_dataframe


def detect_zscore(
    dataframe: pd.DataFrame,
    columns: list[str] | None = None,
    threshold: float = 3.0
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Detecta valores atípicos utilizando Z-Score.

    Z = (x - media) / desviación estándar

    Por defecto:

        |Z| > 3

    se considera atípico.

    Devuelve:

        outlier_flags:
            DataFrame booleano.

        statistics:
            Media, desviación estándar y cantidad
            de atípicos por columna.
    """

    if dataframe.empty:
        raise ValueError(
            "El DataFrame recibido está vacío."
        )

    result = dataframe.copy()

    if columns is None:
        columns = (
            result
            .select_dtypes(
                include=np.number
            )
            .columns
            .tolist()
        )

    valid_columns = [
        column
        for column in columns
        if column in result.columns
        and pd.api.types.is_numeric_dtype(
            result[column]
        )
    ]

    flags = pd.DataFrame(
        False,
        index=result.index,
        columns=result.columns
    )

    statistics = []

    for column in valid_columns:

        series = result[column]

        mean = series.mean()
        std = series.std()

        if pd.isna(std) or std == 0:
            statistics.append(
                {
                    "column": column,
                    "method": "Z-Score",
                    "mean": float(mean)
                    if not pd.isna(mean)
                    else 0.0,
                    "std": 0.0,
                    "threshold": threshold,
                    "outliers": 0
                }
            )

            continue

        z_scores = (
            series - mean
        ) / std

        column_flags = (
            z_scores.abs()
            > threshold
        )

        flags.loc[
            column_flags.fillna(False),
            column
        ] = True

        statistics.append(
            {
                "column": column,
                "method": "Z-Score",
                "mean": float(mean),
                "std": float(std),
                "threshold": threshold,
                "outliers": int(
                    column_flags.sum()
                )
            }
        )

    statistics_dataframe = pd.DataFrame(
        statistics
    )

    return flags, statistics_dataframe


def detect_domain_invalid_values(
    dataframe: pd.DataFrame
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Detecta valores fuera de rangos lógicos
    relacionados con el dominio hospitalario.

    Reglas:

        Edad:
            0 - 120

        Costo:
            >= 0

        Monto:
            >= 0

        Stock:
            >= 0

        Cantidad:
            >= 0

        Consultas:
            >= 0

        Frecuencia:
            >= 0

        Días de estancia:
            >= 0
    """

    if dataframe.empty:
        raise ValueError(
            "El DataFrame recibido está vacío."
        )

    result = dataframe.copy()

    flags = pd.DataFrame(
        False,
        index=result.index,
        columns=result.columns
    )

    rules = []

    for column in result.columns:

        if not pd.api.types.is_numeric_dtype(
            result[column]
        ):
            continue

        normalized_name = (
            str(column)
            .strip()
            .lower()
        )

        rule = None

        if (
            normalized_name == "age"
            or "edad" in normalized_name
        ):
            rule = {
                "minimum": 0,
                "maximum": 120,
                "type": "Edad"
            }

        elif (
            "cost" in normalized_name
            or "costo" in normalized_name
            or "amount" in normalized_name
            or "monto" in normalized_name
            or "price" in normalized_name
        ):
            rule = {
                "minimum": 0,
                "maximum": None,
                "type": "Costo/Monto"
            }

        elif (
            "stock" in normalized_name
            or "quantity" in normalized_name
            or "cantidad" in normalized_name
            or "consultas" in normalized_name
            or "frecuencia" in normalized_name
            or "estancia" in normalized_name
            or "days" in normalized_name
            or "dias" in normalized_name
        ):
            rule = {
                "minimum": 0,
                "maximum": None,
                "type": "Cantidad"
            }

        if rule is None:
            continue

        invalid_flags = (
            result[column]
            < rule["minimum"]
        )

        if rule["maximum"] is not None:

            invalid_flags = (
                invalid_flags
                |
                (
                    result[column]
                    > rule["maximum"]
                )
            )

        flags.loc[
            invalid_flags.fillna(False),
            column
        ] = True

        rules.append(
            {
                "column": column,
                "rule": rule["type"],
                "minimum": rule["minimum"],
                "maximum": rule["maximum"],
                "invalid_values": int(
                    invalid_flags.sum()
                )
            }
        )

    rules_dataframe = pd.DataFrame(
        rules
    )

    return flags, rules_dataframe


def combine_outlier_results(
    iqr_flags: pd.DataFrame,
    zscore_flags: pd.DataFrame,
    invalid_flags: pd.DataFrame
) -> pd.DataFrame:
    """
    Combina los resultados de:

        IQR
        Z-Score
        Reglas de dominio

    Un registro queda marcado cuando al menos
    uno de los métodos lo identifica.
    """

    combined = (
        iqr_flags
        .reindex_like(zscore_flags)
        .fillna(False)
        |
        zscore_flags.fillna(False)
        |
        invalid_flags.fillna(False)
    )

    return combined


def create_outlier_summary(
    dataframe: pd.DataFrame,
    iqr_flags: pd.DataFrame,
    zscore_flags: pd.DataFrame,
    invalid_flags: pd.DataFrame,
    combined_flags: pd.DataFrame
) -> pd.DataFrame:
    """
    Genera un resumen por registro.

    Indica:

        - cantidad de columnas atípicas por IQR
        - cantidad por Z-Score
        - cantidad por reglas de dominio
        - cantidad total
        - si el registro requiere revisión
    """

    summary = pd.DataFrame(
        index=dataframe.index
    )

    summary[
        "iqr_outliers"
    ] = iqr_flags.sum(
        axis=1
    )

    summary[
        "zscore_outliers"
    ] = zscore_flags.sum(
        axis=1
    )

    summary[
        "invalid_values"
    ] = invalid_flags.sum(
        axis=1
    )

    summary[
        "total_outliers"
    ] = combined_flags.sum(
        axis=1
    )

    summary[
        "requires_review"
    ] = (
        summary[
            "total_outliers"
        ] > 0
    )

    summary[
        "original_index"
    ] = dataframe.index

    return summary.reset_index(
        drop=True
    )


def create_quality_report(
    dataframe: pd.DataFrame,
    iqr_flags: pd.DataFrame,
    iqr_limits: pd.DataFrame,
    zscore_flags: pd.DataFrame,
    zscore_statistics: pd.DataFrame,
    invalid_flags: pd.DataFrame,
    invalid_rules: pd.DataFrame,
    combined_flags: pd.DataFrame
) -> dict:
    """
    Construye un reporte completo de calidad
    y datos atípicos.
    """

    total_rows = len(
        dataframe
    )

    rows_with_iqr = int(
        iqr_flags.any(
            axis=1
        ).sum()
    )

    rows_with_zscore = int(
        zscore_flags.any(
            axis=1
        ).sum()
    )

    rows_with_invalid = int(
        invalid_flags.any(
            axis=1
        ).sum()
    )

    rows_with_any = int(
        combined_flags.any(
            axis=1
        ).sum()
    )

    report = {
        "total_rows": total_rows,

        "total_columns": len(
            dataframe.columns
        ),

        "iqr": {
            "rows_with_outliers":
                rows_with_iqr,

            "columns_analyzed":
                len(iqr_limits),

            "details":
                iqr_limits.to_dict(
                    orient="records"
                )
        },

        "zscore": {
            "rows_with_outliers":
                rows_with_zscore,

            "columns_analyzed":
                len(
                    zscore_statistics
                ),

            "details":
                zscore_statistics.to_dict(
                    orient="records"
                )
        },

        "domain_rules": {
            "rows_with_invalid_values":
                rows_with_invalid,

            "rules_analyzed":
                len(invalid_rules),

            "details":
                invalid_rules.to_dict(
                    orient="records"
                )
        },

        "combined": {
            "rows_requiring_review":
                rows_with_any,

            "percentage_requiring_review":
                round(
                    (
                        rows_with_any
                        / total_rows
                        * 100
                    )
                    if total_rows > 0
                    else 0,
                    2
                )
        }
    }

    return report


def analyze_outliers(
    dataframe: pd.DataFrame,
    columns: list[str] | None = None,
    iqr_multiplier: float = 1.5,
    zscore_threshold: float = 3.0
) -> dict:
    """
    Ejecuta el análisis completo de datos atípicos.

    Métodos:

        1. IQR
        2. Z-Score
        3. Reglas específicas del dominio
    """

    if dataframe.empty:
        raise ValueError(
            "No se pueden analizar datos atípicos "
            "de un DataFrame vacío."
        )

    iqr_flags, iqr_limits = (
        detect_iqr(
            dataframe,
            columns=columns,
            multiplier=iqr_multiplier
        )
    )

    zscore_flags, zscore_statistics = (
        detect_zscore(
            dataframe,
            columns=columns,
            threshold=zscore_threshold
        )
    )

    invalid_flags, invalid_rules = (
        detect_domain_invalid_values(
            dataframe
        )
    )

    combined_flags = (
        combine_outlier_results(
            iqr_flags,
            zscore_flags,
            invalid_flags
        )
    )

    summary = create_outlier_summary(
        dataframe,
        iqr_flags,
        zscore_flags,
        invalid_flags,
        combined_flags
    )

    report = create_quality_report(
        dataframe,
        iqr_flags,
        iqr_limits,
        zscore_flags,
        zscore_statistics,
        invalid_flags,
        invalid_rules,
        combined_flags
    )

    return {
        "iqr_flags": iqr_flags,
        "iqr_limits": iqr_limits,

        "zscore_flags": zscore_flags,
        "zscore_statistics":
            zscore_statistics,

        "invalid_flags": invalid_flags,
        "invalid_rules": invalid_rules,

        "combined_flags":
            combined_flags,

        "summary": summary,

        "report": report
    }


def save_outlier_report(
    analysis: dict,
    report_name: str = "outlier_report"
) -> dict:
    """
    Guarda los resultados del análisis
    para su posterior utilización por la API.
    """

    REPORTS_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    summary_path = (
        REPORTS_DIR
        / f"{report_name}_summary.csv"
    )

    iqr_path = (
        REPORTS_DIR
        / f"{report_name}_iqr.csv"
    )

    zscore_path = (
        REPORTS_DIR
        / f"{report_name}_zscore.csv"
    )

    invalid_path = (
        REPORTS_DIR
        / f"{report_name}_invalid.csv"
    )

    combined_path = (
        REPORTS_DIR
        / f"{report_name}_combined.csv"
    )

    report_path = (
        REPORTS_DIR
        / f"{report_name}.json"
    )

    analysis[
        "summary"
    ].to_csv(
        summary_path,
        index=False
    )

    analysis[
        "iqr_limits"
    ].to_csv(
        iqr_path,
        index=False
    )

    analysis[
        "zscore_statistics"
    ].to_csv(
        zscore_path,
        index=False
    )

    analysis[
        "invalid_rules"
    ].to_csv(
        invalid_path,
        index=False
    )

    analysis[
        "combined_flags"
    ].to_csv(
        combined_path,
        index=False
    )

    import json

    with open(
        report_path,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            analysis["report"],
            file,
            indent=4,
            ensure_ascii=False
        )

    return {
        "summary":
            str(summary_path),

        "iqr":
            str(iqr_path),

        "zscore":
            str(zscore_path),

        "invalid":
            str(invalid_path),

        "combined":
            str(combined_path),

        "report":
            str(report_path)
    }


def print_report(
    report: dict
) -> None:
    """
    Muestra un resumen del análisis
    en consola.
    """

    print(
        "\n========================================"
    )

    print(
        "       ANÁLISIS DE DATOS ATÍPICOS"
    )

    print(
        "========================================"
    )

    print(
        f"Registros analizados: "
        f"{report['total_rows']}"
    )

    print(
        f"Columnas analizadas: "
        f"{report['total_columns']}"
    )

    print(
        "\nIQR"
    )

    print(
        f"Registros con atípicos: "
        f"{report['iqr']['rows_with_outliers']}"
    )

    print(
        "\nZ-Score"
    )

    print(
        f"Registros con atípicos: "
        f"{report['zscore']['rows_with_outliers']}"
    )

    print(
        "\nReglas hospitalarias"
    )

    print(
        f"Registros inválidos: "
        f"{report['domain_rules']['rows_with_invalid_values']}"
    )

    print(
        "\nResultado combinado"
    )

    print(
        f"Registros que requieren revisión: "
        f"{report['combined']['rows_requiring_review']}"
    )

    print(
        f"Porcentaje: "
        f"{report['combined']['percentage_requiring_review']}%"
    )

    print(
        "========================================\n"
    )


if __name__ == "__main__":

    print(
        "Módulo de detección de datos atípicos"
    )

    print(
        "El módulo está listo para recibir "
        "datasets reales."
    )

    print(
        "No se utilizan datos inventados "
        "para generar resultados de producción."
    )