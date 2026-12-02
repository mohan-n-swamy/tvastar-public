// GENERATED from "specs/006-tvastra-ch2/design/canvas/Ch2Score.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch2Score"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch2Score.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1258}

class Ch2Score extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1258px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"Profile.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"Profile"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Design agency score"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Challenge not saved"}>
                      {"Your entries are kept. Nothing on the charge changed."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <div style={{"alignSelf":"flex-start"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                        {"Try again"}
                      </__DS.Button>
                    </span>
                  </div>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Showing saved score. Challenging needs a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"gauge"} title={"No scoring events yet"}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Points appear after your first combined design set is received or approved."}
                    </p>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isMain ") ? (<>
                {"\n\n    "}
                <div role={"group"} aria-label={"Score figures"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                  {"\n      "}
                  <div style={{"padding":"var(--sp-3) var(--sp-3) var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Score"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Point values"} title={"How points work"} text={"+5 first version on time (10 d incl. SDR), +5 no revision, -2 per revision or late day, -5 escalation. Kept by Project Head; points never make payments."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"7 pts"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"7 events · 30 d"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"padding":"var(--sp-3) 0 var(--sp-3) var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","minHeight":"20.4px"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Trend"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Up 2"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"From 5 prior"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"padding":"var(--sp-3) var(--sp-3) var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","minHeight":"20.4px"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Streak"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"1 in a row"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {Tc(v,"Midtown 3")}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"padding":"var(--sp-3) 0 var(--sp-3) var(--sp-3)","borderTop":"1px solid var(--border-subtle)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Turnaround"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Turnaround percentiles"} title={"Percentiles only (12 sample)"} text={"1st version (10 d): median 8 d, 90th pct 11 d. Final (13 d max): median 10 d, 90th pct 13 d across 12 sample stores. Averages are never shown."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"8d / 11d"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"Med / P90 (12 sample)"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"flexGrow":"1"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                        {"Challenge days charged"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Challenge days charged"} title={"No challenge deadline · 2 d ruling"} text={"Deductions send no alert and have no challenge day limit; they stand until overturned. Challenging opens a 2-calendar-day My Tasks and Slack task for Project Head, shows holder and due date, and tells you once."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section id={"events"} aria-label={"Active events"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Active events (3 of 8)"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Active scoring events"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," activeEvents ")).map((__it, __i) => { const v11 = { ...v, "e": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n            "}
                          <a href={"Ch2Render.dc.html"} role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","textDecoration":"none","color":"inherit","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["flex-shrink: 0; padding-top: var(--sp-1); color: "," e.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," e.icon ")} size={R(v11," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," e.date ")}
                                {" · "}
                                {T(v11," e.act ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v11," e.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v11," e.summary ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v11,["flex-shrink: 0; font-size: var(--ft-4); font-weight: 700; color: "," e.ptsInk ","; white-space: nowrap"]))}>
                              {T(v11," e.pts ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n            "}
                          {R(v11," e.canChallenge ") ? (<>
                            {"\n              "}
                            <a href={"#challenge"} role={"cell"} style={{"paddingLeft":"var(--sp-6)","minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                              {"Challenge days charged"}
                            </a>
                            {"\n            "}
                          </>) : null}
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
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Earlier events (5)"}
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
                    <div style={{"display":"flex","flexDirection":"column","paddingTop":"var(--sp-2)"}}>
                      {"\n          "}
                      {Arr(R(v," earlierEvents ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["flex-shrink: 0; padding-top: var(--sp-1); color: "," e.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," e.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," e.date ")}
                                {" · "}
                                {T(v12," e.act ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                {T(v12," e.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," e.summary ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v12,["flex-shrink: 0; font-size: var(--ft-3); font-weight: 700; color: "," e.ptsInk ","; white-space: nowrap"]))}>
                              {T(v12," e.pts ")}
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
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Filter"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","padding":"var(--sp-3) 0"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOptions ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOptions ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOptions ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOptions ")} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
const bad = "var(--text-danger)", good = "var(--text-success)", muted = "var(--text-muted)";
const st = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isMain: st !== "empty", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "No points yet." : "7 points (up 2).",
  answerRest: st === "empty" ? "Starts with your first design set." : "Westside 4 has 1 late day open to challenge.",
  cityOptions: ["All cities", "Bengaluru"],
  pmOptions: ["All PMs", "The PM for Westside 4", "The PM for Midtown 3"],
  vendorOptions: ["All vendors", "Vendors on my stores"],
  periodOptions: ["Last 30 days", "Last 7 days", "This quarter"],
  activeEvents: [
    { icon: "alarm-clock", iconInk: bad, canChallenge: true, date: "Fri 20 Nov", act: "Late by 1 calendar day", store: "Westside 4 · Design set (v1)", summary: "Receipt Fri 20 Nov 10:15 vs limit Thu 19 Nov 18:00. Stands until overturned; no challenge deadline.", pts: "-2", ptsInk: bad },
    { icon: "clock", iconInk: muted, canChallenge: false, date: "Mon 23 Nov", act: "Receipt not recorded", store: "Southgate 2 · Design set", summary: "No complete server receipt yet; time is never guessed.", pts: "No pts", ptsInk: muted },
    { icon: "badge-check", iconInk: good, canChallenge: false, date: "Mon 23 Nov", act: "Approved, no revision", store: "Midtown 3 · Design set", summary: "Approved by Retail Coordinator Mon 23 Nov, 16:20 IST.", pts: "+5", ptsInk: good }
  ],
  earlierEvents: [
    { icon: "check", iconInk: good, date: "Fri 20 Nov", act: "On time (Day 8 of 10)", store: "Midtown 3 · Design set", summary: "Server receipt Fri 20 Nov 15:05 IST inside 10-day limit.", pts: "+5", ptsInk: good },
    { icon: "alarm-clock", iconInk: bad, date: "Tue 17 Nov", act: "Late 1 d (challenge ruled)", store: "Greenwood 6 · Design set", summary: "Challenged Wed 18 Nov (Project Head 2 d task) · Ruled Thu 19 Nov: charge stands · Agency told once.", pts: "-2", ptsInk: bad },
    { icon: "undo-2", iconInk: muted, date: "Thu 19 Nov", act: "Revision round 1", store: "Oakridge 5 · Design set", summary: "3 points from Retail Coordinator (max 3 d back-and-forth).", pts: "-2", ptsInk: bad },
    { icon: "undo-2", iconInk: muted, date: "Wed 18 Nov", act: "Revision 1 (no rule written)", store: "Parkside 2 · Design set", summary: "Change asked by Retail Coordinator; still costs 2 points.", pts: "-2", ptsInk: bad },
    { icon: "check", iconInk: good, date: "Tue 17 Nov", act: "On time (Day 9 of 10)", store: "Oakridge 5 · Design set", summary: "Server receipt Tue 17 Nov 12:40 IST.", pts: "+5", ptsInk: good }
  ],
  rules: [
    RL("Revisions and SDR", "Every revision round costs points without exception, including unwritten-rule points. SDR and its RFIs create no points or streak."),
    RL("Receipt and approver wait", "Complete server receipt sets timing; approver waiting is never charged to the agency. Receipt during a freeze stays receipt."),
    RL("Visibility and calendar days", "Agency and PM see this agency's own points only; comparisons are for Project Head and VP of Projects. Calendar days in IST.")
  ]
};
}
}

export default Ch2Score
