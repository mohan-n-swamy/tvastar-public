// GENERATED from "specs/004-tvastra-shared/design/canvas/InsightsKaizen.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "InsightsKaizen"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './InsightsKaizen.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1133}

class InsightsKaizen extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1133px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"Insights.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","alignSelf":"flex-start","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"Insights"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Kaizen analytics"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  {T(v," answer ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              <div style={{"borderTop":"1px solid var(--border-subtle)","borderBottom":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                {"\n      "}
                <a href={"../../013-tvastra-reports/design/canvas/BottlenecksDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                  </span>
                  {"Bottlenecks (live)"}
                </a>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <InfoTip about={"Bottlenecks"} title={"Monthly vs today"} text={"Kaizen tracks monthly trends and limit changes; Bottlenecks shows items waiting right now."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"Decision not saved. Suggestion stays pending."}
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
                    {" Saved 09:55 IST. Decisions need signal."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"lightbulb"} title={"No suggestions yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Monthly runs rank slow gates and propose small changes for VP of Projects."}
                    </p>
                    {"\n        "}
                    <a href={"../../012-tvastra-master/design/canvas/MasterHome.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"settings"} block={R(v," yes ")}>
                          {"Edit in Settings"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isMain ") ? (<>
                {"\n\n    "}
                <section aria-label={"Decide first"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Decide first (1 of 2)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Decide first"} title={"VP of Projects (2 calendar days)"} text={"VP of Projects accepts and applies or rejects within 2 calendar days; Project Head reads evidence, decisions and outcomes only. One tap saves a Settings version and tells Project Head and affected PMs."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Shorten TDD Part B limit"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      {"3 to 2 d from 25 Nov (5/6 waited past 3 d)."}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Meter value={R(v," one ")} max={R(v," two ")} tone={"var(--border-strong)"} label={"Due Wed 25 Nov (1 of 2 calendar days)"} />
                  </span>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"1.4fr 1fr","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} block={R(v," yes ")} disabled={R(v," isClosed ")}>
                        {"Accept and apply"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} block={R(v," yes ")} disabled={R(v," isClosed ")}>
                        {"Reject"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-link)","cursor":"pointer"}}>
                      {"\n          "}
                      <span>
                        {"Store evidence (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      {"\n          "}
                      <span>
                        {"Cause: Part A and Part B reach reviewer together (Oct: Med 5 d, 90th 7 d, 6 stores)."}
                      </span>
                      {"\n          "}
                      <a href={"Store.dc.html"} style={{"textDecoration":"none","borderBottom":"0","fontWeight":"600"}}>
                        {Tc(v,"Oakridge 5: waited 7 d")}
                      </a>
                      {"\n          "}
                      <a href={"Store.dc.html"} style={{"textDecoration":"none","borderBottom":"0","fontWeight":"600"}}>
                        {Tc(v,"Midtown 3: waited 5 d")}
                      </a>
                      {"\n          "}
                      <a href={"Store.dc.html"} style={{"textDecoration":"none","borderBottom":"0","fontWeight":"600"}}>
                        {Tc(v,"Parkside 2: waited 2 d")}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Gates ranked"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Gates ranked (Oct 2026)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Gates ranked"} title={"Percentiles only"} text={"Ranked longest wait first in calendar days. Shows median, 90th percentile and store count, never averages."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Gates table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," gates ")).map((__it, __i) => { const v11 = { ...v, "g": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"Store.dc.html"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                          {"\n            "}
                          <span style={S(Rs(v11,["padding-top: var(--sp-1); color: "," g.ink ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," g.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <span style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v11," g.name ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," g.ink ",""]))}>
                              {T(v11," g.waits ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," g.target ")}
                            </span>
                            {"\n            "}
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
                        {"Also pending (1) and outcome"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)"}}>
                      {"\n          "}
                      <a href={"Store.dc.html"} style={{"textDecoration":"none","borderBottom":"0","fontWeight":"600"}}>
                        {"Add photo check to quality stage 2 (4 stores · Starts Wed 25 Nov)"}
                      </a>
                      {"\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Applied: Bill ratified (PM) 7 to 5 d (4 Nov)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," twentyOne ")} max={R(v," thirty ")} tone={"var(--border-strong)"} label={"21 of 30 calendar days"} />
                        </span>
                        {"\n            "}
                        <span style={{"color":"var(--text-body)"}}>
                          {"Before: Med 6 d, 90th 8 d (6). After: Med 4 d, 90th 5 d (3). Too few for conclusion (5 needed)."}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Settings and Ask Tvastar"}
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
                      <a href={"../../012-tvastra-master/design/canvas/MasterHome.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                        </span>
                        {"Change by hand in Settings"}
                      </a>
                      {"\n          "}
                      <a href={"Assistant.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                        </span>
                        {"Ask Tvastar about Kaizen"}
                      </a>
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
const bad = "var(--text-danger)", head = "var(--text-heading)";
const st = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, sixteen: 16, one: 1, two: 2, twentyOne: 21, thirty: 30,
  answer: { main: "2 suggestions for VP of Projects (PH reads only).", empty: "No suggestions waiting.", failed: "Last decision not saved.", offline: "2 suggestions. Deciding needs signal." }[st],
  isMain: st !== "empty", isClosed: st === "offline", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  gates: [
    { icon: "alarm-clock", name: "TDD Part B review (PM)", waits: "Med 5 d, 90th pct 7 d (6 stores)", target: "Target 3 calendar days (2 d over)", ink: bad },
    { icon: "alarm-clock", name: "Design pack review (PM)", waits: "Med 4 d, 90th pct 6 d (5 stores)", target: "Target 3 calendar days (1 d over)", ink: bad },
    { icon: "circle-check", name: "Bill ratified (PM)", waits: "Med 5 d, 90th pct 7 d (4 stores)", target: "Target 7 calendar days (on target)", ink: head }
  ],
  rules: [
    RL("Monthly run", "Runs day 1 each month once finished stores meet the minimum count, sending suggestions here. Advisory; edit workflow or limits in Settings anytime."),
    RL("Before and after", "Compares tasks opened 30 calendar days before and after. Fewer than 5 completed stores is too few for a conclusion; differences do not show cause."),
    RL("Calendar days", "All targets come from Settings in calendar days (IST). Bengaluru, Oct 2026.")
  ]
};
}
}

export default InsightsKaizen
