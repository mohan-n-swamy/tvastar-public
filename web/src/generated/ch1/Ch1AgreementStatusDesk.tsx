// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1AgreementStatusDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1AgreementStatusDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch1AgreementStatusDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1348}

class Ch1AgreementStatusDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1348px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Hunting team"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Agreement status"} subtitle={Tc(v,"Oakridge 5, Bengaluru · Step 1.6 & M2 · Tue 24 Nov 2026, 10:40 IST")} />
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
                        {"Signed copy and handover date were not saved. Entries stay on this device."}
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
                      {" Recording Signed requires a connection and complete server receipt."}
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
                          {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 5 of 5 d · Rent 18 Dec"}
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
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"file-text"} title={"No agreement ready yet"}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Opens once step 1.5 handover conditions finish."}
                      </p>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Returned point"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Finance return"} title={"Melento signing and history"} text={"Finance signs in Melento without a duplicate Tvastar task. Returning v1 keeps v1 in history; upload the complete signed PDF."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#returned"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"1"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Finance (v1 pages 12-13)"}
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
                          {"Clause open"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Clause exceptions"} title={"Follow-up only"} text={"Only uncertain or changed carried clauses appear here. Follow-up only; does not gate M2 unless a hard blocker is raised."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#clauses"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"1"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Follow-up only"}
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
                          {"Early notes"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Early notes"} title={"Reference only"} text={"Recorded Mon 23 Nov, 15:00 IST for reference only. Early observations do not count as site handover confirmation."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#m2"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Reference only"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.55fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section aria-label={"Record signed copy"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Record signed copy and dates"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Record Signed"} title={"One submission emits M2"} text={"No day limit; reminder every 3 days. Signed emits M2: design (10 d), Store ID, and Site handover. Construction starts only after M2, handover (1.7), Design Pack (2.G), uploaded Ch 3 POs (3.6) and paid advances (3.7)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Signed copy fields"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-5)","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {"Signed copy"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","overflowWrap":"anywhere"}}>
                                {"Oakridge_5_Signed_v2.pdf"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Hunting, Tue 24 Nov 10:35 IST · Not sent · "}
                                <a href={"#replace-file"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                  {"Replace"}
                                </a>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {"Committed handover date"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Fri 4 Dec 2026"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Clause 4.1, draft 3 · Reused unchanged"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"maxWidth":"560px"}}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Input label={"Confirm rent start date (IST)"} value={"Mon 4 Jan 2027"} icon={"calendar"} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Checkbox label={Tc(v,"I confirm this is the signed agreement for Oakridge 5, Bengaluru")} checked={R(v," confirmed ")} disabled={R(v," isOffline ")} onChange={R(v," toggleConfirm ")} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} disabled={R(v," noSubmit ")}>
                              {"Record signed copy and dates"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"returned"} aria-label={"Returned by Finance"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Returned by Finance"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Returned points"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 156px 96px","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Signed copy, version 1"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Pages 12 and 13 (witness signatures) missing. "}
                                <a href={"#v1-pdf"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                  {"Open v1"}
                                </a>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Mon 23 Nov, 17:15 IST"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {"Returned"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"clauses"} aria-label={"Signed-clause exceptions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Signed-clause exceptions"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Signed-clause exceptions table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 96px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","maxWidth":"560px"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Power load raised to 25 kW"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Part B item 8 · Wording changed from draft 3; source missing. Supply clause for PM check."}
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input label={"Source clause or page"} placeholder={"Example: page 6, clause 7.2"} />
                              </span>
                              {"\n                  "}
                              <div>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Button variant={"secondary"} size={"md"} icon={"clipboard-check"}>
                                    {"Resolve signed-clause exception"}
                                  </__DS.Button>
                                </span>
                              </div>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {"Open"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 96px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Signage frontage clearance"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Hunting supplied page 4, clause 5.4 · PM accepted Mon 23 Nov, 16:05 IST."}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)","textAlign":"right"}}>
                              {"Resolved"}
                            </span>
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
                      <section aria-label={"Dates and rent"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Dates and rent"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Date rules"} title={"Handover and rent dates"} text={"Hunting confirms rent start here. City Head opens from the store record on demand to change handover date (alerts Retail and Project Head) or correct rent start with a reason."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Dates table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," datesMeta ")).map((__it, __i) => { const v14 = { ...v, "d": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                  {T(v14," d.l ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                  {T(v14," d.v ")}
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
                      <section id={"m2"} aria-label={"Melento and M2"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Melento and M2"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Melento and M2 links"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#melento"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Open signing in Melento (Finance)"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                            </span>
                            {"\n              "}
                          </a>
                          </span></span>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#draft-3"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Agreement draft 3 (Mon 23 Nov)"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                            </span>
                            {"\n              "}
                          </a>
                          </span></span>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"M2 waiting on signed copy (M1 current, no freeze)"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Opens next: Design (agency, 10 calendar days), Store ID (Retail Coordinator), Handover (Hunting, PM)."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Construction start gate (M2 alone is not enough)"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Needs M2, site handover (1.7), Design Pack (2.G), uploaded Ch 3 POs (3.6) and paid advances (3.7)."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#early-observations"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"2 early handover observations"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                            </span>
                            {"\n              "}
                          </a>
                          </span></span>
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
const confirmed = this.state && typeof this.state.confirmed === "boolean" ? this.state.confirmed : false;
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
const dates = ["10 Nov", "22 Nov*", "4 Dec", "9 Dec", "25 Dec", "1 Jan", "15 Jan", "16 Jan", "16 Jan"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, A, N, N, N, N, N, N, G];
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
    lineIn: i === 0 ? "transparent" : G, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 4" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  yes: true, no: false, sixteen: 16,
  confirmed, noSubmit: st === "offline" || !confirmed,
  toggleConfirm: () => this.setState({ confirmed: !confirmed }),
  answerLead: st === "empty" ? "No agreement is ready to record yet." : "Oakridge 5: Awaiting Signed (Hunting holds).",
  answerRest: st === "empty" ? "Opens once step 1.5 finishes." : (st === "offline" ? "Needs a connection to record Signed." : "Signed v2 attached; confirm copy and dates to emit M2."),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  datesMeta: [
    { l: "Original commitment", v: "Fri 4 Dec 2026" },
    { l: "Revisions / variance", v: "0 / 0 days" },
    { l: "Rent start (to confirm)", v: "Mon 4 Jan 2027" },
    { l: "Planned opening", v: "Tue 5 Jan 2027" },
    { l: "Finance shortfalls seen", v: "Mon 23 Nov, 16:40 IST" },
    { l: "Agreement ref", v: "Draft 3, clause 3.2" }
  ],
  rules: [
    RL("Blocked acts and holders", "Closed when shortfalls are incomplete in step 1.5, Finance has not marked shortfalls seen, signed copy or date is missing (Hunting), or offline."),
    RL("Freeze and M1 hold", "If a freeze or M1 change happens, evidence stays while progression holds. M2 rechecks when the hold releases."),
    RL("Pending landlord fixes", "Agreement locks the property; promised landlord fixes from step 1.5 need not finish before signing."),
    RL("Sync, OOO and IST", "Last sync Tue 24 Nov 10:40 IST. Seen by Hunting, City Head and PM. Away owner routes to reporting manager. All dates are IST.")
  ]
};
}
}

export default Ch1AgreementStatusDesk
