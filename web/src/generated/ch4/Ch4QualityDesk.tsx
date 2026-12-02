// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4QualityDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4QualityDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch4QualityDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1414}

class Ch4QualityDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1414px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"today"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Quality stage"} subtitle={Tc(v,"Oakridge 5 · Stage 2 First fix (Day 6) · Tue 24 Nov 2026, 10:40 IST")} />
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
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Capture not saved. Photos stay on this device."}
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
                      {" Drafts queue offline; missing location keeps a draft; signing needs a connection."}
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
                      {"No quality checklist loaded."}
                    </span>
                    {" Nothing to capture yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"shield-check"} title={"No checklist for this stage"}>
                      {"No quality checklist is set for this stage."}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Stage 2 locked."}
                    </span>
                    {" Retest check 7 and capture check 12."}
                  </p>
                  {"\n\n        "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                      {"\n            "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                              {T(v12," s.date ")}
                            </span>
                            {"\n                "}
                            <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                              {"\n                  "}
                              <span style={S(Rs(v12,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                              {"\n                  "}
                              <span style={S(Rs(v12,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                              {"\n                  "}
                              <span style={S(Rs(v12,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                              {T(v12," s.name ")}
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                              {T(v12," s.note ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <details className={"tv-fold"}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span>
                          {"What the colours mean"}
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n              "}
                        <div style={{"position":"relative","width":"100%","height":"18px"}}>
                          {"\n                "}
                          <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                          {"\n                "}
                          <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                          {"\n                "}
                          <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                          {"\n                "}
                          <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                          {"\n                "}
                          <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n                "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Rent-free loss:"}
                            </span>
                            {" 4 days gone before handover; build ends 3 days after rent starts."}
                          </span>
                          {"\n                "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 5 Nov to 5 Dec (30 d) · Handover 9 Nov · Rent 5 Dec"}
                          </span>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"\n                "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                <span style={S(Rs(v14,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                {T(v14," k.word ")}
                              </span>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n                "}
                          <span>
                            {"Line: "}
                            <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                              {"past 16-day plan"}
                            </span>
                          </span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <div role={"group"} aria-label={"Stage 2 figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n          "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <a href={R(v11," c.href ")} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," c.icon ")} size={R(v11," twenty ")} />
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                                {T(v11," c.n ")}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," c.sub ")}
                            </span>
                            {"\n              "}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"camera"}>
                          {"Open camera to retest"}
                        </__DS.Button>
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Camera first"} title={"Camera first strictly"} text={"No check result saves before its camera photo is taken. Photos stamp date, time and location; missing location keeps a draft. One capture covers checks it visibly proves."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"camera"}>
                        {"Capture check 12"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <a href={"#assignee"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Change assignee"}
                    </a>
                    {"\n          "}
                    <a href={"#how-to"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Quality SOP (v2)"}
                    </a>
                    {"\n          "}
                    <a href={"#design"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Approved design (v2)"}
                    </a>
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.7fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n            "}
                      <section id={"checks"} aria-label={"Open checks"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Open checks (2 of 12)"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Open checks"} title={"Not OK fix & PM retest"} text={"Any Not OK opens a fix task for its package owner and requires a fresh PM retest photo before signing. PM edits wrong owners only; prior Not OK removes +10."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Open checks table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr) 150px 96px","gap":"var(--sp-4)","padding":"var(--sp-2) 0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                  "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Check"}
                            </span>
                            <span role={"cell"}>
                              {"Owner"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Result"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          {Arr(R(v," todo ")).map((__it, __i) => { const v14 = { ...v, "t": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"#check"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr) 150px 96px","gap":"var(--sp-4)","alignItems":"start","minHeight":"56px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                    "}
                                <span style={S(Rs(v14,["padding-top: var(--sp-1); color: "," t.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," t.icon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," t.title ")}
                                  </span>
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v14," t.line ")}
                                  </span>
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                                  {T(v14," t.owner ")}
                                </span>
                                {"\n                    "}
                                <span style={S(Rs(v14,["font-size: var(--ft-3); font-weight: 700; color: "," t.ink ","; text-align: right"]))}>
                                  {T(v14," t.fig ")}
                                </span>
                                {"\n                  "}
                              </a>
                              </span></span>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n                "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a id={"passed"} href={"#passed"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr) 150px 96px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n                  "}
                            <span style={{"color":"var(--text-success)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"10 checks passed (stamped Tue 24 Nov)"}
                            </span>
                            {"\n                  "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"PM"}
                            </span>
                            {"\n                  "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)","textAlign":"right"}}>
                              {"OK"}
                            </span>
                            {"\n                "}
                          </a>
                          </span></span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Stage chain and references"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Hold points & Day 16 sign-off"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Stage chain and references"} title={"Hold points & Day 16 sign-off"} text={"Shows prior sign-offs and upcoming hold points on Days 1, 6, 12, 14 and 16. Early inspection is allowed once the prior stage is signed."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Prior sign-offs and next stages"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 136px minmax(0, 1fr) 186px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                  "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Stage"}
                            </span>
                            <span role={"cell"}>
                              {"Dates & reference"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Signers & proof"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 136px minmax(0, 1fr) 186px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-success)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Stage 1 (Day 1)"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {"Signed Sat 21 Nov, 16:40 IST"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","textAlign":"right"}}>
                              {"PM & contractor · 6 photos"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 136px minmax(0, 1fr) 186px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"ruler"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Stage 3 (Day 12)"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {"Due Tue 1 Dec · 3D & files"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","textAlign":"right"}}>
                              {"PM & contractor · Discrepancies"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 136px minmax(0, 1fr) 186px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Stage 4 (Day 14)"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {"Due Fri 4 Dec · Snag walk"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","textAlign":"right"}}>
                              {"PM & all vendors · Locked"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 136px minmax(0, 1fr) 186px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Stage 5 (Day 16)"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {"Plan 6 Dec · Proj 8 Dec (+2 d)"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","textAlign":"right"}}>
                              {"PM & contractor · Warnings"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 136px minmax(0, 1fr) 186px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"badge-check"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"PM sign-off (4.L)"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {"Day 16 · Sign & close Ch 4"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","textAlign":"right"}}>
                              {"PM & contractor · Ch 5"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </div>
                    {"\n\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n            "}
                      <section aria-label={"Signatures"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Signatures (4 locked)"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Stage signatures"} title={"4 slots & Stage 3 (Day 12)"} text={"PM, Main contractor, AC and CCTV slots open together once checks and retests pass (connection needed). All 4 signing opens Stage 3 (PM and main contractor), due Day 12."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Signers table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"flex","justifyContent":"space-between","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                  "}
                            <span role={"cell"}>
                              {"Signer"}
                            </span>
                            <span role={"cell"}>
                              {"Time & proof"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          {Arr(R(v," slots ")).map((__it, __i) => { const v14 = { ...v, "s": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                                {"\n                    "}
                                <span role={"cell"} style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"lock"} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <span role={"cell"} style={{"flexGrow":"1","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                  {T(v14," s.who ")}
                                </span>
                                {"\n                    "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {"Locked"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n                "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"After all 4 sign"}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                              {"Stage 3 opens (due Day 12)"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"lock"} disabled={R(v," yes ")}>
                              {"Sign Stage 2"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Activity discrepancies"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Activity warning (1)"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Activity warning"} title={"Discrepancies & warnings"} text={"Linked schedule discrepancies and unmatched activity warnings appear beside checks at every stage. They warn only and never block inspection or confirm daily updates."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <a href={"Ch4ConfirmUpdatesDesk.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"\n                "}
                          <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n                "}
                          <span style={{"flexGrow":"1"}}>
                            {"Check 7 Not OK vs activity Done"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                          </span>
                          {"\n              "}
                        </a>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Check 7 history, 5 hold points & 4.L"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.3fr)","gap":"var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Check 7 log"}
                          </span>
                          {"\n                "}
                          {Arr(R(v," events ")).map((__it, __i) => { const v14 = { ...v, "e": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)"}}>
                                {"\n                    "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," e.when ")}
                                </span>
                                {"\n                    "}
                                <span style={{"color":"var(--text-body)"}}>
                                  {T(v14," e.what ")}
                                  {" · "}
                                  {T(v14," e.proof ")}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"All 5 hold points & Day 16 sign-off"}
                          </span>
                          {"\n                "}
                          {Arr(R(v," allStages ")).map((__it, __i) => { const v14 = { ...v, "g": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <a href={"#stage"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","justifyContent":"space-between","gap":"var(--sp-4)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                                {"\n                    "}
                                <span>
                                  <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," g.name ")}
                                  </span>
                                  {" "}
                                  <span style={{"color":"var(--text-muted)"}}>
                                    {"("}
                                    {T(v14," g.line ")}
                                    {" · "}
                                    {T(v14," g.who ")}
                                    {")"}
                                  </span>
                                </span>
                                {"\n                    "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                  {T(v14," g.status ")}
                                </span>
                                {"\n                  "}
                              </a>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n              "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n        "}
                  </div>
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const dates = ["24 Oct", "9 Nov", "14 Nov", "20 Nov", "8 Dec", "11 Dec", "25 Dec", "26 Dec", "26 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [R, G, A, G, R, N, N, N, R];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 4;
  const isDone = i > 0 && i < 4;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 4 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : R,
    fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : R,
    fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i],
    nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 4/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  counts: [
    { n: "10", icon: "check", ink: G, label: "OK", sub: "Stamped Tue 24 Nov", href: "#passed", rule: "0", pad: "0" },
    { n: "1", icon: "triangle-alert", ink: R, label: "Not OK", sub: "Check 7 retest due", href: "#checks", rule: line, pad },
    { n: "1", icon: "camera", ink: A, label: "Pending", sub: "Check 12 pressure test", href: "#checks", rule: line, pad }
  ],
  todo: [
    { icon: "undo-2", ink: R, title: "Check 7: retest", line: "Fix reported 09:20 IST · fresh camera photo needed", owner: "Main contractor", fig: "Not OK" },
    { icon: "camera", ink: A, title: "Check 12: capture", line: "Plumbing pressure test · camera first", owner: "PM", fig: "Pending" }
  ],
  slots: [ { who: "The PM" }, { who: "Main contractor" }, { who: "AC vendor" }, { who: "CCTV vendor" } ],
  events: [
    { when: "Mon 23 Nov, 15:10 IST", what: "PM marked check 7 Not OK", proof: "Stamped photo" },
    { when: "Mon 23 Nov, 15:10 IST", what: "Assigned to Main contractor", proof: "Package owner" },
    { when: "Tue 24 Nov, 09:20 IST", what: "Main contractor reported fix", proof: "1 vendor photo" },
    { when: "Tue 24 Nov, 10:40 IST", what: "Waiting for PM retest", proof: "Fresh photo required" }
  ],
  allStages: [
    { name: "1. Site start (Day 1)", line: "6 checks, Day 1 · 6 photos proof", who: "PM & contractor", status: "Signed Sat 21 Nov, 16:40 IST" },
    { name: "2. First fix (Day 6)", line: "12 checks, Day 6 hold · Next Stage 3 due Day 12", who: "PM, contractor, AC, CCTV", status: "Open now" },
    { name: "3. Finishes (Day 12)", line: "10 checks, Day 12 hold · Prior sign-offs, 3D & files, discrepancies", who: "PM, main contractor", status: "Locked" },
    { name: "4. Services & testing (Day 14)", line: "10 checks, Day 14 hold snag walk · Prior sign-offs", who: "PM, all vendors", status: "Locked" },
    { name: "5. Handover (Day 16)", line: "7 checks, Day 16 plan 6 Dec vs 8 Dec proj · Prior sign-offs, warnings", who: "PM, main contractor", status: "Locked" },
    { name: "PM sign-off (Day 16, 4.L)", line: "Sign Stage 5 & authorise completion once checks pass (with contractor)", who: "PM", status: "Locked" }
  ],
  rules: [
    RL("Retest escalation & snags", "2 failed retest rounds escalate to Project Head. Construction findings resolve in quality sign-off; takeover snag closure stays independent in Chapter 5."),
    RL("Stage 3 to Stage 5", "Stage 3 (Day 12) checks finishes beside approved 3D and files; Stage 4 (Day 14) runs joint snag walk; Stage 5 (Day 16) shows planned Day 16 beside projected handover."),
    RL("Day 16 PM sign-off (4.L)", "Once Stage 5 checks pass on Day 16, PM uses Sign Stage 5 and authorise completion (with main contractor). Closes Chapter 4, opens Chapter 5 and starts the 15-day final-bill clock."),
    RL("Templates & IST", "Project Head uploads 45 checks (Excel, PDF or image, parsed) on List: Quality checklist (from Settings). How-to shows draft until Projects confirms; rule book stays in Chapter 2; IST calendar days.")
  ]
};
}
}

export default Ch4QualityDesk
