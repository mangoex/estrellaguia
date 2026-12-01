from collections import Counter, defaultdict
from typing import Any, Dict, List, Optional, Tuple


TEXT_TO_LIKERT = {
    "totalmente en desacuerdo": 1,
    "en desacuerdo": 2,
    "de acuerdo": 3,
    "totalmente de acuerdo": 4,
    "nunca": 1,
    "casi nunca": 2,
    "rara vez": 2,
    "a veces": 3,
    "casi siempre": 3,
    "siempre": 4,
}


def parse_clima_numeric(value: Any, q_type: str = "likert_4", favorable_min: float = 3.0) -> Optional[bool]:
    """Converts a response answer into favorable (True), unfavorable (False), or None."""
    if value is None or value == "":
        return None
    if q_type == "binary_si_no":
        if isinstance(value, bool):
            return value
        s = str(value).strip().lower()
        if s in ("sí", "si", "s", "yes", "true", "1", "1.0"):
            return True
        if s in ("no", "n", "false", "0", "0.0"):
            return False
        return None

    if isinstance(value, (int, float)):
        return float(value) >= favorable_min

    s = str(value).strip().lower()
    if s in TEXT_TO_LIKERT:
        return TEXT_TO_LIKERT[s] >= favorable_min
    try:
        return float(s) >= favorable_min
    except ValueError:
        return None


def score_clima_response(
    template_questions: List[dict],
    scale_config: dict,
    answers: Dict[str, Any],
) -> Tuple[Dict[str, float], Optional[float]]:
    """Calculates per-dimension favorability % and overall favorability % for a single response."""
    favorable_min = float(scale_config.get("favorable_min", 3))
    dim_flags: Dict[str, List[bool]] = defaultdict(list)
    all_flags: List[bool] = []

    for q in template_questions:
        q_type = q.get("type", "likert_4")
        if q_type not in ("likert_4", "scale_5", "binary_si_no"):
            continue
        qid = q["id"]
        if qid not in answers:
            continue
        f_min = 4.0 if q_type == "scale_5" else favorable_min
        flag = parse_clima_numeric(answers.get(qid), q_type=q_type, favorable_min=f_min)
        if flag is not None:
            dim_flags[q.get("dimension", "General")].append(flag)
            all_flags.append(flag)

    dim_scores = {
        dim: round((sum(1 for f in flags if f) / len(flags)) * 100.0, 2)
        for dim, flags in dim_flags.items()
        if flags
    }
    overall = round((sum(1 for f in all_flags if f) / len(all_flags)) * 100.0, 2) if all_flags else None
    return dim_scores, overall


