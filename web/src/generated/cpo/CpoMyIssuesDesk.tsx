// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoMyIssuesDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoMyIssuesDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import StageLine from '../shared/StageLine'
import './CpoMyIssuesDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1468}

class CpoMyIssuesDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1468px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Store manager"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"My facility issues"} breadcrumbs={"My Tasks / My facility issues"} subtitle={"Store manager · Assigned ServiceHub, Lab, Office & Hub sites · Tue 30 Nov 2026, 10:40 IST"} />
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
                    <a href={"#raise"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"plus"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Raise facility issue"}
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Ask Tvastar"}
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Profile"}
                      </span>
                    </a>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Decision not saved"}>
                        {"Your confirmation or refusal note is kept on this device."}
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
                {R(v," showOffline ") ? (<>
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
                      {" Notes stay on this device. Confirming, escalating, or reopening needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No facility issues are open on your sites."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"No facility issues on your sites"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Issues raised across your assigned ServiceHub, Lab, Office, or Hub sites show live clocks here."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"plus"}>
                          {"Raise facility issue"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.75fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                        <span style={{"fontWeight":"700"}}>
                          {"1 fix awaits your check"}
                        </span>
                        {Tc(v," at Midtown 3. ")}
                        <span style={{"fontWeight":"700"}}>
                          {"1 promised visit is 19 h overdue."}
                        </span>
                      </p>
                      {"\n\n          "}
                      <div role={"group"} aria-label={"Queue filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"240px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Site"} options={R(v," siteOpts ")} defaultValue={"All assigned sites (5)"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"170px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Site kind"} options={R(v," kindOpts ")} defaultValue={"All kinds"} />
                          </span>
                        </div>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)","paddingBottom":"var(--sp-2)"}}>
                          {"Commercial figures hidden for floor roles"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <section aria-label={"Awaiting your fix confirmation"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Awaiting your fix confirmation (1)"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Fix confirmation"} title={"Two-step closure"} text={"Your confirmation verifies the fix works on the floor. Central FM performs final acceptance within 2 calendar days."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","borderLeft":"1.5px solid var(--text-heading)","padding":"var(--sp-3) 0 var(--sp-2) var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v," confirmTicket ")}
                              {" · AC leaking · Collection Room 1 (3D pin)"}
                            </span>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                              </span>
                              <span>
                                {Tc(v,"2 camera photos stamped · 14 m from Midtown 3")}
                              </span>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {Tc(v,"Midtown 3 (ServiceHub)")}
                            </span>
                            {" · Daikin 1.5T Split AC · Proof recorded Mon 29 Nov, 18:15 IST by CoolAir tech"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," offlineOn ")}>
                                {"Confirm fix works"}
                              </__DS.Button>
                            </span>
                            {"\n                "}
                            <div style={{"width":"240px","flexShrink":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input label={"Refusal reason (min 5 chars)"} placeholder={"Still dripping near chair"} />
                              </span>
                            </div>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} disabled={R(v," offlineOn ")}>
                                {"Refuse, still broken"}
                              </__DS.Button>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Missed promised visit"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Missed promised visit (1)"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Missed promise"} title={"One-tap escalation"} text={"Once a promised visit time passes without arrival, escalating alerts Central FM and the City FM reporting manager."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v," missedTicket ")}
                              {" · Internet down · Reception"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {"Promised "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Tue 29 Nov, 14:00 IST"}
                              </span>
                              {" · "}
                              <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                                {"19 h overdue"}
                              </span>
                              {" · Held by City FM"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"chevrons-up"} disabled={R(v," offlineOn ")}>
                              {"Escalate missed promise"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Open and closed store issues"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Open & closed store issues (4)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Open and closed issues table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 130px 130px 140px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"}>
                              {"Issue & 3D zone"}
                            </span>
                            <span role={"cell"}>
                              {"Site & kind"}
                            </span>
                            <span role={"cell"}>
                              {"Held by"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Clock / act"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," openRows ")).map((__it, __i) => { const v14 = { ...v, "r": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 130px 130px 140px","gap":"var(--sp-3)","alignItems":"start"}}>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," r.title ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v14," r.zone ")}
                                  </span>
                                  {"\n                    "}
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <StageLine size={"row"} at={"live"} theme={R(v14," theme ")} commercialAllowed={Boolean(v14.__commercialAllowed)} />
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                  {T(v14," r.site ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                  {T(v14," r.holder ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.ink ","; text-align: right"]))}>
                                  {T(v14," r.clock ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 130px 130px 140px","gap":"var(--sp-3)","alignItems":"start"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v," closedTicket ")}
                                {" · Handwash tap leak"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {"Collection Room 2 (3D pin) · Closed Sun 28 Nov"}
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {Tc(v,"Oakridge 5 (ServiceHub)")}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-success)"}}>
                              {"Accepted"}
                            </span>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","justifyContent":"flex-end"}}>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} icon={"undo-2"} disabled={R(v," offlineOn ")}>
                                  {"Reopen failed fix"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <aside aria-label={"Selected issue proof and timeline"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)","minWidth":"0"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Selected issue proof"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Badge tone={"assigned"} dot={R(v," yes ")}>
                            {"Awaiting confirm"}
                          </__DS.Badge>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                          {T(v," confirmTicket ")}
                          {" · AC leaking"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {Tc(v,"Midtown 3 (ServiceHub) · Collection Room 1")}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Held by Store manager · Due in 2 calendar days"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div aria-label={"Store 3D zone schematic"} role={"group"} style={{"border":"1px solid var(--border-default)","background":"var(--surface-inset)","padding":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {Tc(v,"Ch 2 3D floor pin · Midtown 3")}
                        </span>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <div style={{"border":"1.5px solid var(--accent)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"map-pin"} size={R(v," sixteen ")} />
                              </span>
                              <span>
                                {"Collection Room 1"}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                              {"Pinned: Split AC Bay 1"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                              {"Reception & Waiting"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-faint)"}}>
                              {"Router rack pin ("}
                              {T(v," missedTicket ")}
                              {")"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Stamped camera photos (2)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," proofPhotos ")).map((__it, __i) => { const v13 = { ...v, "p": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2) var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"camera"} size={R(v13," sixteen ")} />
                                </span>
                                <span>
                                  {T(v13," p.label ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v13," p.stamp ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Issue timeline"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," timeline ")).map((__it, __i) => { const v13 = { ...v, "t": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["width: 20px; flex-shrink: 0; padding-top: var(--sp-1); color: "," t.ink ","; display: inline-flex"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," t.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," t.when ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                  {T(v13," t.what ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </aside>
                    {"\n\n      "}
                  </div>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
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
const T = (n) => "\u0023" + n;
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
  confirmTicket: T("003418"),
  missedTicket: T("003409"),
  closedTicket: T("003388"),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  siteOpts: [
    "All assigned sites (5)",
    "Midtown 3 (ServiceHub)",
    "Oakridge 5 (ServiceHub)",
    "Bengaluru Central Lab (Lab)",
    "Eastwood Office (Office)",
    "Peenya Hub (Hub)"
  ],
  kindOpts: ["All kinds", "ServiceHub", "Lab", "Office", "Hub"],
  openRows: [
    {
      title: T("003421") + " · Fridge temp alarm",
      zone: "Cold chain bay (3D pin)",
      site: "Central Lab (Lab)",
      holder: "ColdChain tech",
      clock: "E1 8 h · 3 h left",
      ink: "var(--text-accent)"
    },
    {
      title: T("003415") + " · UPS battery fault",
      zone: "Electrical DB & IT rack (3D pin)",
      site: "Peenya Hub (Hub)",
      holder: "City FM",
      clock: "E2 24 h · 11 h left",
      ink: "var(--text-heading)"
    },
    {
      title: T("003402") + " · Entry closer loose",
      zone: "Facade & Entry (3D pin)",
      site: "Eastwood Office (Office)",
      holder: "Civil vendor",
      clock: "E4 7 d · Contained",
      ink: "var(--text-success)"
    }
  ],
  proofPhotos: [
    { label: "Repair photo 1 · Drain trap", stamp: "BLR-IND-03 · Mon 29 Nov, 18:12 IST · 14 m GPS · Hash 8f2b" },
    { label: "Repair photo 2 · Dry counter", stamp: "BLR-IND-03 · Mon 29 Nov, 18:15 IST · 14 m GPS · Hash 4d9e" }
  ],
  timeline: [
    { icon: "triangle-alert", ink: "var(--text-muted)", when: "Mon 29 Nov, 09:10 IST", what: "Store manager raised AC leaking with intake photo" },
    { icon: "check", ink: "var(--text-success)", when: "Mon 29 Nov, 11:30 IST", what: "CoolAir tech marked contained within E2 24 h" },
    { icon: "camera", ink: "var(--text-success)", when: "Mon 29 Nov, 18:15 IST", what: "CoolAir tech uploaded 2 stamped repair photos" },
    { icon: "hourglass", ink: "var(--text-accent)", when: "Tue 30 Nov, 10:40 IST", what: "Held by Store manager to confirm fix works" }
  ]
};
}
}

export default CpoMyIssuesDesk
