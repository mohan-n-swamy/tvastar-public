// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/MasterListRepairRates.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterListRepairRates"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterListRepairRates.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1342}

class MasterListRepairRates extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1342px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Procurement"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"List: Repair rate card"} breadcrumbs={"Settings / Master home / List 62: Repair rate card"} subtitle={"Procurement team · Mon 30 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap","minHeight":"44px","borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-2)"}}>
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <span style={{"display":"block","width":"var(--sp-7)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n          "}
                    <a href={"MasterHome.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                      </span>
                      {"Master home"}
                    </a>
                    {"\n          "}
                    <a href={"MasterListPolicyMatrix.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      {"List 61: Policy"}
                    </a>
                    {"\n          "}
                    <a href={"MasterListTicketingTaxonomy.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      {"List 63: Taxonomy"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      {"Profile"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Could not read this file"}>
                        {Tc(v,"Row 19 applied a ₹/each ceiling to ₹/job servicing; nothing saved. City and reason are kept.")}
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
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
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
                      {" Saving commercial repair rates needs a connection. Last status from 10:40 IST shown below."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"No repair rate card loaded yet."}
                    </span>
                    {" Upload commercial .xlsx or .csv with BOQ replacement ceilings and per-job service rates."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"indian-rupee"} title={"List 62 repair & BOQ ceiling rate card awaited"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Excel or CSV; Tvastar prunes implausible pairs, enforces unit guardrails and previews rate diffs."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"paperclip"}>
                          {"Upload rate workbook"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"570 plausible rows staged (commercial-gated):"}
                    </span>
                    {" 48 Nagarabhavi ServiceHub BOQ ceilings + 522 service rows; 1,072 N/A pruned."}
                  </p>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Unit & honesty guardrail:"}
                      </span>
                      {Tc(v," Replacement ₹/each ceiling never applied to ₹/job servicing; unknown stays \"unknown\" (never ₹0).")}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," f.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ",""]))}>
                            {T(v11," f.n ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," f.sub ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"upload"} aria-label={"Upload, parse and save version"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.15fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} disabled={R(v," isOffline ")}>
                            {"Choose file"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {T(v," uploadFile ")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Commercial .xlsx or .csv (integer paise, ex-GST)"}
                          </span>
                          {"\n            "}
                        </span>
                        {"\n            "}
                        <a href={"#template"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","marginLeft":"auto"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"download"} size={R(v," sixteen ")} />
                          </span>
                          {"Template (.xlsx)"}
                        </a>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"164px minmax(0, 1fr)","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"City scope *"} options={R(v," cityFormOpts ")} defaultValue={"All operating cities"} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Reason *"} defaultValue={"48 Nagarabhavi ServiceHub BOQ ceilings + 522 Q4 service rows"} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," saveDisabled ")}>
                              {"Confirm and save"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Confirm and save"} title={"Commercial-gated batch save"} text={"Only Procurement publishes List 62. Prior rates display beside new ceilings; floor, Retail Head and Tool admin cannot view List 62."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"} disabled={R(v," isOffline ")}>
                            {"Re-read"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)"}}>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        <span>
                          {"Parse & unit check"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Parse check"} title={"Plausibility & unit separation"} text={Tc(v,"Prunes 1,072 implausible component x fault N/A cells and blocks applying replacement ₹/each ceilings onto ₹/job repairs.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </span>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                          </span>
                          {"570 plausible rows parsed."}
                        </span>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-success)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"48 BOQ ceilings + 522 service rows:"}
                            </span>
                            {" 1,072 N/A pruned."}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-muted)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"0 unit collisions:"}
                            </span>
                            {Tc(v," ₹/each swaps kept separate from ₹/job.")}
                          </span>
                        </div>
                        {"\n          "}
                      </>) : null}
                      {"\n          "}
                      {R(v," isFailed ") ? (<>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-danger)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                          </span>
                          {"Could not read this file."}
                        </span>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-danger)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Row 19 unit mismatch:"}
                            </span>
                            {Tc(v," ₹/each ceiling applied to ₹/job servicing.")}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-danger)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Nothing saved:"}
                            </span>
                            {" fix unit column and re-upload."}
                          </span>
                        </div>
                        {"\n          "}
                      </>) : null}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"rows"} aria-label={"Prior-vs-new rate diff rows"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"flex-end","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"146px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Trade"} options={R(v," tradeOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"164px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Row kind"} options={R(v," kindOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"148px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={S(Rs(v,["font-size: var(--ft-3); color: "," rowsStatusInk ","; font-weight: 600; padding-bottom: var(--sp-2)"]))}>
                        {T(v," rowsStatus ")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Repair rate diff table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"78px minmax(0, 1.35fr) 104px 62px 84px 104px 104px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-2)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Trade *"}
                        </span>
                        <span role={"cell"}>
                          {"Component, fault & BOQ source *"}
                        </span>
                        <span role={"cell"}>
                          {"Row kind *"}
                        </span>
                        <span role={"cell"}>
                          {"Unit *"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Prior"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"New rate *"}
                        </span>
                        <span role={"cell"}>
                          {"Prior vs new"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        {Arr(R(v," rateRows ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={S(Rs(v13,["display: grid; grid-template-columns: 78px minmax(0, 1.35fr) 104px 62px 84px 104px 104px; gap: var(--sp-3); align-items: center; min-height: 52px; padding: var(--sp-2) 0 var(--sp-2) var(--sp-2); border-top: 1px solid var(--border-subtle); border-left: "," r.rule ","; font-size: var(--ft-3); line-height: 1.272"]))}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," r.trade ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                {"\n                  "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," r.item ")}
                                </span>
                                {"\n                  "}
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," r.source ")}
                                </span>
                                {"\n                "}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-body)"}}>
                                {T(v13," r.kind ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"}>
                                {T(v13," r.unit ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)","textAlign":"right"}}>
                                {T(v13," r.prior ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(Rs(v13,["font-size: var(--ft-4); font-weight: 700; color: "," r.rateInk ","; text-align: right"]))}>
                                {T(v13," r.rate ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(R(v13," r.chgStyle "))}>
                                {T(v13," r.changeLabel ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </>) : null}
                      {"\n          "}
                      {R(v," isFailed ") ? (<>
                        {"\n            "}
                        <div role={"row"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"56px","padding":"var(--sp-4) var(--sp-2)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span role={"cell"} style={{"color":"var(--text-danger)","display":"inline-flex","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <span role={"cell"}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Could not read "}
                              {T(v," uploadFile ")}
                              {"."}
                            </span>
                            {Tc(v," 0 rows saved; separate ₹/each ceilings from ₹/job service rows.")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </>) : null}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Versions (1 saved · Nagarabhavi ServiceHub BOQ baseline)"}
                        </span>
                        {"\n            "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <p style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Version 1 set 48 Nagarabhavi ServiceHub BOQ ceilings; version 2 updates Q4 service rates cleanly."}
                      </p>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n            "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </div>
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
const head = "var(--text-heading)", warn = "var(--text-accent)", mute = "var(--text-muted)", good = "var(--text-success)", bad = "var(--text-danger)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const rRow = (sel, trade, item, source, kind, unit, prior, rate, delta) => {
  const moved = !!delta;
  return {
    trade, item, source, kind, unit, prior, rate,
    rateInk: moved ? warn : head,
    changeLabel: moved ? ("Moved " + delta) : "Same",
    chgStyle: moved ? "font-weight: 700; color: var(--text-accent)" : "font-weight: 400; color: var(--text-muted)",
    rule: sel ? "1.5px solid var(--text-heading)" : "1.5px solid var(--surface-page)"
  };
};
const RL = (k, v) => ({ k, v });
const isFailed = st === "failed", isOffline = st === "offline";
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed, isOffline,
  parseOk: !isFailed,
  saveDisabled: isOffline || isFailed,
  uploadFile: isFailed ? "repair-rate-card-unit-err.xlsx" : "repair-boq-ceiling-rates-v2.xlsx",
  rowsStatus: isFailed ? "Could not read file · 0 rows saved" : "Parsed (570 plausible rows · 1,072 N/A pruned)",
  rowsStatusInk: isFailed ? bad : good,
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "Plausible rows", n: "570", sub: "48 BOQ ceilings + 522 service rows", ink: head, hasTip: true, tipAbout: "570 plausible pairs", tipTitle: "BOQ ceilings + service rows", tipText: "48 replacement ceilings anchored to Nagarabhavi ServiceHub build BOQ plus 522 per-job or per-sqft service rates.", ...cell(0) },
    { label: "N/A pairs pruned", n: "1,072", sub: "Implausible component x fault dropped", ink: head, hasTip: true, tipAbout: "Pruned N/A pairs", tipTitle: "1,072 implausible cells pruned", tipText: "Drops impossible combinations such as Dirty MCB or Tripping Floor Tile before saving.", ...cell(1) },
    { label: "Commercial gate", n: "Procurement", sub: "Hidden from floor & Retail Head", ink: warn, hasTip: true, tipAbout: "Commercial redaction", tipTitle: "Commercial-gated master list", tipText: "Only Procurement edits List 62; Store Manager, Floor Reporter, Retail Head and Tool admin never see rate rows.", ...cell(2) }
  ],
  cityFormOpts: ["All operating cities", "Bengaluru", "Hyderabad", "Mumbai", "NCR"],
  tradeOpts: ["All", "Electrical", "HVAC", "Civil", "Plumbing"],
  kindOpts: ["All", "BOQ ceiling", "Service rate"],
  cityOpts: ["All", "Bengaluru", "Hyderabad", "Mumbai", "Noida"],
  rateRows: [
    rRow(true, "Electrical", "MCB / DB breaker · Needs replacement", "Nagarabhavi ServiceHub BOQ line ELC-04", "BOQ ceiling", "₹/each", "₹27,400", "₹28,595", "+₹1,195"),
    rRow(false, "HVAC", "Split AC (2 TR) · Needs replacement", "Nagarabhavi ServiceHub BOQ line HVC-01", "BOQ ceiling", "₹/each", "₹78,500", "₹80,812", "+₹2,312"),
    rRow(false, "Civil", "Kajaria tile · Broken / damaged", "Nagarabhavi ServiceHub BOQ line FLR-02", "BOQ ceiling", "₹/sqft", "₹310/sqft", "₹323/sqft", "+₹13"),
    rRow(false, "Civil", "Gypsum ceiling · Broken / damaged", "Nagarabhavi ServiceHub BOQ line CLG-01", "BOQ ceiling", "₹/sqft", "₹186/sqft", "₹186/sqft", ""),
    rRow(false, "HVAC", "Split AC · Needs servicing / jet wash", "Service card · never capped by ₹80,812 swap", "Service rate", "₹/job", "₹650/job", "₹750/job", "+₹100"),
    rRow(false, "Plumbing", "Toilet flush / jet spray · Leaking", "Service card · washer & labour", "Service rate", "₹/job", "₹450/job", "₹450/job", "")
  ],
  rules: [
    RL("Unit separation", "Replacement ₹/each ceilings check full unit swaps only and are never applied to ₹/job servicing bills."),
    RL("Unknown stays unknown", "Closed issues without a vendor bill or warranty/AMC code stay Unknown in TCO reports, never ₹0."),
    RL("Over-ceiling gate", "Vendor repair quotes exceeding the active List 62 ceiling require reasoned approval before PO linkage."),
    RL("Integer paise storage", "All rates store in integer paise ex-GST with BOQ source line provenance in extra_fields_json.")
  ]
};
}
}

export default MasterListRepairRates
