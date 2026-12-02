// GENERATED from "specs/010-tvastra-ch6/design/canvas/Ch6Payment.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch6Payment"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch6Payment.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1440}

class Ch6Payment extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1440px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"#back"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                <span>
                  {Tc(v,"Northwood 1")}
                </span>
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Payment status"}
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
                      {"Upload a clearer bank advice (Excel, PDF or image) or try again; your entry stays on this phone."}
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
                      {"Offline. Record payment is closed."}
                    </span>
                    {" Syncing status from Finance tracker needs a live connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"indian-rupee"} title={"Not passed to Finance yet"}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Ratified bill and signed JMR pass to Finance tracker after PM ratification."}
                    </p>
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
                  <div style={{"padding":"0 var(--sp-4)"}}>
                    {"\n        "}
                    <details className={"tv-fold"}>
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
                        <__DS.Button variant={"primary"} size={"lg"} icon={"check"} block={R(v," yes ")} disabled={R(v," showOffline ")}>
                          {"Record payment"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Record payment"} title={"One-tap status confirm"} text={"Confirms parsed amount, UTR and actual date from Finance tracker or bank advice. Clearing open balance marks Paid and opens PM's NDC task. No payment promise. Online only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"paperclip"} block={R(v," yes ")}>
                          {"Upload payment evidence"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Upload payment evidence"} title={"Excel, PDF or image"} text={"Payment happens outside Tvastar. Upload bank confirmation or tracker export (Finance only); Tvastar parses UTR, amount and actual date. Unreadable files flag Could not read this file."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Tracker status"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Finance tracker status"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Finance tracker status"} title={"Pass-through, no promise"} text={"Ratified bill and signed JMR pass to Finance tracker; status syncs back here. Tvastar makes no payment date promise. Held retention tracks separately."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Payment ledger"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," amounts ")).map((__it, __i) => { const v11 = { ...v, "a": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","minHeight":"36px"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {T(v11," a.label ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={S(Rs(v11,["font-size: var(--ft-3); color: "," a.ink ","; text-align: right"]))}>
                            {R(v11," a.bold ") ? (<>
                              <span style={{"fontWeight":"700"}}>
                                {T(v11," a.value ")}
                              </span>
                            </>) : null}
                            {R(v11," a.plain ") ? (<>
                              <span style={{"fontWeight":"400"}}>
                                {T(v11," a.value ")}
                              </span>
                            </>) : null}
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
                <section aria-label={"Records"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Records"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Linked records"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," records ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={R(v11," r.href ")} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none"}}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {T(v11," r.title ")}
                            {" · "}
                            {T(v11," r.sub ")}
                          </span>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-right"} size={R(v11," sixteen ")} />
                          </span>
                          {"\n          "}
                        </a>
                        </span></span>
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
                        {"History (3)"}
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
                      {Arr(R(v," events ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," e.when ")}
                              {":"}
                            </span>
                            {" "}
                            {T(v12," e.what ")}
                            {" ("}
                            {T(v12," e.proof ")}
                            {")"}
                          </span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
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
    dateInk: i > 6 && !isEnd ? mu : hd,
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
    ring: isCur ? c : mu,
    name: names[i],
    nameInk: isCur || isEnd ? hd : mu,
    note: isCur ? "8d" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "Not passed to Finance yet." : "Passed to Finance tracker.",
  answerRest: st === "empty" ? "Opens after PM ratification." : "₹4,00,000 synced paid; ₹2,60,000 open outside Tvastar.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  amounts: [
    { label: "Store & PO", value: "Northwood 1 · PO-4471", bold: true, plain: false, ink: hd },
    { label: "Tracker hand-off", value: "Passed Mon 16 Nov", bold: true, plain: false, ink: G },
    { label: "Synced status", value: "Part paid · outside tool", bold: true, plain: false, ink: hd },
    { label: "Certified value", value: "₹8,00,000", bold: false, plain: true, ink: hd },
    { label: "Advance set-off", value: "₹1,00,000", bold: false, plain: true, ink: hd },
    { label: "Retention held", value: "₹40,000", bold: false, plain: true, ink: hd },
    { label: "Net payable", value: "₹6,60,000", bold: true, plain: false, ink: hd },
    { label: "Synced paid", value: "₹4,00,000 · Thu 19 Nov", bold: false, plain: true, ink: hd },
    { label: "UTR & evidence", value: "UTR 4821 · Bank advice", bold: false, plain: true, ink: hd },
    { label: "Open balance", value: "₹2,60,000 · no promise", bold: true, plain: false, ink: A }
  ],
  records: [
    { title: "Ratified bill & JMR", sub: "Passed Mon 16 Nov", href: "Ch6BillCheck.dc.html" },
    { title: "Bank advice PDF", sub: "Parsed UTR 4821 (Finance)", href: "#evidence" },
    { title: "No Due Certificate", sub: "PM task on Paid", href: "Ch6Ndc.dc.html" },
    { title: "Correct amount or UTR", sub: "Prefilled · audit kept", href: "#correct" }
  ],
  events: [
    { when: "Mon 16 Nov", what: "Ratified bill and JMR passed to Finance tracker", proof: "Net ₹6,60,000" },
    { when: "Thu 19 Nov", what: "Finance tracker synced ₹4,00,000 part payment", proof: "UTR 4821" },
    { when: "Tue 24 Nov", what: "₹2,60,000 open in Finance tracker", proof: "No payment promise" }
  ],
  rules: [
    RL("Pass-through, no promise", "Tvastar passes ratified bills and signed JMRs to Finance tracker and shows status back. Payment runs outside Tvastar with no payment date promise."),
    RL("Role access", "Finance owns confirmed Paid status, UTR and bank confirmation (online only). PM reads status and opens No Due Certificate; PM cannot mark Paid."),
    RL("Corrections and returns", "Finance fixes wrong amount, UTR or package link with prior values and reason kept in history. Anyone relying on an entry can return it; escalates after 2 returns."),
    RL("Calendar and out of office", "Out-of-office tasks route to reporting manager. All dates count calendar days in IST.")
  ]
};
}
}

export default Ch6Payment
