// GENERATED from "specs/004-tvastra-shared/design/canvas/DeliveryHistoryDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "DeliveryHistoryDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './DeliveryHistoryDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1713}

class DeliveryHistoryDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1713px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Delivery history"} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"AssistantDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      {"Profile"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not loaded"}>
                        {"History did not refresh. Last loaded rows stay below."}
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
                    <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Saved on this device at 10:40 IST."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","color":"var(--text-heading)"}}>
                    {"No deliveries yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"history"} title={"No deliveries yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"Reminders and escalations appear here. Every actionable item is already in My Tasks."}
                      </p>
                      {"\n          "}
                      <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"}>
                            {"Open My Tasks"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"3 open on you (1 late)"}
                    </span>
                    {" and 1 failed delivery held by Tool admin. Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Southgate 2")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Deliveries by outcome"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," f.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," f.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," f.ink ",""]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," f.icon ")} size={R(v11," twenty ")} />
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                                {T(v11," f.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Start here"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Start here"}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.2fr) auto","gap":"var(--sp-6)","alignItems":"center"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Review TDD Part B"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {Tc(v,"Southgate 2 · Escalation sent Tue 24 Nov, 09:00 IST")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                          </span>
                          {"2 days late (due Fri 20 Nov)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," three ")} max={R(v," three ")} tone={"danger"} label={"5 of 3 days used"} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#open"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open Part B"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <StageLine size={"row"} at={"site"} whole={"r"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Delivery history"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Delivery log (9)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Delivery log table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) 88px minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1fr) 140px","gap":"var(--sp-4)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Gate and store"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Delivery"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Delivery channels"} title={"Channels and read state"} text={"Internal staff get Slack and My Tasks; external users get push and email backup. No WhatsApp or staff email. Opening a row records read automatically."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Deadline"}
                        </span>
                        <span role={"cell"}>
                          {"Held by"}
                        </span>
                        <span role={"cell"}>
                          {"Logged"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," logRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"rowgroup"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            {R(v12," r.isGroup ") ? (<>
                              {"\n                "}
                              <div style={{"minHeight":"40px","display":"flex","alignItems":"center","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," r.group ")}
                              </div>
                              {"\n              "}
                            </>) : null}
                            {"\n              "}
                            {R(v12," r.canOpen ") ? (<>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a id={R(v12," r.id ")} href={R(v12," r.href ")} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) 88px minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1fr) 140px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.gate ")}
                                  </span>
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v12," r.store ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," r.sInk ",""]))}>
                                  {T(v12," r.status ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                  {T(v12," r.delivery ")}
                                </span>
                                {"\n                  "}
                                <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 600; color: "," r.dInk ",""]))}>
                                  {T(v12," r.deadline ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                  {T(v12," r.held ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v12," r.when ")}
                                </span>
                                {"\n                  "}
                                {R(v12," r.hasStage ") ? (<>
                                  <div style={{"gridColumn":"2 / 6","minWidth":"0"}}>
                                    <span className="sc-host-x" style={{ display: "contents" }}>
                                      <StageLine size={"row"} at={R(v12," r.at ")} whole={R(v12," r.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                    </span>
                                  </div>
                                </>) : null}
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </>) : null}
                            {"\n              "}
                            {R(v12," r.locked ") ? (<>
                              {"\n                "}
                              <div role={"row"} id={R(v12," r.id ")} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) 88px minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1fr) 140px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","color":"var(--text-muted)"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"lock"} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v12," r.gate ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600"}}>
                                  {T(v12," r.status ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)"}}>
                                  {T(v12," r.delivery ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} />
                                <span role={"cell"} />
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)"}}>
                                  {T(v12," r.when ")}
                                </span>
                                {"\n                "}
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
                  <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-2)","display":"flex","alignItems":"center","justifyContent":"space-between","minHeight":"44px"}}>
                    {"\n        "}
                    <a href={"MainDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"Open My Tasks"}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                      </span>
                    </a>
                    {"\n      "}
                  </div>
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
const bad = "var(--text-danger)", head = "var(--text-heading)", good = "var(--text-success)", muted = "var(--text-muted)", body = "var(--text-body)";
const state = this.props.state ?? "main";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const grp = (group) => ({ isGroup: true, canOpen: false, locked: false, group });
const row = (o) => ({ isGroup: false, canOpen: true, locked: false, hasStage: Boolean(o.at), sInk: good, dInk: body, dWeight: 400, status: "Delivered", whole: "g", ...o });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, three: 3,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "Failed", icon: "triangle-alert", n: "1", sub: "Tool admin repairs in 1 d", ink: bad, href: "#r-failed", hasTip: true, tipAbout: "Failed deliveries", tipTitle: "Still in My Tasks", tipText: "A failed delivery never removes actionable work from My Tasks. Tool admin repairs it within 1 day; resent rows show outcome and current owner.", ...cell(0) },
    { label: "Repaired", icon: "wrench", n: "1", sub: "Resent Mon 23 Nov", ink: head, href: "#r-repaired", hasTip: false, ...cell(1) },
    { label: "Delivered", icon: "check", n: "6", sub: "Thu 19 to Tue 24 Nov", ink: good, href: "#r-partb", hasTip: false, ...cell(2) }
  ],
  logRows: [
    grp("Delivery failed"),
    row({ id: "r-failed", at: "build", whole: "r", href: "#open", icon: "triangle-alert", gate: "Confirm daily updates", store: "Midtown 3, Bengaluru", status: "Failed", sInk: bad, delivery: "Slack user ID not matched · Still open in My Tasks", deadline: "Due today 12:00 · Repair Wed 25 Nov", held: "PM (repair: Tool admin)", when: "Tue 24 Nov, 09:15" }),
    grp("Open on you"),
    row({ id: "r-partb", at: "site", whole: "r", href: "#open", icon: "chevrons-up", gate: "Review TDD Part B", store: "Southgate 2, Bengaluru", delivery: "Escalation via Slack and My Tasks · Opens form", deadline: "2 days late (due Fri 20 Nov)", dInk: bad, dWeight: 700, held: "PM", when: "Tue 24 Nov, 09:00" }),
    row({ id: "r-repaired", at: "build", whole: "g", href: "#open", icon: "wrench", gate: "Sign quality stage 2", store: "Oakridge 5, Bengaluru", status: "Repaired", sInk: muted, delivery: "Repaired Mon 23 Nov 17:40 · Delivered via Slack", deadline: "Due Tue 24 Nov, 18:00 IST", held: "PM", when: "Mon 23 Nov, 17:42" }),
    row({ id: "r-ho", at: "site", whole: "a", href: "#open", icon: "bell", gate: "Confirm landlord handover", store: "Westside 4, Bengaluru", delivery: "Reminder via Slack and My Tasks · Opens form", deadline: "Due today 18:00 (1 to 2 d from Mon 23)", held: "PM", when: "Mon 23 Nov, 11:05" }),
    grp("Read only and restricted"),
    row({ id: "r-req", href: "Users.dc.html", icon: "info", gate: "Role-change request approved", store: "User access, Bengaluru", delivery: "Told once here and on Slack · No task", deadline: "Tool admin 1 d limit", held: "Tool admin", when: "Mon 23 Nov, 16:05" }),
    row({ id: "r-dir", href: "StoreDesk.dc.html", icon: "clock", gate: "Project Head design direction", store: "Westside 4, Bengaluru", delivery: "Direction notice via Slack · Read only", deadline: "1 d limit after 2nd return", held: "Project Head", when: "Mon 23 Nov, 15:20" }),
    row({ id: "r-capex", href: "StoreDesk.dc.html", icon: "chevrons-up", gate: "Capex approval", store: "Westside 4, Bengaluru", delivery: "Escalation via Slack · Read only", deadline: "Due today 18:00 (1 d from Mon 23)", held: "VP of Projects", when: "Mon 23 Nov, 10:00" }),
    row({ id: "r-handover", href: "StoreDesk.dc.html", icon: "eye", gate: "Handover checklist started", store: "Greenwood 6, Bengaluru", delivery: "Status via Slack · Central FM signs in 7 d", deadline: "2 of 9 inputs open", held: "Vendor and agency", when: "Fri 20 Nov, 16:20" }),
    { isGroup: false, canOpen: false, locked: true, id: "r-locked", gate: "Restricted record", status: "No access", delivery: "Access unavailable; details hidden.", when: "Thu 19 Nov, 14:10" }
  ],
  rules: [
    RL("No manual clear", "No Mark read, Clear or follow-up controls exist here. Completed, reassigned and restricted rows follow current access checks."),
    RL("Out of office routing", "When an owner is away, tasks route to their reporting manager. If away or unset, late tasks wait there."),
    RL("Access notices and direction", "User request decisions tell the requester once with no task. After a 2nd design return, Project Head has 1 day to give direction."),
    RL("Calendar days and POs", "All limits count calendar days in IST from their clock anchor. Procurement uploads item-wise POs within 3 d of capex approval.")
  ]
};
}
}

export default DeliveryHistoryDesk
