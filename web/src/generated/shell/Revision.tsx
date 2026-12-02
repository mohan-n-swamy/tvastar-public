// GENERATED from "specs/004-tvastra-shared/design/canvas/Revision.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Revision"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Revision.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1500}

class Revision extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1500px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","alignSelf":"flex-start","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"Tasks"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Correct and resubmit"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  {T(v," lead ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Could not read this file"}>
                      {"Upload could not be parsed or saved. Replace with a clear Excel, PDF or image, or type a reply; draft stays saved."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"refresh-cw"} block={R(v," yes ")}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Draft kept; resubmitting waits for signal."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"undo-2"} title={"No returned work"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Returned drawings open here beside their points."}
                    </p>
                    {"\n        "}
                    <a href={"Main.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"list-checks"} block={R(v," yes ")}>
                          {"Open My Tasks"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n\n    "}
                <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n        "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                            {T(v11," s.date ")}
                          </span>
                          {"\n            "}
                          <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                            {"\n              "}
                            <span style={S(Rs(v11,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                            {"\n              "}
                            <span style={S(Rs(v11,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                            {T(v11," s.name ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                            {T(v11," s.note ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <details className={"tv-fold"}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span>
                        {"What the colours mean"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <div style={{"position":"relative","width":"100%","height":"18px"}}>
                        {"\n            "}
                        <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {Tc(v,"Westside 4 · 16-day build (Day 1 to Day 16) follows M2, handover, Design Pack and Ch 3 POs & advances.")}
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"\n            "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Returned work"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div role={"table"} aria-label={"Returned metadata"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-danger)","fontWeight":"700"}}>
                        {"1 day late"}
                      </span>
                      <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                        {"Due Mon 23 Nov, 10:40"}
                      </span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Version"}
                      </span>
                      <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                        {"v3 draft · Round 2"}
                      </span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Scope"}
                      </span>
                      <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                        {"Sheets A-04, MEP-02, EL-01"}
                      </span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Meter value={R(v," one ")} max={R(v," one ")} tone={"danger"} label={"2/1 d (1 d late)"} />
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Project Head direction"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Direction"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Project Head direction"} title={"Advice on record"} text={"Recorded Mon 23 Nov, 16:20 after 2 returns. Applies on Ch 2 returns and twice-returned Day 1 to Day 16 daily updates. Advice on record; PM still confirms."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Direction details"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"padding":"var(--sp-1) 0","fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                      <span role="cell">{"Keep phlebotomy bay 1.8 m; route fresh-air duct inside service shaft."}</span>
                    </div>
                    {"\n        "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"#direction-log"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                      </span>
                      {"Escalation record"}
                    </a>
                    </span></span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Points to fix"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Points ("}
                      {T(v," answered ")}
                      {")"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Points to fix"} title={"Upload, parse & confirm"} text={"Upload Excel, PDF or image to parse and fill values for one-tap resubmit, or enter a reply. No line-by-line typing; fix only returned parts."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Open point"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div role={"row"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Point 3: Sheet EL-01 & BOQ update"}
                      </span>
                      {"\n          "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {"Earthing pit missing on v2 (PM, Fri 20 Nov · No rule written)."}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} block={R(v," yes ")}>
                          {"Upload Excel, PDF or image"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                      <div role={"cell"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={S(Rs(v,["font-size: var(--ft-3); font-weight: 700; color: "," parseInk ",""]))}>
                          {T(v," parseHead ")}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {T(v," parseBody ")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Input label={"Reply to point 3"} multiline={R(v," yes ")} rows={R(v," two ")} defaultValue={R(v," p3Reply ")} placeholder={"Upload Excel, PDF or image, or type reply"} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Answered (2/3 earlier)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Point 1 (A-04 & BOQ):"}
                        </span>
                        {" A-04_v3.pdf & BOQ_v3.xlsx parsed (1.8 m bay, 14 items filled)."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Point 2 (MEP-02):"}
                        </span>
                        {" Reply entered (duct rerouted in shaft)."}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Resubmit version 3"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Resubmit v3"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Agency score effect"} title={"Agency revision points"} text={"Agency view only: every revision loses points set by Project Head in Settings. Blocked while a point has no readable file or reply; server receipt sets time."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Reason"} multiline={R(v," yes ")} rows={R(v," two ")} defaultValue={"Updated A-04 bay width and MEP-02 shaft route per Project Head direction."} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," blocked ")}>
                      {"Confirm & resubmit v3"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Versions (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Fri 20 Nov · v2 returned:"}
                        </span>
                        {" 3 points on A-04, MEP-02, EL-01."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                          {"Thu 19 Nov · Approvals stand:"}
                        </span>
                        {" Signage and lighting approved by Retail Head."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Wed 18 Nov · v1 returned:"}
                        </span>
                        {" 2 points on reception (resolved in v2)."}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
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
                    <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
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
              <PhoneNav active={"tasks"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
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
  { name: "Start", date: "20/10", st: "done" },
  { name: "Site", date: "6/11", st: "done" },
  { name: "Design", date: "8/11", st: "now", note: "12 d" },
  { name: "Buy", date: "12/11", st: "todo" },
  { name: "Build", date: "28/11", st: "todo" },
  { name: "Go-live", date: "2/12", st: "todo" },
  { name: "Closure", date: "16/12", st: "todo" },
  { name: "Live", date: "17/12", st: "todo" },
  { name: "End", date: "17/12", st: "todo" }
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
const isFailed = state === "failed";
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, one: 1, two: 2, sixteen: 16,
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed, isOffline: state === "offline",
  lead: state === "empty" ? "Nothing returned." : (isFailed ? "Could not read file · Retry." : "3/3 parsed · 1 d late."),
  answered: isFailed ? "2/3" : "3/3",
  blocked: isFailed || state === "offline",
  parseInk: isFailed ? bad : ok,
  parseHead: isFailed ? "Could not read this file (EL-01_scan.pdf)" : "Parsed: EL-01_v3.pdf & BOQ_v3.xlsx",
  parseBody: isFailed ? "Upload a clearer Excel, PDF or image, or type a reply." : "Earthing pit: 1.5 m NE · 14 BOQ items filled · Ready",
  p3Reply: isFailed ? "" : "Parsed from EL-01_v3.pdf: earthing pit added 1.5 m NE.",
  stages,
  legend: [
    { fill: ok, ring: ok, word: "On pace" },
    { fill: warn, ring: warn, word: "Past usual" },
    { fill: bad, ring: bad, word: "Past max" },
    { fill: "var(--surface-page)", ring: faint, word: "Ahead" }
  ],
  rules: [
    RL("Parsed uploads", "Upload Excel, PDF or image; tool parses values for one-tap resubmit with no row typing. Unreadable files show Could not read this file."),
    RL("Governing rules", "Points without a written rule go to the architect as rules to propose. Reviewer still decides if the fix passes."),
    RL("Unaffected approvals", "Only the requesting approver and approvers whose sheets changed review again."),
    RL("Clocks & Day 1 to Day 16", "Ch 2 resubmit limit is 1 d (IST). Twice-returned Day 1 to Day 16 daily updates go to Project Head for direction on any day.")
  ]
};
}
}

export default Revision
