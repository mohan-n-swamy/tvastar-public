// GENERATED from "specs/006-tvastra-ch2/design/canvas/Ch2Deviation.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch2Deviation"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch2Deviation.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1176}

class Ch2Deviation extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1176px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"My Tasks"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Design change request"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Impacts not saved"}>
                      {"Your entries are kept on this phone. Nothing was sent to Retail or Project Head."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <div style={{"alignSelf":"flex-start"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                        {"Try again"}
                      </__DS.Button>
                    </span>
                  </div>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-4)"}}>
                  {"\n        "}
                  <span style={{"flexShrink":"0","color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Entries save locally; Retail and Project Head decisions need a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState title={"No design change open"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Requests on your stores appear here."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} icon={"plus"}>
                        {"Ask for a design change"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isFull ") ? (<>
                {"\n\n    "}
                <section aria-label={"Stage progress"} style={{"margin":"0 calc(var(--sp-4) * -1)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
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
                  <details className={"tv-fold"} style={{"padding":"0 var(--sp-4)"}}>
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <div style={{"position":"relative","width":"100%","height":"18px"}}>
                        {"\n            "}
                        <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Rent-free loss:"}
                        </span>
                        {" 4 days gone before handover; build ends 3 days after rent starts."}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 6 of 8 d left"}
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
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
                        {"\n            "}
                        <span>
                          {"Line: "}
                          <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                            {"within 43-day plan"}
                          </span>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Your impacts"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Your impacts"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Prefilled impacts"} title={"Prefilled from store records"} text={Tc(v,"Requester (City FM), Westside 4, design set v2, Civil and interiors package and sample cost draft prefill. Enter calendar days added, or 0 if none.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={Tc(v,"Cost (₹)")} icon={"indian-rupee"} defaultValue={"1,80,000"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={"Calendar days"} placeholder={"0 or days"} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                          {"Confirm and attach impacts"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Parallel decisions"} title={"Two parallel decisions"} text={"Retail Coordinator decides design (naming the governing rule; Retail Head approves rule exceptions) and Project Head confirms cost and days on the same version, same calendar day."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Affected drawings"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Affected drawings (2)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Affected drawings"} title={"Changes since last review"} text={"Each row shows what changed, who changed it, when and its proof. Active v2 stays usable while pending; refused design cannot be used."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Affected drawings table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," drawings ")).map((__it, __i) => { const v11 = { ...v, "d": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"Ch2Render.dc.html"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"inherit","borderBottom":"0"}}>
                          {"\n            "}
                          <span style={{"flexShrink":"0","paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"ruler"} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v11," d.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v11," d.diff ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," d.meta ")}
                              {" · "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," d.use ")}
                              </span>
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span style={{"flexShrink":"0","color":"var(--text-faint)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n          "}
                        </a>
                        </span></span>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"Ch2Render.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"plus"} size={R(v," sixteen ")} />
                      </span>
                      {"Open design set or add a drawing"}
                    </a>
                    </span></span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Decisions and history"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Held by you (PM)."}
                        </span>
                        {" Retail Coordinator and Project Head open once attached."}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Requester (City FM):"}
                        </span>
                        {" Correction opens a My Tasks task; approval or refusal tells once, with no task."}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Mon 23 Nov, 16:20 IST:"}
                        </span>
                        {" Logged by City FM (Civil & interiors, v2)."}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Mon 16 Nov:"}
                        </span>
                        {" Design set v2 approved. Site effects: none; no hard blocker."}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
const head = "var(--text-heading)";
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, G, A, N, N, N, N, N, G];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 2;
  const isDone = i < 2;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 2 && !isEnd ? "var(--text-muted)" : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : G,
    fadeIn: i <= 2 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G,
    fadeOut: i < 2 ? "1" : "0.35",
    ring: isCur ? c : "var(--text-muted)",
    name: names[i],
    nameInk: isCur || isEnd ? head : "var(--text-muted)",
    note: isCur ? "12 d" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, sixteen: 16,
  isFull: st !== "empty", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  answerLead: st === "empty" ? "Nothing open." : "Move counter 1.2 m left",
  answerRest: st === "empty" ? "Ask for a design change if needed." : "(Westside 4, v2). Attach impacts.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  drawings: [
    { name: "A-104 Reception plan", diff: "Counter moved 1.2 m left (City FM, Mon 23 Nov, marked plan).", meta: "v2 · Retail Coordinator, Mon 16 Nov", use: "Use it, change pending" },
    { name: "A-210 Ceiling plan", diff: "2 light points shifted (PM, Tue 24 Nov, ceiling mark-up).", meta: "v2 · Retail Coordinator, Mon 16 Nov", use: "Use it, change pending" }
  ],
  rules: [
    RL("Reopening and refusal", "Release needs both decisions (including zero impact). Retail refusal cancels cost check; version change reopens both."),
    RL("Corrections and tasks", "A reviewer correction opens a My Tasks and usual-channel task for the requester (file or reply, no tick; one tap); PM updates changed impacts only."),
    RL("Decision notice", "When approved or refused, the original requester is told once with one in-tool line and one usual-channel message, with no task."),
    RL("Access, freeze and IST", "Agency sees drawings only, never cost. CFO/CEO read only. Freeze holds requests. Calendar days in IST.")
  ]
};
}
}

export default Ch2Deviation