def build_clima_report(
    campaign_dict: dict,
    template: Any,
    responses: List[Any],
    available_areas: List[str],
    available_positions: List[str],
) -> dict:
    scale_config = template.scale_config or {}
    report_config = template.report_config or {}
    alert_threshold = float(report_config.get("alert_threshold", 80.0))
    small_sample_threshold = int(report_config.get("small_sample_threshold", 3))
    favorable_min = float(scale_config.get("favorable_min", 3))

    questions = template.questions or []
    dimensions = template.dimensions or []

    # Per-dimension and per-question accumulators
    dim_flags: Dict[str, List[bool]] = defaultdict(list)
    q_flags: Dict[str, List[bool]] = defaultdict(list)
    area_dim_flags: Dict[str, Dict[str, List[bool]]] = defaultdict(lambda: defaultdict(list))
    area_counts: Counter = Counter()
    area_mentions_counter: Dict[str, Counter] = defaultdict(Counter)
    satisfaction_counter: Counter = Counter()
    open_answers_list: List[dict] = []

    q_by_id = {q["id"]: q for q in questions}

    for resp in responses:
        area = (resp.respondent_area or "Sin área").strip() or "Sin área"
        area_counts[area] += 1
        ans = resp.answers or {}
        o_ans = resp.open_answers or {}

        for q in questions:
            qid = q["id"]
            q_type = q.get("type", "likert_4")
            dim = q.get("dimension", "General")

            if q_type in ("likert_4", "scale_5", "binary_si_no"):
                if qid in ans:
                    f_min = 4.0 if q_type == "scale_5" else favorable_min
                    flag = parse_clima_numeric(ans.get(qid), q_type=q_type, favorable_min=f_min)
                    if flag is not None:
                        dim_flags[dim].append(flag)
                        q_flags[qid].append(flag)
                        area_dim_flags[area][dim].append(flag)
            elif q_type == "area_select":
                val = ans.get(qid)
                if val and str(val).strip():
                    area_mentions_counter[dim][str(val).strip()] += 1
            elif q_type == "single_choice":
                val = ans.get(qid)
                if val and str(val).strip():
                    satisfaction_counter[str(val).strip()] += 1
            elif q_type == "open_text":
                text_val = o_ans.get(qid) or ans.get(qid)
                if text_val and str(text_val).strip():
                    open_answers_list.append(
                        {
                            "question_id": qid,
                            "question_text": q.get("text", qid),
                            "dimension": dim,
                            "area": area,
                            "text": str(text_val).strip(),
                        }
                    )

        # Also capture any extra open_answers keys not in template
        for k, v in o_ans.items():
            if k not in q_by_id and v and str(v).strip():
                open_answers_list.append(
                    {
                        "question_id": k,
                        "question_text": k,
                        "dimension": "Generales",
                        "area": area,
                        "text": str(v).strip(),
                    }
                )

    # Indicator averages
    ordered_dims = list(dimensions)
    for d in dim_flags:
        if d not in ordered_dims:
            ordered_dims.append(d)

    indicator_averages = []
    all_global_flags: List[bool] = []
    for dim in ordered_dims:
        flags = dim_flags.get(dim, [])
        all_global_flags.extend(flags)
        pct = round((sum(1 for f in flags if f) / len(flags)) * 100.0, 2) if flags else 0.0
        is_alert = bool(flags) and pct < alert_threshold
        indicator_averages.append(
            {
                "dimension": dim,
                "score_pct": pct,
                "count": len(flags),
                "is_alert": is_alert,
            }
        )

    global_score_pct = (
        round((sum(1 for f in all_global_flags if f) / len(all_global_flags)) * 100.0, 2)
        if all_global_flags
        else 0.0
    )

    indicator_alerts = [item for item in indicator_averages if item["is_alert"]]

    # Area x Indicator heatmap
    area_indicator_heatmap = []
    critical_indicators_by_area = []
    for area, count in sorted(area_counts.items()):
        scores = {}
        crit_dims = []
        for dim in ordered_dims:
            flags = area_dim_flags[area].get(dim, [])
            if flags:
                pct = round((sum(1 for f in flags if f) / len(flags)) * 100.0, 2)
                scores[dim] = pct
                if pct < alert_threshold:
                    crit_dims.append({"dimension": dim, "score_pct": pct})
            else:
                scores[dim] = None
        area_indicator_heatmap.append(
            {
                "area": area,
                "count": count,
                "small_sample": count < small_sample_threshold,
                "scores": scores,
            }
        )
        if crit_dims:
            critical_indicators_by_area.append(
                {
                    "area": area,
                    "count": count,
                    "small_sample": count < small_sample_threshold,
                    "critical_indicators": sorted(crit_dims, key=lambda x: x["score_pct"]),
                }
            )

    # Question averages
    question_averages = []
    for q in questions:
        if q.get("type", "likert_4") not in ("likert_4", "scale_5", "binary_si_no"):
            continue
        flags = q_flags.get(q["id"], [])
        pct = round((sum(1 for f in flags if f) / len(flags)) * 100.0, 2) if flags else 0.0
        question_averages.append(
            {
                "id": q["id"],
                "dimension": q.get("dimension", "General"),
                "text": q.get("text", ""),
                "type": q.get("type", "likert_4"),
                "score_pct": pct,
                "count": len(flags),
                "is_alert": bool(flags) and pct < alert_threshold,
            }
        )

    # Area mentions
    area_mentions = []
    for dim, counter in area_mentions_counter.items():
        for mentioned_area, cnt in counter.most_common():
            area_mentions.append(
                {
                    "dimension": dim,
                    "mentioned_area": mentioned_area,
                    "count": cnt,
                }
            )

    return {
        "campaign": campaign_dict,
        "total_responses": len(responses),
        "global_score_pct": global_score_pct,
        "alert_threshold": alert_threshold,
        "indicator_averages": indicator_averages,
        "indicator_alerts": indicator_alerts,
        "area_indicator_heatmap": area_indicator_heatmap,
        "question_averages": question_averages,
        "area_mentions": area_mentions,
        "satisfaction_distribution": dict(satisfaction_counter),
        "open_answers": open_answers_list,
        "critical_indicators_by_area": critical_indicators_by_area,
        "available_filters": {
            "areas": sorted(set(a for a in available_areas if a)),
            "positions": sorted(set(p for p in available_positions if p)),
        },
        "comparison": None,
    }
