import io
from typing import Any, Dict, List, Tuple

import openpyxl
import pandas as pd


def parse_template_excel(file_bytes: bytes, category: str) -> Dict[str, Any]:
    """Parses an uploaded Excel workbook into {dimensions, questions}."""
    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
    ws = wb.active

    rows = [
        [ws.cell(r, c).value for c in range(1, ws.max_column + 1)]
        for r in range(1, ws.max_row + 1)
    ]
    non_empty = [r for r in rows if any(v is not None and str(v).strip() != "" for v in r)]
    if not non_empty:
        return {"dimensions": [], "questions": []}

    # Find header row
    header_idx = 0
    for idx, row in enumerate(non_empty[:5]):
        joined = " ".join(str(v or "").lower() for v in row)
        if any(k in joined for k in ["competencia", "pregunta", "descripcion", "tercera persona", "indicador", "dimension"]):
            header_idx = idx
            break

    header = [str(v or "").strip().lower() for v in non_empty[header_idx]]
    data_rows = non_empty[header_idx + 1 :]

    dimensions: List[str] = []
    questions: List[dict] = []

    is_360 = category in ("EVAL_360", "EVAL_180")
    if is_360:
        col_comp = next((i for i, h in enumerate(header) if "competencia" in h or "dimensi" in h), 0)
        col_third = next((i for i, h in enumerate(header) if "tercera" in h or "pregunta" in h), min(2, len(header) - 1))
        col_first = next((i for i, h in enumerate(header) if "primera" in h or "auto" in h), None)

        for idx, row in enumerate(data_rows):
            comp = str(row[col_comp] or "").strip() if col_comp < len(row) else ""
            third = str(row[col_third] or "").strip() if col_third < len(row) else ""
            first = str(row[col_first] or "").strip() if (col_first is not None and col_first < len(row)) else third
            if not third:
                continue
            if not comp:
                comp = "General"
            if comp not in dimensions:
                dimensions.append(comp)
            questions.append(
                {
                    "id": f"imp_{idx + 1}",
                    "dimension": comp,
                    "type": "scale_5",
                    "text": third,
                    "text_third_person": third,
                    "text_first_person": first or third,
                }
            )
    else:
        col_dim = next((i for i, h in enumerate(header) if "indicador" in h or "dimensi" in h), 0)
        col_q = next((i for i, h in enumerate(header) if "pregunta" in h or "descrip" in h or "reactivo" in h), min(1, len(header) - 1))

        for idx, row in enumerate(data_rows):
            dim = str(row[col_dim] or "").strip() if col_dim < len(row) else ""
            q_text = str(row[col_q] or "").strip() if col_q < len(row) else ""
            if not q_text:
                continue
            if not dim:
                dim = "General"
            q_type = "open_text" if "abierta" in dim.lower() else "likert_4"
            clean_dim = dim.replace("abierta", "").replace("Abierta", "").strip() or "General"
            if clean_dim not in dimensions:
                dimensions.append(clean_dim)
            questions.append(
                {
                    "id": f"imp_{idx + 1}",
                    "dimension": clean_dim,
                    "type": q_type,
                    "text": q_text,
                }
            )

    return {"dimensions": dimensions, "questions": questions}


def parse_responses_file(file_bytes: bytes, filename: str) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Reads .xlsx or .csv into list of row dicts."""
    errors: List[str] = []
    lower = (filename or "").lower()
    try:
        if lower.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(file_bytes))
        else:
            df = pd.read_excel(io.BytesIO(file_bytes))
    except Exception as exc:
        return [], [f"No se pudo leer el archivo: {exc}"]

    df = df.where(pd.notnull(df), None)
    records = df.to_dict(orient="records")
    return records, errors


def export_clima_report_excel(report: dict) -> bytes:
    wb = openpyxl.Workbook()

    # Sheet 1: Resumen Indicadores
    ws1 = wb.active
    ws1.title = "Indicadores"
    ws1.append(["Campaña", report["campaign"]["title"]])
    ws1.append(["Total respuestas", report["total_responses"]])
    ws1.append(["Favorabilidad global (%)", report["global_score_pct"]])
    ws1.append(["Umbral de alerta (%)", report["alert_threshold"]])
    ws1.append([])
    ws1.append(["Indicador", "Favorabilidad (%)", "Respuestas", "Alerta"])
    for item in report["indicator_averages"]:
        ws1.append([item["dimension"], item["score_pct"], item["count"], "SÍ" if item["is_alert"] else "NO"])

    # Sheet 2: Matriz Área x Indicador
    ws2 = wb.create_sheet("Mapa_Area_Indicador")
    dims = [i["dimension"] for i in report["indicator_averages"]]
    ws2.append(["Área", "n", "Muestra reducida"] + dims)
    for row in report["area_indicator_heatmap"]:
        ws2.append(
            [row["area"], row["count"], "SÍ" if row["small_sample"] else "NO"]
            + [row["scores"].get(d) for d in dims]
        )

    # Sheet 3: Reactivos
    ws3 = wb.create_sheet("Reactivos")
    ws3.append(["ID", "Indicador", "Reactivo", "Favorabilidad (%)", "Respuestas", "Alerta"])
    for q in report["question_averages"]:
        ws3.append([q["id"], q["dimension"], q["text"], q["score_pct"], q["count"], "SÍ" if q["is_alert"] else "NO"])

    # Sheet 4: Respuestas Abiertas
    ws4 = wb.create_sheet("Respuestas_Abiertas")
    ws4.append(["Dimensión", "Pregunta", "Área", "Respuesta"])
    for oa in report["open_answers"]:
        ws4.append([oa["dimension"], oa["question_text"], oa["area"], oa["text"]])

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def export_360_report_excel(report: dict) -> bytes:
    wb = openpyxl.Workbook()

    # Sheet 1: Competencias
    ws1 = wb.active
    ws1.title = "Competencias"
    ws1.append(["Campaña", report["campaign"]["title"]])
    if report.get("selected_target"):
        ws1.append(["Evaluado", report["selected_target"]["evaluated_name"]])
    ws1.append(["Total respuestas", report["total_responses"]])
    ws1.append(["Promedio global", report["global_average"]])
    ws1.append([])

    roles = report.get("available_filters", {}).get("roles", ["auto", "jefe", "par", "colaborador"])
    ws1.append(["Competencia", "Autoevaluación", "Promedio Externo", "Promedio General", "Clasificación"] + roles)
    for c in report["competency_scores"]:
        ws1.append(
            [
                c["competency"],
                c["self_avg"],
                c["external_avg"],
                c["overall_avg"],
                c["classification"],
            ]
            + [c["role_averages"].get(r) for r in roles]
        )

    # Sheet 2: Brechas
    ws2 = wb.create_sheet("Analisis_Brechas")
    ws2.append(["Competencia", "Autoevaluación", "Promedio Externo", "Brecha", "Tipo de brecha"])
    for g in report["gap_analysis"]:
        ws2.append([g["competency"], g["self_avg"], g["external_avg"], g["gap"], g["gap_type"]])

    # Sheet 3: Comentarios
    ws3 = wb.create_sheet("Comentarios")
    ws3.append(["Sección", "Rol", "Comentario"])
    for section, items in report.get("comments_grouped", {}).items():
        for item in items:
            ws3.append([section, item.get("role", ""), item.get("text", "")])

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
