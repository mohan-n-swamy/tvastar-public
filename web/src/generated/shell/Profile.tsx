// GENERATED from "specs/004-tvastra-shared/design/canvas/Profile.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Profile"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, Switch
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Profile.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1296}

class Profile extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1296px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Profile"}
              </h1>
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  {"Profile not loaded yet."}
                </p>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"user"} title={"No profile data on this phone"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Load your profile to manage out-of-office dates or sign out."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"refresh-cw"} block={R(v," yes ")}>
                        {"Load profile"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"Absence change not saved. Your dates stay below."}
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
                    {" Saved 10:40 IST · 2 drafts queued. Saving needs signal."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n\n    "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," statusLead ")}
                  </span>
                  {" "}
                  {T(v," statusRest ")}
                </p>
                {"\n\n    "}
                <section aria-label={"Out of office"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Out of office"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Out of office"} title={"Manual dates, auto return"} text={"No calendar link. Unfinished tasks route to your reporting manager and return automatically after your return date, keeping deadlines and attribution."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Switch label={"Out of office"} checked={R(v," isOut ")} onChange={R(v," toggleOut ")} disabled={R(v," isOffline ")} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Away from"} icon={"calendar"} defaultValue={"Tue 24 Nov 2026"} disabled={R(v," isOffline ")} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Return date (optional)"} icon={"calendar"} defaultValue={"Thu 26 Nov 2026"} disabled={R(v," isOffline ")} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                      {"Save absence"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      <span>
                        {"Manager"}
                      </span>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Reporting manager"} title={"Automatic routing"} text={"Pending tasks route here when you are out; no deputy picker. If away or unset, late tasks wait there. Ask Tool admin to change your manager."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"VP of Projects"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                {R(v," isOut ") ? (<>
                  {"\n      "}
                  <section aria-label={"Routed tasks"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Routed tasks (2)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Routed tasks"} title={"Amount limits stay put"} text={"Approvals set by an amount limit never move while you are out; they wait for the named approver. Independent required decisions stay separate."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Routed tasks table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," routed ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Main.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.act ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.status ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," r.store ")}
                              {" · "}
                              {T(v12," r.due ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.did ")}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n    "}
                </>) : null}
                {"\n\n    "}
                <section aria-label={"Sign out"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Sign out"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Sign out"} title={"Local data cleared"} text={"Sign out clears local account data and Ask Tvastar chat. Discard or sync the 2 drafts on this phone first."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Unsynced drafts"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-accent)"}}>
                      <span role="cell">{"2 unsynced drafts on this phone"}</span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      <span role="cell">{Tc(v,"Midtown 3 · daily update note")}</span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      <span role="cell">{Tc(v,"Oakridge 5 · quality photo")}</span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                    {"Return to unsynced work"}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                    </span>
                  </a>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Checkbox label={"Discard 2 unsynced drafts"} checked={R(v," discardOk ")} onChange={R(v," toggleDiscard ")} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"log-out"} block={R(v," yes ")} disabled={R(v," signOutDisabled ")}>
                      {"Sign out"}
                    </__DS.Button>
                  </span>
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
                        {"Account and checklist"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","justifyContent":"space-between","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        <span style={{"color":"var(--text-muted)"}}>
                          {"Role and city"}
                        </span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"PM, Bengaluru"}
                        </span>
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","justifyContent":"space-between","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        <span style={{"color":"var(--text-muted)"}}>
                          {"Access"}
                        </span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"7 Bengaluru stores"}
                        </span>
                      </div>
                      {"\n          "}
                      <a href={"Store.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontWeight":"600"}}>
                        <span>
                          {"My store checklist (14 of 22)"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details id={"pm-measures"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"PM measures reference"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      {Arr(R(v," pmBullets ")).map((__it, __i) => { const v12 = { ...v, "b": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," b.lead ")}
                            </span>
                            {" "}
                            {T(v12," b.rest ")}
                          </span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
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
const state = this.props.state ?? "main";
const isOut = this.state.isOut !== undefined ? this.state.isOut : true;
const discardOk = this.state.discardOk ?? false;
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  isOut, discardOk, signOutDisabled: !discardOk,
  statusLead: isOut ? "Out until Thu 26 Nov." : "Available.",
  statusRest: isOut ? "2 tasks with VP of Projects." : "Set dates before stepping away.",
  toggleOut: () => this.setState({ isOut: !isOut }),
  toggleDiscard: () => this.setState({ discardOk: !discardOk }),
  yes: true, no: false, sixteen: 16,
  routed: [
    { act: "Confirm daily updates", store: "Midtown 3", did: "Picked up by VP of Projects (09:45)", due: "Today 12:00", status: "Picked up" },
    { act: "Sign quality stage 2", store: "Oakridge 5", did: "With VP of Projects (09:10)", due: "Today 18:00", status: "Waiting" }
  ],
  pmBullets: [
    { lead: "My Tasks notice:", rest: "Shown before collection; reference stays here with no ack task." },
    { lead: "Measured events:", rest: "PM-held gates, handovers, snags, bills and handover docs." },
    { lead: "Delay attribution:", rest: "Every delay sits with who held the gate when its limit passed." },
    { lead: "Kept apart:", rest: "Approved delays never count against the PM; risk-accepted stores stay noted." },
    { lead: "Before collection:", rest: "No scores collect until written HR and Legal review is on file." },
    { lead: "Scorecards and pay:", rest: "Read by Project Head, VP of Projects, CEO and CFO; points never decide pay." }
  ],
  rules: [
    RL("Read-only account", "Role, city and store access come from the user list and cannot be edited here. Switch off Out of office and save to return early."),
    RL("Calendar days and offline", "All dates and limits use calendar days in IST. Saving absence requires a connection.")
  ]
};
}
}

export default Profile
