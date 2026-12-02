// GENERATED from "specs/004-tvastra-shared/design/canvas/DeliveryHistory.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "DeliveryHistory"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageLine from '../shared/StageLine'
import './DeliveryHistory.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1451}

class DeliveryHistory extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1451px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"#more"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","alignSelf":"flex-start","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"More"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Delivery history"}
                </h1>
                {"\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No deliveries yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"3 open on you"}
                    </span>
                    {" (1 late) · "}
                    <span style={{"fontWeight":"700"}}>
                      {"1 failed"}
                    </span>
                    {"."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not loaded"}>
                      {"History did not refresh. Saved rows stay below."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"refresh-cw"} block={R(v," yes ")}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Saved 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"history"} title={"No deliveries yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Reminders and escalations appear here. Actionable work is always in My Tasks."}
                    </p>
                    {"\n        "}
                    <a href={"Main.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"} block={R(v," yes ")}>
                          {"Open My Tasks"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n\n    "}
                <section aria-label={"Start here"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Start here"}
                  </h2>
                  {"\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Review TDD Part B"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                      {Tc(v,"Southgate 2 · 2 d late (escalated 09:00 IST)")}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"site"} whole={"r"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Meter value={R(v," three ")} max={R(v," three ")} tone={"danger"} label={"5 of 3 days used"} />
                  </span>
                  {"\n      "}
                  <a href={"#open"} style={{"textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Open Part B"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Outcomes"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Outcomes (8)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Delivery outcomes"} title={"Failed deliveries"} text={"A failed delivery never removes actionable work from My Tasks. Tool admin repairs failed deliveries within 1 day."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"group"} aria-label={"Deliveries by outcome"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <a href={R(v11," c.href ")} style={S(Rs(v11,["min-height: 44px; padding: var(--sp-3) var(--sp-2) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); text-decoration: none; border-bottom: 0; border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," c.label ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," c.icon ")} size={R(v11," sixteen ")} />
                            </span>
                            <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700"}}>
                              {T(v11," c.n ")}
                            </span>
                          </span>
                          {"\n          "}
                        </a>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-3)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <span style={{"color":"var(--text-success)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"circle-check"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n      "}
                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                    {"Role-change request approved"}
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Request decision"} title={"Told once"} text={"Access decisions tell the requester once here and on Slack with no task created."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Deliveries"} style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Actionable deliveries (4)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Delivery channels"} title={"Channels and read state"} text={"Internal staff get Slack and My Tasks; external users get push and email backup. No WhatsApp. Opening a row records read automatically."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Actionable deliveries list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," rows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a id={R(v11," r.id ")} href={"#open"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                          {"\n            "}
                          <span style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," r.gate ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," r.sInk ","; white-space: nowrap"]))}>
                              {T(v11," r.status ")}
                            </span>
                            {"\n            "}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            {T(v11," r.store ")}
                            {" · "}
                            {T(v11," r.detail ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {T(v11," r.when ")}
                          </span>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={R(v11," r.at ")} whole={R(v11," r.whole ")} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                          </span>
                          {"\n          "}
                        </a>
                        </span></span>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Read only and restricted (4)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Read only deliveries"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," readOnlyRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.gate ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," r.status ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.detail ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," r.when ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <a href={"Main.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"48px","display":"flex","alignItems":"center","justifyContent":"space-between","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                    {"\n        "}
                    <span>
                      {"Open My Tasks"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                    </span>
                    {"\n      "}
                  </a>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"Rules"}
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
                    <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      {Arr(R(v," rules ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," r.k ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," r.v ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </div>
                {"\n\n    "}
              </>) : null}
              {"\n  "}
            </main>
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
const bad = "var(--text-danger)", good = "var(--text-success)", head = "var(--text-heading)", muted = "var(--text-muted)";
const none = "0", line = "1px solid var(--border-subtle)";
const state = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16, three: 3,
  counts: [
    { n: "1", icon: "triangle-alert", label: "Failed", ink: bad, href: "#r-failed", rule: none, pad: "0" },
    { n: "1", icon: "wrench", label: "Repaired", ink: head, href: "#r-repaired", rule: line, pad: "var(--sp-3)" },
    { n: "6", icon: "check", label: "Delivered", ink: good, href: "#r-partb", rule: line, pad: "var(--sp-3)" }
  ],
  rows: [
    { id: "r-failed", at: "build", whole: "r", gate: "Confirm daily updates", store: "Midtown 3", status: "Failed", sInk: bad, detail: "Slack failed · Repair by Tool admin (due Wed 25 Nov)", when: "Tue 24 Nov, 09:15 IST · Still in My Tasks" },
    { id: "r-partb", at: "site", whole: "r", gate: "Review TDD Part B", store: "Southgate 2", status: "Delivered", sInk: good, detail: "2 d late · Escalation via Slack and My Tasks", when: "Tue 24 Nov, 09:00 IST" },
    { id: "r-repaired", at: "build", whole: "g", gate: "Sign quality stage 2", store: "Oakridge 5", status: "Repaired", sInk: muted, detail: "Due today 18:00 · Repaired by Tool admin Mon 23 Nov", when: "Mon 23 Nov, 17:42 IST" },
    { id: "r-ho", at: "site", whole: "a", gate: "Confirm landlord handover", store: "Westside 4", status: "Delivered", sInk: good, detail: "Due today 18:00 (1 to 2 d from Mon 23 Nov)", when: "Mon 23 Nov, 11:05 IST" }
  ],
  readOnlyRows: [
    { gate: "Project Head design direction", status: "Delivered", detail: "Westside 4 · 1-day limit after 2nd return", when: "Mon 23 Nov, 15:20 IST" },
    { gate: "Capex approval", status: "Delivered", detail: "Westside 4 · Held by VP of Projects (due today 18:00)", when: "Mon 23 Nov, 10:00 IST" },
    { gate: "Handover checklist started", status: "Delivered", detail: "Greenwood 6 · 2 of 9 inputs open · Central FM 7 d", when: "Fri 20 Nov, 16:20 IST" },
    { gate: "Restricted record", status: "No access", detail: "Access unavailable; details hidden.", when: "Thu 19 Nov, 14:10 IST" }
  ],
  rules: [
    RL("Out of office", "Away owner tasks route to their reporting manager. If away or unset, late tasks wait there."),
    RL("No manual clear", "No Mark read, Clear or follow-up controls exist here. Current access rules filter completed and restricted rows."),
    RL("Calendar days and POs", "All limits count calendar days in IST. Procurement uploads item-wise POs within 3 d of capex approval.")
  ]
};
}
}

export default DeliveryHistory
