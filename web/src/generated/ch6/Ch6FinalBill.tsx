// GENERATED from "specs/010-tvastra-ch6/design/canvas/Ch6FinalBill.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch6FinalBill"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch6FinalBill.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1580}

class Ch6FinalBill extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1580px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                <span>
                  {"My Tasks"}
                </span>
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Final bill"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Could not read this file"}>
                      {"Upload a clearer Excel, PDF or image; earlier files stay on this phone."}
                    </__DS.Alert>
                  </span>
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
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Upload queued on phone. Counts only when received."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"receipt-indian-rupee"} title={"No final bill yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Upload final bill and JMR after Day 16 sign-off."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"list-checks"}>
                        {"Open My Tasks"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n    "}
                <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","margin":"0 calc(var(--sp-4) * -1)"}}>
                  {"\n      "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n        "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; letter-spacing: -0.02em; color: "," s.dateInk ","; white-space: nowrap"]))}>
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
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; letter-spacing: -0.02em; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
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
                  <div style={{"padding":"0 var(--sp-4)","display":"flex","alignItems":"center","justifyContent":"space-between"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"flexGrow":"1"}}>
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)","borderTop":"1px solid var(--border-subtle)"}}>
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
                          {" 4 days gone before handover; build ended 3 days after rent started."}
                        </span>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"\n              "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                                <span style={S(Rs(v14,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                {T(v14," k.word ")}
                              </span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <span>
                            {"Line: "}
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {"within 43-day plan"}
                            </span>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Closure stage"} title={"Closure sequence"} text={"Day 16 sign-off starts the 15-calendar-day limit. Upload final bill and JMR as Excel, PDF or image; AI checks, PM ratifies in 7 days, then Finance tracker gets it."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"check"} block={R(v," yes ")}>
                          {"Confirm parsed bill & JMR"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Confirm parsed bill and JMR lines"} title={"One-tap confirm"} text={"Confirms parsed bill and JMR lines in one tap (or sends a corrected package), handing it to AI bill check. Open vendor snags block submit. Only server receipt counts."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} icon={"paperclip"} block={R(v," yes ")}>
                      {"Upload final bill and JMR"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Status"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Status"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Final bill window"} title={"15-calendar-day limit"} text={"Counts from Day 16 sign-off (Tue 17 Nov) in IST. Revisions keep the original deadline. Ratified bills pass to Finance tracker with no payment promise."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Bill summary"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," topRows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"40px","padding":"var(--sp-2) 0","display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," r.k ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.ink ","; text-align: right"]))}>
                            {T(v11," r.v ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Uploaded files"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Uploads (Excel, PDF, image)"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Uploaded files table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," files ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," f.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span role={"cell"} style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," f.ink ","; text-align: right; flex-shrink: 0"]))}>
                            {T(v11," f.state ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section id={"lines"} aria-label={"Parsed line items"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Parsed lines (6)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Parsed line items"} title={"Parsed from upload"} text={"Filled automatically from uploaded Excel, PDF or image beside parsed BOQ and uploaded item-wise PO, with no typing. Re-upload if wrong or if a file cannot be read."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Parsed bill lines"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 56px 64px 74px","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span role={"cell"}>
                        {"Item / BOQ & PO"}
                      </span>
                      <span role={"cell"} style={{"textAlign":"right"}}>
                        {"Qty"}
                      </span>
                      <span role={"cell"} style={{"textAlign":"right"}}>
                        {"Rate"}
                      </span>
                      <span role={"cell"} style={{"textAlign":"right"}}>
                        {"Amount"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    {Arr(R(v," parsedLines ")).map((__it, __i) => { const v11 = { ...v, "l": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 56px 64px 74px","gap":"var(--sp-2)","alignItems":"baseline","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                          {"\n            "}
                          <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," l.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," l.ref ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","textAlign":"right","color":"var(--text-body)","whiteSpace":"nowrap"}}>
                            {T(v11," l.qty ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","textAlign":"right","color":"var(--text-muted)","whiteSpace":"nowrap"}}>
                            {T(v11," l.rate ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","textAlign":"right","fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                            {T(v11," l.amt ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"History and versions"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      {Arr(R(v," historyRows ")).map((__it, __i) => { const v12 = { ...v, "b": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," b.lead ")}
                              {":"}
                            </span>
                            {" "}
                            {T(v12," b.text ")}
                          </span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Civil and interiors, PO-0142. Uploads queued: 0. Returned points: 0."}
                      </span>
                      {"\n          "}
                      <a href={"#files"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                        </span>
                        {"Files and earlier versions"}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span>
                        {"Rules"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const hd = "var(--text-heading)", mu = "var(--text-muted)";
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, G, A, G, G, G, G, N, G];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 6;
  const isDone = i < 6;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 6 && !isEnd ? "var(--text-muted)" : hd,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : G,
    fadeIn: i <= 6 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G,
    fadeOut: i < 6 ? "1" : "0.35",
    ring: isCur ? c : "var(--text-muted)",
    name: names[i],
    nameInk: isCur || isEnd ? hd : "var(--text-muted)",
    note: isCur ? "7d" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "No final bill yet." : "6 lines parsed from upload.",
  answerRest: st === "empty" ? "Opens after Day 16 sign-off." : "Check filled values and confirm in one tap.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  topRows: [
    { k: "Store and PO", v: "Southgate 2 · PO-0142", ink: hd },
    { k: "Final bill due", v: "Wed 2 Dec (8 d left)", ink: hd },
    { k: "Vendor snags", v: "0 open (clear)", ink: G },
    { k: "Parsed total", v: "₹12,80,000 (pre-tax)", ink: hd },
    { k: "Bill stage", v: "Parsed · next AI & PM check (7 d)", ink: hd },
    { k: "Payment status", v: "Not passed · no payment promise", ink: mu }
  ],
  files: [
    { name: "Final-bill-v2.xlsx", sub: "v2 · Tue 24 Nov, 10:20 IST · Do not use yet", state: "Parsed (6)", ink: G },
    { name: "Signed-JMR-v2.pdf", sub: "v2 · Tue 24 Nov, 10:22 IST · Do not use yet", state: "Parsed", ink: G },
    { name: "Bill-photo-v1.jpg", sub: "v1 · Do not use, replaced by v2", state: "Could not read", ink: R }
  ],
  parsedLines: [
    { name: "False ceiling", ref: "BOQ 180 · PO ₹1,80,000", qty: "180 sqm", rate: "₹1,000", amt: "₹1,80,000" },
    { name: "Vitrified flooring", ref: "BOQ 200 · PO ₹2,40,000", qty: "200 sqm", rate: "₹1,200", amt: "₹2,40,000" },
    { name: "Gypsum partition", ref: "BOQ 120 · PO ₹1,80,000", qty: "120 sqm", rate: "₹1,500", amt: "₹1,80,000" },
    { name: "Paint, 2 coats", ref: "BOQ 500 · PO ₹2,00,000", qty: "500 sqm", rate: "₹400", amt: "₹2,00,000" },
    { name: "Glass door", ref: "BOQ 6 · PO ₹2,10,000", qty: "6 nos", rate: "₹35,000", amt: "₹2,10,000" },
    { name: "Electrical points", ref: "BOQ 60 · PO ₹2,70,000", qty: "60 nos", rate: "₹4,500", amt: "₹2,70,000" }
  ],
  historyRows: [
    { lead: "Tue 17 Nov", text: "Day 16 sign-off; 15-day final-bill clock started." },
    { lead: "Mon 23 Nov", text: "Bill-photo-v1.jpg failed parse (Could not read this file)." },
    { lead: "Tue 24 Nov", text: "Final-bill-v2.xlsx and Signed-JMR-v2.pdf parsed (6 lines)." }
  ],
  rules: [
    RL("Own lines and offline", "Vendors and site supervisors see only their own PO lines and bills, never the budget panel. Offline uploads queue and retry automatically."),
    RL("Portal and pass-through", "Tvastar parses uploaded Excel, PDF or image files and passes ratified bills to Finance tracker. It never issues POs or promises payment dates."),
    RL("Revisions and calendar", "Returned points need a corrected upload or reply, never a tick (escalates after 2 rounds). Calendar days in IST; away routes to manager.")
  ]
};
}
}

export default Ch6FinalBill
