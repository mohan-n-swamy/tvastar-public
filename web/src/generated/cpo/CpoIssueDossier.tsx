// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoIssueDossier.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoIssueDossier"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import RulesDrawer from '../shared/RulesDrawer'
import StageLine from '../shared/StageLine'
import './CpoIssueDossier.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1836}

class CpoIssueDossier extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1836px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <div style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
              {"\n    "}
              <a href={"#cockpit"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"Triage cockpit"}
                </span>
                {"\n    "}
              </a>
              {"\n    "}
              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                {T(v," ticketNo ")}
                {" · Sev 2 · E2"}
              </span>
              {"\n  "}
            </div>
            {"\n\n  "}
            <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Facility issue dossier"}
              </h1>
              {"\n    "}
              <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                <span style={{"fontWeight":"700"}}>
                  {T(v," answerLead ")}
                </span>
                {" "}
                {T(v," answerRest ")}
              </p>
              {"\n  "}
            </div>
            {"\n\n  "}
            {R(v," showAlert ") ? (<>
              {"\n    "}
              <div style={{"padding":"var(--sp-4) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Alert tone={"danger"} title={"Proof or cost not saved"}>
                    {"Your stamped photo and visit inputs remain on this phone."}
                  </__DS.Alert>
                </span>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                    {"Try again"}
                  </__DS.Button>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showOffline ") ? (<>
              {"\n    "}
              <div style={{"margin":"var(--sp-4) var(--sp-5) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                  </span>
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {"Offline."}
                  </span>
                  {" Stamped camera photos wait in IndexedDB queue until online."}
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showMain ") ? (<>
              {"\n  "}
              <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n    "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <StageLine size={"phone"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n\n    "}
                <section aria-label={"Store 3D pin and stamped photos"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"3D zone pin & stamped site photos"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"3D view and stamps"} title={"Ch 2 3D pin and camera proof"} text={Tc(v,"Pins the fault to Midtown 3's Ch 2 3D floor zones. Every site photo embeds store code, IST time, GPS distance, and hash.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)","alignItems":"start"}}>
                    {"\n        "}
                    <div aria-label={Tc(v,"Midtown 3 Ch 2 3D schematic")} role={"group"} style={{"border":"1px solid var(--border-default)","background":"var(--surface-inset)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {Tc(v,"Midtown 3 · Ch 2 3D")}
                      </span>
                      {"\n          "}
                      <div style={{"border":"1.5px solid var(--accent)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"map-pin"} size={R(v," sixteen ")} />
                          </span>
                          <span>
                            {"Collection Room 1"}
                          </span>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                          {"Split AC Bay 1"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","color":"var(--text-muted)"}}>
                          {"Pin 62% X · 28% Y"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                          {"Reception & Entry"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","color":"var(--text-faint)"}}>
                          {"Cold Chain · DB Rack"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      {Arr(R(v," sitePhotos ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"camera"} size={R(v12," sixteen ")} />
                              </span>
                              <span>
                                {T(v12," p.kind ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-1)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," p.meta ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-1)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," p.gps ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Matched BOQ line and contractor DLP"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Matched BOQ & contractor DLP"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"DLP retention guard"} title={"Prevents paying twice"} text={"Matches the issue against build BOQ and held retention so build defects are repaired at zero extra cost."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Item HVC-AC-01 · Daikin 1.5T Split AC"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Built by "}
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"CoolAir Systems"}
                      </span>
                      {" · HVAC package"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-accent)"}}>
                      {T(v," dlpLine ")}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"shield-check"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                      {"Hold contractor retention for defect"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Dual clocks and field execution"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Dual SLA clocks & execution"}
                  </h2>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"Containment E2: 24 h"}
                      </span>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Met in 2 h 20 m"}
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                        {"29 Nov, 11:30 IST"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"Restoration E5: 336 h"}
                      </span>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"clock"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"12 d 15 h left"}
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                        {"Due 13 Dec · BIS cure"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Promised visit (IST)"} value={"Mon 29 Nov 2026, 11:00 IST"} icon={"calendar"} />
                  </span>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"calendar"} disabled={R(v," offlineOn ")}>
                        {"Save promised visit"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"check"} disabled={R(v," offlineOn ")}>
                        {"Mark contained"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} icon={"camera"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                      {"Submit repair proof"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Cost, BOQ ceiling and Upkeep PO"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Cost, BOQ ceiling & Upkeep PO"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Upkeep PO single-count"} title={"Rate card and single-count PO"} text={"Checks parsed invoices against List 62 benchmarks and BOQ ceilings. Linked Upkeep POs count once in store TCO."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {T(v," costHeadline ")}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {T(v," ceilingLine ")}
                    </span>
                    {"\n        "}
                    <a href={"#upkeep-po"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"shopping-cart"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                      <span>
                        {T(v," upkeepPo ")}
                        {" · Single-count linked"}
                      </span>
                      {"\n        "}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"receipt-indian-rupee"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                      {"Save repair cost"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Recurrence chain"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Recurrence chain · 2 prior issues at this store in 60 d"}
                  </h2>
                  {"\n      "}
                  {Arr(R(v," chain ")).map((__it, __i) => { const v10 = { ...v, "c": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {T(v10," c.head ")}
                        </span>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                          {T(v10," c.sub ")}
                        </span>
                        {"\n        "}
                      </div>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Sticky reasoned override (8 fields)"}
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
                    <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"8 fields: Trade · Component · Fault · Impact · Extent · Safety · Sev · Band"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Override band"} options={R(v," bandOpts ")} defaultValue={"E2 (24 h)"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Mandatory override reason"} placeholder={"Drip reaches phlebotomy tray"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"pencil"} disabled={R(v," offlineOn ")}>
                          {"Save sticky override"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {T(v," threadTitle ")}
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
                    <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      {Arr(R(v," thread ")).map((__it, __i) => { const v12 = { ...v, "m": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," m.when ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," m.body ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reply to osTicket thread"} placeholder={"Drain trap replaced and tested"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"sm"} icon={"reply"} disabled={R(v," offlineOn ")}>
                          {"Post reply"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <RulesDrawer scope={"ch7"} size={"phone"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n\n  "}
              </main>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showEmpty ") ? (<>
              {"\n    "}
              <div style={{"flexGrow":"1","padding":"var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"wrench"} title={"Issue dossier not found"}>
                    {"Return to the triage cockpit to select an active facility issue.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"arrow-right"}>
                        {"Open triage cockpit"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <RulesDrawer scope={"ch7"} size={"phone"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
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
const T = (n) => "\u0023" + n;
const INR = "\u20B9";
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty",
  showEmpty: st === "empty",
  showAlert: st === "failed",
  showOffline: st === "offline",
  offlineOn: st === "offline",
  yes: true,
  no: false,
  sixteen: 16,
  ticketNo: T("003418"),
  answerLead: st === "empty" ? "No issue loaded." : T("003418") + " · Split AC leak,",
  answerRest: st === "empty" ? "Pick an issue from the queue." : "Midtown 3 · DLP retention active.",
  dlpLine: "Retention " + INR + "18,500 held till 14 May 2027",
  costHeadline: "Parsed invoice " + INR + "4,200 · Within rate card",
  ceilingLine: "List 62 benchmark " + INR + "4,500 · BOQ ceiling " + INR + "80,812",
  upkeepPo: "Upkeep PO " + T("UPK-BLR-019"),
  threadTitle: "osTicket thread (" + T("003418") + " · 3 messages)",
  bandOpts: ["E1 (8 h)", "E2 (24 h)", "E3 (72 h)", "E4 (7 d)", "E5 (14 d)"],
  sitePhotos: [
    { kind: "Intake photo", meta: "BLR-IND-03 · 29 Nov 09:10 IST", gps: "14 m GPS · Hash 7a3c" },
    { kind: "Containment photo", meta: "BLR-IND-03 · 29 Nov 11:30 IST", gps: "12 m GPS · Hash 2e9b" },
    { kind: "Repair proof photo", meta: "BLR-IND-03 · 29 Nov 18:15 IST", gps: "14 m GPS · Hash 8f2b" }
  ],
  chain: [
    { head: T("003294") + " · 06 Nov 2026 · AC condensate drip", sub: "Promoted from Ch 7 30-day FM visit · Closed" },
    { head: T("003190") + " · 14 Oct 2026 · Filter & coil choke", sub: "Raised by Store manager · Closed within E2" }
  ],
  thread: [
    { when: "Mon 29 Nov, 09:11 IST · Tvastar outbox", body: "Ticket created with 3D pin Collection Room 1 and E2 24 h plan." },
    { when: "Mon 29 Nov, 11:32 IST · CoolAir tech", body: "Condensate tray drained; containment photo attached." },
    { when: "Mon 29 Nov, 18:16 IST · CoolAir tech", body: "PVC drain slope corrected; 2 repair photos sent to Store manager." }
  ]
};
}
}

export default CpoIssueDossier
