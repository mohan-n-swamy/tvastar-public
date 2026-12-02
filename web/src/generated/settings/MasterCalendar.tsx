// GENERATED from "specs/012-tvastra-master/design/canvas/MasterCalendar.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterCalendar"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, Tag, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterCalendar.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":3160}

class MasterCalendar extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"3160px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"VP of Projects"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Day limits, clocks and house rules"} breadcrumbs={"Settings / Day limits & rules"} subtitle={"VP of Projects · Calendar days only · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                    {"\n          "}
                    <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n          "}
                    <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                      {"\n            "}
                      <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                        </span>
                        {"Ask Tvastar"}
                      </a>
                      {"\n            "}
                      <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                        </span>
                        {"Profile"}
                      </a>
                      {"\n          "}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <nav className={"s-nav"} aria-label={"Settings sections"} style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-4)","borderBottom":"1px solid var(--border-subtle)"}}>
                    {"\n          "}
                    {Arr(R(v," navTabs ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <a href={R(v11," t.href ")} data-active={R(v11," t.active ")} style={{"display":"inline-flex","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","lineHeight":"1.272","whiteSpace":"nowrap","textDecoration":"none"}}>
                          {T(v11," t.label ")}
                        </a>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </nav>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"New version was not saved. Your entries are kept."}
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
                      {" Saving needs a connection. Version 1 from 10:40 IST shown below."}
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
                      {"No day limits or house rules loaded yet."}
                    </span>
                    {" VP of Projects saves Version 1."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clock"} title={"No day limits or house rules loaded"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Day limits, House rules H1 to H27, the 43-day store plan (16-day build) and 30-day clock live here."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"pencil"}>
                          {"Load Version 1"}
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
                      {"43-day plan (16 d build); "}
                      {T(v," stepCount ")}
                      {" limits, 27 house rules (v1)."}
                    </span>
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," f.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ",""]))}>
                              {T(v11," f.value ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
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
                  <section id={"edit"} aria-label={"Save a new version"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"260px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Step / rule *"} options={R(v," stepOpts ")} defaultValue={"External PO upload (3.6, 3 d)"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"112px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Value *"} defaultValue={"3"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"160px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Effective *"} icon={"calendar"} defaultValue={"26 Nov 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"flexGrow":"1","minWidth":"190px"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason *"} defaultValue={"Confirm calendar-day limit"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," isOffline ")}>
                        {"Save version"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"house-rules"} aria-label={"House rules H1 to H27"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"House rules (H1 to H27 · v1)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"House rules table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"150px 170px minmax(0, 1fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Rules"}
                        </span>
                        <span role={"cell"}>
                          {"Group"}
                        </span>
                        <span role={"cell"}>
                          {"Active wording read by shared Rules drawer"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," houseRules ")).map((__it, __i) => { const v12 = { ...v, "h": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#edit"} style={{"display":"grid","gridTemplateColumns":"150px 170px minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"start","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," h.ids ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," h.group ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-body)"}}>
                              {T(v12," h.text ")}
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
                  <section id={"limits"} aria-label={"Day limits table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Day limits ("}
                      {T(v," stepCount ")}
                      {" steps)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Editable day limits table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 2.2fr) minmax(0, 1.15fr) 114px 110px minmax(0, 1.6fr)","gap":"var(--sp-3)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Step"}
                        </span>
                        <span role={"cell"}>
                          {"Who"}
                        </span>
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Kind"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Step kind"} title={"Visit vs Desk steps"} text={"Visit steps carry +1 calendar day over desk steps to allow site travel. Every limit counts calendar days in IST with no holiday list."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        <span role={"cell"}>
                          {"Limit"}
                        </span>
                        <span role={"cell"}>
                          {"Note"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," steps ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 2.2fr) minmax(0, 1.15fr) 114px 110px minmax(0, 1.6fr)","gap":"var(--sp-3)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.step ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {T(v12," s.who ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Tag icon={R(v12," s.kIcon ")}>
                                  {T(v12," s.kind ")}
                                </__DS.Tag>
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 700; color: "," s.limInk ",""]))}>
                              {T(v12," s.limit ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," s.note ")}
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
                  <section id={"schedules"} aria-label={"Schedules and section limits"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Clocks (6)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Clocks and schedules table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.4fr) 140px minmax(0, 2fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Setting"}
                        </span>
                        <span role={"cell"}>
                          {"Kept by"}
                        </span>
                        <span role={"cell"}>
                          {"Value"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," clocks ")).map((__it, __i) => { const v12 = { ...v, "w": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.4fr) 140px minmax(0, 2fr)","gap":"var(--sp-4)","alignItems":"start","minHeight":"44px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["padding-top: var(--sp-1); color: "," w.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," w.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," w.lead ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," w.keeper ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {T(v12," w.text ")}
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
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Related (7)"}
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
                      <div style={{"display":"flex","flexDirection":"column","paddingBottom":"var(--sp-2)"}}>
                        {"\n            "}
                        {Arr(R(v," others ")).map((__it, __i) => { const v13 = { ...v, "o": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={R(v13," o.href ")} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.4fr) 130px minmax(0, 2fr) 16px","gap":"var(--sp-4)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," o.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," o.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," o.keeper ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-body)"}}>
                                {T(v13," o.a ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-link)","display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"arrow-right"} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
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
const state = this.props.state ?? "main";
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", true),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const head = "var(--text-heading)", warn = "var(--text-accent)", ok = "var(--text-success)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const S = (step, who, visit, limit, note, hi) => ({
  step, who, kind: visit ? "Visit (+1 d)" : "Desk", kIcon: visit ? "map-pin" : "clock",
  limit, note, limInk: hi ? warn : head
});
const HR = (ids, group, text) => ({ ids, group, text });
const RL = (k, v) => ({ k, v });
const steps = [
  S("Design first version (one shot, SDR included)", "Design agency", false, "10 days", "3D, GFC and BOQ Excel parsed; design dot ends at RC accept"),
  S("Design back and forth until final", "Retail Coordinator, agency", false, "3 days max", "Draws from 5 d buffer (43 d fixed); no separate RC limit", true),
  S("Project Head direction (2nd design return)", "Project Head", false, "1 day", "After 2nd design return"),
  S("Confirm occupied-store access", "PM", false, "1 day", "Within 1 day of agency request"),
  S("Request GC ₹6 lakh advance PI (2.B)", "PM", false, "1 day", "Main civil & interiors vendor only; no PO pool"),
  S("GC uploads advance PI (2.C)", "GC vendor", false, "2 days", "Excel, PDF or image parsed for one-tap confirm"),
  S("Pass GC PI to Finance tracker (2.D)", "PM", false, "1 day", "Pass-through to Finance tracker; no payment promise"),
  S("Design pack released (2.F)", "Retail Coordinator", false, "1 day", "Inside 5-day buffer; no Design PO or fee"),
  S("PM reviews design pack (2.G)", "PM", true, "3 days", "Outside design dot; done = Design ready for 30-day clock"),
  S("TDD Part B (1.3)", "PM", true, "3 days", "Site inspection"),
  S("TDD Part C decision (1.4)", "Each approver", false, "1 day", "Side by side; CFO only when risk exists"),
  S("Confirm landlord handover (1.7)", "PM", true, "1 to 2 days", "Green D1, amber D2, red after; camera first", true),
  S("Resolve refused landlord handover (1.7)", "Hunting member", false, "2 days", "Goes to hunter who added site; waits if away; escalates to RH", true),
  S("Priced BOQ & store estimate (3.1 to 3.3)", "PM", false, "1 day", "Matches parsed BOQ to rate cards; 1-tap submit"),
  S("Non-RC item pricing (3.B)", "Procurement", false, "2 days", "Before capex; wait excluded from 3.3 clock"),
  S("Capex approval (3.4)", "VP of Projects or CEO", false, "1 day", "Below ₹12 lakh CPO, at/above CEO; triggers no in-tool PO"),
  S("External PO Excel upload (3.6)", "Procurement / Finance", false, "3 days", "POs made outside; item-wise Excel proof tracks every BOQ item", true),
  S("Construction (Day 1 to Day 16)", "Vendor", true, "16 days", "39 activities, 5 phases, 5 hold points (Days 1, 6, 12, 14, 16) + Day 16 sign-off"),
  S("Delay claim decided (4.J)", "PM", false, "2 days", "PM decides in 2 d (incl. Weather); vendor has no submit limit"),
  S("Admin takeover check (5.1)", "City FM", true, "2 days", "Camera first; inside 5-day buffer"),
  S("Retail takeover check (5.2)", "Retail rep", true, "2 days", "Camera first; ends 30-day Retail handover clock"),
  S("Walkthrough video and photos (5.3)", "PM", true, "2 days", "Camera first; inside 5-day buffer"),
  S("Snags closed (5.A)", "PM", true, "7 days", "1 week for non-critical (batch close); critical has no limit"),
  S("Go-live decision (5.6)", "City Head", false, "1 day", "Inside 5-day buffer"),
  S("Final bill & JMR uploaded (6.A)", "Vendor", false, "15 days", "Excel, PDF or image parsed in tool; no row typing"),
  S("Bill ratified & passed to Finance (6.C, 6.D)", "PM", false, "7 days", "Signed JMR attached; passed to Finance tracker, no promise"),
  S("Handover document submitted (6.H)", "PM", false, "7 days", "From go-live"),
  S("City FM signs handover document (6.I)", "City FM", false, "3 days", "Signs to take custody; no automatic unsigned Day-7 transfer", true),
  S("Undo Cancelled or Closed (Store page)", "Retail Head", false, "1 day", "Restores prior state and lists actions that already ran", true),
  S("User add, remove or role change", "Tool admin", false, "1 day", "Same day if open work blocked; raised by reporting manager", true),
  S("Join or leave Monday pack readers", "Tool admin", false, "1 day", "Staff or reporting manager asks on Programme packs", true)
];
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16,
  stepCount: String(steps.length),
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  stepOpts: [
    "External PO upload (3.6, 3 d)",
    "City FM sign (6.I, 3 d)",
    "House rule H23",
    "TDD Part C (1 d)",
    "Build (16 d)"
  ],
  figures: [
    { label: "Store plan", value: "43 d", sub: "16 d build, 5 d buffer", ink: head, href: "#limits", tipAbout: "43-day store plan", tipTitle: "43-day store plan", tipText: "10 d design, 5 d Ch 3 (estimate, capex, external POs), 16 d build, 7 d snag and 5 d buffer (draft split). Design rework draws from buffer.", ...cell(0) },
    { label: "Site to Retail", value: "30 d", sub: "Handover to Retail", ink: warn, href: "#limits", tipAbout: "30-day clock", tipTitle: "30-day maximum clock", tipText: "Starts at the later of PM pack review done (Design ready) and confirmed landlord handover; ends at Retail takeover.", ...cell(1) },
    { label: "Day limits", value: String(steps.length), sub: "Active (v1)", ink: ok, href: "#limits", tipAbout: "Editable day limits", tipTitle: "VP of Projects keeps v1", tipText: "VP of Projects edits limits here with reason and effective date; no second approver. Running stores keep the limits they started with.", ...cell(2) },
    { label: "House rules", value: "27", sub: "H1-H27 (Rules drawer)", ink: ok, href: "#house-rules", tipAbout: "House rules list", tipTitle: "House rules (H1 to H27)", tipText: "VP of Projects keeps H1 to H27 versioned with reason and effective date. Every screen's closed Rules drawer reads the active saved version.", ...cell(3) }
  ],
  houseRules: [
    HR("H1, H20, H25, H27", "Clocks & calendar", "Time ladder (2 d decide, 1 d routine, same day blocking); calendar days only; visit steps +1 d; versioned day limits."),
    HR("H2, H19, H26", "Numbers & health", "Figures show period, data date, source link and readers; median & 90th pct + count (no averages); store counts only."),
    HR("H3, H4, H9", "Claims & returns", "Claims show who, when and proof; point-by-point return (escalates after 2); multi-approver turns stay separate."),
    HR("H5, H6, H7, H8", "Screen behaviour", "Show who holds work and by when; 4 states (main, empty, failed, offline); one-tap main/batch acts; shared Ask/Export/Proof."),
    HR("H10, H11", "Scope & freeze", "Between-visit upkeep faults designed apart; list of needs stays frozen."),
    HR("H12, H17", "Stage line", "7 stages + rent-free band on every store view; dot colour judged apart from project line; colour never stands alone."),
    HR("H13, H14", "Photos & camera", "Request correction only on daily photos; strict camera-first (no result before photo) on quality, takeovers, walkthrough, FM visit."),
    HR("H15, H16, H18", "Master & cutover", "Versioned saves with reason and effective date; running stores pin start versions; open stores & carry-over POs load at go-live."),
    HR("H21, H22, H23, H24", "Escalation, plan & drawer", "Late tasks route to reporting manager (wait if away); 43 d plan (16 d build, 5 d buffer draft); closed Rules drawer reads live H1-H27.")
  ],
  steps,
  clocks: [
    { icon: "chevrons-up", ink: head, lead: "Returns before escalation", keeper: "Project Head", text: "2 returns before escalation; late-task reminder and escalation ladder." },
    { icon: "ruler", ink: head, lead: "Property engineering limits", keeper: "Project Head", text: "5 kW load, 10 ft height, 350 sq ft area, 12 ft frontage." },
    { icon: "mail", ink: head, lead: "Monday pack & readers group", keeper: "VP of Projects / Tool admin", text: "Auto-sent Monday 09:00 IST (monthly day 1); staff with login only, 1 d request." },
    { icon: "smartphone", ink: head, lead: "Outside phone sign-in & retries", keeper: "Tool admin", text: "30 days signed in (ends on PM removal). Delivery retries: draft 3 before final failure." },
    { icon: "clipboard-check", ink: warn, lead: "No-limit reminders (6 steps)", keeper: "VP of Projects", text: "3-day reminders: handover conditions, agreement signed, Section K, NDC, asset mods and closed-store assets." },
    { icon: "calendar-off", ink: warn, lead: "Reporting manager away or unset", keeper: "System rule", text: "Away owner routes to reporting manager; if manager is away or unset, task waits there." }
  ],
  others: [
    { icon: "hard-hat", name: "List: Construction schedule", keeper: "Project Head", a: "16-day build, 39 activities, 5 phases, 5 hold points; Excel parsed.", href: "MasterListSchedule.dc.html" },
    { icon: "indian-rupee", name: "List: Rate list", keeper: "Procurement", a: "Per-vendor rates parsed from Excel/PDF/image; end date optional.", href: "MasterListRateList.dc.html" },
    { icon: "briefcase", name: "List: Vendors & emails", keeper: "Procurement", a: "Build vendors and design agency; Excel/PDF/image parsed.", href: "MasterListVendors.dc.html" },
    { icon: "file-text", name: "Settings: PO types & upload limit", keeper: "Procurement", a: "12 active PO types and 3-day external PO Excel upload limit.", href: "MasterRates.dc.html" },
    { icon: "wallet", name: "Settings: Money & points", keeper: "VP of Projects & PH", a: "Watched thresholds (miss 3, PM 6, at risk 2 d), capex, delay reasons.", href: "MasterMoney.dc.html" },
    { icon: "map-pin", name: "Settings: Cities & design", keeper: "Retail Head", a: "Design rule book, file kinds, opening targets, auto Store IDs.", href: "MasterDesign.dc.html" },
    { icon: "wrench", name: "Settings: Upkeep", keeper: "Central FM & PM", a: "QR re-checks, upkeep calendar, paint, repeat fault window.", href: "MasterUpkeep.dc.html" }
  ],
  rules: [
    RL("Version pinning", "PM confirms start dates once; running stores keep the day-limits and 16-day schedule template versions they started with."),
    RL("Corrections after save", "Saving a corrected dated version lists stores that used the wrong limit so people can fix them; earlier versions stay readable."),
    RL("Portal & upload rule", "Tvastar never issues POs or makes payment promises. Master files upload as Excel, PDF or image for one-tap save, or show Could not read this file."),
    RL("Calendar days (IST)", "Every limit runs continuously in calendar days in IST with no company holiday list.")
  ]
};
}
}

export default MasterCalendar
