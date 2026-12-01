from datetime import date
from typing import Any, Optional


def closing_has_occurred(campaign: Any, today: Optional[date] = None) -> bool:
    """Returns True if fecha_fin is strictly before today (inclusive end date)."""
    if campaign.fecha_fin is None:
        return False
    ref = today or date.today()
    return ref > campaign.fecha_fin


def is_campaign_open(
    campaign: Any,
    target: Optional[Any] = None,
    today: Optional[date] = None,
) -> bool:
    """Inclusive validity check for campaign (and optional target)."""
    if not campaign or not campaign.is_active:
        return False
    if target is not None and not target.is_active:
        return False
    if closing_has_occurred(campaign, today=today):
        return False
    return True
