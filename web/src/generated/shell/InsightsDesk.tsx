// GENERATED from "specs/004-tvastra-shared/design/canvas/InsightsDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "InsightsDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, EmptyState, Icon, Input, Meter, NavRail, PercentWithCount, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './InsightsDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1732}

class InsightsDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1732px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Insights"} subtitle={"Project Head · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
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
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Decision not saved. Dispute remains open and what you entered is kept."}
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
                      {" Saved Tue 24 Nov, 09:55 IST. Accept and Dismiss reopen online."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","color":"var(--text-heading)"}}>
                    {"No insights or disputes match your filters."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"gauge"} title={"No insights or disputes yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"Metrics, scorecards and disputed reports appear once stores record events."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"}>
                          {"Reset filters"}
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
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"135px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pms ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendors ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periods ")} defaultValue={"1 to 24 Nov 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Insights filters"} title={"Shared filters"} text={"Same filters carry into reports and scorecards. Disputes stay hidden from VP of Projects."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 open disputes."}
                    </span>
                    {" Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Southgate 2")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," programme ")).map((__it, __i) => { const v11 = { ...v, "p": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," p.rule ","; padding-left: "," p.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," p.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," p.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," p.tipAbout ")} title={R(v11," p.tipTitle ")} text={R(v11," p.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," p.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            {R(v11," p.isPct ") ? (<>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.PercentWithCount count={R(v11," p.count ")} total={R(v11," p.total ")} />
                                </span>
                              </span>
                            </>) : null}
                            {"\n              "}
                            {R(v11," p.isFig ") ? (<>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                {T(v11," p.fig ")}
                              </span>
                            </>) : null}
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," p.sub ")}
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
                  <section aria-label={"Open disputes"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Dispute 1 of 2"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Open disputes"} title={"Project Head only"} text={"Visible to Project Head only, never VP of Projects (2-day limit). One click routes correction to Hunting team (due Thu 26 Nov); matching fix closes and refreshes metrics."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.1fr) auto","gap":"var(--sp-6)","alignItems":"center"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Late TDD Part B mark"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {Tc(v,"Southgate 2 · Hunting team (Part A 19 Nov)")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Meter value={R(v," one ")} max={R(v," two ")} tone={"var(--border-strong)"} label={"Due 25 Nov (1/2 d)"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," isOffline ")}>
                          {"Accept correction"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-link)"}}>
                          {"Evidence and dismiss"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr 1.2fr","gap":"var(--sp-6)","padding":"var(--sp-3) 0","alignItems":"start"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Source timeline"}
                          </span>
                          {"\n              "}
                          <span>
                            {"Thu 19 Nov, 18:45 · Hunting team submitted Part A"}
                          </span>
                          {"\n              "}
                          <span>
                            {"Mon 23 Nov, 14:20 · PM opened dispute (no prior replies)"}
                          </span>
                          {"\n              "}
                          <a href={"StoreDesk.dc.html"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"Open full source record"}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Proof attached"}
                          </span>
                          {"\n              "}
                          <span>
                            {"Upload timestamp log (Thu 19 Nov, 18:45 IST)"}
                          </span>
                          {"\n              "}
                          <span>
                            {"Part A handover PDF v2"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                          {"\n              "}
                          <div style={{"alignSelf":"stretch"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Input label={"Reason to dismiss (required if dismissing)"} multiline={R(v," yes ")} rows={R(v," two ")} placeholder={"State why the source event stands"} />
                            </span>
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} disabled={R(v," isOffline ")}>
                              {"Dismiss disputed report"}
                            </__DS.Button>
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
                  <section aria-label={"Stores likely to miss"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Stores likely to miss (3)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Miss-ahead list"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 200px 145px 96px 100px minmax(0, 1fr) 16px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Projected"}
                        </span>
                        <span role={"cell"}>
                          {"Late"}
                        </span>
                        <span role={"cell"}>
                          {"Target"}
                        </span>
                        <span role={"cell"}>
                          {"Decision that changes it"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," missAhead ")).map((__it, __i) => { const v12 = { ...v, "m": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px 200px 145px 96px 100px minmax(0, 1fr) 16px","gap":"var(--sp-4)","alignItems":"start","minHeight":"56px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-danger)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"alarm-clock"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," m.store ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)","fontWeight":"600"}}>
                              {T(v12," m.date ")}
                              {" ("}
                              {T(v12," m.kind ")}
                              {")"}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)","whiteSpace":"nowrap"}}>
                              {T(v12," m.days ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)","whiteSpace":"nowrap"}}>
                              {T(v12," m.target ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," m.decision ")}
                            </span>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div style={{"gridColumn":"2 / -1","minWidth":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <StageLine size={"row"} at={R(v12," m.at ")} whole={R(v12," m.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                              </span>
                            </div>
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
                  <section aria-label={"All dispute states"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"All disputes (6)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Disputes table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1.8fr) 140px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Dispute and store"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Latest"}
                        </span>
                        <span role={"cell"}>
                          {"Due or closed"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," disputes ")).map((__it, __i) => { const v12 = { ...v, "d": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1.8fr) 140px","gap":"var(--sp-4)","alignItems":"start","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," d.title ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," d.store ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," d.ink ",""]))}>
                              {T(v12," d.state ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," d.note ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)","whiteSpace":"nowrap"}}>
                              {T(v12," d.when ")}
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
                  <section id={"stakeholder"} aria-label={"Reports, scorecards and Kaizen"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Reports, scorecards and Kaizen"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Scorecard access"} title={"Role-scoped reading"} text={"CEO and CFO have read-only scorecard access. PM scorecards stay hidden from PMs."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Reports grid"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-5)"}}>
                      {"\n          "}
                      {Arr(R(v," tabLinks ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," t.href ")} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","minHeight":"56px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," t.icon ")} size={R(v12," twenty ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-link)"}}>
                                {T(v12," t.title ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," t.sub ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                              </span>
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
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Charts (2)"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.ChartFrame title={"Days late, by store"} subtitle={"3 stores likely to miss"} series={R(v," lateSeries ")} source={"1 to 24 Nov 2026"}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.BarChart data={R(v," lateData ")} max={R(v," six ")} height={R(v," chartH ")} tone={"var(--text-danger)"} />
                            </span>
                            {"\n            "}
                          </__DS.ChartFrame>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.ChartFrame title={"Health counts (7 stores)"} subtitle={"3 green, 2 amber, 2 red"} series={R(v," scopeSeries ")} source={"1 to 24 Nov 2026"}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.BarChart data={R(v," scopeData ")} max={R(v," seven ")} height={R(v," chartH ")} tone={"var(--accent)"} />
                            </span>
                            {"\n            "}
                          </__DS.ChartFrame>
                        </span>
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
const head = "var(--text-heading)", good = "var(--text-success)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, sixteen: 16, twenty: 20.4, one: 1, two: 2, six: 6, seven: 7, chartH: 140,
  isMain: st !== "empty", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  lateSeries: [{ label: "Days late", colour: "var(--text-danger)" }],
  lateData: [{ label: "Southgate 2", value: 6 }, { label: "Westside 4", value: 4 }, { label: "Parkside 2", value: 2 }],
  scopeSeries: [{ label: "Stores", colour: "var(--accent)" }],
  scopeData: [{ label: "Green", value: 3 }, { label: "Amber", value: 2 }, { label: "Red", value: 2 }],
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cities: ["Bengaluru", "All cities"],
  pms: ["All PMs", "PM 1", "PM 2", "PM 3"],
  vendors: ["All vendors", "Vendor A", "Vendor B", "Design agency"],
  periods: ["1 to 24 Nov 2026", "Oct 2026", "Last 90 days"],
  programme: [
    { label: "Site to Retail", isFig: true, isPct: false, count: 0, total: 1, fig: "24 d", sub: "90th pct 29 d (7)", href: "ScorecardPmDesk.dc.html", hasTip: true, tipAbout: "Site to Retail", tipTitle: "30-day clock and percentiles", tipText: "Starts at later of PM pack review done and landlord handover; ends at Retail takeover (30 d max). Cross-store times show median and 90th percentile, never averages.", ...cell(0) },
    { label: "Health counts", isFig: true, isPct: false, count: 0, total: 1, fig: "3G 2A 2R", sub: "7 active stores", href: "BoardDesk.dc.html", hasTip: true, tipAbout: "Health counts", tipTitle: "Counts and thresholds", tipText: "Green, amber and red store counts only, never one colour. Thresholds: 20 POs left, 3 vendor misses, 6 open sites, 2 d before limit.", ...cell(1) },
    { label: "Gates on time", isFig: false, isPct: true, count: 18, total: 24, fig: "", sub: "2 approved delays apart", href: "ScorecardPmDesk.dc.html", hasTip: false, ...cell(2) },
    { label: "Spend (no tax)", isFig: true, isPct: false, count: 0, total: 1, fig: "₹ 1.42 cr", sub: "94.7% of ₹ 1.50 cr", href: "StoreDesk.dc.html", hasTip: false, ...cell(3) }
  ],
  missAhead: [
    { at: "site", whole: "r", store: "Southgate 2", date: "Thu 10 Dec", kind: "go-live", decision: "Clear TDD Part B review and hand site to design agency today.", days: "6 d late", target: "Fri 4 Dec" },
    { at: "buy", whole: "r", store: "Westside 4", date: "Mon 7 Dec", kind: "handover", decision: "Approve capex held by VP of Projects since Sun 22 Nov.", days: "4 d late", target: "Thu 3 Dec" },
    { at: "design", whole: "a", store: "Parkside 2", date: "Fri 27 Nov", kind: "estimate", decision: "Answer 2 returned points on vps-transfer estimate today.", days: "2 d late", target: "Wed 25 Nov" }
  ],
  disputes: [
    { title: "Late TDD Part B mark", store: "Southgate 2", state: "Awaiting Project Head", note: "Disputed Mon 23 Nov, 14:20 · 1 of 2 d used", when: "Due Wed 25 Nov", ink: head },
    { title: "GFC drawing return count", store: "Westside 4", state: "Awaiting Project Head", note: "Disputed Mon 23 Nov, 16:10 · 1 of 2 d used", when: "Due Wed 25 Nov", ink: head },
    { title: "Non-RC pricing delay", store: "Midtown 3", state: "Awaiting correction", note: "Accepted Tue 24 Nov · Held by Procurement", when: "Due Wed 25 Nov", ink: head },
    { title: "Gate sign-off date", store: "Greenwood 6", state: "Awaiting correction", note: "Accepted Wed 18 Nov · Correction did not match", when: "Due Wed 25 Nov", ink: head },
    { title: "Site handover date", store: "Oakridge 5", state: "Resolved", note: "City Head updated date Fri 20 Nov · Auto-closed", when: "Done Fri 20 Nov", ink: good },
    { title: "Final bill flag", store: "Northwood 1", state: "Dismissed", note: "Reason sent to PM on source row Fri 20 Nov", when: "Closed Fri 20 Nov", ink: muted }
  ],
  tabLinks: [
    { icon: "layout-dashboard", title: "Programme progress", sub: "All active stores, stage lines and dates", href: "../../013-tvastra-reports/design/canvas/ProgrammeProgressDesk.dc.html" },
    { icon: "alarm-clock", title: "Bottlenecks", sub: "Live waiting items ranked by days held", href: "../../013-tvastra-reports/design/canvas/BottlenecksDesk.dc.html" },
    { icon: "user", title: "PM scorecard", sub: "Hidden from PMs · 1 to 24 Nov", href: "ScorecardPmDesk.dc.html" },
    { icon: "users", title: "Stakeholder scorecards", sub: "7 roles, median and 90th pct waits", href: "ScorecardStakeholderDesk.dc.html" },
    { icon: "briefcase", title: "Vendor scorecard", sub: "Chapters 4 to 7, 16 d build award", href: "ScorecardVendorDesk.dc.html" },
    { icon: "lightbulb", title: "Kaizen analytics", sub: "Monthly trends and workflow changes", href: "InsightsKaizenDesk.dc.html" }
  ],
  rules: [
    RL("Delay attribution", "Every delay sits with who held the gate when its limit passed. Approved delays and risk-accepted stores stay apart."),
    RL("Disputes and OOO", "Routine correction requests go straight to the source owner; disputes go to Project Head only. Away owner tasks route to reporting manager."),
    RL("Miss-ahead scope", "Seen by Project Head and VP of Projects. Select any row for source records."),
    RL("Calendar days", "All limits count calendar days in IST. Period 1 to 24 Nov 2026, data to 10:40 IST.")
  ]
};
}
}

export default InsightsDesk
