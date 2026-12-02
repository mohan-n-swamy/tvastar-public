// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1PropertyNewDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1PropertyNewDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, Radio, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch1PropertyNewDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":950}

class Ch1PropertyNewDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"950px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Property assignment"} breadcrumbs={"My Tasks / Property assignment"} subtitle={Tc(v,"Midtown 3, Bengaluru · Tue 24 Nov 2026, 10:40 IST")} />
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
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"PM was not assigned. Your pick is kept on this device."}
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
                {R(v," isOffline ") ? (<>
                  {"\n        "}
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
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
                      {" Assigning a PM and Correct city need a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"store"} title={"Nothing to assign"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"A property opens here once Hunting submits a complete Part A."}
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
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"list"} aria-label={"Store stages"} style={{"flexGrow":"1","display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                        {"\n            "}
                        {Arr(R(v," stages ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                                {T(v13," s.date ")}
                              </span>
                              {"\n                "}
                              <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                                {T(v13," s.name ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                                {T(v13," s.note ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage line"} title={"Site stage and 43-day plan"} text={"Site work runs before the 43-day plan starts. The 43-day plan covers 10 d design, 5 d buy, 16 d build, 7 d snag and 5 d buffer."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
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
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Landlord wait:"}
                            </span>
                            {" 6 rent-free days gone; handover claimed 22 Nov*, awaiting PM confirmation."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 5 of 5 d · Rent 18 Dec"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"\n              "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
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
                  </section>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Waiting"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Assignment wait"} title={"1-day assignment limit"} text={"PM assignment is due within 1 calendar day of Part A (Mon 23 Nov, 16:20 IST). Part B has 3 days from Part A; lateness sits with Project Head."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"1 of 1 d"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Project Head holds · Due today"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"City"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Bengaluru"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Maps confirmed"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Photos"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Shortlist photos"} title={"Photos from Part A"} text={"Uploaded shortlist photos are allowed and arrive with Part A. Photo source and original date and place metadata stay visible."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#photos"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"6"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"5 of 6 original stamp"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.15fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <section aria-label={"Assign a PM"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Bengaluru PMs (Mon 23 to Sun 29 Nov)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Bengaluru PMs"} title={"City PMs and visits"} text={"Filtered to Bengaluru PMs from Users and access. Open sites and this week's visits match the PM week view and Store assignments. Assigning delivers Part A and notifies the PM."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Bengaluru PMs table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"radiogroup"} aria-label={"PM"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," pms ")).map((__it, __i) => { const v14 = { ...v, "p": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"group"} style={{"minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"center"}}>
                                {"\n                  "}
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Radio name={"pm"} label={R(v14," p.label ")} hint={R(v14," p.hint ")} checked={R(v14," p.on ")} disabled={R(v14," isOffline ")} onChange={R(v14," p.pick ")} />
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} disabled={R(v," noAssign ")}>
                            {"Assign PM"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <a href={"#store-assignments"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"users"} size={R(v," sixteen ")} />
                          </span>
                          <span>
                            {"Store assignments"}
                          </span>
                        </a>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)","flexWrap":"wrap","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <a href={"#correct-city"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"pencil"} size={R(v," sixteen ")} />
                            </span>
                            <span>
                              {"Correct city"}
                            </span>
                          </a>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Correct city"} title={"Correct city"} text={"Closed until a written reason is entered and a live connection is active. Recalculates access and pending assignments while keeping history."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <a href={"Ch1BlockerDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"ban"} size={R(v," sixteen ")} />
                            </span>
                            <span>
                              {"Open hard blocker"}
                            </span>
                          </a>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Open hard blocker"} title={"Raise hard blocker"} text={"Closed during construction days Day 1 to Day 16, when the assigned PM raises blockers on the store. Project Head may raise here outside Day 1 to Day 16 without Part C."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <section aria-label={"Property"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Property (from Part A)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Property details table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"112px minmax(0, 1fr) 150px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"Field"}
                          </span>
                          <span role={"cell"}>
                            {"Value"}
                          </span>
                          <span role={"cell"}>
                            {"Source"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," facts ")).map((__it, __i) => { const v13 = { ...v, "f": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"112px minmax(0, 1fr) 150px","gap":"var(--sp-3)","alignItems":"baseline","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," f.label ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," f.value ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," f.source ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"112px minmax(0, 1fr) 150px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Links"}
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={{"display":"flex","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <a href={"#maps"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Open in Maps"}
                            </a>
                            {"\n                "}
                            <a id={"photos"} href={"#photos"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"6 photos"}
                            </a>
                            {"\n              "}
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Mon 23 Nov, 16:20 IST"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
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
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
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
const sel = this.state && this.state.pm ? this.state.pm : "";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)";
const dates = ["10 Nov", "22 Nov*", "4 Dec", "9 Dec", "25 Dec", "1 Jan", "15 Jan", "16 Jan", "16 Jan"];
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
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  yes: true, no: false, noAssign: st === "offline" || !sel, sixteen: 16,
  answerLead: st === "empty" ? "No property waits for a PM." : "Midtown 3: 1 of 1 day elapsed.",
  answerRest: st === "empty" ? "Part A submissions appear here." : (st === "offline" ? "Assigning needs a connection." : "Pick a Bengaluru PM to deliver Part A."),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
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
    { label: "Address", value: "100 Feet Road, Midtown, Bengaluru", source: "Maps, Part A" },
    { label: "Company city", value: "Bengaluru", source: "Maps, Part A" },
    { label: "Rent", value: "₹1,20,000 / month", source: "Scout, Part A" },
    { label: "Area", value: "1,100 sq ft", source: "Scout, Part A" },
    { label: "Broker", value: "Broker met by scout", source: "Scout, Part A" },
    { label: "Scout", value: "Hunting scout", source: "Mon 23 Nov, 16:20 IST" }
  ],
  rules: [
    RL("No separate shortlisting", "Property entry is part of Part A. Complete Part A receipt creates the property record and queues PM notification until assigned."),
    RL("Access and out of office", "Each user sees only stores of their role and city. Away owner routes to their reporting manager. All limits count calendar days in IST."),
    RL("Active freeze", "If a hard blocker freezes the property, evidence and resolution work stay available while progression holds.")
  ]
};
}
}

export default Ch1PropertyNewDesk
