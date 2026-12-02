// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoOsTicketStudioDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoOsTicketStudioDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, Switch, TopBar
import InfoTip from '../shared/InfoTip'
import './CpoOsTicketStudioDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1932}

class CpoOsTicketStudioDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1932px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Tool admin"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"osTicket form, store and API studio"} breadcrumbs={"Settings / Upkeep / osTicket studio"} subtitle={"Tool admin · Mon 30 Nov 2026, 10:40 IST"} />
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
                    <a href={"CpoGovernanceDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                      </span>
                      {"Governance & queues"}
                    </a>
                    {"\n          "}
                    <a href={"CpoOsTicketStudioDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textDecoration":"none","borderBottom":"1.5px solid var(--accent)","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                      </span>
                      {"osTicket studio"}
                    </a>
                    {"\n          "}
                    <a href={"MasterListPolicyMatrix.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                      </span>
                      {"List 61: Policy"}
                    </a>
                    {"\n          "}
                    <a href={"MasterListRepairRates.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"indian-rupee"} size={R(v," sixteen ")} />
                      </span>
                      {"List 62: Rates"}
                    </a>
                    {"\n          "}
                    <a href={"MasterListTicketingTaxonomy.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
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
                      <__DS.Alert tone={"danger"} title={"Bridge push refused before mutation"}>
                        {"POST /api/tvastar-control.php returned a signature check error; live osTicket was untouched and staged edits remain."}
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
                      {" Pushing schema, stores or ost_config settings needs a connection. Last introspect diff (#SYNC-041) shown below."}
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
                      {"No introspect diff loaded yet."}
                    </span>
                    {" Pull live lists, forms, SLAs and settings from osTicket to compare against Tvastar masters."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"settings"} title={"Zero-admin osTicket control plane ready"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Run a read-only introspect probe against POST /api/tvastar-control.php with zero /scp/admin.php login."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"refresh-cw"}>
                          {"Run live introspect diff"}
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
                      {"3,047 live tickets audited:"}
                    </span>
                    {" 7 missing OCCs, 6 messy list items, +6 fields and +5 SLAs staged with zero /scp/admin.php login."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Live introspect diff tiles"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," diffTiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-3) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," t.label ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={R(v11," t.tipAbout ")} title={R(v11," t.tipTitle ")} text={R(v11," t.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-6); line-height: 1.12; font-weight: 700; color: "," t.ink ",""]))}>
                            {T(v11," t.n ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {T(v11," t.sub1 ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," t.sub2 ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"push-bar"} aria-label={"Control plane push actions"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," saveDisabled ")}>
                          {"Push schema, stores and settings to osTicket"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"} disabled={R(v," isOffline ")}>
                          {"Run live introspect diff"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} disabled={R(v," isOffline ")}>
                          {"Rollback last snapshot"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Calls "}
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"POST /api/tvastar-control.php"}
                      </span>
                      {" (HMAC signed, zero-delete retirements, pre-mutate snapshot #SYNC-041)."}
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"form-builder"} aria-label={"Ticket Details dynamic form and field builder"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Section A · Visual Ticket Details dynamic form & field builder (ost_form_field)"}
                      </h2>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-success)"}}>
                        {"10 active fields + 1 retired · deterministic flags"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Dynamic form fields table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"40px minmax(0, 1.15fr) 136px 172px 180px 118px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Sort"}
                        </span>
                        <span role={"cell"}>
                          {"Field label"}
                        </span>
                        <span role={"cell"}>
                          {"API variable"}
                        </span>
                        <span role={"cell"}>
                          {"osTicket type"}
                        </span>
                        <span role={"cell"}>
                          {"Visibility & required preset"}
                        </span>
                        <span role={"cell"}>
                          {"Sync action"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," formFields ")).map((__it, __i) => { const v12 = { ...v, "f": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"40px minmax(0, 1.15fr) 136px 172px 180px 118px","gap":"var(--sp-3)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)","fontWeight":"600"}}>
                              {T(v12," f.sort ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," f.label ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-body)"}}>
                              {T(v12," f.variable ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," f.ostType ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 600; color: "," f.presetInk ",""]))}>
                              {T(v12," f.preset ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 700; color: "," f.deltaInk ",""]))}>
                              {T(v12," f.delta ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"+ Add custom field to Ticket Details (sync_form_schema)"}
                      </span>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 140px 176px 190px auto","gap":"var(--sp-3)","alignItems":"end"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Field label"} defaultValue={"Contractor DLP flag"} disabled={R(v," isOffline ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"API variable"} defaultValue={"dlp_warranty_flag"} disabled={R(v," isOffline ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"osTicket type"} options={R(v," fieldTypeOpts ")} defaultValue={"text"} disabled={R(v," isOffline ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"Visibility preset"} options={R(v," presetOpts ")} defaultValue={"Agent & API only"} disabled={R(v," isOffline ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"plus"} disabled={R(v," isOffline ")}>
                            {"Stage field"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"sla-and-config"} aria-label={"Help topics, SLA plans, mail filters and ost_config settings"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"grid","gridTemplateColumns":"minmax(0, 1.18fr) minmax(0, 1fr)","gap":"var(--sp-6)","alignItems":"start"}}>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Section B · Help topics & E1..E5 ost_sla plans (24x7 wall-clock)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"SLA plans and help topics"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"78px 68px minmax(0, 1fr) 88px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"}>
                              {"ost_sla"}
                            </span>
                            <span role={"cell"}>
                              {"Grace"}
                            </span>
                            <span role={"cell"}>
                              {"Mapped help topic & schedule"}
                            </span>
                            <span role={"cell"}>
                              {"Delta"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," slaPlans ")).map((__it, __i) => { const v14 = { ...v, "s": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"display":"grid","gridTemplateColumns":"78px 68px minmax(0, 1fr) 88px","gap":"var(--sp-3)","alignItems":"center","minHeight":"40px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," s.plan ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                                  {T(v14," s.hours ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"color":"var(--text-body)"}}>
                                  {T(v14," s.topic ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-success)"}}>
                                  {T(v14," s.state ")}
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
                      {"\n\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Inbound mail routing filters (ost_filter)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," mailFilters ")).map((__it, __i) => { const v13 = { ...v, "mf": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                                {"\n                  "}
                                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v13," mf.icon ")} size={R(v13," sixteen ")} />
                                  </span>
                                  {T(v13," mf.name ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.08em","textTransform":"uppercase","color":"var(--text-success)"}}>
                                  {T(v13," mf.order ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," mf.rule ")}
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
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Direct ost_config system settings editor"}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"ost_config editor"} title={"Whitelisted core settings"} text={"Updates core ost_config keys via OsticketConfig::update() with validation, audit diff and snapshot rollback."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Max upload size"} defaultValue={"20 MB"} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Default department"} options={R(v," deptOpts ")} defaultValue={"Admin & Central Projects"} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Switch label={"Allow photo/PDF attachments: On"} checked={R(v," yes ")} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Switch label={"Portal CAPTCHA: Off for corporate kiosk"} checked={R(v," no ")} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Switch label={"Ticket autoresponder: On"} checked={R(v," yes ")} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n\n          "}
                      <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","paddingTop":"var(--sp-1)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"clipboard-check"} disabled={R(v," isOffline ")}>
                            {"Stage settings"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Namespace: core · 5 keys"}
                        </span>
                        {"\n          "}
                      </div>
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
                          {"Sync snapshots (#SYNC-041 active · 1-tap rollback ready)"}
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
                        {"Snapshot #SYNC-041 saved at 09:15 IST (3,047 tickets); 1-tap rollback restores lists, forms, SLAs and settings."}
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
const head = "var(--text-heading)", warn = "var(--text-accent)", mute = "var(--text-muted)", good = "var(--text-success)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const FF = (sort, label, variable, ostType, preset, presetInk, delta, deltaInk) => ({ sort, label, variable, ostType, preset, presetInk, delta, deltaInk });
const RL = (k, v) => ({ k, v });
const isFailed = st === "failed", isOffline = st === "offline";
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed, isOffline,
  saveDisabled: isOffline || isFailed,
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  diffTiles: [
    {
      label: "Missing stores", n: "7 OCCs",
      sub1: "Northfield, Fairview, Bayview North, North Hub 4,",
      sub2: "Eastbrook, Greenfield, Central East -> Location bldg",
      ink: warn, tipAbout: "7 missing OCCs", tipTitle: "Push to Location list (bldg)",
      tipText: "Adds all 7 live OCCs to ost_list_items with store code search in Typeahead and Tvastar store ID link.", ...cell(0)
    },
    {
      label: "Messy list items", n: "6",
      sub1: "Retiring typo \"Offfice\", split \"LAB2\" and \"Others\" bucket",
      sub2: "Status set inactive without deleting 3,047 ticket links",
      ink: warn, tipAbout: "Messy list items", tipTitle: "Zero-delete retirement",
      tipText: "Marks legacy Offfice, LAB2 and catch-all Others items inactive so historical entry joins stay intact.", ...cell(1)
    },
    {
      label: "Form & SLA delta", n: "+6 fields, +5 SLAs",
      sub1: "Adding trade, component, fault, zone_3d, boq_item_code,",
      sub2: "tvastar_issue_id + CPO E1..E5 24x7 plans",
      ink: head, tipAbout: "Form and SLA delta", tipTitle: "Structured fields & 24x7 SLAs",
      tipText: "Binds cascading taxonomy lists, hidden Tvastar spine keys and raw 24x7 CPO E1 to E5 containment plans.", ...cell(2)
    },
    {
      label: "Last sync snapshot", n: "#SYNC-041",
      sub1: "1-tap rollback ready · 3,047 live tickets audited",
      sub2: "Dual HMAC verified · 0 /scp/admin.php logins",
      ink: good, tipAbout: "Sync snapshot", tipTitle: "Snapshot before every mutate",
      tipText: "Every bridge call records before and after JSON snapshots in Tvastar audit history for instant rollback.", ...cell(3)
    }
  ],
  formFields: [
    FF("10", "Operating city", "City", "list-City", "Public & Agent required", head, "Link 5 cities", good),
    FF("20", "Facility kind", "Facility", "list-Facility Type", "Public & Agent required", head, "Retire Offfice/LAB2", warn),
    FF("30", "Store or facility", "bldg", "list-Location (typeahead)", "Public & Agent required", head, "+7 ServiceHub stores", warn),
    FF("40", "Facility trade", "trade", "list-Trade", "Public & Agent required", head, "+Stage field", warn),
    FF("50", "Component", "component", "list-Component", "Public & Agent required", head, "+Stage field", warn),
    FF("60", "Fault", "fault", "list-Fault", "Public & Agent required", head, "+Stage field", warn),
    FF("70", "Store 3D zone", "zone_3d", "list-Store 3D Zone", "Public optional", mute, "+Stage field", warn),
    FF("80", "Matched BOQ line", "boq_item_code", "text", "Agent & API only", mute, "+Stage hidden", warn),
    FF("90", "Tvastar issue ID", "tvastar_issue_id", "text", "Agent & API only", mute, "+Stage hidden", warn),
    FF("100", "Site photos & PDF", "image", "files", "Public optional", mute, "20 MB verified", good),
    FF("110", "Legacy request bucket", "rqsttyp", "choices", "Retired", mute, "Retire \"Others\"", warn)
  ],
  fieldTypeOpts: ["text", "files", "list-City", "list-Facility Type", "list-Location (typeahead)", "list-Trade", "list-Component", "list-Fault", "list-Store 3D Zone"],
  presetOpts: ["Public & Agent required", "Public optional", "Agent & API only", "Retired"],
  slaPlans: [
    { plan: "CPO E1", hours: "8 h", topic: "Facility Issue: Lab Downtime & Critical ServiceHub (24x7)", state: "+Stage" },
    { plan: "CPO E2", hours: "24 h", topic: "Facility Issue: ServiceHub Impairment & Safety (24x7)", state: "+Stage" },
    { plan: "CPO E3", hours: "72 h", topic: "Facility Issue: Customer Impression (24x7)", state: "+Stage" },
    { plan: "CPO E4", hours: "168 h", topic: "SOS Store Walk: Minor Defect · 7 d (24x7)", state: "+Stage" },
    { plan: "CPO E5", hours: "336 h", topic: "SOS Store Walk: Preventive & Cosmetic · 14 d (24x7)", state: "+Stage" }
  ],
  mailFilters: [
    { icon: "ban", name: "Quarantine bounce & OTP mail", order: "Order 1 · Email", rule: "Auto-quarantine mailer-daemon, bounce and automated OTP alerts before Admin & Central Projects." },
    { icon: "filter", name: "Fast-lane Lab + IT downtime", order: "Order 2 · Any", rule: "Route Facility = Lab and Trade = IT directly to IT & Biomedical team on plan CPO E1 (8 h)." }
  ],
  deptOpts: ["Admin & Central Projects", "IT & Biomedical", "Support", "VOC"],
  rules: [
    RL("Zero /scp/admin.php", "Tvastar is sole master for osTicket lists, stores, forms, fields, SLAs, topics, filters and ost_config settings."),
    RL("Zero-delete history", "Lists, items, fields and SLAs disable in place, never deleting any of the 3,047+ past tickets."),
    RL("Auto-sync on go-live", "Confirming a new store go-live or saving Lists 61 and 63 automatically queues a signed store and list push."),
    RL("Dual auth & rollback", "Bridge calls check API key + HMAC signature and save pre-mutate snapshots for 1-tap rollback.")
  ]
};
}
}

export default CpoOsTicketStudioDesk
