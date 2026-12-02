// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoGovernanceDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoGovernanceDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './CpoGovernanceDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2115}

class CpoGovernanceDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2115px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Tool admin"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Ticketing governance and queues"} breadcrumbs={"Settings / Upkeep / Ticketing governance"} subtitle={"Tool admin · Mon 30 Nov 2026, 10:40 IST"} />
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
                    <a href={"CpoGovernanceDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textDecoration":"none","borderBottom":"1.5px solid var(--accent)","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                      </span>
                      {"Governance & queues"}
                    </a>
                    {"\n          "}
                    <a href={"CpoOsTicketStudioDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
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
                      <__DS.Alert tone={"danger"} title={"Could not save governance action"}>
                        {"Row lock or network check failed; nothing changed. Your selections and rationale are kept."}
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
                      {" Confirming site kinds and draining honesty queues need a connection. Last snapshot from 10:40 IST shown below."}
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
                      {"All governance queues are clear."}
                    </span>
                    {" Every operating store has a confirmed site kind and zero inbound tickets are stuck."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"shield-check"} title={"Zero pending conflicts or quarantined tickets"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"New taxonomy proposals, unbound inbound sites and 3-failure classifier holds appear here automatically."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"refresh-cw"}>
                          {"Refresh queues"}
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
                      {"30 conflict sites await site-kind sign-off, 4 taxonomy proposals wait"}
                    </span>
                    {", and 7 honesty-queue tickets need binding or reset."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Governance headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                  <section id={"conflicts"} aria-label={"Historical conflict and Hub site-kind confirm"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Historical conflict & Hub site-kind confirm (30 sites)"}
                      </h2>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-accent)"}}>
                        {"3 selected · 27 remaining · same-day target"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Site-kind conflict table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"32px minmax(0, 1.15fr) 156px 136px minmax(0, 1.25fr)","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Pick"}
                        </span>
                        <span role={"cell"}>
                          {"Store & osTicket label"}
                        </span>
                        <span role={"cell"}>
                          {"Observed drift"}
                        </span>
                        <span role={"cell"}>
                          {"Site kind *"}
                        </span>
                        <span role={"cell"}>
                          {"Required rationale *"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," conflictRows ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"32px minmax(0, 1.15fr) 156px 136px minmax(0, 1.25fr)","gap":"var(--sp-3)","alignItems":"center","minHeight":"54px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Checkbox checked={R(v12," c.checked ")} disabled={R(v12," isOffline ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," c.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v12," c.meta ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-accent)"}}>
                              {T(v12," c.drift ")}
                            </span>
                            {"\n              "}
                            <div role={"cell"}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Select options={R(v12," siteKindOpts ")} defaultValue={R(v12," c.pick ")} disabled={R(v12," isOffline ")} />
                              </span>
                            </div>
                            {"\n              "}
                            <div role={"cell"}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input defaultValue={R(v12," c.reason ")} placeholder={"Reason required before confirm"} disabled={R(v12," isOffline ")} />
                              </span>
                            </div>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap","paddingTop":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," saveDisabled ")}>
                            {"Confirm 3 selected site kinds"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Site-kind confirmation"} title={"Canonical site kind lock"} text={"Locks ServiceHub, Lab, Office or Hub on the Tvastar store record with an audit reason and queues osTicket facility list normalization."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Past tickets keep historical labels; future intake uses confirmed kind."}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"proposals"} aria-label={"Taxonomy proposals queue"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Taxonomy proposals queue (4 open · row-locked)"}
                      </h2>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Central FM or Tool admin · 2 calendar days"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Taxonomy proposals table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.1fr) 128px 94px minmax(0, 1.15fr) 232px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Proposed item & trade"}
                        </span>
                        <span role={"cell"}>
                          {"Raised by"}
                        </span>
                        <span role={"cell"}>
                          {"Rule refs"}
                        </span>
                        <span role={"cell"}>
                          {"Merge target or reason *"}
                        </span>
                        <span role={"cell"}>
                          {"Decision"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," proposals ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.1fr) 128px 94px minmax(0, 1.15fr) 232px","gap":"var(--sp-3)","alignItems":"center","minHeight":"58px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," p.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v12," p.tradeZone ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {T(v12," p.by ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 700; color: "," p.refInk ",""]))}>
                              {T(v12," p.refs ")}
                            </span>
                            {"\n              "}
                            <div role={"cell"}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input defaultValue={R(v12," p.note ")} disabled={R(v12," isOffline ")} />
                              </span>
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","flexWrap":"wrap"}}>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} icon={"check"} disabled={R(v12," isOffline ")}>
                                  {"Approve"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} disabled={R(v12," isOffline ")}>
                                  {"Merge into existing"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} icon={"ban"} disabled={R(v12," isOffline ")}>
                                  {"Reject"}
                                </__DS.Button>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"honesty"} aria-label={"Honesty queues drain"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Underivable site binder (5 tickets)"}
                        </h2>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-accent)"}}>
                          {"Bind to store"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," underivableRows ")).map((__it, __i) => { const v12 = { ...v, "u": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," u.ref ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," u.age ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," u.summary ")}
                            </span>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) auto","gap":"var(--sp-3)","alignItems":"end"}}>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Select options={R(v12," canonicalStoreOpts ")} defaultValue={R(v12," u.pick ")} disabled={R(v12," isOffline ")} />
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} icon={"store"} disabled={R(v12," isOffline ")}>
                                  {"Bind store"}
                                </__DS.Button>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Quarantined classifier reset (2 tickets)"}
                        </h2>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-danger)"}}>
                          {"Halted at 3 failures"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," quarantinedRows ")).map((__it, __i) => { const v12 = { ...v, "q": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"triangle-alert"} size={R(v12," sixteen ")} />
                                </span>
                                {T(v12," q.ref ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," q.fails ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," q.reason ")}
                            </span>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," q.store ")}
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} icon={"refresh-cw"} disabled={R(v12," isOffline ")}>
                                  {"Reset classifier"}
                                </__DS.Button>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"role-policy"} aria-label={"Role policy access summary"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Role policy summary (role_policy · 8 roles)"}
                      </h2>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Commercial redaction enforced in DB & API"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      {Arr(R(v," rolePolicies ")).map((__it, __i) => { const v12 = { ...v, "rp": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," rp.role ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," rp.scope ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.08em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," rp.money ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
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
const head = "var(--text-heading)", warn = "var(--text-accent)", mute = "var(--text-muted)", bad = "var(--text-danger)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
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
  figures: [
    { label: "Conflict & Hub sites", n: "30", sub: "3 selected · due same day", ink: warn, hasTip: true, tipAbout: "Historical conflict sites", tipTitle: "30 contradicted osTicket sites", tipText: "Sites with conflicting past osTicket Facility Type labels. Confirming sets canonical store kind.", ...cell(0) },
    { label: "Taxonomy proposals", n: "4", sub: "Row-locked · 2 d limit", ink: head, hasTip: true, tipAbout: "Taxonomy proposals", tipTitle: "Approve, merge or reject", tipText: "Row locks prevent dual edits. Active List 61 policy rule counts show and block orphan retirement.", ...cell(1) },
    { label: "Underivable sites", n: "5", sub: "Bind store · 2 d limit", ink: warn, hasTip: true, tipAbout: "Underivable site queue", tipTitle: "Honest inbound site hold", tipText: "Inbound tickets with free-text building strings never guess a store; bind to a canonical store.", ...cell(2) },
    { label: "Quarantined classifier", n: "2", sub: "Stopped at 3 failures", ink: bad, hasTip: true, tipAbout: "Quarantined classifier", tipTitle: "3-strike honest quarantine", tipText: "After 3 consecutive classifier failures the ticket pauses here for explicit reset, never looping.", ...cell(3) }
  ],
  siteKindOpts: ["ServiceHub", "Lab", "Office", "Hub"],
  conflictRows: [
    { checked: true, store: "Ridgeview [ServiceHub HYD 8704]", meta: "Hyderabad · 48 past tickets", drift: "ServiceHub / LAB / Offfice / Hub", pick: "ServiceHub", reason: "Live collection centre per Hyderabad lease" },
    { checked: true, store: "Eastwood Central [CENTRAL LAB]", meta: "Bengaluru · 91 past tickets", drift: "LAB2 / LAB / Offfice", pick: "Lab", reason: "Main Bengaluru processing lab; retire LAB2 split" },
    { checked: true, store: "North Transit [GGN]", meta: "Gurgaon · 19 past tickets", drift: "Hub / ServiceHub / Offfice", pick: "Hub", reason: "Cold-chain rider hub; no walk-in patients" },
    { checked: false, store: "Bayview West [MUM]", meta: "Mumbai · 14 past tickets", drift: "ServiceHub / Offfice", pick: "ServiceHub", reason: "" }
  ],
  proposals: [
    { name: "RO booster pump", tradeZone: "Plumbing · Washroom & Water Utility", by: "City FM · Blr", refs: "0 active rules", refInk: mute, note: "Mint under Plumbing water supply" },
    { name: "Split AC water drip", tradeZone: "HVAC · Collection Room", by: "Store mgr · Hyd", refs: "14 active rules", refInk: warn, note: "Merge into Split AC + Leaking" },
    { name: "Tube light blinking", tradeZone: "Electrical · Reception", by: "Floor · Noida", refs: "9 active rules", refInk: warn, note: "Merge into LED tube + Flickering" },
    { name: "Misc general repair", tradeZone: "Civil · Whole Store", by: "Inbound · Hyd", refs: "0 active rules", refInk: mute, note: "Reject: catch-all bucket banned" }
  ],
  canonicalStoreOpts: [
    "Ridgeview ServiceHub, Hyderabad",
    "Westfield ServiceHub, Hyderabad",
    "Central East ServiceHub, Noida",
    "Northfield ServiceHub, Bengaluru"
  ],
  underivableRows: [
    { ref: "OS-2984 · \"West Annex\"", age: "1 d open", summary: "Inbound email: washroom jet spray leaking near collection room", pick: "Westfield ServiceHub, Hyderabad" },
    { ref: "OS-2991 · \"Noida new centre\"", age: "6 h open", summary: "Portal ticket: main fascia signage timer off after 19:00", pick: "Central East ServiceHub, Noida" },
    { ref: "OS-3002 · \"Hyd main\"", age: "3 h open", summary: "Inbound email: reception UPS beeping on battery", pick: "Ridgeview ServiceHub, Hyderabad" }
  ],
  quarantinedRows: [
    { ref: "OS-3011 · Urgent power & LAN", fails: "3 of 3 failures", reason: "Classifier timeout on multi-attachment PDF thread; ready to replay.", store: "Eastwood Lab, Bengaluru" },
    { ref: "OS-3019 · Photo-only seepage", fails: "3 of 3 failures", reason: "Empty body with 4 ceiling images; bind component or reset.", store: "Ridgeview ServiceHub, Hyderabad" }
  ],
  rolePolicies: [
    { role: "Store Manager", scope: "Raise 3D/SOS issues, escalate promise, confirm or reopen own store", money: "Commercial hidden" },
    { role: "Floor Reporter", scope: "Raise kiosk or QR issue and confirm own reported fix on store", money: "Commercial hidden" },
    { role: "City FM", scope: "City issues, promise visit, camera proofs, upkeep cost entry", money: "City upkeep spend" },
    { role: "Central FM", scope: "All-city cockpit, batch close, List 63 taxonomy, studio & queues", money: "All upkeep spend" },
    { role: "Procurement", scope: "List 62 repair & BOQ ceiling rate card, vendor rates, upkeep POs", money: "Rate cards & POs" },
    { role: "Finance", scope: "Upkeep TCO, BOQ variance audit, Finance tracker handoff", money: "Full ledger & GST" },
    { role: "VP of Projects", scope: "List 61 policy matrix keeper, overrides, SLA & health digests", money: "Full TCO & ceilings" },
    { role: "Retail Head read-only", scope: "SLA adherence, ServiceHub health matrix & store downtime scorecards", money: "Zero rupee figures" }
  ],
  rules: [
    RL("Zero-junk taxonomy", "Catch-all Other or Misc proposals are refused. Approved items map to BOQ, PO type and 3D zone."),
    RL("Active rule guard", "Proposals or merges touching components with active List 61 rules preserve rule links before retiring old labels."),
    RL("Honest queues", "Unmatched building strings wait in Underivable site; 3 classifier failures quarantine cleanly."),
    RL("Role redaction", "Tool admin, Store Manager, Floor Reporter and Retail Head never see repair rate cards or rupee figures.")
  ]
};
}
}

export default CpoGovernanceDesk
