from collections import Counter, defaultdict
from typing import Any, Dict, List, Optional, Tuple


def classify_360_score(
    score: Optional[float],
    strength_threshold: float = 4.0,
    development_min: float = 3.5,
) -> str:
    if score is None:
        return "Sin datos"
    if score >= strength_threshold:
        return "Fortaleza"
    if score >= development_min:
        return "En desarrollo"
    return "Necesidad"


def classify_gap(gap: Optional[float], threshold: float = 0.5) -> str:
    if gap is None:
        return "Sin datos"
    if gap >= threshold:
        return "Punto ciego"
    if gap <= -threshold:
        return "Fortaleza oculta"
    return "Alineado"


def score_360_response(
    template_questions: List[dict],
    answers: Dict[str, Any],
) -> Tuple[Dict[str, float], Optional[float]]:
    """Calculates per-competency average (1-5) and overall average for a single response."""
    comp_vals: Dict[str, List[float]] = defaultdict(list)
    all_vals: List[float] = []

    for q in template_questions:
        if q.get("type", "scale_5") != "scale_5":
            continue
        qid = q["id"]
        if qid not in answers:
            continue
        val = answers.get(qid)
        if val is None or val == "":
            continue
        try:
            num = float(val)
        except (ValueError, TypeError):
            continue
        comp_vals[q.get("dimension", "General")].append(num)
        all_vals.append(num)

    comp_scores = {
        comp: round(sum(vals) / len(vals), 2)
        for comp, vals in comp_vals.items()
        if vals
    }
    overall = round(sum(all_vals) / len(all_vals), 2) if all_vals else None
    return comp_scores, overall


def build_360_report(
    campaign_dict: dict,
    template: Any,
    targets_summary: List[dict],
    selected_target_dict: Optional[dict],
    responses: List[Any],
    available_areas: List[str],
    anonymize_individual: bool = False,
) -> dict:
    report_config = template.report_config or {}
    strength_threshold = float(report_config.get("strength_threshold", 4.0))
    development_min = float(report_config.get("development_min", 3.5))
    gap_threshold = float(report_config.get("gap_threshold", 0.5))
    min_role_responses = int(report_config.get("min_role_responses", 2))

    scale_config = template.scale_config or {}
    allowed_roles = scale_config.get(
        "roles",
        ["auto", "jefe"] if template.category == "EVAL_180" else ["auto", "jefe", "par", "colaborador"],
    )

    questions = template.questions or []
    dimensions = template.dimensions or []

    # Accumulators: competency -> role -> list of values
    comp_role_vals: Dict[str, Dict[str, List[float]]] = defaultdict(lambda: defaultdict(list))
    role_counts: Counter = Counter()
    comments_grouped: Dict[str, List[dict]] = defaultdict(list)

    open_q_ids = [q["id"] for q in questions if q.get("type") == "open_text"]
    for oqid in open_q_ids:
        comments_grouped[oqid] = []

    for resp in responses:
        role = (resp.evaluator_role or "otro").strip().lower()
        role_counts[role] += 1
        ans = resp.answers or {}
        o_ans = resp.open_answers or {}

        for q in questions:
            qid = q["id"]
            q_type = q.get("type", "scale_5")
            dim = q.get("dimension", "General")
            if q_type == "scale_5" and qid in ans:
                try:
                    num = float(ans[qid])
                except (ValueError, TypeError):
                    continue
                comp_role_vals[dim][role].append(num)
            elif q_type == "open_text":
                txt = o_ans.get(qid) or ans.get(qid)
                if txt and str(txt).strip():
                    entry = {
                        "role": role,
                        "text": str(txt).strip(),
                    }
                    if not anonymize_individual:
                        entry["response_id"] = resp.id
                    comments_grouped[qid].append(entry)

    masked_roles = (
        {r for r in ("par", "colaborador") if 0 < role_counts.get(r, 0) < min_role_responses}
        if anonymize_individual
        else set()
    )
    if masked_roles:
        for entries in comments_grouped.values():
            for entry in entries:
                if entry.get("role") in masked_roles:
                    entry["role"] = "externo"

    ordered_comps = list(dimensions)
    for c in comp_role_vals:
        if c not in ordered_comps:
            ordered_comps.append(c)

    competency_scores = []
    gap_analysis = []
    competency_role_heatmap = []
    all_external_avgs: List[float] = []
    all_overall_avgs: List[float] = []

    for comp in ordered_comps:
        role_map = comp_role_vals.get(comp, {})
        role_avgs: Dict[str, Optional[float]] = {}
        ext_vals: List[float] = []
        tot_vals: List[float] = []

        for r in allowed_roles:
            vals = role_map.get(r, [])
            if vals:
                role_avgs[r] = round(sum(vals) / len(vals), 2)
                tot_vals.extend(vals)
                if r != "auto":
                    ext_vals.extend(vals)
            else:
                role_avgs[r] = None

        # Include any non-standard roles in external if present
        for r, vals in role_map.items():
            if r not in allowed_roles and vals:
                role_avgs[r] = round(sum(vals) / len(vals), 2)
                tot_vals.extend(vals)
                if r != "auto":
                    ext_vals.extend(vals)

        self_avg = role_avgs.get("auto")
        external_avg = round(sum(ext_vals) / len(ext_vals), 2) if ext_vals else None
        overall_avg = round(sum(tot_vals) / len(tot_vals), 2) if tot_vals else None

        primary_metric = external_avg if external_avg is not None else overall_avg
        classification = classify_360_score(
            primary_metric,
            strength_threshold=strength_threshold,
            development_min=development_min,
        )

        if external_avg is not None:
            all_external_avgs.append(external_avg)
        if overall_avg is not None:
            all_overall_avgs.append(overall_avg)

        display_role_avgs = {
            r: (None if r in masked_roles else v)
            for r, v in role_avgs.items()
        }

        competency_scores.append(
            {
                "competency": comp,
                "self_avg": self_avg,
                "external_avg": external_avg,
                "overall_avg": overall_avg,
                "role_averages": display_role_avgs,
                "classification": classification,
            }
        )

        gap = round(self_avg - external_avg, 2) if (self_avg is not None and external_avg is not None) else None
        gap_analysis.append(
            {
                "competency": comp,
                "self_avg": self_avg,
                "external_avg": external_avg,
                "gap": gap,
                "gap_type": classify_gap(gap, threshold=gap_threshold),
            }
        )

        competency_role_heatmap.append(
            {
                "competency": comp,
                "roles": display_role_avgs,
                "external_avg": external_avg,
                "classification": classification,
            }
        )

    global_average = (
        round(sum(all_external_avgs) / len(all_external_avgs), 2)
        if all_external_avgs
        else (round(sum(all_overall_avgs) / len(all_overall_avgs), 2) if all_overall_avgs else 0.0)
    )

    return {
        "campaign": campaign_dict,
        "targets_summary": targets_summary,
        "selected_target": selected_target_dict,
        "total_responses": len(responses),
        "role_counts": dict(role_counts),
        "global_average": global_average,
        "competency_scores": competency_scores,
        "gap_analysis": gap_analysis,
        "competency_role_heatmap": competency_role_heatmap,
        "comments_grouped": dict(comments_grouped),
        "available_filters": {
            "areas": sorted(set(a for a in available_areas if a)),
            "roles": allowed_roles,
        },
        "comparison": None,
    }
