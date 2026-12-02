// GENERATED from "specs/006-tvastra-ch2/design/canvas/Ch2ScoreDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch2ScoreDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch2ScoreDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1344}

class Ch2ScoreDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1344px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"Design agency"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Design agency score"} breadcrumbs={"Insights / Design agency score"} subtitle={"Design agency · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      {"Profile"}
                    </a>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Challenge not saved"}>
                        {"Your entries are kept. Nothing on the charge changed."}
                      </__DS.Alert>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                        {"Try again"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isOffline ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
                    {"\n          "}
                    <span style={{"width":"26px","flexShrink":"0","color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Showing score saved at 10:40 IST. Challenging needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isMain ") ? (<>
                  {"\n      "}
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"width":"160px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOptions ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"180px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOptions ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"180px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOptions ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"160px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOptions ")} defaultValue={"Last 30 days"} />
                      </span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"gauge"} title={"No scoring events yet"}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Points appear after the agency submits a combined design set (3D, drawings and BOQ) or one is approved."}
                      </p>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isMain ") ? (<>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Your score"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Point values"} title={"How points work"} text={"+5 first version on time (10 d incl. SDR), +5 approved with no revision, -2 per revision or late day, -5 escalation once per deliverable. Kept by Project Head; never make payments."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#events"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"7"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"7 events · last 30 d"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Trend"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","color":"var(--text-heading)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"trending-up"} size={R(v," twenty ")} />
                        </span>
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                          {"Up 2"}
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"From 5 in prior 30 d"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Zero-rev streak"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","color":"var(--text-heading)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"badge-check"} size={R(v," twenty ")} />
                        </span>
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                          {"1"}
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {Tc(v,"Midtown 3 · Mon 23 Nov")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Turnaround (12 sample)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Turnaround percentiles"} title={"Percentiles only (12 sample)"} text={"1st version (10 d limit): median 8 d, 90th pct 11 d. Final (13 d max): median 10 d, 90th pct 13 d across 12 sample stores. Averages are never shown."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"8d / 11d"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Med / P90 · 1st version"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Open challenge"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-4)","color":"var(--text-heading)"}}>
                      <span style={{"color":"var(--text-danger)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                          {"1 d late"}
                        </span>
                        {Tc(v," charged on Westside 4 (-2 pts)")}
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} disabled={R(v," isOffline ")}>
                          {"Challenge days charged"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Challenge days charged"} title={"No challenge deadline · 2 d ruling"} text={"Deductions send no alert and have no challenge day limit; they stand until overturned. Challenging opens a 2-calendar-day My Tasks and Slack task for Project Head, shows holder and due date, and tells you once."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"events"} aria-label={"Events behind the score"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Events behind the score (8)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Source events"} title={"Every number traces to an event"} text={"Missing server receipts show No points (never guessed). Every revision costs points, including Retail Coordinator rounds with no written rule. SDR is never scored."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Scoring events table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 104px minmax(0, 1.1fr) minmax(0, 1.6fr) 100px","gap":"var(--sp-5)","paddingBottom":"var(--sp-2)","borderLeft":"1.5px solid var(--surface-page)","paddingLeft":"var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Date"}
                        </span>
                        <span role={"cell"}>
                          {"Event & store"}
                        </span>
                        <span role={"cell"}>
                          {"Rule and proof"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Points"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," events ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={S(Rs(v12,["border-top: 1px solid var(--border-subtle); border-left: 1.5px solid "," e.sel ","; padding-left: var(--sp-3)"]))}>
                            {"\n              "}
                            <a href={"Ch2Render.dc.html"} role={"cell"} style={{"display":"grid","gridTemplateColumns":"26px 104px minmax(0, 1.1fr) minmax(0, 1.6fr) 100px","gap":"var(--sp-5)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," e.iconInk ","; display: inline-flex"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v12," e.icon ")} size={R(v12," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," e.date ")}
                              </span>
                              {"\n                "}
                              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v12," e.act ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v12," e.store ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                  {T(v12," e.proof ")}
                                </span>
                                {"\n                  "}
                                {R(v12," e.hasRuling ") ? (<>
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v12," e.ruling ")}
                                  </span>
                                </>) : null}
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-4); font-weight: 700; color: "," e.ptsInk ","; text-align: right; white-space: nowrap"]))}>
                                {T(v12," e.pts ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n              "}
                            {R(v12," e.canChallenge ") ? (<>
                              {"\n                "}
                              <div role={"cell"} style={{"display":"grid","gridTemplateColumns":"26px 104px minmax(0, 1.1fr) minmax(0, 1.6fr) 100px","gap":"var(--sp-5)","marginTop":"calc(var(--sp-2) * -1)","paddingBottom":"var(--sp-2)"}}>
                                <span />
                                <span />
                                <a href={"#challenge"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                                  {"Challenge days charged"}
                                </a>
                              </div>
                              {"\n              "}
                            </>) : null}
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
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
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
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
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
                  {"\n\n      "}
                </>) : null}
                {"\n    "}
              </main>
              {"\n  "}
            </div>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", good = "var(--text-success)", head = "var(--text-heading)", muted = "var(--text-muted)", none = "var(--surface-page)";
const st = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isMain: st !== "empty", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  answerLead: st === "empty" ? "No points yet." : "7 points, up 2.",
  answerRest: st === "empty" ? "Starts with your first combined design set." : "Westside 4 has 1 late day open to challenge.",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  cityOptions: ["All cities", "Bengaluru"],
  pmOptions: ["All PMs", "The PM for Westside 4", "The PM for Midtown 3"],
  vendorOptions: ["All vendors", "Vendors on my stores"],
  periodOptions: ["Last 30 days", "Last 7 days", "This quarter"],
  events: [
    { sel: none, icon: "clock", iconInk: muted, canChallenge: false, date: "Mon 23 Nov", act: "Receipt not recorded", store: "Southgate 2 · Design set", proof: "No complete server receipt yet; time is not guessed.", hasRuling: false, ruling: "", pts: "No pts", ptsInk: muted },
    { sel: none, icon: "badge-check", iconInk: good, canChallenge: false, date: "Mon 23 Nov", act: "Approved, no revision", store: "Midtown 3 · Design set", proof: "Approved by Retail Coordinator, Mon 23 Nov 16:20 IST.", hasRuling: false, ruling: "", pts: "+5", ptsInk: good },
    { sel: none, icon: "check", iconInk: good, canChallenge: false, date: "Fri 20 Nov", act: "On time (Day 8 of 10)", store: "Midtown 3 · Design set (v1)", proof: "Receipt Fri 20 Nov 15:05 IST vs limit Fri 20 Nov 18:00 IST.", hasRuling: false, ruling: "", pts: "+5", ptsInk: good },
    { sel: head, icon: "alarm-clock", iconInk: bad, canChallenge: true, date: "Fri 20 Nov", act: "Late by 1 calendar day", store: "Westside 4 · Design set (v1)", proof: "Receipt Fri 20 Nov 10:15 IST vs Day 10 limit Thu 19 Nov 18:00 IST. Stands until overturned; no challenge deadline.", hasRuling: false, ruling: "", pts: "-2", ptsInk: bad },
    { sel: none, icon: "undo-2", iconInk: muted, canChallenge: false, date: "Thu 19 Nov", act: "Revision round 1", store: "Oakridge 5 · Design set", proof: "Returned by Retail Coordinator (3 d max back-and-forth), Thu 19 Nov 11:30 IST.", hasRuling: false, ruling: "", pts: "-2", ptsInk: bad },
    { sel: none, icon: "undo-2", iconInk: muted, canChallenge: false, date: "Wed 18 Nov", act: "Revision 1 (no rule written)", store: "Parkside 2 · Design set", proof: "Change asked by Retail Coordinator Wed 18 Nov 14:10 IST; still costs 2 points.", hasRuling: false, ruling: "", pts: "-2", ptsInk: bad },
    { sel: none, icon: "alarm-clock", iconInk: bad, canChallenge: false, date: "Tue 17 Nov", act: "Late by 1 calendar day", store: "Greenwood 6 · Design set (v1)", proof: "Receipt Tue 17 Nov 10:05 IST vs limit Mon 16 Nov 18:00 IST.", hasRuling: true, ruling: "Challenged Wed 18 Nov (Project Head 2 d My Tasks/Slack task) · Ruled Thu 19 Nov: charge stands · Agency told once.", pts: "-2", ptsInk: bad },
    { sel: none, icon: "check", iconInk: good, canChallenge: false, date: "Tue 17 Nov", act: "On time (Day 9 of 10)", store: "Oakridge 5 · Design set (v1)", proof: "Receipt Tue 17 Nov 12:40 IST vs limit Tue 17 Nov 18:00 IST.", hasRuling: false, ruling: "", pts: "+5", ptsInk: good }
  ],
  rules: [
    RL("Design scope and clock", "3D, GFC drawings and unpriced BOQ submit in one shot (10 d incl. SDR, then max 3 d back-and-forth with Retail Coordinator). PM checks once in pack review."),
    RL("Receipt and approver wait", "Complete server receipt sets submission time; approver waiting is never charged to the agency. Receipt during a freeze stays receipt."),
    RL("Access and calendar days", "Agency and PM see this agency's own score; cross-agency comparisons are for Project Head and VP of Projects only. Calendar days in IST.")
  ]
};
}
}

export default Ch2ScoreDesk
