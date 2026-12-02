// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1BlockerDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1BlockerDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch1BlockerDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1356}

class Ch1BlockerDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1356px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Hard blocker and project freeze"} subtitle={Tc(v,"Oakridge 5, Bengaluru · PM · Tue 24 Nov 2026, 10:40 IST")} />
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
                        {"Your submission was not saved. Entries and files stay on this device."}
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
                      {" 2 items queued on this device. Sign-off and decisions need a connection."}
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
                <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <div role={"list"} aria-label={"Store stages"} style={{"flexGrow":"1","display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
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
                          {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 8 of 8 d · Rent 18 Dec"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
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
                          <span style={S(Rs(v,["font-weight: 700; color: "," wholeInk ",""]))}>
                            {T(v," wholeText ")}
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
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <div style={{"maxWidth":"560px","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.EmptyState icon={"circle-check"} title={"No hard blocker raised"}>
                        {"\n            "}
                        <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"Raise a hard blocker with a reason and camera photo if a site issue stops work."}
                        </p>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"plus"} disabled={R(v," isOffline ")}>
                            {"Raise blocker"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </__DS.EmptyState>
                    </span>
                    {"\n          "}
                    <a href={"Ch1TddCDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"View TDD decision (Part C)"}
                    </a>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasBlocker ") ? (<>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Active blockers"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Active blockers"} title={"Project freeze"} text={"Freezes progression while evidence, deviations and corrections stay open. Every active blocker must clear before freeze lifts."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#other-blockers"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-danger)"}}>
                          {"2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-danger)"}}>
                          {"Project frozen"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Open points"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Open points"} title={"Same-day v2 review"} text={"Answer open points with a reply or corrected file; no per-point tick. Resubmitting sends v2 to Retail Head (same-day limit, Tue 24 Nov)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#start-here"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-accent)"}}>
                          {"1 / 2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Round 1, Retail Head"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Heads approval"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Both heads"} title={"Both heads approve"} text={"Project Head and Retail Head both approve deviations (same-day limit, any day including Day 1 to 16). Project Head's v1 approval stands on v2."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"1 / 2"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Project Head approved"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section id={"start-here"} aria-label={"Revision points"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Revision points (1 open, round 1)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Revision points table"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Point 1 (Answered): Rear setback inside leased area"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-success)"}}>
                              {"Attached rear-shaft-plan-v2.pdf, Tue 24 Nov 09:20 IST (PM)."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Point 2 (Open): Show fire-seal sleeve spec at meter room wall"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Asked by Retail Head, Mon 23 Nov 11:30 IST · Held by PM."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"maxWidth":"560px"}}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Input label={"Reply to point 2"} placeholder={"Your reply to Retail Head"} multiline={R(v," yes ")} rows={R(v," two ")} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} disabled={R(v," isOffline ")}>
                              {"Answer point 2 and resubmit"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} icon={"paperclip"}>
                              {"Attach corrected file"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"blocker-record"} aria-label={"This blocker and live deviation"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"This blocker and deviation v2"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Blocker record table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Blocker"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Dedicated earthing pit blocked by basement slab (frozen Fri 20 Nov 14:15 IST)"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Evidence"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {"2 camera photos (Fri 20 Nov 14:12 IST, 6 m accuracy)"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Deviation v2"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {Tc(v,"Chemical earthing pit in rear setback shaft with copper busbar (₹35,000)")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Diff v1 to v2"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {"Added E-03 rear-shaft clearance and E-04 fire-seal sleeve; pit spec unchanged"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"paddingRight":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {"Project Head"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)"}}>
                                {"Approved v1 (on time, stands)"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Fri 20 Nov, 17:10 IST"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <div role={"cell"} style={{"borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {"Retail Head"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                                {"Correction (late, due Fri 20 Nov)"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Mon 23 Nov, 11:30 IST (2 points)"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                          {"\n              "}
                          <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span>
                              {"Edit deviation proposal (submitter only)"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                            </span>
                            {"\n              "}
                          </summary>
                          {"\n              "}
                          <div style={{"padding":"var(--sp-2) 0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"pencil"} disabled={R(v," isOffline ")}>
                                {"Update deviation proposal"}
                              </__DS.Button>
                            </span>
                          </div>
                          {"\n            "}
                        </details>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"remove-blocker"} aria-label={"Record blocker removed"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Record blocker removed"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Blocker removal"} title={"Requires head acceptance"} text={"Needs a stamped camera photo. Recording removal opens an Accept blocker removal task and Slack link for Retail Head and Project Head (same calendar day); freeze lifts once either accepts."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","marginTop":"var(--sp-2)"}}>
                          {"\n              "}
                          <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {"\n                "}
                            <span>
                              {"Record blocker removed on site (1 draft photo)"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                            </span>
                            {"\n              "}
                          </summary>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                            {"\n                "}
                            <div style={{"maxWidth":"560px"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input label={"Removal note"} placeholder={"Example: slab core-cut completed"} />
                              </span>
                            </div>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Draft photo (Tue 24 Nov 10:18 IST) missing location stamp."}
                            </span>
                            {"\n                "}
                            <div style={{"display":"flex","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"md"} icon={"camera"}>
                                  {"Take camera photo"}
                                </__DS.Button>
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"md"} icon={"clipboard-check"} disabled={R(v," yes ")}>
                                  {"Record blocker removed"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </details>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section id={"timeline-log"} aria-label={"Timeline"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Timeline"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Timeline"} title={"Append-only record"} text={"Every blocker raise, photo, revision and decision stays on record; nothing is deleted."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Timeline table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," timeline ")).map((__it, __i) => { const v14 = { ...v, "ev": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," ev.date ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                  {T(v14," ev.line ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"other-blockers"} aria-label={"Other blockers"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Other blockers"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Other blockers table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Three-phase meter sanction (Awaiting acceptance)"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"PM photo Tue 24 Nov 09:40 IST · Accept removal task & Slack link to both heads (due today)."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Drainage pipe clash (Resolved)"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-success)"}}>
                              {"Accepted by Project Head, Thu 19 Nov 17:10 IST."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"plus"} disabled={R(v," isOffline ")}>
                              {"Raise another blocker"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <a href={"Ch1TddCDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"View TDD decision"}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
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
const isEmpty = st === "empty";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
const W = isEmpty ? G : R;
const dates = ["10 Nov", "22 Nov*", "4 Dec", "5 Dec", "23 Dec", "28 Dec", "11 Jan", "12 Jan", "12 Jan"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, isEmpty ? A : R, N, N, N, N, N, N, W];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 1;
  const c = inks[i];
  return {
    date: d, dateInk: i > 1 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : W, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : W, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 4" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty, isFailed: st === "failed", isOffline: st === "offline", hasBlocker: !isEmpty,
  yes: true, no: false, two: 2, sixteen: 16,
  wholeInk: W, wholeText: isEmpty ? "within 43-day plan" : "past 43-day plan",
  answerLead: isEmpty ? "No hard blocker is open on Oakridge 5." : "Oakridge 5 is frozen (2 active blockers).",
  answerRest: isEmpty ? "Progression is not frozen." : "Answer point 2 to resubmit deviation v2.",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  timeline: [
    { date: "Fri 20 Nov, 14:15 IST", line: "PM raised blocker & v1 deviation (2 photos, 6 m). Frozen." },
    { date: "Fri 20 Nov, 17:10 IST", line: "Project Head approved v1 (on time, stands on v2)." },
    { date: "Mon 23 Nov, 11:30 IST", line: "Retail Head requested correction (round 1, 2 points, late)." },
    { date: "Tue 24 Nov, 09:20 IST", line: "PM answered point 1 (rear-shaft-plan-v2.pdf)." }
  ],
  rules: [
    RL("Who raises and decides", "PM or Project Head raises blockers (Project Head outside Day 1 to 16). Both heads open Decide deviation or Accept blocker removal tasks via Slack."),
    RL("Offline and sync", "Upload queue empty (2 raise photos and 1 file on server; last sync Tue 24 Nov, 10:40 IST). Connected sign-off and decisions need a connection."),
    RL("Escalation and IST", "Overdue same-day decisions remind on Slack and escalate to the reporting manager. Away owner routes to reporting manager. Limits count IST calendar days.")
  ]
};
}
}

export default Ch1BlockerDesk
