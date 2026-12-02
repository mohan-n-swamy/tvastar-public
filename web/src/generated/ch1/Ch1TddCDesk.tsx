// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1TddCDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1TddCDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Radio, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch1TddCDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1616}

class Ch1TddCDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1616px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"City Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"TDD Part C"} subtitle={Tc(v,"Midtown 3, Bengaluru · City Head (round 2) · Tue 24 Nov 2026, 10:40 IST")} />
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
                      <__DS.Alert tone={"danger"} title={"Decision not saved"}>
                        {"What you entered is kept. Nothing changed on this TDD assessment."}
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
                      {" Part C acts are closed until a connection returns."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {T(v," answerLead ")}
                    </span>
                    {" "}
                    <span style={{"whiteSpace":"nowrap"}}>
                      {T(v," answerRest ")}
                    </span>
                  </p>
                  {"\n        "}
                  {R(v," showMain ") ? (<>
                    {"\n          "}
                    <div role={"group"} aria-label={"Decision actions"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," isOffline ")}>
                          {"Approve TDD"}
                        </__DS.Button>
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"undo-2"} disabled={R(v," isOffline ")}>
                          {"Request revision"}
                        </__DS.Button>
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"x"} disabled={R(v," isOffline ")}>
                          {"Reject with reason"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </>) : null}
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"No TDD waits for your decision"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Nothing waits for your decision right now."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} icon={"list-checks"}>
                          {"Open My Tasks"}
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
                            {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 8 of 8 d · Rent 18 Dec"}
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
                            <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                              {"past 43-day plan"}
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Approvals"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Approvals"} title={"1-day review and closed acts"} text={"Approvers decide side by side (1 calendar day each, initial and reopened). Acts close when Part B or risk note waits (PM holds it), a hard blocker is active (Retail Head and Project Head hold it), or offline."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#sec-approvers"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-danger)"}}>
                          {"2 / 4"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-danger)"}}>
                          {"Late since Fri 20 Nov"}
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
                          {"Risk"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Risk and CFO"} title={"Risk and recomputation"} text={"Any Part A Critical item or Part B Non-compliant/Conditional Blocker adds CFO. Recomputation adding risk opens a 1-day CFO task; clearing closes it and tells CFO once."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"2 items"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"CFO joined"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Risk note"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Risk note"} title={"PM risk note gate"} text={Tc(v,"PM-reviewed risk note (landlord 15 d load upgrade; ₹45,000 generator backup) meets the gate for CFO approval and M1.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-success)"}}>
                        {"Met"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"PM Thu 19 Nov"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"M1 status"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"M1 status"} title={"M1 gate"} text={"M1 emits automatically once all 4 required approvals stand, the risk note is PM-reviewed, and no hard blocker freezes the property."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Held"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"No hard blockers"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  {R(v," isFailed ") ? (<>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                      {"Kept draft: "}
                      {T(v," revDraft ")}
                    </span>
                    {"\n      "}
                  </>) : null}
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","alignItems":"start"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-1)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"Add revision points"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start","paddingTop":"var(--sp-3)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Radio name={R(v," revGroup ")} label={"Part A (Hunting team)"} defaultChecked={R(v," yes ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Radio name={R(v," revGroup ")} label={"Part B (PM)"} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Radio name={R(v," revGroup ")} label={"Risk note (PM)"} />
                        </span>
                        {"\n            "}
                        <div style={{"alignSelf":"stretch"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Points to correct"} multiline={R(v," yes ")} rows={R(v," three ")} defaultValue={R(v," revDraft ")} disabled={R(v," isOffline ")} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} icon={"undo-2"} disabled={R(v," isOffline ")}>
                            {"Send revision points"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-1)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"Rejection reason"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start","paddingTop":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"alignSelf":"stretch"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Reason for rejection"} multiline={R(v," yes ")} rows={R(v," three ")} defaultValue={R(v," rejectDraft ")} disabled={R(v," isOffline ")} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} icon={"x"} disabled={R(v," isOffline ")}>
                            {"Confirm rejection"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.55fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section aria-label={"Risk and numeric failures"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Risk and numeric failures"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Failures table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Item"}
                            </span>
                            <span role={"cell"}>
                              {"Proof"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Reading"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," failures ")).map((__it, __i) => { const v14 = { ...v, "f": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"#sec-sources"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-danger)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"triangle-alert"} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," f.item ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                    {T(v14," f.fix ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v14," f.kind ")}
                                    {" · "}
                                    {T(v14," f.who ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v14," f.when ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)","textAlign":"right"}}>
                                  {T(v14," f.fig ")}
                                </span>
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"paddingTop":"var(--sp-1)","color":"var(--text-success)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Risk note (PM-reviewed)"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {Tc(v,"Landlord 15 d load upgrade; ₹45,000 backup budgeted.")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Thu 19 Nov, 14:40 IST"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)","textAlign":"right"}}>
                              {"Gate met"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"paddingTop":"var(--sp-1)","color":"var(--text-muted)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"info"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Accepted risks and overrides"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"No non-compliance accepted or decision overruled yet."}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Checked Tue 24 Nov"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)","textAlign":"right"}}>
                              {"None"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"sec-approvers"} aria-label={"Required approvers"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Required approvers (2 of 4 approved)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Approvers table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Approver"}
                            </span>
                            <span role={"cell"}>
                              {"When / Due"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"State"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," approvers ")).map((__it, __i) => { const v14 = { ...v, "a": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["padding-top: var(--sp-1); color: "," a.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," a.icon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," a.role ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v14," a.note ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-3); color: "," a.ink ",""]))}>
                                  {T(v14," a.when ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-3); font-weight: 700; color: "," a.ink ","; text-align: right"]))}>
                                  {T(v14," a.status ")}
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
                      <section aria-label={"Outside understanding"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Outside understanding (read only)"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Outside understanding"} title={"Read-only in Part C"} text={"Recorded on Handover conditions and shown read-only here for context. Retail Head alone decides Agree or refuse on Handover conditions."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Outside understanding details"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 156px 104px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"25 kW upgrade before handover at landlord cost"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Parties: landlord and Hunting · Recorded on Handover conditions"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Hunting, Wed 18 Nov"}
                            </span>
                            {"\n                "}
                            <a href={"#sec-sources"} role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","textAlign":"right"}}>
                              {"Source email"}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section id={"sec-points"} aria-label={"Revision points"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Revision points (1 open, 2 answered)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Revision points table"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Point 3 (Open), Part A"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {"Attach signed BESCOM receipt for 25 kW upgrade (Project Head, Fri 20 Nov)."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Input label={"Reply to point 3"} multiline={R(v," yes ")} rows={R(v," two ")} placeholder={"Reply or note attached file"} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"}>
                                {"Attach file"}
                              </__DS.Button>
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"} disabled={R(v," isOffline ")}>
                                {"Resubmit"}
                              </__DS.Button>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            <span role="cell">{"Diff: Part A & risk note changed; City Head & Project Head re-review; Retail Head & CFO stand."}</span>
                          </div>
                          {"\n              "}
                          {Arr(R(v," revPoints ")).map((__it, __i) => { const v14 = { ...v, "p": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," p.title ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v14," p.reply ")}
                                  {" ("}
                                  {T(v14," p.when ")}
                                  {")"}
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
                      <section id={"sec-sources"} aria-label={"Source evidence"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Source evidence and history"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Sources table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," sources ")).map((__it, __i) => { const v14 = { ...v, "s": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={R(v14," s.href ")} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                    {T(v14," s.name ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v14," s.who ")}
                                    {", "}
                                    {T(v14," s.date ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"chevron-right"} size={R(v14," sixteen ")} />
                                </span>
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
const dates = ["10 Nov", "22 Nov*", "4 Dec", "5 Dec", "23 Dec", "28 Dec", "11 Jan", "12 Jan", "12 Jan"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, R, N, N, N, N, N, N, R];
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
    lineIn: i === 0 ? "transparent" : R, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : R, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 6" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  yes: true, no: false, two: 2, three: 3, sixteen: 16, revGroup: "rev-part",
  answerLead: st === "empty" ? "No TDD waits for your decision." : "Midtown 3: 2 of 4 approvals in (late, Fri 20 Nov).",
  answerRest: st === "empty" ? "Start from My Tasks." : "1-calendar-day limit.",
  revDraft: st === "failed" ? "Part A: attach signed BESCOM receipt for 25 kW upgrade." : "",
  rejectDraft: "",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  failures: [
    { item: "Power load, Part A", fix: "Root cause: undersized feeder · Fix: 25 kW landlord upgrade", kind: "Critical, below target", who: "Hunting team", when: "Wed 18 Nov, 16:40 IST", fig: "18 vs 25 kW" },
    { item: "Generator clearance, Part B", fix: "Root cause: rear wall setback · Fix: shift pad 0.4 m", kind: "Blocker, conditional", who: "PM", when: "Thu 19 Nov, 11:20 IST", fig: "0.8 vs 1.2 m" }
  ],
  approvers: [
    { role: "City Head (Retail), you", icon: "alarm-clock", ink: R, status: "Late", when: "Due Fri 20 Nov 15:00", note: "Independent of other reviewers" },
    { role: "Project Head", icon: "alarm-clock", ink: R, status: "Late", when: "Due Fri 20 Nov 15:00", note: "Confirm 25 kW date before M1" },
    { role: "Retail Head", icon: "check", ink: G, status: "Approved", when: "Fri 20 Nov 11:20", note: "Within 1 d · No override" },
    { role: "CFO (joined for risk)", icon: "check", ink: G, status: "Approved", when: "Fri 20 Nov 14:10", note: "After PM-reviewed risk note" }
  ],
  revPoints: [
    { title: "Point 1, Part A (Hunting)", when: "Thu 19 Nov", reply: "Attached landlord-load-letter-v2.pdf." },
    { title: "Point 2, Risk note (PM)", when: "Thu 19 Nov", reply: "Updated with ₹45,000 backup plan." }
  ],
  sources: [
    { href: "Ch1TddADesk.dc.html", name: "Part A assessment (1 Critical)", who: "Hunting team", date: "Wed 18 Nov, 16:40 IST" },
    { href: "Ch1TddBDesk.dc.html", name: "Part B assessment (1 Blocker)", who: "PM", date: "Thu 19 Nov, 11:20 IST" },
    { href: "#sec-sources", name: "Photo report (24 photos)", who: "Hunting and PM", date: "Thu 19 Nov, 11:15 IST" },
    { href: "#sec-sources", name: "Document list (8 files)", who: "Hunting and PM", date: "Thu 19 Nov, 15:00 IST" },
    { href: "#sec-points", name: "Attempt history (round 2)", who: "2 points answered, 0 rejections", date: "Wed 18 Nov, 18:00 IST" }
  ],
  rules: [
    RL("Accept non-compliance or overrule (Retail Head)", "Retail Head only: accepts non-compliance or replaces a made Part C decision. Cannot stand in for an undecided approver or lift a blocker alone."),
    RL("Send-backs", "Reopens only requester and approvers whose part changed (fresh 1-calendar-day window). After 2 rounds, Project Head records direction."),
    RL("Rejections", "Property and reason stay in Tvastar. Hunting fixes go straight to approvers; PM resubmits only if Part B changed. All required approvers re-decide."),
    RL("Escalation, out of office and IST", "Overdue tasks escalate to reporting manager. Away owner routes to reporting manager. Limits count IST calendar days (risk re-confirm: 2 days).")
  ]
};
}
}

export default Ch1TddCDesk
