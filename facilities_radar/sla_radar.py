"""Post-Launch Facilities Ticketing & SOS SLA Breach Radar (generalized from facilities control room)."""
from __future__ import annotations

from dataclasses import dataclass

PRIORITY_SLA_HOURS = {"P0_SOS": 4, "P1_HIGH": 24, "P2_NORMAL": 72}


@dataclass(frozen=True)
class FacilityTicket:
    ticket_id: str
    site_code: str
    category: str
    priority: str
    age_hours: float
    resolved: bool = False


def evaluate_site_health(tickets: list[FacilityTicket]) -> dict:
    open_tix = [t for t in tickets if not t.resolved]
    breached = [t.ticket_id for t in open_tix if t.age_hours > PRIORITY_SLA_HOURS.get(t.priority, 72)]
    sos_open = [t.ticket_id for t in open_tix if t.priority == "P0_SOS"]
    return {
        "open_count": len(open_tix),
        "breached_ticket_ids": breached,
        "sos_active_ids": sos_open,
        "site_status_code": 2090 if sos_open else (2050 if breached else 2000),
    }
