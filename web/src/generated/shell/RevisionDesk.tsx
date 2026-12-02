// GENERATED from "specs/004-tvastra-shared/design/canvas/RevisionDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "RevisionDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Meter, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './RevisionDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1510}

class RevisionDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1510px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Design agency"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Correct and resubmit"} subtitle={Tc(v,"Design agency · Westside 4 · Tue 24 Nov 2026, 10:40 IST")} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"MainDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"My Tasks"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Resubmission not saved. Uploaded files, parsed values, replies and reason stay on your draft."}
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
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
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
                      {" Draft saved locally; resubmitting needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","color":"var(--text-heading)"}}>
                    {"Nothing returned right now."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"undo-2"} title={"No returned work"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"Returned design packs, parsed files or daily updates open here beside their points."}
                      </p>
                      {"\n          "}
                      <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"md"} icon={"list-checks"}>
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
                      {"3 points to fix"}
                    </span>
                    {Tc(v," on Westside 4. ")}
                    {T(v," leadTail ")}
                  </p>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"list"} aria-label={"Store stages"} style={{"flexGrow":"1","display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                        {"\n            "}
                        {Arr(R(v," stages ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                                {T(v13," s.date ")}
                              </span>
                              {"\n                "}
                              <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                                {T(v13," s.name ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                                {T(v13," s.note ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage line"} title={"1-day agency clock"} text={"Only Chapter 2 agency work has a 1-calendar-day limit. Up to 3 days of design revisions come out of the 5-day buffer."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <details className={"tv-fold"}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span>
                          {"Stage legend"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <div style={{"position":"relative","width":"100%","height":"18px"}}>
                          {"\n              "}
                          <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Buffer 3 of 5 d left"}
                          </span>
                          {"\n              "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                <span style={S(Rs(v14,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                {T(v14," k.word ")}
                              </span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.65fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n\n          "}
                      <section aria-label={"Returned work"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div role={"table"} aria-label={"Returned work summary"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-5)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Status"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-danger)"}}>
                              {"1 day late"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Due Mon 23 Nov, 10:40"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Submission"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Drawings v3 draft"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Round 2 · Returned Fri 20 Nov"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Changed scope"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"3 sheets"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"A-04, MEP-02, EL-01"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," one ")} max={R(v," one ")} tone={"danger"} label={"2/1 d (1 d late)"} />
                        </span>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Points to fix"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Points to fix ("}
                            {T(v," answered ")}
                            {")"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Points to fix"} title={"Upload to parse or reply"} text={"Upload Excel, PDF or image to parse values for one-tap confirm, or type a reply; no completion ticks. Fix only returned parts; unwritten rules go to the architect."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Points table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," points ")).map((__it, __i) => { const v14 = { ...v, "p": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," p.num ")}
                                    {" · "}
                                    {T(v14," p.part ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={S(Rs(v14,["font-size: var(--ft-3); font-weight: 700; color: "," p.stateInk ","; white-space: nowrap"]))}>
                                    {T(v14," p.stateText ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                  {T(v14," p.reason ")}
                                </span>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {"\n                    "}
                                  <span>
                                    {"PM · Fri 20 Nov · "}
                                    {T(v14," p.rule ")}
                                  </span>
                                  {"\n                    "}
                                  <a href={"#sheet-proof"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                    {T(v14," p.proofLabel ")}
                                  </a>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"grid","gridTemplateColumns":"260px minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"start"}}>
                                  {"\n                    "}
                                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","alignItems":"flex-start"}}>
                                    {"\n                      "}
                                    <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)","overflowWrap":"anywhere"}}>
                                      {T(v14," p.fileName ")}
                                    </span>
                                    {"\n                      "}
                                    <span style={S(Rs(v14,["display: inline-flex; align-items: flex-start; gap: var(--sp-2); font-size: var(--ft-3); line-height: 1.272; color: "," p.parseInk ",""]))}>
                                      <span style={{"flexShrink":"0","display":"inline-flex","paddingTop":"1px"}}>
                                        <span className="sc-host-x" style={{ display: "contents" }}>
                                          <__DS.Icon name={R(v14," p.parseIcon ")} size={R(v14," sixteen ")} />
                                        </span>
                                      </span>
                                      <span>
                                        {T(v14," p.parseText ")}
                                      </span>
                                    </span>
                                    {"\n                      "}
                                    <span className="sc-host-x" style={{ display: "contents" }}>
                                      <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"}>
                                        {T(v14," p.attachLabel ")}
                                      </__DS.Button>
                                    </span>
                                    {"\n                    "}
                                  </div>
                                  {"\n                    "}
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Input label={R(v14," p.replyLabel ")} multiline={R(v14," yes ")} rows={R(v14," two ")} defaultValue={R(v14," p.reply ")} placeholder={R(v14," p.placeholder ")} />
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Project Head direction"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Project Head direction (2 returns)"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Project Head direction"} title={"Advice on record"} text={"Recorded Mon 23 Nov, 16:20 IST. Direction is advice on record, not approval; the PM still confirms on resubmit."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Direction record"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"fontSize":"var(--ft-4)","color":"var(--text-heading)"}}>
                            <span role="cell">{"Keep phlebotomy bay at "}</span>
                            <span role={"cell"} style={{"fontWeight":"700"}}>
                              {"1.8 m"}
                            </span>
                            <span role="cell">{"; route fresh-air duct inside service shaft."}</span>
                          </div>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#direction-log"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                            </span>
                            {"Open escalation record"}
                          </a>
                          </span></span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n          "}
                      <section aria-label={"Resubmit version 3"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Resubmit v3"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Agency revision points"} title={"Agency score effect"} text={"Agency view only: every revision loses points from Settings (effective date shown once loaded). Complete server receipt sets submission time; next holder is PM."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Reason"} multiline={R(v," yes ")} rows={R(v," three ")} defaultValue={"Updated A-04 bay width and MEP-02 shaft route per direction."} />
                        </span>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} disabled={R(v," blocked ")}>
                              {"Resubmit corrected work"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {T(v," blockHead ")}
                        </span>
                        {"\n            "}
                        <a href={"MainDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                          </span>
                          {"Keep draft"}
                        </a>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"\n              "}
                          <span>
                            {"Earlier versions (3)"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                          {"\n            "}
                        </summary>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"\n              "}
                          <div>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Fri 20 Nov · v2 returned:"}
                            </span>
                            {" 3 points on A-04, MEP-02, EL-01 (1 d limit)."}
                          </div>
                          {"\n              "}
                          <div>
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {"Thu 19 Nov · Approvals stand:"}
                            </span>
                            {" Signage and lighting approved by Retail Head."}
                          </div>
                          {"\n              "}
                          <div>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Wed 18 Nov · v1 returned:"}
                            </span>
                            {" 2 points on reception (resolved in v2)."}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </details>
                      {"\n        "}
                    </div>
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
const ok = "var(--text-success)", warn = "var(--text-accent)", bad = "var(--text-danger)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)", edgeCol = "var(--border-subtle)";
const state = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
const raw = [
  { name: "Start", date: "20 Oct", st: "done" },
  { name: "Site", date: "6 Nov", st: "done" },
  { name: "Design", date: "8 Nov", st: "now", note: "12 d" },
  { name: "Buy", date: "13 Nov", st: "todo" },
  { name: "Build", date: "29 Nov", st: "todo" },
  { name: "Go-live", date: "6 Dec", st: "todo" },
  { name: "Closure", date: "20 Dec", st: "todo" },
  { name: "Live", date: "21 Dec", st: "todo" },
  { name: "End", date: "21 Dec", st: "todo" }
];
const stages = raw.map((s, i) => {
  const isNow = s.st === "now", isDone = s.st === "done";
  const ring = isNow ? ok : (isDone ? ok : faint);
  const fill = isDone || isNow ? ok : "var(--surface-page)";
  return {
    name: s.name, date: s.date, note: s.note || "",
    dateInk: isNow ? head : (isDone ? muted : faint),
    nameInk: isNow ? head : muted,
    ring, fill,
    dot: isNow ? "11px" : "8px", dotW: isNow ? "11px" : "8px", round: "50%",
    edge: isDone || isNow ? "0" : "1.5px solid " + faint,
    halo: isNow ? "3px solid var(--surface-inset)" : "0",
    lineIn: i === 0 ? "transparent" : (isDone || isNow ? ok : edgeCol),
    lineOut: i === raw.length - 1 ? "transparent" : (isDone ? ok : edgeCol),
    fadeIn: i === 0 ? "0" : "1", fadeOut: i === raw.length - 1 ? "0" : "1"
  };
});
const p3Done = state === "failed";
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, one: 1, two: 2, three: 3, sixteen: 16,
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  leadTail: p3Done ? "All 3 answered. Resubmit again." : "Point 3 unreadable.",
  answered: p3Done ? "3/3" : "2/3",
  blocked: !p3Done,
  blockHead: p3Done ? "All 3 answered. Next holder: PM." : "Blocked: point 3 needs file or reply.",
  stages,
  legend: [
    { fill: ok, ring: ok, word: "On pace" },
    { fill: warn, ring: warn, word: "Past usual" },
    { fill: bad, ring: bad, word: "Past max" },
    { fill: "var(--surface-page)", ring: faint, word: "Ahead" }
  ],
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] }
  ],
  points: [
    {
      num: "Point 3 of 3", part: "Sheet EL-01, earthing pit callout",
      reason: "Earthing pit location missing from updated electrical layout on v2.",
      rule: "No rule written", proofLabel: "Open sheet EL-01 v2",
      stateInk: p3Done ? ok : bad, stateText: p3Done ? "Answered (parsed)" : "Open",
      fileName: p3Done ? "EL-01_v3.pdf" : "EL-01_scan.pdf",
      parseIcon: p3Done ? "file-check" : "triangle-alert",
      parseInk: p3Done ? ok : bad,
      parseText: p3Done ? "Parsed: EL-01 v3 · Earthing pit marked" : "Could not read this file. Re-upload or reply.",
      attachLabel: p3Done ? "Replace file" : "Upload file",
      replyLabel: "Reply to point 3", reply: p3Done ? "Added earthing pit callout on sheet EL-01." : "",
      placeholder: "Or type a reply if not uploading"
    },
    {
      num: "Point 1 of 3", part: "Sheet A-04, phlebotomy bay width",
      reason: "Bay width dropped to 1.5 m on v2, leaving no room for chair and trolley.",
      rule: "No rule written", proofLabel: "Open sheet A-04 v2",
      stateInk: ok, stateText: "Answered (parsed)",
      fileName: "A-04_phlebotomy_v3.pdf",
      parseIcon: "file-check", parseInk: ok,
      parseText: "Parsed: A-04 v3 · Bay 1.8 m (1-tap confirm)",
      attachLabel: "Replace file",
      replyLabel: "Reply to point 1 (optional)", reply: "",
      placeholder: "Optional note for PM"
    },
    {
      num: "Point 2 of 3", part: "Sheet MEP-02, fresh-air duct route",
      reason: "Duct crosses main ceiling drop and lowers clearance below soffit line.",
      rule: "No rule written", proofLabel: "Open sheet MEP-02 v2",
      stateInk: ok, stateText: "Answered (reply)",
      fileName: "No file uploaded",
      parseIcon: "file-text", parseInk: muted,
      parseText: "Excel, PDF or image parsed on upload",
      attachLabel: "Upload file",
      replyLabel: "Reply to point 2", reply: "Rerouted fresh-air duct inside service shaft per Project Head direction.",
      placeholder: "Explain correction"
    }
  ],
  rules: [
    RL("Day 1 to Day 16 & clocks", "Only Ch 2 agency work has a 1-day limit. Daily updates returned twice escalate to Project Head on any day of Day 1 to Day 16; PM still confirms."),
    RL("Parsed uploads & responses", "Uploaded Excel, PDF or image files parse for 1-tap confirm; unreadable files ask for re-upload or reply. Resubmit blocks only if neither is present."),
    RL("Unaffected approvals", "Only requesting or affected approvers review again; unaffected approvals stand unless those sheets change."),
    RL("Drafts, receipt & IST", "Leaving keeps your draft without resubmitting. Complete server receipt sets submission time. All limits count calendar days in IST.")
  ]
};
}
}

export default RevisionDesk
