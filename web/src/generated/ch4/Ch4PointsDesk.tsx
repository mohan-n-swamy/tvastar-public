// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4PointsDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4PointsDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, ExportMenu, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './Ch4PointsDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1254}

class Ch4PointsDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1254px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"today"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Vendor points"} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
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
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh points. Saved view stays below."}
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
                {R(v," showOffline ") ? (<>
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
                      {" Showing saved points from 10:40 IST."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"No point events yet."}
                    </span>
                    {" Open the schedule to start."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"gauge"} title={"No point events yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Points appear after a vendor reports or an activity completes."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"arrow-right"}>
                          {"Open schedule"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n        "}
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n          "}
                    <div style={{"width":"140px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n          "}
                    <div style={{"width":"130px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOpts ")} defaultValue={"The PM"} />
                      </span>
                    </div>
                    {"\n          "}
                    <div style={{"width":"150px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"My vendors"} />
                      </span>
                    </div>
                    {"\n          "}
                    <div style={{"width":"150px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"16 to 24 Nov"} />
                      </span>
                    </div>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"filter"}>
                        {"Filter points"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ExportMenu label={"Export view"} size={"md"} align={"right"} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"1 award awaits confirmation."}
                    </span>
                    {" Open Floor screed to decide."}
                  </p>
                  {"\n\n        "}
                  <section aria-label={"Total by vendor"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Total by vendor"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Point values"} title={"How points work"} text={"+5 on-time update, +5 on-time activity, +10 first-time stage, +50 Day 16 handover (+10/d early), -5 missed update, -3/d late, -20 on 3 misses. Points never make payments."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"group"} aria-label={"Headline vendor totals"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                      {"\n            "}
                      {Arr(R(v," totals ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={S(Rs(v12,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," t.vendor ")}
                            </span>
                            {"\n                "}
                            <a href={R(v12," t.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                              {"\n                  "}
                              <span style={S(Rs(v12,["display: flex; align-items: center; gap: var(--sp-2); color: "," t.ink ",""]))}>
                                <span style={S(Rs(v12,["display: inline-flex; color: "," t.iconInk ",""]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," t.icon ")} size={R(v12," twenty ")} />
                                  </span>
                                </span>
                                <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
                                  {T(v12," t.total ")}
                                </span>
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," t.site ")}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Awaiting confirmation"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","flexWrap":"wrap"}}>
                      {"\n            "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Floor screed · Midtown 3")}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Pending award"} title={"Counts only after PM confirm"} text={"Activity awards await PM confirmation and use accepted receipt time. Invalidated Done reconciles the provisional hold; Blocked and streak rules stay unset."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"Main contractor · "}
                          <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                            {"+5"}
                          </span>
                          {" on confirm · 4 photos"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div style={{"flex":"1 1 240px","maxWidth":"360px"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <StageLine size={"row"} at={"build"} whole={"g"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </div>
                      {"\n            "}
                      <a href={"Ch4ScheduleDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open activity event"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section id={"events"} aria-label={"Point events"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {Tc(v,"Point events: Main contractor, Midtown 3 (6)")}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Point events table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 180px 100px minmax(0, 1.1fr) minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"When"}
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Points"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Stage and delay points"} title={"First-time +10 and linked delays"} text={"+10 applies once per stage only with zero prior Not OK; fixes and retests never restore it. Approved delays link here without rewriting original history."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n              "}
                        <span role={"cell"}>
                          {"Event"}
                        </span>
                        <span role={"cell"}>
                          {"Why & proof"}
                        </span>
                        <span role={"cell"}>
                          {"Open"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," events ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," e.href ")} style={{"display":"grid","gridTemplateColumns":"26px 180px 100px minmax(0, 1.1fr) minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["color: "," e.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," e.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," e.when ")}
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-4); font-weight: 700; color: "," e.valueInk ",""]))}>
                              {T(v12," e.value ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," e.what ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," e.why ")}
                              {" · "}
                              {T(v12," e.proof ")}
                            </span>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-link)"}}>
                              {T(v12," e.link ")}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                          </a>
                          </span></span>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 180px minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-default)"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-success)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Total"}
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"7 points (Floor screed +5 awaits confirmation)"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","alignItems":"center","gap":"var(--sp-6)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <a href={"ViewVendorAgencyDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"briefcase"} size={R(v," sixteen ")} />
                      </span>
                      {"Open vendor and agency view"}
                    </a>
                    {"\n          "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <a href={"MasterMoney.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                        </span>
                        {"Open points Settings"}
                      </a>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Points Settings"} title={"Edited in Settings"} text={"Project Head edits vendor point values prospectively in Settings without rewriting earlier history. Incentives stay outside Tvastar."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </span>
                    {"\n        "}
                  </div>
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
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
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
const st = this.props.state ?? "main";
const bad = "var(--text-danger)", ok = "var(--text-success)", head = "var(--text-heading)", faint = "var(--text-faint)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cityOpts: ["Bengaluru"],
  pmOpts: ["The PM"],
  vendorOpts: ["My vendors", "CCTV vendor", "Main contractor", "AC vendor"],
  periodOpts: ["16 to 24 Nov"],
  totals: [
    { vendor: "CCTV vendor", site: "Parkside 2 · 1 late open", total: "-3", ink: bad, icon: "alarm-clock", iconInk: bad, href: "Ch4PointsDesk.dc.html?vendor=cctv", rule: "0", pad: "0" },
    { vendor: "Main contractor", site: "Midtown 3 · +5 pending", total: "7", ink: head, icon: "gauge", iconInk: faint, href: "#events", rule: line, pad },
    { vendor: "AC vendor", site: "Westside 4 · on track", total: "15", ink: ok, icon: "gauge", iconInk: ok, href: "Ch4PointsDesk.dc.html?vendor=ac", rule: line, pad }
  ],
  events: [
    { icon: "badge-check", iconInk: faint, when: "Tue 17 Nov, 16:00", value: "No +10", valueInk: head, what: "Ceiling grid after Not OK", why: "Prior Not OK blocks +10", proof: "Sign-off record", link: "Open stage event", href: "Ch4QualityDesk.dc.html" },
    { icon: "badge-check", iconInk: ok, when: "Wed 18 Nov, 17:30", value: "+10", valueInk: ok, what: "Stage signed first time", why: "Electrical rough-in", proof: "Sign-off record", link: "Open stage event", href: "Ch4QualityDesk.dc.html" },
    { icon: "alarm-clock", iconInk: bad, when: "Thu 19 Nov, 12:00", value: "-5", valueInk: bad, what: "Missed daily update", why: "Wed 18 Nov missed cutoff", proof: "Report log", link: "Open activity event", href: "Ch4ScheduleDesk.dc.html" },
    { icon: "check", iconInk: ok, when: "Sat 21 Nov, 11:40", value: "+5", valueInk: ok, what: "Daily update on time", why: "Fri 20 Nov before cutoff", proof: "6 stamped photos", link: "Open activity event", href: "Ch4ScheduleDesk.dc.html" },
    { icon: "alarm-clock", iconInk: bad, when: "Mon 23 Nov, 09:00", value: "-3", valueInk: bad, what: "Wall tiling 1 d late", why: "Due Sun 22 Nov, accepted Mon", proof: "Accepted receipt", link: "Open activity event", href: "Ch4ScheduleDesk.dc.html" },
    { icon: "undo-2", iconInk: faint, when: "Tue 24 Nov, 09:15", value: "Linked", valueInk: head, what: "Delay approval linked", why: "Linked to Mon 23 Nov point", proof: "Delay approval", link: "Open activity event", href: "Ch4ScheduleDesk.dc.html" }
  ],
  rules: [
    RL("On-time handover award (+50)", "+50 is earned when PM signs off construction completion by Day 16 (4.L) of the 16-day schedule; snag days are judged apart. Separate weather-points protection stays parked until ruled."),
    RL("Access, exports and calendar", "Vendors see only their own points on assigned sites; Projects inspects permitted stores; Procurement uses Vendor and agency view. Filters and exports follow role access. All dates count calendar days in IST.")
  ]
};
}
}

export default Ch4PointsDesk
