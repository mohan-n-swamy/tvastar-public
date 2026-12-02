// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4ConfirmUpdates.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4ConfirmUpdates"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch4ConfirmUpdates.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1424}

class Ch4ConfirmUpdates extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1424px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                  </span>
                  {"My Tasks"}
                </a>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Confirm daily updates"}
                </h1>
                {"\n      "}
                {R(v," showMain ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Confirm 3 updates by 12:00 IST."}
                    </span>
                    {Tc(v," Midtown 3 overdue.")}
                  </p>
                  {"\n      "}
                </>) : null}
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
                        {"Your decision was not saved. Inputs stay on this phone."}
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
                    {" Confirming needs a connection; saved evidence stays readable."}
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
                    <__DS.EmptyState icon={"clipboard-check"} title={"No updates wait for you"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Vendor daily updates appear here. Confirm each by 12:00 IST next day."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"list-checks"}>
                          {"Back to My Tasks"}
                        </__DS.Button>
                      </span>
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
                        {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec"}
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
                            {"past 43-day plan"}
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
                  <section aria-label={"Review first"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <div style={{"flexGrow":"1"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")} disabled={R(v," showOffline ")}>
                            {"Confirm reviewed selection"}
                          </__DS.Button>
                        </span>
                      </div>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Confirm reviewed selection"} title={"Explicit confirmation"} text={"Check evidence before selecting. One confirm decides every ticked update; silence never confirms. Gantt updates already on report receipt; confirming counts activities and needs a live connection."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} icon={"undo-2"} block={R(v," yes ")} disabled={R(v," showOffline ")}>
                        {"Request correction"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Evidence"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Evidence"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Evidence"} title={"Shared photos and review"} text={"A photo covers multiple daily activities only when ticked visible; otherwise each activity needs its own stamped photo. Request correction is the only photo review act."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Update evidence table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"102px minmax(0, 1fr)","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"}>
                          {"Item"}
                        </span>
                        <span role={"cell"}>
                          {"Reported"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," evidence ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"102px minmax(0, 1fr)","gap":"var(--sp-3)","alignItems":"baseline","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," e.k ")}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 600; color: "," e.ink ",""]))}>
                              {T(v12," e.v ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <a href={"PhotoReview.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                      </span>
                      {"\n            "}
                      <span style={{"flexGrow":"1"}}>
                        {"Daily photos (6)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </a>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Delay reason"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Delay reason"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Delay reason"} title={"10-reason list and weather"} text={"Vendor original stays beside your pick. Project Head keeps the 10 reasons in Settings; Other requires a note. In Release 1, PM decides weather in 2 calendar days with no map lookup."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"PM reason"} options={R(v," delayOpts ")} defaultValue={"Material not delivered on time (vendor)"} />
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={"Note"} defaultValue={"Tiles arrived 1 day late at site"} placeholder={"Context beside reason"} />
                    </span>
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
                          {"Queue & send-back (3)"}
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
                        {Arr(R(v," queue ")).map((__it, __i) => { const v13 = { ...v, "q": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Checkbox label={R(v13," q.store ")} hint={R(v13," q.report ")} />
                              </span>
                              {"\n                  "}
                              <span style={S(Rs(v13,["font-size: var(--ft-3); font-weight: 600; color: "," q.dueInk ",""]))}>
                                {T(v13," q.due ")}
                                {" · "}
                                {T(v13," q.facts ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)"}}>
                          {Tc(v,"Points to send back (Midtown 3)")}
                        </span>
                        {"\n              "}
                        {Arr(R(v," points ")).map((__it, __i) => { const v13 = { ...v, "pt": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Checkbox label={R(v13," pt.label ")} hint={R(v13," pt.hint ")} />
                            </span>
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
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Returned & missing (3)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"\n              "}
                        <span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Oakridge 5 (Rev 1):")}
                          </span>
                          {" 2 returned points replied; vendor held 6 h, PM held 3 h."}
                        </span>
                        {"\n              "}
                        <span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Not reported today (4 of 7 in):"}
                          </span>
                          {Tc(v," Oakridge 5, Northwood 1, Greenwood 6.")}
                        </span>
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
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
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
    note: isCur ? "D11/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  delayOpts: [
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
  evidence: [
    { k: "Store & vendor", v: "Midtown 3 · Main contractor", ink: head },
    { k: "Received (IST)", v: "Sun 22 Nov, 20:15 IST", ink: head },
    { k: "Confirm due", v: "Mon 23 Nov, 12:00 IST (1 d overdue)", ink: R },
    { k: "Activity status", v: "4 of 6 activities done", ink: G },
    { k: "Manpower", v: "14 workers (+3 vs prior day)", ink: head },
    { k: "Hindrance", v: "Material late (blocks 1, no photo)", ink: A },
    { k: "Photos", v: "6 stamped (15:10 to 17:40 IST; 1 shared)", ink: head },
    { k: "Vendor wrote", v: "Weather (original kept)", ink: head }
  ],
  queue: [
    { store: "Midtown 3 · Main contractor", report: "Sun 22 Nov, received 20:15 IST", due: "Overdue (Mon 23 Nov, 12:00 IST)", dueInk: R, facts: "4/6 done · 14 workers · Material late · 6 photos" },
    { store: "Westside 4 · AC vendor", report: "Mon 23 Nov, received 20:03 IST", due: "Due Tue 24 Nov, 12:00 IST", dueInk: head, facts: "5/5 done · 22 workers · No hindrance · 8 photos" },
    { store: "Parkside 2 · CCTV vendor", report: "Mon 23 Nov, received 21:18 IST", due: "Due Tue 24 Nov, 12:00 IST", dueInk: head, facts: "3/4 done · 9 workers · Access wait · 4 photos" }
  ],
  points: [
    { label: "Photos", hint: "6 photos" },
    { label: "Status", hint: "4 of 6 activities done" },
    { label: "Manpower", hint: "14 workers" },
    { label: "Hindrance", hint: "Material not delivered on time (vendor)" }
  ],
  rules: [
    RL("Next-day 12:00 IST limit", "PM confirms daily updates by 12:00 IST next day. Overdue tasks escalate via Slack and in-tool list. Original deadlines stay."),
    RL("Corrections and Project Head", "Only ticked points return; unaffected decisions stand. After 2 revisions, Project Head may give advice; PM still confirms."),
    RL("Calendar, OOO and Stage 5", "Limits count calendar days in IST. Away owners route to reporting manager. Unconfirmed reports do not block Stage 5.")
  ]
};
}
}

export default Ch4ConfirmUpdates
