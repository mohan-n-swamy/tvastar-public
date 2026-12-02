// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4Points.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4Points"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageLine from '../shared/StageLine'
import './Ch4Points.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1144}

class Ch4Points extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1144px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <a href={"Ch4Schedule.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                  </span>
                  {"Schedule"}
                </a>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Vendor points"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," leadBold ")}
                  </span>
                  {" "}
                  {T(v," leadRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <div style={{"alignSelf":"stretch"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh points. Saved view stays below."}
                      </__DS.Alert>
                    </span>
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Showing saved points from 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"gauge"} title={"No point events yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Points appear after a vendor reports or an activity completes."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"arrow-right"}>
                        {"Open schedule"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                    {"Bengaluru · 16 to 24 Nov"}
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"sm"} icon={"filter"}>
                      {"Filter points"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                <section aria-label={"Awaiting confirmation"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Awaiting confirmation"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Pending award"} title={"Counts only after PM confirm"} text={"Activity awards await PM confirmation and use accepted receipt time. Invalidated Done reconciles the provisional hold; Blocked and streak rules stay unset."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {Tc(v,"Floor screed · Midtown 3")}
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      {"Main contractor · "}
                      <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                        {"+5"}
                      </span>
                      {" on confirm · 4 photos"}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"build"} whole={"g"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n        "}
                  <a href={"Ch4Schedule.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Open activity event"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <section aria-label={"Total by vendor"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Total by vendor"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Point values"} title={"How points work"} text={"+5 on-time update, +5 on-time activity, +10 first-time stage, +50 Day 16 handover (+10/d early), -5 missed update, -3/d late, -20 on 3 misses. Points never make payments."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Vendor totals table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 64px 16px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"\n            "}
                      <span role={"cell"} />
                      <span role={"cell"}>
                        {"Vendor"}
                      </span>
                      <span role={"cell"} style={{"textAlign":"right"}}>
                        {"Pts"}
                      </span>
                      <span role={"cell"} />
                      {"\n          "}
                    </div>
                    {"\n          "}
                    {Arr(R(v," totals ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={R(v11," t.href ")} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 64px 16px","gap":"var(--sp-3)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["color: "," t.iconInk ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," t.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," t.vendor ")}
                            </span>
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," t.site ")}
                            </span>
                          </span>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-5); font-weight: 700; color: "," t.ink ","; text-align: right"]))}>
                            {T(v11," t.total ")}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                        </a>
                        </span></span>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      <span role="cell">{"3 vendors shown · Mon 16 to Tue 24 Nov · 1 pending confirmation"}</span>
                    </div>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                  {"\n        "}
                  <a href={"ViewVendorAgency.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                    {"Vendor view"}
                  </a>
                  {"\n        "}
                  <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                    {"\n          "}
                    <a href={"MasterMoney.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                      {"Points Settings"}
                    </a>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Points Settings"} title={"Edited in Settings"} text={"Project Head edits vendor point values prospectively in Settings without rewriting earlier history. Incentives stay outside the tool."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n        "}
                  <details id={"events"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {Tc(v,"Point events: Midtown 3 (6)")}
                      </span>
                      {"\n            "}
                      <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                    </summary>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                      {"\n            "}
                      {Arr(R(v," events ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," e.when ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","color":"var(--text-heading)"}}>
                              <span style={S(Rs(v12,["font-weight: 700; color: "," e.valueInk ",""]))}>
                                {T(v12," e.value ")}
                              </span>
                              {" "}
                              {T(v12," e.what ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," e.why ")}
                              {" · "}
                              {T(v12," e.proof ")}
                            </span>
                            {"\n                "}
                            <a href={R(v12," e.href ")} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {T(v12," e.link ")}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                              </span>
                            </a>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n            "}
                      <span style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Total: 7 pts (+5 awaits confirmation)."}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"download"} block={R(v," yes ")}>
                          {"Export view"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n\n        "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"Rules"}
                      </span>
                      {"\n            "}
                      <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                    </summary>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                      {"\n            "}
                      {Arr(R(v," rules ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," r.k ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," r.v ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n      "}
                </div>
                {"\n\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"today"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const bad = "var(--text-danger)", ok = "var(--text-success)", head = "var(--text-heading)", faint = "var(--text-faint)";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  leadBold: st === "empty" ? "No point events yet." : "1 award waits.",
  leadRest: st === "empty" ? "Open schedule to start." : "Confirm Floor screed (+5).",
  totals: [
    { vendor: "CCTV vendor", site: "Parkside 2 · 1 late activity point open (behind)", total: "-3", ink: bad, icon: "alarm-clock", iconInk: bad, href: "Ch4Points.dc.html?vendor=cctv" },
    { vendor: "Main contractor", site: "Midtown 3 · 6 logged events · +5 award waits", total: "7", ink: head, icon: "gauge", iconInk: faint, href: "#events" },
    { vendor: "AC vendor", site: "Westside 4 · 16 to 24 Nov · all updates on time", total: "15", ink: ok, icon: "gauge", iconInk: ok, href: "Ch4Points.dc.html?vendor=ac" }
  ],
  events: [
    { when: "Tue 17 Nov, 16:00 IST", value: "No +10", valueInk: head, what: "Ceiling grid after Not OK", why: "Prior Not OK removes first-time +10", proof: "Sign-off record", link: "Open stage event", href: "Ch4Quality.dc.html" },
    { when: "Wed 18 Nov, 17:30 IST", value: "+10", valueInk: ok, what: "Stage signed first time", why: "Electrical rough-in, no prior Not OK", proof: "Sign-off record", link: "Open stage event", href: "Ch4Quality.dc.html" },
    { when: "Thu 19 Nov, 12:00 IST", value: "-5", valueInk: bad, what: "Missed daily update", why: "Wed 18 Nov missed cutoff", proof: "Report log", link: "Open activity event", href: "Ch4Schedule.dc.html" },
    { when: "Sat 21 Nov, 11:40 IST", value: "+5", valueInk: ok, what: "Daily update on time", why: "Fri 20 Nov before cutoff", proof: "6 stamped photos", link: "Open activity event", href: "Ch4Schedule.dc.html" },
    { when: "Mon 23 Nov, 09:00 IST", value: "-3", valueInk: bad, what: "Wall tiling 1 d late", why: "Due Sun 22 Nov, accepted Mon", proof: "Accepted receipt", link: "Open activity event", href: "Ch4Schedule.dc.html" },
    { when: "Tue 24 Nov, 09:15 IST", value: "Linked", valueInk: head, what: "Delay approval linked", why: "Linked to Mon 23 Nov point", proof: "Delay approval", link: "Open activity event", href: "Ch4Schedule.dc.html" }
  ],
  rules: [
    RL("First-time stage (+10)", "+10 applies once per stage only with zero prior Not OK; fixes never restore it."),
    RL("Handover award (+50)", "+50 earns on PM Day 16 sign-off (4.L) within the 16-day schedule; snag days are judged apart. Weather protection stays parked."),
    RL("Access, exports and calendar", "Vendors see only their own points on assigned sites; filters and exports follow role access. All dates count calendar days in IST.")
  ]
};
}
}

export default Ch4Points
