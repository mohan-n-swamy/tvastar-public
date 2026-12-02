// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewFmDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewFmDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, EmptyState, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './ViewFmDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1920}

class ViewFmDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1920px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"fm"} header={"Tvastar"} footer={"Central FM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"FM view"} subtitle={"Central FM · Bengaluru · 5 live stores · 1 to 24 Nov 2026 · As of Tue 24 Nov, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-5) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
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
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Last loaded FM figures stay below. Your filters are kept."}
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
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"No signal."}
                      </span>
                      {" Showing last loaded data from Tue 24 Nov, 10:40 IST."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No live stores in this view yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"No live stores yet"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"30-day visits, open actions, compliance gaps, 180-day events, repeat faults and upkeep cost show here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <a href={"BoardDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0","display":"inline-block"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"chevron-left"}>
                            {"Go back"}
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
                  <div role={"group"} aria-label={"Filters"} style={{"borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-4)","display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"width":"165px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"165px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOpts ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"165px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"165px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"1 to 24 Nov"} />
                      </span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"2 visits due, 1 late; 2 overdue repairs/upkeep."}
                      </span>
                      {Tc(v," 1 handover (Parkside 2), 1 mod.")}
                    </p>
                    {"\n        "}
                    <a href={"StoreDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"md"} iconAfter={"arrow-right"}>
                          {Tc(v,"Open Northwood 1")}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n      "}
                    <div role={"group"} aria-label={"FM summary"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                      {"\n        "}
                      {Arr(R(v," figures ")).map((__it, __i) => { const v12 = { ...v, "f": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n          "}
                          <div style={S(Rs(v12,["padding: var(--sp-4) var(--sp-3) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                            {"\n            "}
                            <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                              {"\n              "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," f.label ")}
                              </span>
                              {"\n              "}
                              {R(v12," f.hasTip ") ? (<>
                                {"\n                "}
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <InfoTip about={R(v12," f.tipAbout ")} title={R(v12," f.tipTitle ")} text={R(v12," f.tipText ")} side={"top"} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                </span>
                                {"\n              "}
                              </>) : null}
                              {"\n            "}
                            </div>
                            {"\n            "}
                            <a href={"StoreDesk.dc.html"} style={S(Rs(v12,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ","; text-decoration: none; border-bottom: 0"]))}>
                              {T(v12," f.n ")}
                            </a>
                            {"\n            "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," f.sub ")}
                            </span>
                            {"\n          "}
                          </div>
                          {"\n        "}
                        </React.Fragment>
                      ) })}
                      {"\n      "}
                    </div>
                    {"\n      "}
                    <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"1 to 24 Nov 2026, data as of Tue 24 Nov 10:40 IST"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Live stores"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Live stores (5)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Live stores table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.1fr) 125px minmax(0, 1.1fr) 105px 100px 90px 105px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"30-day visit"}
                        </span>
                        <span role={"cell"}>
                          {"Open actions"}
                        </span>
                        <span role={"cell"}>
                          {"Gaps"}
                        </span>
                        <span role={"cell"}>
                          {"Repeats"}
                        </span>
                        <span role={"cell"}>
                          {"Upkeep"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"180-day"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," stores ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={S(Rs(v12,["display: grid; grid-template-columns: 26px minmax(0, 1.1fr) 125px minmax(0, 1.1fr) 105px 100px 90px 105px; gap: var(--sp-3); align-items: center; min-height: 48px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-2); border-top: 1px solid var(--border-subtle); border-left: "," s.rule ","; border-bottom: 0; text-decoration: none; color: var(--text-body)"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," s.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," s.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," s.store ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," s.ink ",""]))}>
                              {T(v12," s.visit ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," s.actions ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," s.gaps ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," s.faults ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," s.upkeep ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," s.eventDate ")}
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
                  {"\n\n      "}
                  <section aria-label={"Handover, licences and asset modifications"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Handover, licences, mod"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Duties and modifications table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr) 125px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Item"}
                        </span>
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Holder"}
                        </span>
                        <span role={"cell"}>
                          {"Detail"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," dutyRows ")).map((__it, __i) => { const v12 = { ...v, "d": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr) 125px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," d.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," d.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," d.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," d.store ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," d.holder ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," d.detail ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," d.ink ",""]))}>
                              {T(v12," d.state ")}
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
                  {"\n\n      "}
                  <section aria-label={"Overdue visits, repairs, upkeep and gaps"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Overdue visits, repairs, upkeep (10)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Overdue visits, repairs, upkeep and gaps table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.6fr) minmax(0, 0.9fr) minmax(0, 1.1fr) 115px 155px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Item"}
                        </span>
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Holder"}
                        </span>
                        <span role={"cell"}>
                          {"Kind"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Due time"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," actionRows ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.6fr) minmax(0, 0.9fr) minmax(0, 1.1fr) 115px 155px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," a.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," a.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," a.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," a.store ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," a.who ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," a.kind ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","alignItems":"flex-end","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," a.dueInk ",""]))}>
                                {T(v12," a.due ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                {T(v12," a.dueTime ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"StoreDesk.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                        {"Open all 7 actions and 3 compliance gaps"}
                      </a>
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <section aria-label={"180-day events"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"180-day events (2)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"180-day events table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"95px minmax(0, 1fr) 85px","gap":"var(--sp-3)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.date ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                {T(v13," e.store ")}
                                {" · "}
                                {T(v13," e.what ")}
                                {" ("}
                                {T(v13," e.who ")}
                                {")"}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," e.away ")}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n        "}
                    <section aria-label={"Repeat faults"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Repeat faults (3)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Repeat faults table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," repeatFaults ")).map((__it, __i) => { const v13 = { ...v, "f": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 90px","gap":"var(--sp-3)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," f.asset ")}
                                </span>
                                {" · "}
                                {T(v13," f.store ")}
                                {" · "}
                                {T(v13," f.d1 ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," f.count ")}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Upkeep cost breakdown"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {Tc(v,"Upkeep (₹58,000)")}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                      {"\n          "}
                      <div role={"table"} aria-label={"Upkeep by store table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1fr) 120px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"Store"}
                          </span>
                          <span role={"cell"}>
                            {"Records"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Cost (share)"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," costByStore ")).map((__it, __i) => { const v13 = { ...v, "cs": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1fr) 120px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," cs.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," cs.records ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," cs.amount ")}
                                {" ("}
                                {T(v13," cs.share ")}
                                {")"}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"table"} aria-label={"Upkeep by cause table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 120px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"Cause (Central FM)"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Cost (share)"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," costByCause ")).map((__it, __i) => { const v13 = { ...v, "cc": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 120px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," cc.cause ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," cc.amount ")}
                                {" ("}
                                {T(v13," cc.share ")}
                                {")"}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Charts (2)"}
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
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start","padding":"var(--sp-4) 0"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"By store"} subtitle={"No tax"} series={R(v," costSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," storeData ")} max={R(v," thirty ")} height={R(v," chartH ")} format={R(v," fmt ")} tone={"var(--accent)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"By cause"} subtitle={"Central FM"} series={R(v," costSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," causeData ")} max={R(v," thirty ")} height={R(v," chartH ")} format={R(v," fmt ")} tone={"var(--accent)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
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
const bad = "var(--text-danger)", warn = "var(--text-accent)", good = "var(--text-success)", head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16, thirty: 30, chartH: 120,
  fmt: (v) => "₹ " + (v === 0 ? "0" : v + "k"),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cityOpts: ["All cities", "Bengaluru"],
  pmOpts: ["All PMs", "The PM"],
  vendorOpts: ["All vendors", "Vendor 1", "Vendor 2", "Vendor 3"],
  periodOpts: ["1 to 24 Nov", "Last 30 days"],
  figures: [
    { label: "Overdue", n: "3", sub: "1 visit, 1 repair, 1 upkeep", ink: bad, rule: "0", pad: "0", hasTip: false },
    { label: "Visits", n: "2/2", sub: "Due / visited", ink: warn, rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "30-day visits and takeover", tipTitle: "Strict camera first", tipText: "City FM runs the 2-day Admin takeover and 30-day live-store visits. In-tool camera proof is required before saving any result." },
    { label: "Actions/gaps", n: "7, 3", sub: "1 handover, 1 mod", ink: head, rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "Handover custody and licences", tipTitle: "Handover and licences", tipText: "City FM signs handover in 3 d (3 calendar days, no auto-transfer, objections stay open). Licences use 4 states; Refused freezes go-live until Resolved with proof." },
    { label: "Repeats", n: "3", sub: "2 stores", ink: head, rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "Repeat faults", tipTitle: "30-day repeat window", tipText: "Counts reopened faults or new faults within 30 calendar days on the same named store asset." },
    { label: "Upkeep", n: "₹58k", sub: "2 POs, 4 repairs", ink: head, rule: line, pad, hasTip: true, tipAlign: "right", tipAbout: "Upkeep cost calculation", tipTitle: "No tax, counted once", tipText: "Costs exclude tax. A repair with an Upkeep PO counts that PO once; other repairs use their repair cost." }
  ],
  stores: [
    { icon: "sun", ink: warn, store: "Greenwood 6", rule: "1.5px solid var(--surface-page)", visit: "Due today", actions: "2 (City FM)", gaps: "1 gap", faults: "1 repeat", upkeep: "₹ 16,000", eventDate: "" },
    { icon: "check", ink: good, store: "Parkside 2", rule: "1.5px solid var(--surface-page)", visit: "Visited 18 Nov", actions: "1 (City FM)", gaps: "0", faults: "0", upkeep: "₹ 5,000", eventDate: "" },
    { icon: "clock", ink: warn, store: "Oakridge 5", rule: "1.5px solid var(--surface-page)", visit: "Due 27 Nov", actions: "1 (Store mgr)", gaps: "0", faults: "0", upkeep: "₹ 9,000", eventDate: "Thu 17 Dec" },
    { icon: "alarm-clock", ink: bad, store: "Northwood 1", rule: "1.5px solid var(--text-danger)", visit: "4 d late", actions: "3 (City FM)", gaps: "2 gaps", faults: "2 repeats", upkeep: "₹ 28,000", eventDate: "Tue 8 Dec" },
    { icon: "check", ink: good, store: "Westside 4", rule: "1.5px solid var(--surface-page)", visit: "Visited 12 Nov", actions: "0", gaps: "0", faults: "0", upkeep: "₹ 0", eventDate: "" }
  ],
  dutyRows: [
    { icon: "file-check", ink: warn, title: "Handover custody", store: "Parkside 2", holder: "City FM", detail: "3 calendar days, no auto-transfer", state: "Day 2 of 3" },
    { icon: "triangle-alert", ink: warn, title: "Fire NOC licence", store: "Greenwood 6", holder: "Central FM", detail: "Applied past expected date (1 resolved, 0 refused)", state: "At risk" },
    { icon: "bell", ink: warn, title: "Power backup panel upgrade", store: "Northwood 1", holder: "Project Head", detail: "Raised 19 Nov · Reminded 22 Nov, next 25 Nov", state: "Awaiting" }
  ],
  actionRows: [
    { icon: "alarm-clock", ink: bad, title: "30-day store visit", store: "Northwood 1", who: "City FM", kind: "30-day visit", due: "4 d late", dueTime: "Due Fri 20 Nov, 18:00 IST", dueInk: bad },
    { icon: "alarm-clock", ink: bad, title: "AC unit 2 compressor repair", store: "Northwood 1", who: "Build vendor", kind: "Repair", due: "3 d late", dueTime: "Due Sat 21 Nov, 18:00 IST", dueInk: bad },
    { icon: "alarm-clock", ink: bad, title: "Sample fridge upkeep check", store: "Greenwood 6", who: "City FM", kind: "Upkeep", due: "2 d late", dueTime: "Due Sun 22 Nov, 18:00 IST", dueInk: bad },
    { icon: "alarm-clock", ink: bad, title: "Fire extinguisher pressure check", store: "Northwood 1", who: "City FM", kind: "Compliance gap", due: "2 d late", dueTime: "Due Sun 22 Nov, 18:00 IST", dueInk: bad },
    { icon: "calendar-off", ink: muted, title: "HVAC duct cleaning follow-up", store: "Oakridge 5", who: "Reporting mgr (City FM away)", kind: "Upkeep", due: "Fri 27 Nov", dueTime: "Due 18:00 IST", dueInk: head }
  ],
  events: [
    { date: "Tue 8 Dec", store: "Northwood 1", what: "180-day review", who: "City FM", away: "14 d away" },
    { date: "Thu 17 Dec", store: "Oakridge 5", what: "180-day review", who: "City FM", away: "23 d away" }
  ],
  repeatFaults: [
    { asset: "Split AC unit 2", store: "Northwood 1", d1: "1 reopened + 1 new within 30 d · Last 22 Nov", count: "2 repeats" },
    { asset: "Sample fridge 1", store: "Greenwood 6", d1: "1 reopened after confirmed fix · Last 20 Nov", count: "1 repeat" }
  ],
  costSeries: [ { label: "₹k", colour: "var(--accent)" } ],
  storeData: [ { label: "Northwood 1", value: 28 }, { label: "Greenwood 6", value: 16 }, { label: "Oakridge 5", value: 9 }, { label: "Parkside 2", value: 5 }, { label: "Westside 4", value: 0 } ],
  causeData: [ { label: "Cooling & HVAC", value: 27 }, { label: "Cold chain", value: 16 }, { label: "Electrical", value: 11 }, { label: "Plumbing", value: 4 } ],
  costByStore: [
    { store: "Northwood 1", records: "1 Upkeep PO, 1 repair", amount: "₹ 28,000", share: "48.3%" },
    { store: "Greenwood 6", records: "1 Upkeep PO", amount: "₹ 16,000", share: "27.6%" },
    { store: "Oakridge 5", records: "2 repairs", amount: "₹ 9,000", share: "15.5%" },
    { store: "Parkside 2", records: "1 repair", amount: "₹ 5,000", share: "8.6%" },
    { store: "Westside 4", records: "No repairs", amount: "₹ 0", share: "0.0%" }
  ],
  costByCause: [
    { cause: "Cooling and HVAC", amount: "₹ 27,000", share: "46.6%" },
    { cause: "Cold chain", amount: "₹ 16,000", share: "27.6%" },
    { cause: "Electrical", amount: "₹ 11,000", share: "19.0%" },
    { cause: "Plumbing", amount: "₹ 4,000", share: "6.9%" }
  ],
  rules: [
    R("Read-only report and scope", "FM view is read-only. Central FM sees all cities by store and cause; City FM sees own city by store. Stores list A to Z with no ranking."),
    R("Closed live-store assets and mods", "Closed-store asset moves and asset modifications have no fixed day limit and send a reminder every 3 calendar days."),
    R("Upkeep limits and escalations", "Overdue action flags and missed-visit escalations follow configured upkeep limits."),
    R("Away routing and calendar days", "Tasks for an away owner route to their reporting manager. All limits count calendar days in IST.")
  ]
};
}
}

export default ViewFmDesk
