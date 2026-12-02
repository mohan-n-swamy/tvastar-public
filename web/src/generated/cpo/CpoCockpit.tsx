// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoCockpit.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoCockpit"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, Select, Switch, Tabs, Tag
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoCockpit.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1769}

class CpoCockpit extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1769px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <div style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
              {"\n    "}
              <a href={"#views"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"FM Views"}
                </span>
                {"\n    "}
              </a>
              {"\n    "}
              <a href={"#analytics"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"gauge"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"SLA & cost"}
                </span>
                {"\n    "}
              </a>
              {"\n  "}
            </div>
            {"\n\n  "}
            <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Facility triage cockpit"}
              </h1>
              {"\n    "}
              <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                <span style={{"fontWeight":"700"}}>
                  {T(v," answerLead ")}
                </span>
                {" "}
                {T(v," answerRest ")}
              </p>
              {"\n  "}
            </div>
            {"\n\n  "}
            {R(v," showAlert ") ? (<>
              {"\n    "}
              <div style={{"padding":"var(--sp-4) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Alert tone={"danger"} title={"Batch action not saved"}>
                    {"Your 3 selected tickets and executor choice are kept on this phone."}
                  </__DS.Alert>
                </span>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                    {"Try again"}
                  </__DS.Button>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showOffline ") ? (<>
              {"\n    "}
              <div style={{"margin":"var(--sp-4) var(--sp-5) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                  </span>
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {"Offline."}
                  </span>
                  {" Selections stay in IndexedDB queue; batch closure needs a connection."}
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showMain ") ? (<>
              {"\n  "}
              <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input icon={"search"} placeholder={"Search ticket, store, or BOQ item"} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Switch label={"Restoration clock view"} checked={R(v," no ")} />
                  </span>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"filter"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Filters · All zones · All kinds · E1..E5"}
                      </span>
                      {"\n          "}
                      <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-2) 0 var(--sp-3)","display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Zone"} options={R(v," zoneOpts ")} defaultValue={"All zones"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"All cities"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Site kind"} options={R(v," kindOpts ")} defaultValue={"All kinds"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Trade"} options={R(v," tradeOpts ")} defaultValue={"All trades"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Band"} options={R(v," bandOpts ")} defaultValue={"All bands"} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Headline status tiles"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Triage queues (18 open)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Triage tiles"} title={"Live SLA and honesty queues"} text={"Tap any tile to filter the queue. Pending AI, Underivable site, and Quarantined stay visible so zero tickets vanish silently."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-2) var(--sp-4)"}}>
                    {"\n        "}
                    {Arr(R(v," tiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <a href={"#queue"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," t.label ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["display: inline-flex; align-items: center; gap: var(--sp-2); color: "," t.ink ",""]))}>
                            {"\n              "}
                            {R(v11," t.hasIcon ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," t.icon ")} size={R(v11," sixteen ")} />
                              </span>
                            </>) : null}
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700"}}>
                              {T(v11," t.count ")}
                            </span>
                            {"\n            "}
                          </span>
                          {"\n          "}
                        </a>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Tag icon={"triangle-alert"}>
                        {"Over BOQ ceiling: 2"}
                      </__DS.Tag>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Tag icon={"shield-check"}>
                        {"Contractor DLP active: 3"}
                      </__DS.Tag>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Tag icon={"receipt-indian-rupee"}>
                        {"Closed cost unknown: 9"}
                      </__DS.Tag>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Batch actions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                          {"Accept and close 3 selected"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Atomic batch close"} title={"Atomic batch up to 50"} text={"Accepts up to 50 floor-confirmed repairs in one transaction once stamped proof and Store manager confirmation exist."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) auto","gap":"var(--sp-2)","alignItems":"end"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Executor for selected"} options={R(v," execOpts ")} defaultValue={"CoolAir Systems"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"user-plus"} disabled={R(v," offlineOn ")}>
                        {"Assign executor"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                    <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Cost known: 38 of 47 closed"}
                    </span>
                    {" · Vendor assigned: 16 of 18 open"}
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section id={"queue"} aria-label={"Urgency queue"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Tabs tabs={R(v," viewTabs ")} active={"urgency"} />
                  </span>
                  {"\n      "}
                  <div role={"table"} aria-label={"Urgency queue rows"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," rows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n            "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                            {"\n              "}
                            <span style={{"flexShrink":"0","paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Checkbox defaultChecked={R(v11," r.picked ")} aria-label={R(v11," r.aria ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <a href={"#dossier"} style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textDecoration":"none","borderBottom":"0"}}>
                                <span>
                                  {T(v11," r.ticket ")}
                                  {" · "}
                                  {T(v11," r.facility ")}
                                </span>
                              </a>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v11," r.zoneIssue ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v11," r.band ")}
                                {" · "}
                                {T(v11," r.dlp ")}
                                {" · "}
                                {T(v11," r.exec ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v11,["flex-shrink: 0; font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.clockInk ","; white-space: nowrap"]))}>
                              {T(v11," r.clock ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <RulesDrawer scope={"ch7"} size={"phone"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n\n  "}
              </main>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showEmpty ") ? (<>
              {"\n    "}
              <div style={{"flexGrow":"1","padding":"var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"wrench"} title={"No issues match active filters"}>
                    {"Clear filters or switch to All issues ledger to inspect closed issues.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"filter"}>
                        {"Reset cockpit filters"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <RulesDrawer scope={"ch7"} size={"phone"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"more"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const T = (n) => "\u0023" + n;
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty",
  showEmpty: st === "empty",
  showAlert: st === "failed",
  showOffline: st === "offline",
  offlineOn: st === "offline",
  yes: true,
  no: false,
  sixteen: 16,
  answerLead: st === "empty" ? "No matching issues." : "4 breached, 3 at risk.",
  answerRest: st === "empty" ? "All active SLA bands clear." : "3 confirmed fixes ready to close.",
  zoneOpts: ["All zones", "South", "West", "North"],
  cityOpts: ["All cities", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad"],
  kindOpts: ["All kinds", "ServiceHub", "Lab", "Office", "Hub"],
  tradeOpts: ["All trades", "HVAC", "Electrical", "Plumbing", "IT", "Civil", "Signage"],
  bandOpts: ["All bands", "E1 (8 h)", "E2 (24 h)", "E3 (72 h)", "E4 (7 d)", "E5 (14 d)"],
  execOpts: ["CoolAir Systems", "City FM", "PowerGrid AMC", "BuildRight Civil"],
  viewTabs: [
    { id: "urgency", label: "Urgency board (18)" },
    { id: "ledger", label: "All issues ledger (206)" }
  ],
  tiles: [
    { label: "Breached", count: "4", ink: "var(--text-danger)", hasIcon: true, icon: "alarm-clock" },
    { label: "At risk <=25%", count: "3", ink: "var(--text-accent)", hasIcon: true, icon: "triangle-alert" },
    { label: "Sev 1 to 2 open", count: "6", ink: "var(--text-heading)", hasIcon: false, icon: "info" },
    { label: "Awaiting closure", count: "5", ink: "var(--text-success)", hasIcon: false, icon: "info" },
    { label: "Pending AI", count: "2", ink: "var(--text-heading)", hasIcon: false, icon: "info" },
    { label: "Underivable site", count: "1", ink: "var(--text-accent)", hasIcon: false, icon: "info" },
    { label: "Quarantined", count: "1", ink: "var(--text-danger)", hasIcon: false, icon: "info" }
  ],
  rows: [
    {
      picked: false,
      aria: "Select ticket 003409",
      ticket: T("003409"),
      facility: "Midtown 3 (ServiceHub)",
      zoneIssue: "Reception · ISP Router · Fiber cut · IT",
      band: "Sev 1 · E1 8 h",
      dlp: "ISP SLA active",
      exec: "City FM",
      clock: "19 h late",
      clockInk: "var(--text-danger)"
    },
    {
      picked: false,
      aria: "Select ticket 003421",
      ticket: T("003421"),
      facility: "Central Lab (Lab)",
      zoneIssue: "Cold chain bay · Sample Fridge · Alarm · HVAC",
      band: "Sev 1 · E1 8 h",
      dlp: "AMC: ColdChain",
      exec: "ColdChain tech",
      clock: "1 h 45 m left",
      clockInk: "var(--text-accent)"
    },
    {
      picked: true,
      aria: "Select ticket 003418",
      ticket: T("003418"),
      facility: "Midtown 3 (ServiceHub)",
      zoneIssue: "Collection Room 1 · Split AC · Leak · HVAC",
      band: "Sev 2 · E2 24 h",
      dlp: "DLP held: CoolAir",
      exec: "CoolAir Systems",
      clock: "Ready to close",
      clockInk: "var(--text-success)"
    },
    {
      picked: true,
      aria: "Select ticket 003412",
      ticket: T("003412"),
      facility: "Oakridge 5 (ServiceHub)",
      zoneIssue: "Entry ramp · Glass Door · Closer leak · Civil",
      band: "Sev 3 · E3 72 h",
      dlp: "DLP held: BuildRight",
      exec: "BuildRight Civil",
      clock: "Ready to close",
      clockInk: "var(--text-success)"
    },
    {
      picked: true,
      aria: "Select ticket 003406",
      ticket: T("003406"),
      facility: "Peenya Hub (Hub)",
      zoneIssue: "Electrical DB · Online UPS · Cell fault · Electrical",
      band: "Sev 2 · E2 24 h",
      dlp: "Warranty: Nov 2027",
      exec: "PowerGrid AMC",
      clock: "Ready to close",
      clockInk: "var(--text-success)"
    }
  ]
};
}
}

export default CpoCockpit
