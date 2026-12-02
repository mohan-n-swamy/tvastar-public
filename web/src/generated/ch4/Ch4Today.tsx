// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4Today.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4Today"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageLine from '../shared/StageLine'
import './Ch4Today.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1386}

class Ch4Today extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1386px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Today"}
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
                      <__DS.Alert tone={"danger"} title={"Recovery failed"}>
                        {"Automatic upload recovery failed. Drafts stay on this phone."}
                      </__DS.Alert>
                    </span>
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                      {"Retry failed recovery"}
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
                    {" 1 draft queued (10:12 IST). PM confirm needs a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"clipboard-check"} title={"No work left today"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Owned work appears here before 22:00 IST."}
                    </p>
                    {"\n        "}
                    <a href={"Ch4Dpr.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} icon={"file-text"}>
                          {"View activity records"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n      "}
                <section aria-label={"Daily report"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Meter value={R(v," four ")} max={R(v," seven ")} tone={"var(--border-strong)"} label={"4 of 7 reported · 1 draft (10:12 IST)"} />
                      </span>
                    </div>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Daily report"} title={"22:00 IST & blocked proof"} text={"Submit report needs stamped photo and location per activity; Resubmit corrections needs a fix or reply per point. Reporting vendor or PM holds any missing proof or unanswered point."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                      {"Submit report"}
                    </__DS.Button>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"reply"} block={R(v," yes ")} disabled={R(v," yes ")}>
                      {"Resubmit corrections"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <section aria-label={"Still to report"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Still to report (3)"}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Remaining activities table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    {Arr(R(v," todo ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"#open"} style={{"flexWrap":"wrap","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," r.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <span style={{"flex":"1 1 0","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," r.title ")}
                            </span>
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," r.sub ")}
                            </span>
                          </span>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," r.ink ","; white-space: nowrap"]))}>
                            {T(v11," r.state ")}
                          </span>
                          {"\n              "}
                          <div style={{"flexBasis":"100%","minWidth":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <StageLine size={"row"} at={"build"} whole={R(v11," r.whole ")} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                          </div>
                          {"\n            "}
                        </a>
                        </span></span>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div role={"table"} aria-label={"Other daily report acts"} style={{"display":"flex","flexDirection":"column","borderTop":"1px solid var(--border-default)"}}>
                    {"\n          "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"Ch4Delay.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                      </span>
                      {"\n            "}
                      <span style={{"flexGrow":"1"}}>
                        {"Add delay reason"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </a>
                    </span></span>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={S(Rs(v,["color: "," retryInk ","; display: inline-flex"]))}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"refresh-cw"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={S(Rs(v,["flex-grow: 1; font-weight: 600; color: "," retryLabelInk ",""]))}>
                        {"Retry failed recovery"}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={S(Rs(v,["font-weight: 600; color: "," retryInk ",""]))}>
                        {T(v," retryNote ")}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"Ch4Dpr.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"file-text"} size={R(v," sixteen ")} />
                      </span>
                      {"\n            "}
                      <span style={{"flexGrow":"1"}}>
                        {"View activity records"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </a>
                    </span></span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <section aria-label={"Confirm and start-ready"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Confirm & start-ready"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Confirm and start-ready"} title={"Next-day noon & readiness"} text={"PM confirms vendor updates by 12:00 IST next day. Start-ready checks site access, released drawings and prior trade; materials on site are not tracked."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Confirmations and readiness table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"Ch4ConfirmUpdates.dc.html"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 64px","gap":"var(--sp-3)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                      {"\n            "}
                      <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"hourglass"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n            "}
                      <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"3 vendor reports (Mon 23 Nov)"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Due Tue 24 Nov, 12:00 IST"}
                        </span>
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-link)","textAlign":"right"}}>
                        {"Review"}
                      </span>
                      {"\n          "}
                    </a>
                    </span></span>
                    {"\n          "}
                    {Arr(R(v," startReady ")).map((__it, __i) => { const v11 = { ...v, "sr": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 64px","gap":"var(--sp-3)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                          {"\n              "}
                          <span role={"cell"} style={S(Rs(v11,["color: "," sr.ink ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," sr.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," sr.vendor ")}
                            </span>
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," sr.detail ")}
                            </span>
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," sr.ink ","; text-align: right"]))}>
                            {T(v11," sr.state ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n        "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Your week & done (5)"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","justifyContent":"space-between"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {Tc(v,"Floor tiling (Midtown 3)")}
                        </span>
                        <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                          {"Done 09:05"}
                        </span>
                      </div>
                      {"\n            "}
                      {Arr(R(v," week ")).map((__it, __i) => { const v12 = { ...v, "w": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <a href={R(v12," w.href ")} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," w.day ")}
                              {":"}
                            </span>
                            {" "}
                            {T(v12," w.what ")}
                          </a>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", muted = "var(--text-muted)";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  retryInk: st === "failed" ? R : "var(--text-faint)",
  retryLabelInk: st === "failed" ? "var(--text-heading)" : muted,
  retryNote: st === "failed" ? "Retry open" : "Auto-recovery ok",
  yes: true, no: false, sixteen: 16, four: 4, seven: 7,
  leadBold: st === "empty" ? "All reported." : "Report today's site work before 22:00 IST.",
  leadRest: st === "empty" ? "View records anytime." : "3 of 7 left.",
  todo: [
    { icon: "camera", ink: A, title: "Ceiling grid", sub: "Westside 4 · Submit blocked: missing photo/location (vendor or PM holds)", state: "Draft", whole: "a" },
    { icon: "ban", ink: R, title: "Electrical conduit", sub: "Greenwood 6 · Past Day 16 · No 2nd floor access", state: "Blocked", whole: "r" },
    { icon: "undo-2", ink: A, title: "Wall painting", sub: "Oakridge 5 · Resubmit blocked: unanswered point (vendor or PM holds)", state: "Returned", whole: "a" }
  ],
  startReady: [
    { icon: "check", ink: G, vendor: "HVAC · Westside 4", detail: "Access, drawings and civil ready", state: "Ready" },
    { icon: "alarm-clock", ink: A, vendor: "Glass & doors · Greenwood 6", detail: "Prior civil late (Day 6)", state: "Wait" }
  ],
  week: [
    { day: "Tue 24 Nov", what: "Sign quality stage 2 (Oakridge 5)", href: "Ch4Quality.dc.html" },
    { day: "Wed 25 Nov", what: "Sign hold point (Westside 4)", href: "Ch4Quality.dc.html" },
    { day: "Thu 26 Nov", what: "Day 16 handover sign-off (Greenwood 6)", href: "Ch4Quality.dc.html" },
    { day: "Fri 27 Nov", what: "Takeover review (Northwood 1)", href: "Ch4Schedule.dc.html" }
  ],
  rules: [
    RL("Day 1 to 16 & after Day 16", "Daily reporting continues after Day 16 while work is unfinished. Receipt updates Gantt at once; done PM desk work needs no repeat."),
    RL("Upload recovery", "Interrupted uploads recover automatically keeping uploaded parts. Manual Retry failed recovery opens only if auto-recovery fails."),
    RL("Returns & scoring", "Returned points need fix or reply to resubmit (2 rounds escalate to Project Head; advice Days 1 to 16). Done counts on PM confirm."),
    RL("Sign-in & calendar", "Vendors sign in by email code for 30 days in English. All limits count calendar days in IST; away owners route to manager.")
  ]
};
}
}

export default Ch4Today
