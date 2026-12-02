// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4ConfirmUpdatesDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4ConfirmUpdatesDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './Ch4ConfirmUpdatesDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1748}

class Ch4ConfirmUpdatesDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1748px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"today"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Confirm daily updates"} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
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
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Your decision was not saved. Inputs are kept on this device."}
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
                      {" Confirming needs a connection; saved evidence stays readable below."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"No updates wait for you"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Vendor daily updates appear here. Confirm each by 12:00 IST next day."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"list-checks"}>
                          {"Back to My Tasks"}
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
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Confirm 3 updates by 12:00 IST."}
                    </span>
                    {Tc(v," Midtown 3 is 1 day overdue.")}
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
                            <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                              {"past 43-day plan"}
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
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","flexWrap":"wrap","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)","padding":"var(--sp-4) 0"}}>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3 · Main contractor · Sun 22 Nov")}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Received 20:15 IST · "}
                        <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                          {"Overdue (due Mon 23 Nov, 12:00 IST)"}
                        </span>
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                      {"\n            "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} disabled={R(v," showOffline ")}>
                            {"Confirm reviewed selection"}
                          </__DS.Button>
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Confirm reviewed selection"} title={"Explicit confirmation"} text={"Check evidence before selecting. One confirm decides every ticked update; silence never confirms. Gantt updates already on report receipt; confirming counts activities and needs a live connection."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n            "}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"undo-2"} disabled={R(v," showOffline ")}>
                          {"Request correction"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 2fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n\n            "}
                      <section aria-label={"Evidence"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                          {"\n                "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            {"\n                  "}
                            <span>
                              {"Evidence (6 photos)"}
                            </span>
                            {"\n                  "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={"Evidence"} title={"Shared photos and review"} text={"A photo covers multiple daily activities only when ticked visible; otherwise each activity needs its own stamped photo. Request correction is the only photo review act."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                            </span>
                            {"\n                "}
                          </h2>
                          {"\n                "}
                          <a href={"PhotoReviewDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                            </span>
                            {"Open Daily photos"}
                          </a>
                          {"\n              "}
                        </div>
                        {"\n\n              "}
                        <div role={"table"} aria-label={"Photo proof"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-4)"}}>
                          {"\n                "}
                          {Arr(R(v," photos ")).map((__it, __i) => { const v14 = { ...v, "p": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div role={"row"} style={{"border":"1px solid var(--border-default)","background":"var(--surface-sunken)","display":"flex","flexDirection":"column"}}>
                                {"\n                    "}
                                <div role={"cell"} style={{"aspectRatio":"4 / 3","display":"flex","flexDirection":"column","alignItems":"center","justifyContent":"center","gap":"var(--sp-2)","borderBottom":"1px solid var(--border-subtle)","color":"var(--text-muted)"}}>
                                  {"\n                      "}
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"camera"} size={R(v14," twenty ")} />
                                  </span>
                                  {"\n                      "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-muted)"}}>
                                    {T(v14," p.tag ")}
                                  </span>
                                  {"\n                    "}
                                </div>
                                {"\n                    "}
                                <div role={"cell"} style={{"padding":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                      "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," p.act ")}
                                  </span>
                                  {"\n                      "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v14," p.stamp ")}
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
                        {"\n\n              "}
                        <div role={"table"} aria-label={"Evidence summary table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                  "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Reported"}
                            </span>
                            <span role={"cell"}>
                              {"Proof"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          {Arr(R(v," evidence ")).map((__it, __i) => { const v14 = { ...v, "e": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                {"\n                    "}
                                <span role={"cell"} style={S(Rs(v14,["color: "," e.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," e.icon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," e.lead ")}
                                </span>
                                {"\n                    "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                  {T(v14," e.proof ")}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Delay reason"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                          {"\n                "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            {"\n                  "}
                            <span>
                              {"Delay reason"}
                            </span>
                            {"\n                  "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={"Delay reason"} title={"10-reason list and weather"} text={"Vendor original stays beside your pick. Project Head keeps the 10 reasons in Settings; Other requires a note. In Release 1, PM decides weather in 2 calendar days with no map lookup."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                            </span>
                            {"\n                "}
                          </h2>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {"Vendor wrote: "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Weather"}
                            </span>
                          </span>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"start"}}>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"PM reason"} options={R(v," delayOpts ")} defaultValue={"Material not delivered on time (vendor)"} />
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Note"} defaultValue={"Tiles arrived 1 day late at site"} placeholder={"Context beside reason"} />
                          </span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Pending queue"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Queue (3)"}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Pending updates table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr) 170px 96px","gap":"var(--sp-4)","padding":"var(--sp-2) 0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                  "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Update"}
                            </span>
                            <span role={"cell"}>
                              {"Due"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Evidence"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          {Arr(R(v," queue ")).map((__it, __i) => { const v14 = { ...v, "q": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr) 170px 96px","gap":"var(--sp-2) var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                {"\n                    "}
                                <span role={"cell"} style={S(Rs(v14,["padding-top: var(--sp-1); color: "," q.dueInk ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," q.dueIcon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Checkbox label={R(v14," q.store ")} hint={R(v14," q.report ")} />
                                  </span>
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v14," q.facts ")}
                                  </span>
                                </div>
                                {"\n                    "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," q.dueInk ",""]))}>
                                  {T(v14," q.due ")}
                                </span>
                                {"\n                    "}
                                <a href={"#open"} role={"cell"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","justifyContent":"flex-end","whiteSpace":"nowrap","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                  {"Open"}
                                </a>
                                {"\n                    "}
                                <div role={"cell"} style={{"gridColumn":"2 / -1","minWidth":"0"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <StageLine size={"row"} at={"build"} whole={R(v14," q.whole ")} theme={R(v14," theme ")} commercialAllowed={Boolean(v14.__commercialAllowed)} />
                                  </span>
                                </div>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n          "}
                    </div>
                    {"\n\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n\n            "}
                      <section aria-label={"Points to send back"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Send-back points"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Send-back points"} title={"Return only ticked points"} text={"Only ticked points return to the vendor; unaffected decisions stay. After 2 revisions, Project Head may record a direction as advice while the PM still confirms."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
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
                      </section>
                      {"\n\n            "}
                      <section aria-label={"Not yet reported today"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Not reported today (4 of 7 in)"}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Missing reports table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          {Arr(R(v," missing ")).map((__it, __i) => { const v14 = { ...v, "m": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                                {"\n                    "}
                                <span role={"cell"} style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"clock"} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <span role={"cell"} style={{"flexGrow":"1","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," m.store ")}
                                </span>
                                {"\n                    "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {"Missing"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n\n            "}
                      <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                        {"\n              "}
                        <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {Tc(v,"Returned: Oakridge 5 (Rev 1)")}
                          </span>
                          {"\n                "}
                          <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                        </summary>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                          {"\n                "}
                          <div style={{"display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                            <span style={{"color":"var(--text-muted)"}}>
                              {"Time held"}
                            </span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Vendor 6 h · PM 3 h"}
                            </span>
                          </div>
                          {"\n                "}
                          {Arr(R(v," timeline ")).map((__it, __i) => { const v14 = { ...v, "t": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," t.when ")}
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                                  {T(v14," t.what ")}
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v14," t.proof ")}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)"}}>
                            {"Both returned points have replies."}
                          </span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </details>
                      {"\n\n          "}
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
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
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
    note: isCur ? "D11/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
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
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  photos: [
    { tag: "1 of 6 · GPS 12m", act: "Floor tiling bay A", stamp: "Sun 22 Nov, 15:10 IST" },
    { tag: "2 of 6 · GPS 9m", act: "Wall putty coat 1", stamp: "Sun 22 Nov, 16:05 IST" },
    { tag: "3 of 6 · Shared (2)", act: "2 activities ticked", stamp: "Sun 22 Nov, 16:45 IST" }
  ],
  evidence: [
    { icon: "briefcase", ink: muted, lead: "Main contractor · 22 Nov, 20:15 IST", proof: "Due Mon 23 Nov, 12:00 IST (1 d overdue)" },
    { icon: "check", ink: G, lead: "Activity status: 4 of 6 activities done", proof: "Photo 3 covers 2 ticked activities" },
    { icon: "users", ink: muted, lead: "Manpower: 14 workers (+3 vs prior day)", proof: "Vendor daily report" },
    { icon: "triangle-alert", ink: A, lead: "Hindrance: material late (blocks 1)", proof: "No photo attached" },
    { icon: "camera", ink: muted, lead: "6 stamped photos (15:10 to 17:40 IST)", proof: "Capture time, GPS and sender stamped" }
  ],
  queue: [
    { store: "Midtown 3 · Main contractor", report: "Sun 22 Nov · Received 20:15 IST", due: "Overdue (Mon 23 Nov, 12:00 IST)", dueIcon: "alarm-clock", dueInk: R, whole: "r", facts: "4/6 done · 14 workers · Material late · 6 photos" },
    { store: "Westside 4 · AC vendor", report: "Mon 23 Nov · Received 20:03 IST", due: "Due Tue 24 Nov, 12:00 IST", dueIcon: "sun", dueInk: head, whole: "a", facts: "5/5 done · 22 workers · No hindrance · 8 photos" },
    { store: "Parkside 2 · CCTV vendor", report: "Mon 23 Nov · Received 21:18 IST", due: "Due Tue 24 Nov, 12:00 IST", dueIcon: "sun", dueInk: head, whole: "a", facts: "3/4 done · 9 workers · Access wait · 4 photos" }
  ],
  points: [
    { label: "Photos", hint: "6 photos" },
    { label: "Status", hint: "4 of 6 done" },
    { label: "Manpower", hint: "14 workers" },
    { label: "Hindrance", hint: "Material late" }
  ],
  timeline: [
    { when: "Fri 20 Nov, 17:10 IST", what: "Vendor sent report", proof: "5 photos and manpower" },
    { when: "Sat 21 Nov, 09:30 IST", what: "PM returned 2 points", proof: "Photo 2 missed pour" },
    { when: "Sat 21 Nov, 15:00 IST", what: "Vendor replied to both", proof: "1 new photo and 1 reply" }
  ],
  missing: [ { store: "Oakridge 5" }, { store: "Northwood 1" }, { store: "Greenwood 6" } ],
  rules: [
    RL("Deadlines and escalation", "PM confirms each daily update by 12:00 IST next day. Overdue confirmations escalate via Slack and the in-tool list. Original deadlines stay across revisions."),
    RL("Calendar, OOO and Stage 5", "All limits count calendar days in IST. Away owner routes to reporting manager while keeping original owner and confirmer. Historical unconfirmed reports do not block Stage 5.")
  ]
};
}
}

export default Ch4ConfirmUpdatesDesk
