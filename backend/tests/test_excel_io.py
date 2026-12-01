import io
from datetime import date, timedelta
import openpyxl


def test_import_template_from_excel(client, admin_headers):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Competencia", "No.", "Tercera persona", "Primera persona"])
    ws.append(["Liderazgo", 1, "Inspira a su equipo.", "Inspiro a mi equipo."])
    ws.append(["Liderazgo", 2, "Da retroalimentación.", "Doy retroalimentación."])
    ws.append(["Comunicación", 1, "Comunica con claridad.", "Comunico con claridad."])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)

    res = client.post(
        "/api/templates/import-excel",
        headers=admin_headers,
        data={"category": "EVAL_360"},
        files={
            "file": (
                "competencias.xlsx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert set(data["dimensions"]) == {"Liderazgo", "Comunicación"}
    assert len(data["questions"]) == 3
    assert data["questions"][0]["text_first_person"] == "Inspiro a mi equipo."


def test_import_historical_responses_and_export_excel(client, admin_headers):
    templates = client.get("/api/templates", headers=admin_headers).json()
    clima_tpl = next(t for t in templates if t["category"] == "CLIMA_LABORAL")
    likert_qs = [q for q in clima_tpl["questions"] if q["type"] == "likert_4"]

    camp = client.post(
        "/api/campaigns",
        headers=admin_headers,
        json={
            "template_id": clima_tpl["id"],
            "title": "Clima Histórico 2024",
            "fecha_fin": (date.today() + timedelta(days=5)).isoformat(),
        },
    ).json()

    # Build a CSV with respondent_area and first 5 question IDs
    headers = ["respondent_area", "respondent_position"] + [q["id"] for q in likert_qs[:5]]
    row1 = ["Administración", "Analista", "4", "4", "3", "4", "2"]
    row2 = ["Vinculación", "Coordinador", "3", "3", "4", "3", "3"]
    csv_content = "\n".join([",".join(headers), ",".join(row1), ",".join(row2)])

    imp = client.post(
        f"/api/campaigns/{camp['id']}/import-responses",
        headers=admin_headers,
        files={"file": ("historico.csv", csv_content.encode("utf-8"), "text/csv")},
    )
    assert imp.status_code == 200
    assert imp.json()["records_created"] == 2
    assert imp.json()["errors"] == []

    # Export Excel report
    exp = client.get(f"/api/reports/{camp['id']}/export-excel", headers=admin_headers)
    assert exp.status_code == 200
    assert "spreadsheetml" in exp.headers["content-type"]

    wb = openpyxl.load_workbook(io.BytesIO(exp.content))
    assert len(wb.sheetnames) >= 2
