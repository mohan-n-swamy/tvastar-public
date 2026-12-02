// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoMyIssues.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoMyIssues"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Select, Tag
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import RulesDrawer from '../shared/RulesDrawer'
import StageLine from '../shared/StageLine'
import './CpoMyIssues.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1851}

class CpoMyIssues extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1851px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <div style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
              {"\n    "}
              <a href={"#tasks"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"My Tasks"}
                </span>
                {"\n    "}
              </a>
              {"\n    "}
              <a href={"#raise"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"plus"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"Raise issue"}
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
                {"My facility issues"}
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
                  <__DS.Alert tone={"danger"} title={"Decision not saved"}>
                    {"Your confirmation or refusal note is kept on this phone."}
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
                  {" Actions wait in local IndexedDB queue until signal returns."}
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
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Select label={"Assigned site & kind"} options={R(v," siteOpts ")} defaultValue={"All assigned sites (ServiceHub, Lab, Office, Hub)"} />
                  </span>
                  {"\n      "}
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                    {"Signed-in floor queue · Commercial figures hidden for floor roles"}
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Awaiting your fix confirmation"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Awaiting your fix confirmation (1)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Fix confirmation"} title={"Two-step closure"} text={"Your confirmation verifies the fix works on the floor. Central FM performs final acceptance within 2 calendar days."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {T(v," confirmTicket ")}
                        {" · AC leaking"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Tag icon={"map-pin"}>
                          {"Collection Room 1 (3D pin)"}
                        </__DS.Tag>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3 (ServiceHub)")}
                      </span>
                      {" · Daikin 1.5T Split AC · Held by Store manager"}
                    </span>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-subtle)","borderBottom":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {Tc(v,"2 camera photos stamped · 14 m from Midtown 3")}
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {" Drain line flushed & tested · Mon 29 Nov, 18:15 IST · CoolAir tech"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                        {"Confirm fix works"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","paddingTop":"var(--sp-1)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Refusal reason (min 5 chars)"} placeholder={"Water still dripping near sample chair"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                          {"Refuse, still broken"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Missed promised visit"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Missed promised visit (1)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Missed promise"} title={"One-tap escalation"} text={"Once a promised visit time passes without on-site arrival, you can alert Central FM and the City FM manager in one tap."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {T(v," missedTicket ")}
                        {" · Internet down"}
                      </span>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"19 h overdue"}
                        </span>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3 (ServiceHub)")}
                      </span>
                      {" · Reception (3D pin) · Held by City FM"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Promised "}
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Tue 29 Nov, 14:00 IST"}
                      </span>
                      {" · Primary ISP fiber cut"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"chevrons-up"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                        {"Escalate missed promise"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Open and closed store issues"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Open & closed store issues (4)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Containment clocks"} title={"24/7 calendar-hour clocks"} text={"E1 (8 h) and E2 (24 h) run 24/7 raw hours from server receipt. Closed fixes that fail again reopen onto the original chain."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"table"} aria-label={"Store issues list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," openRows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n            "}
                          <a href={"#issue-view"} role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["flex-shrink: 0; padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," r.icon ")} size={R(v11," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," r.title ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v11," r.site ")}
                                {" · "}
                                {T(v11," r.zone ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v11," r.holder ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v11,["flex-shrink: 0; font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.ink ","; white-space: nowrap"]))}>
                              {T(v11," r.clock ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n            "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"live"} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n\n        "}
                    <div role={"row"} style={{"padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <span style={{"flexShrink":"0","paddingTop":"var(--sp-1)","color":"var(--text-success)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"circle-check"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                        <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {T(v," closedTicket ")}
                            {" · Handwash tap leak"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {Tc(v,"Oakridge 5 (ServiceHub) · Collection Room 2 (3D pin)")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {"Closed Sun 28 Nov · Accepted by Central FM"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span style={{"flexShrink":"0","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)","whiteSpace":"nowrap"}}>
                          {"Closed"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                      <div role={"cell"}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"sm"} icon={"undo-2"} disabled={R(v," offlineOn ")}>
                            {"Reopen failed fix"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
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
                  <__DS.EmptyState icon={"wrench"} title={"No facility issues on your sites"}>
                    {"Issues raised on your ServiceHub, Lab, Office, or Hub sites show live clocks.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"plus"}>
                        {"Raise facility issue"}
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
              <PhoneNav active={"tasks"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
  answerLead: st === "empty" ? "No open issues." : "1 fix awaits your check,",
  answerRest: st === "empty" ? "Your sites are clear." : "1 promised visit is 19 h overdue.",
  confirmTicket: T("003418"),
  missedTicket: T("003409"),
  closedTicket: T("003388"),
  siteOpts: [
    "All assigned sites (ServiceHub, Lab, Office, Hub)",
    "Midtown 3 (ServiceHub)",
    "Oakridge 5 (ServiceHub)",
    "Bengaluru Central Lab (Lab)",
    "Eastwood Office (Office)",
    "Peenya Hub (Hub)"
  ],
  openRows: [
    {
      icon: "clock",
      ink: "var(--text-accent)",
      title: T("003421") + " · Fridge temp alarm",
      site: "Central Lab (Lab)",
      zone: "Cold chain bay (3D pin)",
      holder: "Held by ColdChain tech · Visit 13:00 IST",
      clock: "E1 8 h · 3 h left"
    },
    {
      icon: "clock",
      ink: "var(--text-heading)",
      title: T("003415") + " · UPS battery fault",
      site: "Peenya Hub (Hub)",
      zone: "Electrical DB & IT rack (3D pin)",
      holder: "Held by City FM · Visit Wed 30 Nov, 16:00 IST",
      clock: "E2 24 h · 11 h left"
    },
    {
      icon: "hourglass",
      ink: "var(--text-muted)",
      title: T("003402") + " · Entry closer loose",
      site: "Eastwood Office (Office)",
      zone: "Facade & Entry (3D pin)",
      holder: "Contained · Held by Civil vendor (14 d cure)",
      clock: "E4 7 d · Met"
    }
  ]
};
}
}

export default CpoMyIssues
