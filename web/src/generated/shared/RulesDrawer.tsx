// GENERATED from "specs/004-tvastra-shared/design/canvas/RulesDrawer.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "RulesDrawer"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Icon
import './RulesDrawer.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "scope": "shell",
  "size": "desk"
}

export const PREVIEW = {"width":1000,"height":56}

class RulesDrawer extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)"}}>
            {"\n  "}
            <details className={"tv-rules"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
              {"\n    "}
              <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                  {"Rules"}
                </span>
                {"\n      "}
                {R(v," wide ") ? (<>
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-faint)"}}>
                    {T(v," subtitle ")}
                  </span>
                </>) : null}
                {"\n      "}
                <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                  </span>
                </span>
                {"\n    "}
              </summary>
              {"\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","paddingTop":"var(--sp-3)"}}>
                {"\n      "}
                {R(v," phone ") ? (<>
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-faint)"}}>
                    {T(v," subtitle ")}
                  </span>
                </>) : null}
                {"\n      "}
                <div style={S(Rs(v,["display: grid; grid-template-columns: "," cols ","; gap: var(--sp-4) var(--sp-6)"]))}>
                  {"\n        "}
                  {Arr(R(v," items ")).map((__it, __i) => { const v10 = { ...v, "r": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {T(v10," r.k ")}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {T(v10," r.v ")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </React.Fragment>
                  ) })}
                  {"\n      "}
                </div>
                {"\n    "}
              </div>
              {"\n  "}
            </details>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const phone = this.props.size === "phone";
const sc = this.props.scope || "shell";
const R = (k, v) => ({ k, v });
const base = [
  R("Calendar days (IST)", "Every limit counts calendar days in IST. No holiday list exists."),
  R("Store plan (43 days)", "10d design + 5d buy + 16d build + 7d snag + 5d buffer. Design revisions take up to 3d from buffer."),
  R("30-day max clock", "Starts at later of PM pack review done and landlord handover. Ends at Retail takeover."),
  R("Out of office & escalation", "Away owner routes to reporting manager. If manager is away or unset, task waits there.")
];
const extra = {
  shell: [
    R("Thresholds (md_61)", "PO pool low: 20 left. Vendor miss: 3 dates. PM load high: 6 sites. At risk: 2 d before limit."),
    R("PM measures & health", "PM measures notice shows inline on My Tasks with reference in Profile (no ack task). Percentiles only; health is counts only."),
    R("Store PO visibility", "Compliance and other non-commercial readers see PO number, date and status only on Store (no budget or payment lines)."),
    R("Access & Monday pack", "Staff or reporting manager asks on Programme packs to join or leave pack readers (1 d Tool admin task; staff login only). Tool auto-sends.")
  ],
  ch1: [
    R("Chapter 1 limits", "TDD Part B: 3 d (visit). TDD Part C: 1 d each. PM confirm handover: 1 d usual, 2 d max."),
    R("No-limit reminders", "Handover conditions and agreement signed have no day limit; reminder every 3 calendar days."),
    R("Landlord handover", "Claimed date T holds on PM camera-first confirm. Refusal returns to Hunting (2 d), then escalates to Retail Head."),
    R("Blocker & outside terms", "Hard blocker lifts only on head acceptance. Retail Head alone decides outside understandings.")
  ],
  ch2: [
    R("Design limits", "First version (SDR+3D+GFC+BOQ): 10 d. Back-and-forth: max 3 d (out of 8 d buffer). PH direction: 1 d."),
    R("Design stage & ready", "Design dot ends when Retail Coordinator accepts. Design ready is PM pack review done (3 d visit)."),
    R("Other Chapter 2 limits", "Vendors proposed/allocated: 1 d. Vendor PI: 2 d. Pack release: 1 d. Occupied-store access: 1 d."),
    R("BOQ, SDR & Store ID", "Whole SDR allows file upload (PM too). Wrong-store BOQ refused. Tool makes Store ID (1 confirm).")
  ],
  ch3: [
    R("Chapter 3 limits", "Non-RC pricing by Procurement: 2 d before capex. Capex approval: 1 d. Procurement uploads item-wise POs within 3 d."),
    R("Rates & PO panel", "Procurement rates go live on start date. Expired RC stays usable. PO panel is view-only."),
    R("PO number pool", "Loaded on List: Purchase order numbers. Low-count threshold (20 left) sits in Thresholds on watched numbers (md_61)."),
    R("PO cancels & visibility", "Cancel PO and mark advance adjusted sit on Procurement tracker.")
  ],
  ch4: [
    R("Construction limits", "16 build days (Day 1 to Day 16), Retail takeover from Day 16. Daily report before 22:00; PM confirms by 12:00."),
    R("Quality & camera first", "Camera first strictly on all 5 quality stages: no result saves before its stamped photo."),
    R("Delay reasons", "Vendor has no day limit to submit a delay reason; miss counts against vendor until submitted and approved. PM decides in 2 calendar days."),
    R("Reasons list & award", "10 fixed delay reasons (weather decided by PM in R1). On-time vendor award: 16 calendar days build.")
  ],
  ch5: [
    R("Chapter 5 limits", "Admin takeover: 2 d (visit). Retail takeover: 2 d (visit). Walkthrough: 2 d. Snags: 7 d. Go-live: 1 d."),
    R("Camera first strictly", "Admin takeover, Retail takeover, and walkthrough require stamped photos before saving any result."),
    R("Batch non-critical snags", "Non-critical snags can be batch-selected and verified or closed in one tap once photos show; critical snags stay one by one."),
    R("Licences (Section K)", "Central FM records Applied, Received, Refused, or Resolved (doc required). Refusal freezes go-live."),
    R("Unfit recovery", "Project Head and VP of Projects own Unfit recovery. No day limit on Section K (3 d reminder).")
  ],
  ch6: [
    R("Chapter 6 limits", "Final bill: 15 d. Bill ratified: 7 d. Handover doc submitted: 7 d. City FM signs: 3 d."),
    R("Verify item quantities", "PM verification of item quantities (X2) on Verify sits inside the vendor's 15-calendar-day final-bill limit (no separate PM day limit)."),
    R("3-day FM sign-off", "City FM signs or returns handover in 3 calendar days; custody never auto-transfers."),
    R("Design PO & NDC", "Design PO fixed fee set with design pack, accepted by Retail Coordinator. NDC: 3 d reminder.")
  ],
  ch7: [
    R("Chapter 7 schedules", "FM visit: every 30 d (strict camera first). Deep clean & paint: 180 d. Pest: 180 d compulsory, 90 d opt."),
    R("No-limit reminders", "Asset modification approval and closed live-store asset move/write-off: reminder every 3 days."),
    R("Custody & closure", "Central FM owns store documents and custody. Retail Head closes a live store with a reason.")
  ],
  master: [
    R("21 file-loaded lists", "Each of the 21 file-loaded lists has its own screen opened from Master home; Settings sections hold limits and rules."),
    R("Required row fields", "Every row field is required unless ruled optional (only Rate list end date). Blank required fields refuse the file naming row and column."),
    R("Versioned settings", "Every save creates a dated version. Running stores keep start limits. Corrected version lists stores."),
    R("Capex & thresholds", "Capex change alerts CEO at once. PO low threshold (20 left) sits in Thresholds on watched numbers (md_61), with 3 misses, 6 sites and 2 d."),
    R("Rate list & checklists", "Rate list batch confirms in one Save tap without row-by-row ticks. Takeover checklists hold 17 required columns. Each keeper edits own lists.")
  ],
  reports: [
    R("Percentiles & counts", "Every cross-store time/count uses median and 90th pct + count (no averages). Health: counts only."),
    R("Leadership access", "Programme progress is the single home. Desk-only leadership reports open for VPs, CFO, CEO, heads."),
    R("Payments, Budget & FM", "Held advance shows read-only on Payments. Pre-agreement exposure stays R2 on Budget view (not R1 Payments). FM view stays a read-only report.")
  ]
};
const labels = {
  shell: "Day limits (md_73) & house rules",
  ch1: "Chapter 1 limits (md_73) & house rules",
  ch2: "Chapter 2 limits (md_73) & house rules",
  ch3: "Chapter 3 limits (md_73) & house rules",
  ch4: "Chapter 4 limits (md_73) & house rules",
  ch5: "Chapter 5 limits (md_73) & house rules",
  ch6: "Chapter 6 limits (md_73) & house rules",
  ch7: "Chapter 7 limits (md_73) & house rules",
  master: "Master data rules & day limits (md_73)",
  reports: "Reporting rules & day limits (md_73)"
};
const items = (extra[sc] || extra.shell).concat(base);
return {
  theme: this.props.theme || "dark",
  wide: !phone,
  phone: phone,
  sixteen: 16,
  cols: phone ? "1fr" : "repeat(2, minmax(0, 1fr))",
  subtitle: labels[sc] || labels.shell,
  items: items
};
}
}

export default RulesDrawer
