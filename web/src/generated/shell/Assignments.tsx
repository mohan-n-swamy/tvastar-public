// GENERATED from "specs/004-tvastra-shared/design/canvas/Assignments.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Assignments"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './Assignments.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2150}

class Assignments extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2150px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"assignments"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Store assignments"} subtitle={"Project Head · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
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
                      <__DS.Alert tone={"danger"} title={"Assignment not saved"}>
                        {"Selections were not saved. Your choices remain below."}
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
                    <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Desk decision: saving needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No stores or transfers wait for assignment."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"users"} title={"All assignments clear"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Assign PMs, Store managers, Opening team members or departure transfers here."}
                      </p>
                      {"\n          "}
                      <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"}>
                            {"Open My Tasks"}
                          </__DS.Button>
                        </span>
                      </a>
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
                      {"2 stores need a PM (1 late)"}
                    </span>
                    {", 2 need Store manager & Opening team, 2 transfers ready. Start: "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Southgate 2")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Assignment counts"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," c.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," c.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," c.icon ")} size={R(v11," twenty ")} />
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                                {T(v11," c.n ")}
                              </span>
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
                  <div id={"pending-pms"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.35fr) minmax(0, 0.85fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n        "}
                    <section aria-label={"Assign PM to pending stores"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Start here: assign PM (2)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Assign PM"} title={"1-day limit from Part A"} text={"Assign a PM within 1 day of Part A submission. Confirm at least one store; suggestions never assign silently. City narrows the picker only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n\n          "}
                      <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"180px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"City"} options={R(v," cityOptions ")} defaultValue={"Bengaluru"} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} disabled={R(v," saveOff ")}>
                            {"Save PM assignments"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)","paddingBottom":"var(--sp-2)"}}>
                          {T(v," confirmText ")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div role={"table"} aria-label={"Pending PM assignments"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Checkbox label={Tc(v,"Southgate 2, Bengaluru")} checked={R(v," sgOk ")} onChange={R(v," toggleSg ")} />
                            </span>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                              </span>
                              {"Late since Mon 23 Nov, 14:15"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"site"} whole={"r"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span>
                              {"Part A: Fri 20 Nov, 14:15 IST"}
                            </span>
                            {"\n                "}
                            <a href={"#proof-southgate"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"file-text"} size={R(v," sixteen ")} />
                              </span>
                              {"Part A proof"}
                            </a>
                            {"\n                "}
                            <a href={"Ch1PropertyNew.dc.html"} style={{"marginLeft":"auto","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Property assignment"}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                              </span>
                            </a>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <__DS.Meter value={R(v," one ")} max={R(v," one ")} tone={"danger"} label={"Past 1-day limit"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <__DS.Select label={"Suggested PM"} options={R(v," pmOptionsSg ")} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Checkbox label={Tc(v,"Parkside 2, Bengaluru")} checked={R(v," psOk ")} onChange={R(v," togglePs ")} />
                            </span>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-accent)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"sun"} size={R(v," sixteen ")} />
                              </span>
                              {"Due today, 15:30 IST"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"site"} whole={"g"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span>
                              {"Part A: Mon 23 Nov, 15:30 IST (limit 1 d)"}
                            </span>
                            {"\n                "}
                            <a href={"#proof-jp"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"file-text"} size={R(v," sixteen ")} />
                              </span>
                              {"Part A proof"}
                            </a>
                            {"\n                "}
                            <a href={"Ch1PropertyNew.dc.html"} style={{"marginLeft":"auto","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Property assignment"}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                              </span>
                            </a>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <__DS.Select label={"Suggested PM"} options={R(v," pmOptionsPs ")} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <aside id={"pm-load"} aria-label={"PM load"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"PM load, Bengaluru"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"PM load"} title={"Project Head only"} text={"Shown to Project Head only, hidden from City Head. High load threshold is 6 open sites (Settings). Week of Mon 23 to Sun 29 Nov."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"PM load table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 76px 56px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"PM"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Sites"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Visits"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," pmLoad ")).map((__it, __i) => { const v13 = { ...v, "p": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"#pm-sites"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 76px 56px","gap":"var(--sp-3)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," p.role ")}
                                </span>
                                {"\n                  "}
                                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v13," p.icon ")} size={R(v13," sixteen ")} />
                                  </span>
                                  <span>
                                    <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                      {T(v13," p.status ")}
                                    </span>
                                    {" "}
                                    {T(v13," p.note ")}
                                  </span>
                                </span>
                                {"\n                "}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," p.sites ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," p.visits ")}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </aside>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"transfers"} aria-label={"Departure and role-change transfers"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Departure and role-change transfers (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Departure transfers"} title={"Project Head alone"} text={"Due same day; initial assignment owners do not inherit departure authority. Disablement never completes tasks; deadlines and authors stay. Only the snag raiser, away-manager or this replacement closes snags, never PM or vendor."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Transfers table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.1fr) minmax(0, 1.3fr) auto","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store and event"}
                        </span>
                        <span role={"cell"}>
                          {"Work and status"}
                        </span>
                        <span role={"cell"}>
                          {"Replacement"}
                        </span>
                        <span role={"cell"}>
                          {"Action"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.1fr) minmax(0, 1.3fr) auto","gap":"var(--sp-4)","padding":"var(--sp-4) 0","borderTop":"1px solid var(--border-subtle)","alignItems":"center"}}>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Midtown 3 · PM departure")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Disabled Tue 24 Nov, 08:30 · Due today"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"build"} whole={"a"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <a href={"#Midtown-tasks"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","textDecoration":"none","borderBottom":"0"}}>
                            {"3 open tasks"}
                          </a>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-success)","fontWeight":"600"}}>
                            {"Ready · Grants active"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div role={"cell"}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Replacement PM"} options={R(v," transferPmOptions ")} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} disabled={R(v," isOffline ")}>
                            {"Transfer work"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.1fr) minmax(0, 1.3fr) auto","gap":"var(--sp-4)","padding":"var(--sp-4) 0","borderTop":"1px solid var(--border-subtle)","alignItems":"center"}}>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Oakridge 5 · Snag raiser role change")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Changed Tue 24 Nov, 09:00 · Due today"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"close"} whole={"g"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <a href={"#Oakridge-snags"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","textDecoration":"none","borderBottom":"0"}}>
                            {"2 open snags"}
                          </a>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-success)","fontWeight":"600"}}>
                            {"Ready · Grants active"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div role={"cell"}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Replacement Retail rep"} options={R(v," snagReplacementOptions ")} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} disabled={R(v," isOffline ")}>
                            {"Reassign rep work"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div id={"waiting-grants"} role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.1fr) minmax(0, 1.3fr) auto","gap":"var(--sp-4)","padding":"var(--sp-4) 0","borderTop":"1px solid var(--border-subtle)","alignItems":"center"}}>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Westside 4 · PM departure")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Authorized Tue 24 Nov, 09:10 IST"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"design"} whole={"a"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <a href={"#Westside-tasks"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","textDecoration":"none","borderBottom":"0"}}>
                            {"4 open tasks"}
                          </a>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-accent)","fontWeight":"600"}}>
                            {"Waiting on Tool admin"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"Missing: Role PM, City Bengaluru (no limit)"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Auto-completes"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"active-pms"} aria-label={"Active PM assignments"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Active PM assignments (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Replace PM"} title={"Ordinary replacement"} text={"One save replaces an ordinary PM assignment and moves eligible work while keeping gate authority, authors, versions and deadlines. Departures stay in Transfers above."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Active PMs table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1.2fr) 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Assigned PM"}
                        </span>
                        <span role={"cell"}>
                          {"Assigned"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Action"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," activeStores ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1.2fr) 110px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <a href={"StoreDesk.dc.html"} role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {T(v12," s.store ")}
                            </a>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," s.pm ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," s.when ")}
                              {" · "}
                              {T(v12," s.by ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," s.statusIcon ")} size={R(v12," sixteen ")} />
                              </span>
                              <span>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v12," s.status ")}
                                </span>
                                {" "}
                                {T(v12," s.note ")}
                              </span>
                            </span>
                            {"\n              "}
                            <a href={"#replace-pm"} role={"cell"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","justifyContent":"flex-end","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Replace PM"}
                            </a>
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
                  <section id={"store-managers"} aria-label={"Store manager and opening-team assignments"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Store manager & Opening team member (City Head · 3)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Store manager assignments"} title={"Multi-store assignments"} text={"City Head assigns Store managers and Opening team members, each across several stores. Opening team members get read access to assigned stores and complete handed-over open items only, with no approvals or live-store acts."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} disabled={R(v," isOffline ")}>
                          {"Save Store manager and opening-team assignments"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Store manager assignments table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"165px 240px minmax(0, 1fr) 195px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Store manager"}
                        </span>
                        <span role={"cell"}>
                          {"Opening team member"}
                        </span>
                        <span role={"cell"}>
                          {"Access & load"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"165px 240px minmax(0, 1fr) 195px","gap":"var(--sp-4)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Checkbox label={Tc(v,"Southgate 2")} checked={R(v," yes ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Select label={"Store manager"} options={R(v," smOptions1 ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Select label={"Opening team member"} options={R(v," teamOptions1 ")} />
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Per-store access"}
                          </span>
                          {" · Mgr 2 · Member 2 stores"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"165px 240px minmax(0, 1fr) 195px","gap":"var(--sp-4)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Checkbox label={Tc(v,"Oakridge 5")} checked={R(v," yes ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Select label={"Store manager"} options={R(v," smOptions1 ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Select label={"Opening team member"} options={R(v," teamOptions2 ")} />
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Per-store access"}
                          </span>
                          {" · Mgr 2 · Member 2 stores"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"165px 240px minmax(0, 1fr) 195px","gap":"var(--sp-4)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Checkbox label={Tc(v,"Northwood 1")} checked={R(v," no ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Select label={"Store manager"} options={R(v," smOptions2 ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Select label={"Opening team member"} options={R(v," teamOptions3 ")} />
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Per-store access · 1 store each"}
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
                          {Tc(v,"Last act: PM 2 assigned to Northwood 1")}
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
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {"\n            "}
                        <span>
                          {"Saved by Project Head · Mon 23 Nov, 16:20 IST · Load: 1 open site, 3 visits"}
                        </span>
                        {"\n            "}
                        <a href={"#audit-record"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                          </span>
                          {"Audit record"}
                        </a>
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
const bad = "var(--text-danger)", warn = "var(--text-accent)", head = "var(--text-heading)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const state = this.props.state ?? "main";
const sgOk = this.state.sgOk ?? false, psOk = this.state.psOk ?? false;
const n = (sgOk ? 1 : 0) + (psOk ? 1 : 0);
const sel = (items) => items.map((o) => ({ value: o, label: o }));
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isMain: state !== "empty", isEmpty: state === "empty", isFailed: state === "failed", isOffline: state === "offline",
  toggleSg: () => this.setState({ sgOk: !sgOk }),
  togglePs: () => this.setState({ psOk: !psOk }),
  saveOff: state === "offline" || n === 0,
  confirmText: n === 0 ? "Confirm at least one store." : (n === 1 ? "1 confirmed store ready." : "2 confirmed stores ready."),
  yes: true, no: false, one: 1, sixteen: 16, twenty: 20.4, sgOk, psOk,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  counts: [
    { n: "1", icon: "alarm-clock", label: "Late PM", sub: "Southgate 2", ink: bad, href: "#pending-pms", hasTip: false, ...cell(0) },
    { n: "1", icon: "sun", label: "PM due today", sub: "Parkside 2 · 15:30", ink: warn, href: "#pending-pms", hasTip: false, ...cell(1) },
    { n: "2", icon: "arrow-right", label: "Transfers ready", sub: "Due today", ink: head, href: "#transfers", hasTip: false, ...cell(2) },
    { n: "1", icon: "hourglass", label: "Waiting on grants", sub: "Westside 4", ink: head, href: "#waiting-grants", hasTip: true, tipAbout: "Waiting on grants", tipTitle: "Derived from grants", tipText: "Transfer readiness is derived from grants. Missing grants create an exact Tool admin task; once granted, transfer completes automatically without another confirmation.", ...cell(3) }
  ],
  cityOptions: sel(["Bengaluru"]),
  pmOptionsSg: sel(["PM 1 (1 open site, 2 visits)", "PM 2 (1 open site, 3 visits)"]),
  pmOptionsPs: sel(["PM 2 (1 open site, 3 visits)", "PM 1 (1 open site, 2 visits)"]),
  transferPmOptions: sel(["PM 1 (1 open site, 2 visits)", "PM 2 (1 open site, 3 visits)"]),
  snagReplacementOptions: sel(["Replacement Retail rep", "Retail rep 2"]),
  smOptions1: sel(["Store manager 1 (2 stores)", "Store manager 2 (1 store)"]),
  smOptions2: sel(["Store manager 2 (1 store)", "Store manager 1 (2 stores)"]),
  teamOptions1: sel(["Opening team member 1 (2 stores)", "Opening team member 2 (1 store)"]),
  teamOptions2: sel(["Opening team member 1 (2 stores)", "Opening team member 2 (1 store)"]),
  teamOptions3: sel(["Opening team member 2 (1 store)", "Opening team member 1 (2 stores)"]),
  pmLoad: [
    { role: "PM 1", icon: "circle-check", status: "Available", note: "· Oakridge 5", sites: "1", visits: "2" },
    { role: "PM 2", icon: "circle-check", status: "Available", note: "· Northwood 1", sites: "1", visits: "3" },
    { role: "PM 3", icon: "calendar-off", status: "Out of office", note: "· Routes to manager", sites: "1", visits: "1" }
  ],
  activeStores: [
    { store: "Northwood 1", pm: "PM 2", by: "Project Head", when: "Mon 23 Nov, 16:20", statusIcon: "circle-check", status: "Active", note: "" },
    { store: "Greenwood 6", pm: "PM 3", by: "Project Head", when: "Fri 13 Nov, 11:00", statusIcon: "calendar-off", status: "Out of office", note: "· Routes to manager" },
    { store: "Oakridge 5", pm: "PM 1", by: "Project Head", when: "Tue 10 Nov, 15:20", statusIcon: "circle-check", status: "Active", note: "" }
  ],
  rules: [
    RL("Who assigns whom", "Project Head: PMs, transfers. PM: agency and vendors. City Head: Retail reps, Store managers and Opening team members (several stores each). Central FM: City FMs."),
    RL("Opening team member scope", "Reads assigned stores and completes handed-over open items only; no 30-day visit sign-off, reopening action items, asset changes, approvals or PO commercials."),
    RL("Authority boundary", "Account authority (Tool admin) and store assignment authority stay separate. Membership alone grants no store access."),
    RL("Out of office", "When an owner is away, open tasks route to their reporting manager. If that manager is away or unset, tasks wait there."),
    RL("Calendar and offline", "All limits count calendar days in IST. Store assignments is a desk decision and requires a connection to save.")
  ]
};
}
}

export default Assignments
