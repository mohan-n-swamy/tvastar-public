import yaml
from pathlib import Path
import sys

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO))
from facilities_radar.sla_radar import FacilityTicket, evaluate_site_health


def test_stage_gates_yaml_schema():
    data = yaml.safe_load((REPO / "stage-gates" / "site_buildout_gates.yaml").read_text())
    codes = [s["code"] for s in data["stages"]]
    assert codes == [1010, 1020, 1030, 1040]


def test_facilities_sos_and_breach_detection():
    res = evaluate_site_health([
        FacilityTicket("T-1", "SITE-BLR-01", "HVAC", "P0_SOS", age_hours=5.5),
        FacilityTicket("T-2", "SITE-BLR-01", "Signage", "P2_NORMAL", age_hours=12.0),
    ])
    assert res["site_status_code"] == 2090
    assert res["breached_ticket_ids"] == ["T-1"]
