// GENERATED from "specs/004-tvastra-shared/design/canvas/InsightsKaizenDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "InsightsKaizenDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, EmptyState, Icon, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './InsightsKaizenDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1199}

class InsightsKaizenDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1199px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"VP of Projects"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Kaizen analytics"} subtitle={"VP of Projects · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"../../013-tvastra-reports/design/canvas/BottlenecksDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                      </span>
                      {"Bottlenecks"}
                    </a>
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
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Decision not saved. Suggestion stays pending; nothing waits to apply."}
                      </__DS.Alert>
                    </span>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                          {"Try again"}
                        </__DS.Button>
                      </span>
                      {"\n            "}
                      <a href={"../../012-tvastra-master/design/canvas/MasterHome.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Change by hand in Settings"}
                      </a>
                      {"\n          "}
                    </div>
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
                      {" Saved Tue 24 Nov, 09:55 IST. Accept and Reject reopen online."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","color":"var(--text-heading)"}}>
                    {"No suggestions waiting."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"lightbulb"} title={"No suggestions yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"Monthly runs rank slow gates and propose small changes for VP of Projects."}
                      </p>
                      {"\n          "}
                      <a href={"../../012-tvastra-master/design/canvas/MasterHome.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"settings"}>
                            {"Change by hand in Settings"}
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
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"135px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOpts ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"135px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"Oct 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Monthly analysis"} title={"Advisory monthly run"} text={"Runs day 1 each month once finished stores meet the minimum count, sending pending suggestions to VP of Projects within 2 calendar days. Edit by hand in Settings anytime."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"../../012-tvastra-master/design/canvas/MasterHome.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                      </span>
                      {"Settings"}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 suggestions pending."}
                    </span>
                    {" Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {"TDD Part B"}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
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
                          <a href={"#gates"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," f.ink ",""]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," f.icon ")} size={R(v11," twenty ")} />
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
                                {T(v11," f.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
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
                  <section aria-label={"Decide first"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Decide first (1/2)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Decide first"} title={"Applies in one click"} text={"VP of Projects alone accepts and applies or rejects within 2 calendar days; Project Head reads only. Saves a Settings version, keeps open tasks on old limits, and blocks double-apply."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) minmax(0, 1fr) auto","gap":"var(--sp-6)","alignItems":"center"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Shorten TDD Part B limit"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"3 to 2 d from 25 Nov (5/6 past 3 d)."}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Meter value={R(v," one ")} max={R(v," two ")} tone={"var(--border-strong)"} label={"Due 25 Nov (1 of 2 calendar days)"} />
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," isClosed ")}>
                            {"Accept and apply"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} disabled={R(v," isClosed ")}>
                            {"Reject"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"gates"} aria-label={"Gates ranked"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Gates (Oct 2026)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Gates wait table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) 150px 210px 100px 160px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Gate"}
                        </span>
                        <span role={"cell"}>
                          {"Sample"}
                        </span>
                        <span role={"cell"}>
                          {"Median / 90th pct"}
                        </span>
                        <span role={"cell"}>
                          {"Over"}
                        </span>
                        <span role={"cell"}>
                          {"Target"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," gates ")).map((__it, __i) => { const v12 = { ...v, "g": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) 150px 210px 100px 160px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," g.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," g.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," g.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," g.note ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," g.days ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," g.ink ",""]))}>
                              {T(v12," g.lateText ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," g.target ")}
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
                  <section aria-label={"Outcome and other pending"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Outcome and pending"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Applied and pending items"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) minmax(0, 1.5fr) 220px","gap":"var(--sp-5)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","alignItems":"center"}}>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Applied: Bill ratified (PM), 7 to 5 d"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Accepted Tue 3 Nov · Applied Wed 4 Nov"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)"}}>
                          {"\n              "}
                          <span style={{"color":"var(--text-body)"}}>
                            {"Before: Med 6 d, 90th 8 d (6) · After: Med 4 d, 90th 5 d (3)"}
                          </span>
                          {"\n              "}
                          <span style={{"fontWeight":"600","color":"var(--text-accent)"}}>
                            {"Too few for a conclusion (3 of 5 stores needed)"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," twentyOne ")} max={R(v," thirty ")} tone={"var(--border-strong)"} label={"21 of 30 calendar days"} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) minmax(0, 1.5fr) 220px","gap":"var(--sp-5)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-link)"}}>
                          {"Also pending: Add photo check to quality stage 2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Checklist change from Wed 25 Nov · Evidence from 4 stores"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Decide by Wed 25 Nov"}
                        </span>
                        {"\n          "}
                      </a>
                      </span></span>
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
                          {"Evidence (3)"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Cause"}
                          </span>
                          {"\n              "}
                          <span>
                            {"Part A and Part B reach reviewer together. 5 of 6 stores waited past 3 d in Oct 2026 (Med 5 d, 90th 7 d)."}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Stores that waited"}
                          </span>
                          {"\n              "}
                          <a href={"StoreDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                            {Tc(v,"Oakridge 5: waited 7 d")}
                          </a>
                          {"\n              "}
                          <a href={"StoreDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                            {Tc(v,"Midtown 3: waited 5 d")}
                          </a>
                          {"\n              "}
                          <a href={"StoreDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                            {Tc(v,"Parkside 2: waited 2 d")}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Audit"}
                          </span>
                          {"\n              "}
                          <span>
                            {"No re-review after Accept; Reject is recorded. Both log in the Settings history."}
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
                          <__DS.ChartFrame title={"Median wait by gate"} subtitle={"Calendar days, Oct 2026"} series={R(v," waitSeries ")} source={"Tue 24 Nov, 10:40 IST"}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.BarChart data={R(v," waitData ")} max={R(v," six ")} height={R(v," chartH ")} tone={"var(--text-danger)"} />
                            </span>
                            {"\n            "}
                          </__DS.ChartFrame>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.ChartFrame title={"Bill ratified (PM), median wait"} subtitle={"Before vs after 7 to 5 d change"} series={R(v," baSeries ")} source={"30 calendar days before vs after"}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.BarChart data={R(v," baData ")} max={R(v," six ")} height={R(v," chartH ")} tone={"var(--text-success)"} />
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
const bad = "var(--text-danger)", head = "var(--text-heading)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const st = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, sixteen: 16, twenty: 20.4, one: 1, two: 2, six: 6, twentyOne: 21, thirty: 30, chartH: 150,
  isMain: st !== "empty", isClosed: st === "offline", isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cityOpts: ["Bengaluru"], pmOpts: ["All PMs", "The PM"], vendorOpts: ["All vendors", "Vendor 1", "Vendor 2"], periodOpts: ["Oct 2026"],
  figures: [
    { label: "Pending", icon: "lightbulb", n: "2", sub: "Due Wed 25 Nov", ink: head, hasTip: false, ...cell(0) },
    { label: "Decision", icon: "hourglass", n: "1 of 2 d", sub: "VP of Projects (PH reads)", ink: head, hasTip: false, ...cell(1) },
    { label: "TDD Part B", icon: "alarm-clock", n: "5 d", sub: "90th 7 d (6)", ink: bad, hasTip: true, tipAbout: "Gate wait percentiles", tipTitle: "Percentiles only", tipText: "Cross-store gate waits show median, 90th percentile and store count in calendar days, never averages.", ...cell(2) },
    { label: "Past limit", icon: "store", n: "5 of 6", sub: "Target 3 d", ink: bad, hasTip: false, ...cell(3) },
    { label: "Outcome", icon: "history", n: "21 of 30 d", sub: "3 of 5 stores", ink: head, hasTip: true, tipAbout: "Applied outcome", tipTitle: "30-day before and after", tipText: "Tracks tasks opened 30 calendar days before vs after the change. Fewer than 5 completed stores is too few for a conclusion.", ...cell(4) }
  ],
  gates: [
    { icon: "alarm-clock", name: "TDD Part B review", note: "6 stores", days: "Med 5 d, 90th 7 d", lateText: "2 d over", ink: bad, target: "Target 3 d" },
    { icon: "alarm-clock", name: "Design pack review (PM)", note: "5 stores", days: "Med 4 d, 90th 6 d", lateText: "1 d over", ink: bad, target: "Target 3 d" },
    { icon: "circle-check", name: "Bill ratified (PM)", note: "4 stores", days: "Med 5 d, 90th 7 d", lateText: "On target", ink: head, target: "Target 7 d" }
  ],
  waitSeries: [ { label: "Median wait (days)", colour: "var(--text-danger)" } ],
  waitData: [ { label: "TDD Part B (3 d)", value: 5 }, { label: "Design pack (3 d)", value: 4 }, { label: "Bill ratified (7 d)", value: 5 } ],
  baSeries: [ { label: "Median wait (days)", colour: "var(--text-success)" } ],
  baData: [ { label: "Before (6)", value: 6 }, { label: "After (3)", value: 4 } ],
  rules: [
    RL("Process owner & readers", "VP of Projects owns process changes. Project Head reads evidence, decisions and outcomes only; Project Head and affected PMs are told on Accept."),
    RL("Targets and evidence", "Targets come from Settings. Differences in before and after figures do not by themselves prove cause."),
    RL("Live vs trends", "Kaizen tracks monthly trends; use Bottlenecks for live waiting items today."),
    RL("Calendar days", "All waits and 30-day windows use calendar days in IST.")
  ]
};
}
}

export default InsightsKaizenDesk
