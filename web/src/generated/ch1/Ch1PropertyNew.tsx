// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1PropertyNew.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1PropertyNew"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Radio
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch1PropertyNew.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1137}

class Ch1PropertyNew extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1137px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","flexGrow":"1","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"Main.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"My Tasks"}
                </span>
                {"\n    "}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Property assignment"}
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
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"PM was not assigned. Your pick is kept on this phone."}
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
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                    {" Assigning a PM and Correct city need a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"store"} title={"Nothing to assign"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"A property lands here once Hunting submits a complete Part A."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"list-checks"}>
                        {"Back to My Tasks"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n      "}
                <section aria-label={"Stage progress"} style={{"margin":"0 calc(-1 * var(--sp-4))","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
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
                  <details className={"tv-fold"} style={{"padding":"0 var(--sp-4)"}}>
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
                        <span style={{"position":"absolute","left":"12.5%","width":"6.5%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Landlord wait:"}
                        </span>
                        {" 6 rent-free days gone; handover claimed 22 Nov*."}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 5 of 5 d"}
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
                </section>
                {"\n\n      "}
                <section aria-label={"Assign PM"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Bengaluru PMs"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Bengaluru PMs"} title={"City PMs and visit counts"} text={"Shows PMs assigned to Bengaluru. Open sites and visits for Mon 23 to Sun 29 Nov match Store assignments. Assigning delivers Part A and notifies the PM."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Bengaluru PMs"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"radiogroup"} aria-label={"PM"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      {Arr(R(v," pms ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div role={"group"} style={{"minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"center"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Radio name={"pm"} label={R(v12," p.label ")} hint={R(v12," p.hint ")} checked={R(v12," p.on ")} disabled={R(v12," isOffline ")} onChange={R(v12," p.pick ")} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," noAssign ")}>
                      {"Assign PM"}
                    </__DS.Button>
                  </span>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <a href={"#store-assignments"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"users"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Store assignments"}
                      </span>
                    </a>
                    {"\n          "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                      {"\n            "}
                      <a href={"#correct-city"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"pencil"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Correct city"}
                        </span>
                      </a>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Correct city"} title={"Correct city"} text={"Closed until a written reason is entered and a live connection is active. Recalculates access and pending assignments while keeping history."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n          "}
                    <a href={"Ch1Blocker.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"ban"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Open hard blocker"}
                      </span>
                    </a>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Open hard blocker"} title={"Raise hard blocker"} text={"Closed during construction days Day 1 to Day 16, when the assigned PM raises blockers on the store. Project Head may raise here outside Day 1 to Day 16 without Part C."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <section aria-label={"Property"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {Tc(v,"Property (Midtown 3)")}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Property details"} title={"From Part A"} text={"Property details and uploaded shortlist photos arrive with Part A. Photo source and original date and place stay attached."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Property details"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    {Arr(R(v," facts ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"92px minmax(0, 1fr)","gap":"var(--sp-3)","alignItems":"baseline","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {T(v11," f.label ")}
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {T(v11," f.value ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n          "}
                    <div role={"row"} style={{"display":"grid","gridTemplateColumns":"92px minmax(0, 1fr)","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Links"}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={{"display":"flex","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n              "}
                        <a href={"#maps"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Open in Maps"}
                        </a>
                        {"\n              "}
                        <a href={"#photos"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"6 photos (5 stamped)"}
                        </a>
                        {"\n            "}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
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
                  <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                    {"\n          "}
                    {Arr(R(v," rules ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," r.k ")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {T(v11," r.v ")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," r.v2 ")}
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
              </>) : null}
              {"\n\n    "}
              <div style={{"flexGrow":"1"}} />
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
const sel = this.state && this.state.pm ? this.state.pm : "";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)";
const dates = ["10/11", "22/11*", "4/12", "9/12", "25/12", "1/1", "15/1", "16/1", "16/1"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, A, N, N, N, N, N, N, G];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 1;
  const c = inks[i];
  return {
    date: d, dateInk: i > 1 && !isEnd ? "var(--text-muted)" : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : G, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : "var(--text-muted)",
    name: names[i], nameInk: isCur || isEnd ? head : "var(--text-muted)",
    note: isCur ? "Day 1" : ""
  };
});
const mk = (id, label, hint) => ({ label, hint, on: sel === id, pick: () => this.setState({ pm: id }) });
const RL = (k, v, v2) => ({ k, v, v2 });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  yes: true, no: false, noAssign: st === "offline" || !sel, sixteen: 16,
  answerLead: st === "empty" ? "No property waits." : "Midtown 3: 1 of 1 day elapsed.",
  answerRest: st === "empty" ? "Part A submissions appear here." : (st === "offline" ? "Assigning needs a connection." : "Pick a Bengaluru PM."),
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  pms: [
    mk("pm1", "PM 1", "2 open sites, 1 visit this week"),
    mk("pm2", "PM 2", "3 open sites, 2 visits this week"),
    mk("pm3", "PM 3", "5 open sites, 4 visits this week")
  ],
  facts: [
    { label: "Address", value: "100 Feet Rd, Midtown" },
    { label: "City", value: "Bengaluru (Maps confirmed)" },
    { label: "Rent", value: "₹1,20,000 / mo" },
    { label: "Area", value: "1,100 sq ft" },
    { label: "Broker", value: "Broker met by scout" },
    { label: "Part A", value: "Mon 23 Nov, 16:20 IST (Project Head holds)" }
  ],
  rules: [
    RL("1-day limit (IST)", "PM assignment is due within 1 calendar day of Part A. Part B has 3 days from Part A.", "Lateness sits with Project Head. Reminders escalate to reporting manager."),
    RL("No shortlisting step", "Property entry is part of Part A. Complete receipt creates the record.", "PM notification queues until a PM is assigned."),
    RL("Access and out of office", "Each user sees only stores of their role and city.", "Away owner routes to reporting manager. Limits count calendar days in IST.")
  ]
};
}
}

export default Ch1PropertyNew
