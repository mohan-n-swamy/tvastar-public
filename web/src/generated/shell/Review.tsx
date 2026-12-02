// GENERATED from "specs/004-tvastra-shared/design/canvas/Review.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Review"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Review.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1220}

class Review extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1220px"}}>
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
                {"My Tasks"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Review design pack"}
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
                    <__DS.Alert tone={"danger"} title={"Decision not saved"}>
                      {"What you entered stays below."}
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
                    {" Approve needs a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"clipboard-check"} title={"No design pack waiting"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Design packs appear here with 3D, drawings and BOQ on one screen."}
                    </p>
                    {"\n        "}
                    <a href={"Main.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"} block={R(v," yes ")}>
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
              {R(v," isFull ") ? (<>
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
                        <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {"Rent-free 2 Nov to 2 Dec (30 d) · Buffer 6 of 8 d left · Line within 43-day plan."}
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
                <section aria-label={"Submission"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <a href={"Ch2Render.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"ruler"} size={R(v," sixteen ")} />
                      </span>
                      {"Open design set"}
                    </a>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Approve design pack"} title={"After you approve"} text={"3D, drawings and BOQ sit on one screen. Approving makes drawings usable, prices BOQ (2 d non-RC), routes capex (1 d), and opens item-wise PO upload (3 d)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"table"} aria-label={"Submission details"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Due"}
                      </span>
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Today, Tue 24 Nov, 18:00 IST"}
                      </span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Submission"}
                      </span>
                      <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                        {"Design set (3D, drawings, BOQ) · v2, round 2"}
                      </span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Sent by"}
                      </span>
                      <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                        {"Design agency architect · Mon 23 Nov, 16:10"}
                      </span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Held by"}
                      </span>
                      <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                        {"PM (3-day review limit)"}
                      </span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Compare"}
                      </span>
                      <span role={"cell"} style={{"color":"var(--text-body)"}}>
                        {"Signed agreement · Approved 3D v3 prefilled"}
                      </span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                      {"Approve design pack"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Return with points"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Or return with points"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Return with points"} title={"Sent once as written"} text={"Architect answers each point (1-day limit) with a file or reply; only affected approvers review again. Each agency revision loses points (Settings)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  {Arr(R(v," pointFields ")).map((__it, __i) => { const v10 = { ...v, "p": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={R(v10," p.label ")} multiline={R(v10," yes ")} rows={R(v10," two ")} defaultValue={R(v10," p.value ")} />
                      </span>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"auto 1fr","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"plus"}>
                        {"Add point"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"undo-2"} block={R(v," yes ")}>
                        {"Return with points"}
                      </__DS.Button>
                    </span>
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
                        {"Versions (4) and compare (2)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Versions and compare"} style={{"display":"flex","flexDirection":"column","paddingTop":"var(--sp-1)"}}>
                      {"\n          "}
                      {Arr(R(v," versions ")).map((__it, __i) => { const v12 = { ...v, "v": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Ch2Render.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," v.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," v.note ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-body)"}}>
                              {T(v12," v.stamp ")}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"Store.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span>
                          {"Compare: Signed agreement · Approved 3D v3"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      </span></span>
                      {"\n          "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"Store.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span>
                          {"Open store context"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      </span></span>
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
  { name: "Buy", date: "9/11", st: "todo" },
  { name: "Build", date: "2/12", st: "todo" },
  { name: "Go-live", date: "5/12", st: "todo" },
  { name: "Closure", date: "19/12", st: "todo" },
  { name: "Live", date: "20/12", st: "todo" },
  { name: "End", date: "20/12", st: "todo" }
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
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, two: 2, sixteen: 16,
  isEmpty: state === "empty", isFull: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  lead: state === "empty" ? "No design pack waiting." : "Westside 4, round 2 · Due today 18:00.",
  stages,
  legend: [
    { fill: ok, ring: ok, word: "On pace" },
    { fill: warn, ring: warn, word: "Past usual" },
    { fill: bad, ring: bad, word: "Past max" },
    { fill: "var(--surface-page)", ring: faint, word: "Ahead" }
  ],
  pointFields: state === "failed"
    ? [ { label: "Point 1", value: "Sheet A-3: door swing clashes with fixture bay." }, { label: "Point 2", value: "Sheet A-5: ceiling height missing." } ]
    : [ { label: "Point 1", value: "" } ],
  versions: [
    { name: "Drawings v2 (current)", note: "Mon 23 Nov · Sent by design agency", stamp: "Waiting on your pass" },
    { name: "Drawings v1", note: "Fri 20 Nov · Returned by PM (door swing A-3)", stamp: "Replaced by v2" },
    { name: "3D section v3", note: "Thu 12 Nov · Approved by Retail Coord", stamp: "Use this" },
    { name: "BOQ section v1", note: "Mon 23 Nov · Waiting on pack pass", stamp: "Not yet priced" }
  ],
  rules: [
    RL("Out of office", "If PM is away, reporting manager acts. If also away or unset, it waits there."),
    RL("Stamps and reading", "Use this = approved and current; Replaced = newer exists; Waiting = not approved. Close drawing checks are desk work."),
    RL("Calendar days", "All day limits count calendar days in IST.")
  ]
};
}
}

export default Review
