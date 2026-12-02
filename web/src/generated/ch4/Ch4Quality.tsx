// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4Quality.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4Quality"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch4Quality.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1418}

class Ch4Quality extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1418px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <a href={"Ch4Today.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                  </span>
                  {"Today"}
                </a>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Quality stage"}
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
                <div style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <div style={{"alignSelf":"stretch"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Capture not saved. Photos stay on this phone."}
                      </__DS.Alert>
                    </span>
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showOffline ") ? (<>
                {"\n      "}
                <div style={{"margin":"0 var(--sp-5)","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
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
                    {" Drafts queue on this phone; signing needs a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <div style={{"padding":"var(--sp-4) var(--sp-5) 0"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"shield-check"} title={"No checklist for this stage"}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"No quality checklist is loaded for this stage yet."}
                      </p>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n      "}
                <section aria-label={"Stage progress"} style={{"padding":"0 var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n          "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                            {T(v11," s.date ")}
                          </span>
                          {"\n              "}
                          <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                            {"\n                "}
                            <span style={S(Rs(v11,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                            {"\n                "}
                            <span style={S(Rs(v11,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                            {"\n                "}
                            <span style={S(Rs(v11,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                            {T(v11," s.name ")}
                          </span>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                            {T(v11," s.note ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <details className={"tv-fold"} style={{"padding":"0 var(--sp-3)"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n            "}
                      <span>
                        {"What the colours mean"}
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
                        <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Rent-free loss:"}
                        </span>
                        {" 4 d gone before handover; build ends 3 d after rent starts."}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 5 Nov to 5 Dec (30 d) · Handover 9 Nov · Rent 5 Dec"}
                      </span>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"\n              "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
                            </span>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span>
                          {"Line: "}
                          <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                            {"past 16-day plan"}
                          </span>
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <div style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                  {"\n\n        "}
                  <section aria-label={"Retest"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <div style={{"flexGrow":"1"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," ten ")} max={R(v," twelve ")} label={"Stage 2 First fix (Day 6): 10/12 OK"} tone={"var(--border-strong)"} />
                        </span>
                      </div>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Camera first"} title={"Camera first strictly"} text={"No check result saves before its camera photo is taken. Photos stamp date, time and location; missing location keeps a draft. Retest needs a fresh post-fix photo."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"camera"} block={R(v," yes ")}>
                        {"Open camera to retest"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} icon={"camera"} block={R(v," yes ")}>
                        {"Capture check 12"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section id={"checks"} aria-label={"Open checks"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Open checks (2)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Not OK fix and retest"} title={"Fix task & PM retest"} text={"Any Not OK check opens a fix task for its package owner and requires a fresh PM retest photo before signing. Any prior Not OK removes first-time +10."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Open quality checks table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 76px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Check"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," todo ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," t.href ")} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 76px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," t.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," t.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," t.title ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," t.line ")}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," t.ink ","; text-align: right"]))}>
                              {T(v12," t.fig ")}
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
                    <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                      {"\n            "}
                      <a href={"#assignee"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                        {"Change assignee"}
                      </a>
                      {"\n            "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                        {"\n              "}
                        <a href={"Ch4ConfirmUpdates.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","color":"var(--text-accent)","textDecoration":"none","borderBottom":"0"}}>
                          {"1 warning"}
                        </a>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Activity warning"} title={"Discrepancies & warnings"} text={"1 activity says Done while check 7 says Not OK. Linked schedule discrepancies and unmatched activity warnings show beside checks without blocking inspection or confirming daily updates."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n            "}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Signatures"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <div style={{"flexGrow":"1"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"lock"} block={R(v," yes ")} disabled={R(v," yes ")}>
                            {"Sign Stage 2"}
                          </__DS.Button>
                        </span>
                      </div>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage signatures"} title={"4 slots & Stage 3 (Day 12)"} text={"PM, Main contractor, AC and CCTV slots open together once checks and retests pass (connection needed). All 4 signing opens Stage 3 (PM and main contractor), due Day 12."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"table"} aria-label={"Prior sign-offs and next stages"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"114px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                          {"Stage 1 (Day 1)"}
                        </span>
                        <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                          {"PM & contractor · Sat 21 Nov, 16:40 IST (6 photos)"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"114px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                          {"Stage 2 (Day 6)"}
                        </span>
                        <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                          {"PM, contractor, AC, CCTV (locked)"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"114px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                          {"Stage 3 (Day 12)"}
                        </span>
                        <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                          {"Finishes vs 3D & files · Next"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"114px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                          {"Stage 4 (Day 14)"}
                        </span>
                        <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                          {"Services, testing & snag walk"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"114px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                          {"Stage 5 (Day 16)"}
                        </span>
                        <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                          {"Plan 6 Dec · Proj 8 Dec (+2 d)"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"114px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                          {"PM sign-off (4.L)"}
                        </span>
                        <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                          {"Day 16 · Sign Stage 5 & close Ch 4"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"All 5 hold points, 4.L & SOP"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        {Arr(R(v," allStages ")).map((__it, __i) => { const v13 = { ...v, "g": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <a href={"#stage"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                              {"\n                  "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," g.name ")}
                                {" · "}
                                {T(v13," g.status ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," g.line ")}
                                {" · "}
                                {T(v13," g.who ")}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)"}}>
                          {"Stage 2 signers (locked)"}
                        </span>
                        {"\n              "}
                        {Arr(R(v," slots ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"display":"flex","justifyContent":"space-between","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," s.who ")}
                              </span>
                              <span style={{"color":"var(--text-muted)"}}>
                                {"Locked (who, time & proof on sign)"}
                              </span>
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <a href={"#passed"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"10 checks passed (Tue 24 Nov)"}
                        </a>
                        {"\n              "}
                        <a href={"#design"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Open approved design (3D & files, pack v2)"}
                        </a>
                        {"\n              "}
                        <a href={"#how-to"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Open quality SOP (Stage 2 v2 · draft how-to)"}
                        </a>
                        {"\n              "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.when ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-body)"}}>
                                {T(v13," e.what ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," e.proof ")}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                </div>
                {"\n    "}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const head = "var(--text-heading)";
const dates = ["24/10", "9/11", "14/11", "20/11", "8/12", "11/12", "25/12", "26/12", "26/12"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [R, G, A, G, R, N, N, N, R];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 4;
  const isDone = i > 0 && i < 4;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 4 && !isEnd ? "var(--text-muted)" : head,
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
    ring: isCur ? c : "var(--text-muted)",
    name: names[i],
    nameInk: isCur || isEnd ? head : "var(--text-muted)",
    note: isCur ? "Day 4/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, ten: 10, twelve: 12,
  leadBold: st === "empty" ? "No checklist loaded." : "Stage 2 locked.",
  leadRest: st === "empty" ? "Nothing to capture yet." : "Retest check 7, capture check 12.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  todo: [
    { icon: "undo-2", ink: R, title: "Check 7: retest", line: "Main contractor fix 09:20 · PM retest due", fig: "Not OK", href: "#check" },
    { icon: "camera", ink: A, title: "Check 12: capture", line: "Plumbing pressure test · camera first", fig: "Pending", href: "#check" },
    { icon: "check", ink: G, title: "10 checks passed", line: "Stamped photos recorded Tue 24 Nov", fig: "OK", href: "#passed" }
  ],
  slots: [ { who: "The PM" }, { who: "Main contractor" }, { who: "AC vendor" }, { who: "CCTV vendor" } ],
  allStages: [
    { name: "1. Site start (Day 1)", line: "6 checks, Day 1 · 6 photos proof", who: "PM & contractor", status: "Signed Sat 21 Nov, 16:40 IST" },
    { name: "2. First fix (Day 6)", line: "12 checks, Day 6 hold · Next Stage 3 due Day 12", who: "PM, contractor, AC, CCTV", status: "Open now" },
    { name: "3. Finishes (Day 12)", line: "10 checks, Day 12 hold · Prior sign-offs, 3D & files, discrepancies", who: "PM, main contractor", status: "Locked" },
    { name: "4. Services & testing (Day 14)", line: "10 checks, Day 14 hold snag walk · Prior sign-offs", who: "PM, all vendors", status: "Locked" },
    { name: "5. Handover (Day 16)", line: "7 checks, Day 16 plan 6 Dec vs 8 Dec proj · Prior sign-offs, warnings", who: "PM, main contractor", status: "Locked" },
    { name: "PM sign-off (Day 16, 4.L)", line: "Sign Stage 5 & authorise completion once checks pass (with contractor)", who: "PM", status: "Locked" }
  ],
  events: [
    { when: "Mon 23 Nov, 15:10 IST", what: "PM marked check 7 Not OK", proof: "Stamped photo" },
    { when: "Mon 23 Nov, 15:10 IST", what: "Assigned to Main contractor", proof: "Package owner" },
    { when: "Tue 24 Nov, 09:20 IST", what: "Main contractor reported fix", proof: "1 vendor photo" },
    { when: "Tue 24 Nov, 10:40 IST", what: "Waiting for PM retest", proof: "Fresh camera photo needed" }
  ],
  rules: [
    RL("Hold points (Days 1, 6, 12, 14, 16)", "Five hold points run on Days 1, 6, 12, 14 and 16 (early check allowed once prior stage is signed). 2 failed rounds escalate."),
    RL("Stage 3 to Stage 5", "Stage 3 (Day 12) checks 3D and files; Stage 4 (Day 14) runs snag walk; Stage 5 (Day 16) shows plan vs projected handover."),
    RL("Day 16 PM sign-off (4.L)", "PM signs Stage 5 and authorises completion on Day 16 (with contractor). Closes Ch 4, opens Ch 5 and starts the 15-day bill clock."),
    RL("Templates & IST", "Project Head uploads 45 checks (Excel, PDF or image, parsed) on List: Quality checklist. Rule book stays in Chapter 2; all dates and times in IST.")
  ]
};
}
}

export default Ch4Quality
