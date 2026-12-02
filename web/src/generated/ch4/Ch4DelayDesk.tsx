// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4DelayDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4DelayDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch4DelayDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1228}

class Ch4DelayDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1228px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"today"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Delay record"} subtitle={Tc(v,"PM · Oakridge 5 · Tue 24 Nov 2026, 10:40 IST")} />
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
                        {"Decision was not saved. Inputs are kept on this device."}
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
                      {" Approve and reject need a connection; record stays readable below."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," leadBold ")}
                  </span>
                  {" "}
                  {T(v," leadRest ")}
                </p>
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState title={"No delay reason to decide"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Vendor reasons for missed work appear here after the miss."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"list-checks"}>
                          {"Open My Tasks"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showStage ") ? (<>
                  {"\n        "}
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
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec"}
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
                            <span style={S(Rs(v,["font-weight: 700; color: "," lineWordInk ",""]))}>
                              {T(v," lineWord ")}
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
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showDecided ") ? (<>
                  {"\n        "}
                  <section aria-label={"Decision result"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)","maxWidth":"var(--measure)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Result"}
                    </h2>
                    {"\n          "}
                    {Arr(R(v," result ")).map((__it, __i) => { const v11 = { ...v, "b": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {T(v11," b.lead ")}
                          </span>
                          {" "}
                          {T(v11," b.rest ")}
                        </span>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </section>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n        "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.7fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n\n            "}
                      <section aria-label={"Decide"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                          {"\n                "}
                          <div style={{"flex":"1 1 280px","maxWidth":"460px"}}>
                            {"\n                  "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Meter value={R(v," one ")} max={R(v," two ")} tone={"var(--border-strong)"} label={"PM decision task: 1 of 2 calendar days (due Thu 26 Nov)"} />
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"PM decision limit"} title={"PM 2-day task, sole decider"} text={"Vendor submission opens this 2-calendar-day PM decision task. PM alone approves or rejects; no Project Head approval follows. Decisions require a live connection."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," locked ")}>
                              {"Approve as PM"}
                            </__DS.Button>
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} icon={"undo-2"} disabled={R(v," locked ")}>
                              {"Request correction"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                        </div>
                        {"\n\n              "}
                        <div role={"table"} aria-label={"Delay summary table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Vendor original"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Weather"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Vendor note"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Rain halted terrace tiling"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Planned date"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Mon 23 Nov"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Vendor submitted"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Main contractor · Tue 24 Nov, 09:10 IST"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","color":"var(--text-muted)"}}>
                              <span>
                                {"Vendor & return limit"}
                              </span>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={"Vendor and return limit"} title={"No vendor or return limit"} text={"Vendor has no day limit to submit a reason or answer returned points after Request correction. The miss stays against the vendor until resubmitted and approved."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                              </span>
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"No day limit"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Proof attached"}
                            </span>
                            {"\n                  "}
                            <a href={"#photos"} role={"cell"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"2 site photos (Mon 23 Nov)"}
                            </a>
                            {"\n                "}
                          </div>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Change reason"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Change reason"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Change reason"} title={"10-reason list and weather"} text={"Change the vendor reason here while keeping their original beside it. Project Head keeps the 10 reasons in Settings; Other needs a note. In Release 1, PM decides weather in 2 days with no map lookup."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"start"}}>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"PM reason"} options={R(v," reasonOpts ")} defaultValue={"Weather"} disabled={R(v," locked ")} />
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Note"} placeholder={"Context beside reason"} disabled={R(v," locked ")} />
                          </span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Reject claim"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)","maxWidth":"560px"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Reject"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Reject claim"} title={"Rejecting a delay reason"} text={"Rejection needs a written reason and a live connection. The miss stays against the vendor while forecast dates continue from daily reports."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Rejection reason"} placeholder={"Required to reject"} multiline={R(v," yes ")} rows={R(v," two ")} disabled={R(v," locked ")} />
                        </span>
                        {"\n              "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} disabled={R(v," locked ")}>
                              {"Reject claim"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n          "}
                    </div>
                    {"\n\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","minWidth":"0"}}>
                      {"\n            "}
                      <section aria-label={"History"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"History"}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Delay history table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          {Arr(R(v," events ")).map((__it, __i) => { const v14 = { ...v, "e": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div role={"row"} style={{"display":"flex","gap":"var(--sp-3)","alignItems":"flex-start","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
                                {"\n                    "}
                                <span role={"cell"} style={S(Rs(v14,["padding-top: var(--sp-1); color: "," e.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," e.icon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                      "}
                                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," e.when ")}
                                  </span>
                                  {"\n                      "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                                    {T(v14," e.what ")}
                                    <span style={{"fontWeight":"700"}}>
                                      {T(v14," e.key ")}
                                    </span>
                                  </span>
                                  {"\n                      "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v14," e.proof ")}
                                  </span>
                                  {"\n                    "}
                                </div>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <a href={"#history"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                          </span>
                          {"\n                "}
                          <span style={{"flexGrow":"1"}}>
                            {"Earlier versions"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                          </span>
                          {"\n              "}
                        </a>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Returned points and escalation"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Returned points & escalation"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Returned points and escalation"} title={"Resubmit & 2-return escalation"} text={"After Request correction, vendor holds returned points with no day limit (miss counts until approved) for one-tap Resubmit corrections. Two returns escalate to Project Head, who sees and can raise it while PM remains sole decider."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Return and escalation status"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"108px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Vendor return"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"No day limit (counts until approved)"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"108px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Resubmit"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Blocked: unanswered point (vendor holds)"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"108px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"2 returns"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Project Head sees & raises; PM sole decider"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"reply"} disabled={R(v," yes ")}>
                              {"Resubmit corrections"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </div>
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
                  {"\n      "}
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
const isDecided = st === "decided";
const all = isDecided ? G : A;
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [all, G, A, G, G, N, N, N, all];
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
    lineIn: i === 0 ? "transparent" : all,
    fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : all,
    fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i],
    nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "D11/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty" && st !== "decided", showDecided: isDecided, showEmpty: st === "empty", showStage: st !== "empty", showAlert: st === "failed", showOffline: st === "offline",
  locked: st === "offline",
  yes: true, no: false, sixteen: 16, one: 1, two: 2,
  leadBold: st === "empty" ? "No reason waits." : (isDecided ? "Approved." : "Wall tiling missed."),
  leadRest: st === "empty" ? "Missed work opens here." : (isDecided ? "The vendor reason stands." : "Approve or reject this delay reason (due Thu 26 Nov)."),
  lineWord: isDecided ? "within 43-day plan" : "past usual, within max",
  lineWordInk: all,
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
  reasonOpts: [
    "Material not delivered on time (vendor)",
    "Not enough workers on site (vendor)",
    "Rework after a failed quality check (vendor)",
    "Site not available (landlord, mall or society stopped work)",
    "Drawing or BOQ changed after start",
    "Decision or approval from our side was late",
    "Payment from our side was late",
    "Another vendor work was not finished",
    "Weather",
    "Other (note required; PM decides whose)"
  ],
  events: [
    { icon: "alarm-clock", ink: R, when: "Mon 23 Nov", what: "Planned work ", key: "not done", proof: "Daily update Mon 23 Nov" },
    { icon: "mail", ink: muted, when: "Tue 24 Nov, 09:10 IST", what: "Vendor sent: ", key: "Weather", proof: "2 site photos attached" },
    { icon: "hourglass", ink: A, when: "Tue 24 Nov, 10:40 IST", what: "Waiting on ", key: "PM", proof: "Due Thu 26 Nov (2 d)" }
  ],
  result: [
    { lead: "Result:", rest: "PM approved the vendor reason, Weather." },
    { lead: "Holds it now:", rest: "Vendor. No Project Head approval follows." },
    { lead: "Dates:", rest: "Forecast moves by daily-report slip; planned dates stay fixed." }
  ],
  rules: [
    RL("Vendor returns (no limit)", "After Request correction, vendor holds returned points with no day limit. The miss stays against vendor until resubmitted and approved."),
    RL("Resubmit & 2-return escalation", "One-tap Resubmit corrections opens once all points have a fix or reply. Two returns alert Project Head to raise it; PM stays sole decider."),
    RL("Forecast vs planned dates", "Vendor daily reports move forecast dates and expected handover by calendar-day slip. Planned dates stay fixed."),
    RL("Weather and IST calendar", "Rejected delays stay against the vendor. Separate weather-points protection stays parked. All limits count calendar days in IST.")
  ]
};
}
}

export default Ch4DelayDesk
