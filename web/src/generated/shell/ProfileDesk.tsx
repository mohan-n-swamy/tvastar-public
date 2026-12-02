// GENERATED from "specs/004-tvastra-shared/design/canvas/ProfileDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ProfileDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, NavRail, Switch, TopBar
import InfoTip from '../shared/InfoTip'
import './ProfileDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":984}

class ProfileDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"984px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Profile and out of office"} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"AssistantDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"MainDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"My Tasks"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Absence change not saved. What you entered stays below."}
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
                    <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Saved 10:40 IST · 2 drafts queued. Saving absence requires a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","color":"var(--text-heading)"}}>
                    {"Profile not loaded yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"user"} title={"No profile data on this device"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"Load your profile to manage out-of-office dates, checklists or sign-out."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"refresh-cw"}>
                          {"Load profile"}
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
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.45fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                        <span style={{"fontWeight":"700"}}>
                          {T(v," statusLead ")}
                        </span>
                        {" "}
                        {T(v," statusRest ")}
                      </p>
                      {"\n\n          "}
                      <section aria-label={"Out of office"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Out of office"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Out of office"} title={"Manual dates, auto return"} text={"No calendar link. Pending tasks route to your reporting manager with task-only access and return automatically after your return date, keeping deadlines and attribution."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Switch label={"Out of office"} checked={R(v," isOut ")} onChange={R(v," toggleOut ")} disabled={R(v," isOffline ")} />
                        </span>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Away from"} icon={"calendar"} defaultValue={"Tue 24 Nov 2026"} disabled={R(v," isOffline ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Return date (optional)"} icon={"calendar"} defaultValue={"Thu 26 Nov 2026"} disabled={R(v," isOffline ")} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} disabled={R(v," isOffline ")}>
                              {"Save absence"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      {R(v," isOut ") ? (<>
                        {"\n            "}
                        <section aria-label={"Routed tasks"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span>
                              {"Routed to reporting manager (2)"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={"Routed tasks"} title={"Amount limits stay put"} text={"Approvals set by an amount limit never move while you are out; they wait for the named approver. Independent required decisions stay separate."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                            </span>
                            {"\n              "}
                          </h2>
                          {"\n              "}
                          <div role={"table"} aria-label={"Routed tasks table"} style={{"display":"flex","flexDirection":"column"}}>
                            {"\n                "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 150px 96px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"\n                  "}
                              <span role={"cell"}>
                                {"Task"}
                              </span>
                              <span role={"cell"}>
                                {"Routed / Due"}
                              </span>
                              <span role={"cell"} style={{"textAlign":"right"}}>
                                {"State"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            {Arr(R(v," routed ")).map((__it, __i) => { const v15 = { ...v, "r": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                  "}
                                <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                                <a href={"MainDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 150px 96px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                                  {"\n                    "}
                                  <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                    {"\n                      "}
                                    <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                      {T(v15," r.act ")}
                                    </span>
                                    {"\n                      "}
                                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                      {T(v15," r.store ")}
                                      {" · "}
                                      {T(v15," r.did ")}
                                    </span>
                                    {"\n                    "}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                                    {T(v15," r.when ")}
                                    {" · "}
                                    {T(v15," r.due ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                    {T(v15," r.status ")}
                                  </span>
                                  {"\n                  "}
                                </a>
                                </span></span>
                                {"\n                "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </section>
                        {"\n          "}
                      </>) : null}
                      {"\n\n          "}
                      <section aria-label={"Account and access"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Account and access"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Account and access"} title={"Read only"} text={"Role, city and store access come from the user list and cannot be edited here. Ask Tool admin for changes."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Account details"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"160px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Role and city"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"PM, Bengaluru"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"160px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Current access"}
                            </span>
                            <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                              {Tc(v,"7 stores: Southgate 2, Midtown 3, Oakridge 5, Westside 4, Parkside 2, Northwood 1, Greenwood 6")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"160px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {"Store checklist"}
                            </span>
                            <span style={{"fontWeight":"600"}}>
                              {"14 of 22 done (auto-ticks per role)"}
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
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n          "}
                      <section aria-label={"Reporting manager"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            <span>
                              {"Reporting manager"}
                            </span>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={"Reporting manager"} title={"Automatic routing"} text={"Tasks route here automatically when you are out; no deputy picker. If away or unset, late tasks wait there. Ask Tool admin if missing or wrong."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                            </span>
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"VP of Projects"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Sign out"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Sign out"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Sign out"} title={"Clears local data"} text={"Sign out clears local account data and the displayed Ask Tvastar chat. Unsynced drafts on this device must be discarded or synced first."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Unsynced drafts"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-accent)"}}>
                            <span role="cell">{"2 unsynced drafts on this device"}</span>
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span role="cell">{Tc(v,"Midtown 3 · daily update note")}</span>
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span role="cell">{Tc(v,"Oakridge 5 · quality photo")}</span>
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <a href={"MainDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Return to unsynced work"}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                          </span>
                        </a>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Checkbox label={"Discard 2 unsynced drafts"} checked={R(v," discardOk ")} onChange={R(v," toggleDiscard ")} />
                        </span>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} icon={"log-out"} disabled={R(v," signOutDisabled ")}>
                              {"Sign out"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <details id={"pm-measures"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"\n              "}
                          <span>
                            {"PM measures reference (6 points)"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                          {"\n            "}
                        </summary>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0"}}>
                          {"\n              "}
                          {Arr(R(v," pmBullets ")).map((__it, __i) => { const v14 = { ...v, "b": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," b.lead ")}
                                </span>
                                {" "}
                                {T(v14," b.rest ")}
                              </span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </details>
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
const state = this.props.state ?? "main";
const isOut = this.state.isOut !== undefined ? this.state.isOut : true;
const discardOk = this.state.discardOk ?? false;
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  isOut, discardOk, signOutDisabled: !discardOk,
  statusLead: isOut ? "Out until Thu 26 Nov." : "Available.",
  statusRest: isOut ? "2 tasks are with VP of Projects." : "Set absence dates below before stepping away.",
  toggleOut: () => this.setState({ isOut: !isOut }),
  toggleDiscard: () => this.setState({ discardOk: !discardOk }),
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  routed: [
    { act: "Confirm daily updates", store: "Midtown 3", did: "Picked up by VP of Projects", when: "09:45", due: "Today 12:00", status: "Picked up" },
    { act: "Sign quality stage 2", store: "Oakridge 5", did: "Routed to VP of Projects", when: "09:10", due: "Today 18:00", status: "Waiting" }
  ],
  pmBullets: [
    { lead: "My Tasks notice:", rest: "Shown inline before collection; reference stays here with no ack task." },
    { lead: "Measured events:", rest: "PM-held gates, handovers, snags, bills and handover documents." },
    { lead: "Delay attribution:", rest: "Every delay sits with who held the gate when its limit passed." },
    { lead: "Kept apart:", rest: "Approved delays never count against the PM; risk-accepted stores stay noted." },
    { lead: "Before collection:", rest: "No scores collect until written HR and Legal review is on file." },
    { lead: "Scorecards and pay:", rest: "Read by Project Head, VP of Projects, CEO and CFO; points never decide pay." }
  ],
  rules: [
    RL("Early return", "Switch off Out of office and save to mark yourself available early and remove temporary manager access."),
    RL("Calendar days and offline", "All dates and limits use calendar days in IST. Saving absence or availability requires a connection.")
  ]
};
}
}

export default ProfileDesk
