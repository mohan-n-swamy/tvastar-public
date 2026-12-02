// GENERATED from "specs/004-tvastra-shared/design/canvas/Users.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Users"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, Switch, Tabs, TopBar
import InfoTip from '../shared/InfoTip'
import './Users.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1513}

class Users extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1513px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"users"} header={"Tvastar"} footer={"Tool admin"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Users and access"} subtitle={"Tool admin · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"Assignments.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"users"} size={R(v," sixteen ")} />
                      </span>
                      {"Assignments"}
                    </a>
                    {"\n          "}
                    <a href={"MainDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"My Tasks"}
                    </a>
                    {"\n          "}
                    <a href={"AssistantDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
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
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Account change was not saved. Your inputs are kept."}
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
                    <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Read-only without a connection; changes wait for signal."}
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
                      {"No accounts match."}
                    </span>
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"users"} title={"No accounts match"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Accounts, roles, cities and reporting managers live here."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"user-plus"}>
                          {"Add user"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isMain ") ? (<>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"4 accounts need review, 2 transfers wait for grants"}
                    </span>
                    {", 2 requests due today."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) "," c.pad ","; border-left: "," c.rule ","; display: flex; flex-direction: column; gap: var(--sp-2)"]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," c.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," c.ink ",""]))}>
                              {T(v11," c.n ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," c.sub ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"transfers"} aria-label={"Pending transfer"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Westside 4 transfer: missing Role (PM), City (Bengaluru)")}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Authorized on Store assignments Tue 24 Nov, 09:10 IST · Due today (My Tasks & Slack)"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"key"} disabled={R(v," isOffline ")}>
                        {"Supply grants"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"requests"} aria-label={"Open requests"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Open requests (5)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Requests table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.5fr) 150px 100px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Request"}
                        </span>
                        <span role={"cell"}>
                          {"Asked by & reason"}
                        </span>
                        <span role={"cell"}>
                          {"Asked"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Due"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," requests ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#forms"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.5fr) 150px 100px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," r.act ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," r.by ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                              {T(v12," r.when ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," r.dueInk ",""]))}>
                              {T(v12," r.due ")}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"review"} aria-label={"Accounts to review"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Accounts to review (4)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Tabs tabs={R(v," listTabs ")} active={"review"} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Review accounts table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1fr) 140px minmax(0, 1.5fr) 100px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Account"}
                        </span>
                        <span role={"cell"}>
                          {"Role & city"}
                        </span>
                        <span role={"cell"}>
                          {"Sign-in"}
                        </span>
                        <span role={"cell"}>
                          {"Why listed"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Last used"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," review ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#history-fold"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1fr) 140px minmax(0, 1.5fr) 100px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," a.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," a.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","overflowWrap":"anywhere"}}>
                              {T(v12," a.email ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," a.role ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," a.signin ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              <span style={S(Rs(v12,["font-weight: 700; color: "," a.ink ",""]))}>
                                {T(v12," a.why1 ")}
                              </span>
                              {" · "}
                              {T(v12," a.why2 ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","textAlign":"right","color":"var(--text-heading)"}}>
                              {T(v12," a.last ")}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div id={"forms"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          <span>
                            {"Add or change user & outside people"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Add or change user"} title={"Staff vs outside people"} text={"Tool admin saves staff role, cities and reporting manager in one tap (assigns no work). Procurement keeps vendor company rows; assigned PM adds or removes outside people (30 d OTP)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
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
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-4) 0","alignItems":"start"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Tabs tabs={R(v," formTabs ")} active={"add"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Staff sign-in email"} placeholder={"[company email]"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Account type"} options={R(v," typeOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Role"} options={R(v," roleOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Cities"} value={"Bengaluru, Hyderabad"} icon={"map-pin"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Reporting manager"} options={R(v," managerOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} icon={"user-plus"} disabled={R(v," isOffline ")}>
                              {"Save staff user"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Outside-party people (assigned PM)"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Outside company"} options={R(v," partyOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Person email (OTP)"} value={"[a vendor's email]"} icon={"mail"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Switch label={"Sign-in access: On (30-day session)"} checked={R(v," yes ")} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          <span>
                            {"Monday pack readers group (6 · 1 request)"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Pack readers group"} title={"Company staff only"} text={"Starts with CEO, CFO, VP of Projects, Retail Head and Project Head. Tool admin updates on request within 1 calendar day; company staff with Tvastar login only, never outsiders."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","padding":"var(--sp-4) 0"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-4)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"\n              "}
                          {Arr(R(v," packReaders ")).map((__it, __i) => { const v14 = { ...v, "pr": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v14," pr.role ")}
                              </span>
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Join request:"}
                            </span>
                            {" Operations Lead, Bengaluru (due Wed 25 Nov, 1 d)."}
                          </span>
                          {"\n              "}
                          <div style={{"display":"flex","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"user-plus"} disabled={R(v," isOffline ")}>
                                {"Add reader"}
                              </__DS.Button>
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"log-out"} disabled={R(v," isOffline ")}>
                                {"Remove reader"}
                              </__DS.Button>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","maxWidth":"600px"}}>
                          {"\n              "}
                          <div style={{"flexGrow":"1"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Select label={"Add company staff reader"} options={R(v," packReaderAddOpts ")} />
                            </span>
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"user-plus"} disabled={R(v," isOffline ")}>
                              {"Add to group"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Recover account, switch off & last act"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-4) 0","alignItems":"start"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Recover account"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Account"} value={"[a vendor's email]"} readOnly={R(v," yes ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Last sign-in method"} value={"One-time code to registered email"} readOnly={R(v," yes ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"New sign-in email"} placeholder={"[vendor user's new email]"} />
                          </span>
                          {"\n              "}
                          <div style={{"display":"flex","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"clock"} disabled={R(v," isOffline ")}>
                                {"Record lockout recovery"}
                              </__DS.Button>
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"} disabled={R(v," isOffline ")}>
                                {"Recover account"}
                              </__DS.Button>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Switch off: [vendor email]"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            {"Touches "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"3 open tasks, 2 assignments, 1 live session"}
                            </span>
                            {". Save ends sessions and sends tasks to Project Head."}
                          </span>
                          {"\n              "}
                          <div>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"ban"} disabled={R(v," isOffline ")}>
                                {"Switch off user"}
                              </__DS.Button>
                            </span>
                          </div>
                          {"\n              "}
                          <span style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Last act (10:31 IST):"}
                            </span>
                            {" [agency user email] switched off · 2 sessions ended · Project Head holds 2 tasks ("}
                            <a href={"Assignments.dc.html"}>
                              {"Store assignments"}
                            </a>
                            {")."}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details id={"history-fold"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Account history: [PM email] (4 grants)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"PM, Bengaluru & Hyderabad · Reports to VP of Projects · Company Google · Role changed Mon 16 Nov · Last sign-in Sun 22 Nov."}
                        </span>
                        {"\n            "}
                        {Arr(R(v," grants ")).map((__it, __i) => { const v13 = { ...v, "g": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-4)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," g.when ")}
                                </span>
                                {" · "}
                                {T(v13," g.what ")}
                                {" (by "}
                                {T(v13," g.by ")}
                                {", used "}
                                {T(v13," g.used ")}
                                {")"}
                              </span>
                              {"\n                "}
                              <span style={{"display":"flex","gap":"var(--sp-4)","flexShrink":"0"}}>
                                <a href={"#audit"}>
                                  {"Audit"}
                                </a>
                                <a href={"#return"}>
                                  {"Return"}
                                </a>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","paddingTop":"var(--sp-2)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"trash-2"} disabled={R(v," isOffline ")}>
                              {Tc(v,"Remove Oakridge 5 access")}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"log-out"} disabled={R(v," isOffline ")}>
                              {"Revoke sessions"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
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
const bad = "var(--text-danger)", warn = "var(--text-accent)", head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const sel = (first, rest) => [first].concat(rest).map((o) => ({ value: o, label: o }));
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isMain: st !== "empty", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  counts: [
    { n: "4", label: "Need review", sub: "2 unused · 1 leftover", ink: warn, href: "#review", tipAbout: "Accounts to review", tipTitle: "No automatic removal", tipText: "Lists accounts unused 30+ days, leftover role/city access, or outside people on closed sites. Tool admin removes staff; assigned PM removes outside people.", ...cell(0) },
    { n: "2", label: "Pending transfers", sub: "Due today, Slack/task", ink: warn, href: "#transfers", tipAbout: "Pending transfers", tipTitle: "Same-day task, auto-completes", tipText: "A Store assignments transfer lacking role or city grants opens a same-calendar-day My Tasks and Slack task. Supplying grants completes the transfer automatically.", ...cell(1) },
    { n: "5", label: "Open requests", sub: "2 due today", ink: head, href: "#requests", tipAbout: "Open requests", tipTitle: "Request limits", tipText: "Reporting managers raise add, remove or role changes (1 d, or same day if work is blocked). Pack readers requests due in 1 d. Requester told once.", ...cell(2) },
    { n: "1", label: "Locked out", sub: "Asked 09:55 IST", ink: bad, href: "#forms", tipAbout: "Locked out", tipTitle: "Same-day recovery", tipText: "Sign-in errors show Tool admin contact. Recording recovery here starts the same-day clock, verifies new external email by OTP and revokes old sessions.", ...cell(3) }
  ],
  requests: [
    { icon: "lock", act: "Recover locked account", by: "Locked-out user contacted Tool admin", when: "Tue 24 Nov, 09:55", due: "Today", dueInk: bad },
    { icon: "log-out", act: "Remove user (departure)", by: "VP of Projects · Midtown 3 PM leaving (work blocked)", when: "Tue 24 Nov, 08:30", due: "Today", dueInk: bad },
    { icon: "user-plus", act: "Add staff user", by: "Project Head · PM, Bengaluru", when: "Mon 23 Nov, 17:05", due: "Wed 25 Nov", dueInk: head },
    { icon: "user", act: "Change user role", by: "Retail Head · City Head, Bengaluru", when: "Mon 23 Nov, 16:40", due: "Wed 25 Nov", dueInk: head },
    { icon: "users", act: "Join pack readers group", by: "Reporting manager · Operations Lead, Bengaluru", when: "Tue 24 Nov, 09:20", due: "Wed 25 Nov", dueInk: head }
  ],
  listTabs: [ { id: "all", label: "All", count: 24 }, { id: "review", label: "Need review", count: 4 }, { id: "outside", label: "Outside table", count: 1 } ],
  review: [
    { icon: "alarm-clock", ink: bad, email: "[vendor email]", role: "Vendor, Bengaluru", signin: "OTP · reports PM", why1: "Unused 34 d", why2: "4 d over 30 d; trades missing rates", last: "Wed 21 Oct" },
    { icon: "alarm-clock", ink: bad, email: "[agency user email]", role: "Design agency, Bengaluru", signin: "OTP · reports PM", why1: "Unused 31 d", why2: "1 d over 30 d", last: "Sat 24 Oct" },
    { icon: "store", ink: muted, email: "[site supervisor email]", role: "Vendor site, Bengaluru", signin: "OTP · reports PM", why1: "Closed site", why2: "Still on Greenwood 6", last: "Fri 20 Nov" },
    { icon: "triangle-alert", ink: warn, email: "[PM email]", role: "PM, Blr & Hyd", signin: "Company Google", why1: "Outside access table", why2: "Leftover Oakridge 5 after 16 Nov change", last: "Sun 22 Nov" }
  ],
  formTabs: [ { id: "add", label: "Add user" }, { id: "change", label: "Change user" } ],
  typeOptions: sel("Choose account type", ["Staff, company Google", "Design agency, OTP", "Vendor, OTP", "Vendor site, OTP"]),
  roleOptions: sel("Choose role", ["CEO", "CFO", "VP of Projects", "VP of Retail", "Retail Head", "Project Head", "PM", "City Head", "Retail Coordinator", "Store manager", "Procurement", "Central FM", "City FM", "Finance", "Design agency", "Vendor", "Vendor site", "Tool admin"]),
  partyOptions: sel("Choose outside company", ["[the design agency]", "[a vendor]"]),
  managerOptions: sel("Choose reporting manager", ["VP of Projects", "Project Head", "PM"]),
  packReaders: [ { role: "CEO" }, { role: "CFO" }, { role: "VP of Projects" }, { role: "Retail Head" }, { role: "Project Head" }, { role: "VP of Retail" } ],
  packReaderAddOpts: sel("Choose staff with Tvastar login", ["City Head (Bengaluru)", "Central FM", "Procurement Lead"]),
  grants: [
    { when: "Tue 10 Nov, 15:20", what: "Store Oakridge 5 package (leftover)", by: "Project Head", used: "Sun 22 Nov" },
    { when: "Mon 16 Nov, 11:05", what: "Role PM", by: "Tool admin", used: "Today 10:12" },
    { when: "Mon 16 Nov, 11:05", what: "City Bengaluru", by: "Tool admin", used: "Today 10:12" },
    { when: "Tue 17 Nov, 09:30", what: "Store Westside 4 package", by: "Project Head", used: "Today 10:12" }
  ],
  rules: [
    R("Role split", "Tool admin edits staff accounts; Project Head reads only (no business approvals from admin). No self sign-up or bulk user import."),
    R("Sign-in methods", "Staff use company Google. Outside parties sign in with emailed one-time codes (never mobile number). Sensitive changes need a fresh sign-in."),
    R("Switch off and audit", "Switch off revokes live sessions, preserves attribution and opens a Project Head reassignment task. Identity recovery keeps confirmation evidence without credentials."),
    R("Calendar days", "All deadlines count calendar days in IST. Away owner routes tasks to reporting manager."),
    R("Multi-store Store manager", "City Head assigns one Store manager account to several stores on Store assignments; access stays per assigned store, never from company membership.")
  ]
};
}
}

export default Users
