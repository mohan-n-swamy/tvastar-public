// GENERATED from "specs/004-tvastra-shared/design/canvas/Lessons.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Lessons"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Lessons.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1360}

class Lessons extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1360px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"#more"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","alignSelf":"flex-start","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"More"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Lessons learnt"}
                </h1>
                {"\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No lessons draft yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Closure review pending"}
                    </span>
                    {" · 3 lessons."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"Work not saved. Your comment stays below."}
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
                    {" Comments save locally; closing needs signal."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"lightbulb"} title={"No lessons yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Go-live produces the store review and starts a lessons draft."}
                    </p>
                    {"\n        "}
                    <a href={"Board.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                          {"Open Board"}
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
                        {Tc(v,"Northwood 1 went live Fri 20 Nov. Line: past usual pace (amber).")}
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
                <section aria-label={"Review action"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Project Head holds review"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Closure review"} title={"One closure review"} text={"Release 3: Chapter 6 closure opens a My Tasks task and Slack link for Project Head with no deadline. Closing once tells the PM; later lessons append without re-review."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} icon={"check"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                      {"Finish closure review"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"plus"} block={R(v," yes ")}>
                      {"Add a PM comment"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Lessons draft"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Lessons draft (3)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Lessons draft"} title={"Recurring links"} text={"Recurring lessons link to checklists or design standards (read only). Later additions are dated and join the one review."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Lessons list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," lessons ")).map((__it, __i) => { const v11 = { ...v, "l": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {T(v11," l.title ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            {T(v11," l.summary ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {T(v11," l.meta ")}
                          </span>
                          {"\n            "}
                          <a href={"Store.dc.html"} role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {T(v11," l.ref ")}
                          </a>
                          {"\n            "}
                          {R(v11," l.hasComment ") ? (<>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {"PM comment:"}
                              </span>
                              {" "}
                              {T(v11," l.comment ")}
                            </span>
                            {"\n            "}
                          </>) : null}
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
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Store review (4 gates)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Store gates"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," gates ")).map((__it, __i) => { const v12 = { ...v, "g": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Store.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"display":"flex","justifyContent":"space-between"}}>
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," g.gate ")}
                              </span>
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," g.ink ",""]))}>
                                {T(v12," g.lost ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Plan "}
                              {T(v12," g.planned ")}
                              {" · Actual "}
                              {T(v12," g.actual ")}
                              {" · "}
                              {T(v12," g.holder ")}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Delays, snags and cost (4)"}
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
                          {"Approved delays (2):"}
                        </span>
                        {" landlord permit, vendor material."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Revisions (2):"}
                        </span>
                        {" design pack v3 passed."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Snags (14 of 14 closed):"}
                        </span>
                        {" Flooring 6, Electrical 4, Signage 3, Plumbing 1."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                          {"Cost:"}
                        </span>
                        {Tc(v," Civil ₹ 2 lakh over PO; electrical and signage on budget.")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Filter (Bengaluru)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"Tag, city, PM, vendor, period. Active: Bengaluru, all tags."}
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
              <PhoneNav active={"more"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", ok = "var(--text-success)", warn = "var(--text-accent)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)", edgeCol = "var(--border-subtle)";
const state = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
const raw = [
  { name: "Start", date: "1/9", st: "done" },
  { name: "Site", date: "9/9", st: "done" },
  { name: "Design", date: "6/10", st: "done" },
  { name: "Buy", date: "14/10", st: "done" },
  { name: "Build", date: "6/11", st: "done" },
  { name: "Go-live", date: "20/11", st: "done" },
  { name: "Closure", date: "24/11", st: "now", note: "4 d" },
  { name: "Live", date: "27/11", st: "todo" },
  { name: "End", date: "10/12", st: "todo" }
];
const stages = raw.map((s, i) => {
  const isNow = s.st === "now", isDone = s.st === "done";
  const ring = isNow ? warn : (isDone ? ok : faint);
  const fill = isDone ? ok : (isNow ? warn : "var(--surface-page)");
  return {
    name: s.name, date: s.date, note: s.note || "",
    dateInk: isNow ? head : (isDone ? muted : faint),
    nameInk: isNow ? head : muted,
    ring, fill,
    dot: isNow ? "11px" : "8px", dotW: isNow ? "11px" : "8px", round: "50%",
    edge: isDone || isNow ? "0" : "1.5px solid " + faint,
    halo: isNow ? "3px solid var(--surface-inset)" : "0",
    lineIn: i === 0 ? "transparent" : (isDone || isNow ? warn : edgeCol),
    lineOut: i === raw.length - 1 ? "transparent" : (isDone ? warn : edgeCol),
    fadeIn: i === 0 ? "0" : "1", fadeOut: i === raw.length - 1 ? "0" : "1"
  };
});
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16,
  stages,
  legend: [
    { fill: ok, ring: ok, word: "On pace" },
    { fill: warn, ring: warn, word: "Past usual" },
    { fill: bad, ring: bad, word: "Past max" },
    { fill: "var(--surface-page)", ring: faint, word: "Ahead" }
  ],
  lessons: [
    { title: "Quality stage 2 late on missing proof photo", summary: "1 of 6 checks lacked a photo; sign-off waited 10 d.", meta: "Flooring · Recurring in 3 stores · Fri 20 Nov", ref: "Linked: Quality stage 2 checklist", hasComment: true, comment: "Add photo rule to first supervisor walk (PM, Mon 23 Nov)." },
    { title: "Drawings returned twice for ceiling clash", summary: "Ducting and false ceiling clashed in v1 and v2; fixed v3.", meta: "Ceiling · Recurring in 2 stores · Fri 20 Nov", ref: "Linked: Ceiling services standard", hasComment: false, comment: "" },
    { title: "Signage arrived after handover walk", summary: "Delivered 3 d after go-live (later addition Mon 23 Nov).", meta: "Signage · Bengaluru · Vendor delivery note", ref: "Open source record", hasComment: false, comment: "" }
  ],
  gates: [
    { gate: "Review TDD Part B", planned: "4 Sep", actual: "9 Sep", lost: "5 d late", holder: "PM", ink: bad },
    { gate: "Review design pack", planned: "25 Sep", actual: "6 Oct", lost: "11 d late", holder: "Design agency", ink: bad },
    { gate: "Sign quality stage 2", planned: "23 Oct", actual: "6 Nov", lost: "14 d late", holder: "Vendor", ink: bad },
    { gate: "Check final bill", planned: "13 Nov", actual: "13 Nov", lost: "On time", holder: "PM", ink: ok }
  ],
  rules: [
    RL("Go-live and comments", "Go-live is the project closure date and starts the store review and lessons draft automatically. PM comments sit beside findings without removing them."),
    RL("Process changes", "VP of Projects owns process changes from recurring lessons via Kaizen analytics."),
    RL("Calendar days", "All time lost counts calendar days in IST.")
  ]
};
}
}

export default Lessons
