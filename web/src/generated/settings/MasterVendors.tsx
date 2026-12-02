// GENERATED from "specs/012-tvastra-master/design/canvas/MasterVendors.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterVendors"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, DataTable, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterVendors.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1440}

class MasterVendors extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1440px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Procurement"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings: vendor master summary"} subtitle={"Read-only summary · Procurement & PM · Tue 24 Nov 2026, 10:40 IST"} breadcrumbs={"Settings / Vendors"} />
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
                      <__DS.Alert tone={"danger"} title={"Could not load vendor summary"}>
                        {"The vendor master summary could not be loaded. Nothing was changed."}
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
                      {" Editing vendor rows on List: Vendors needs a connection. Summary from 10:40 IST below."}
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
                      {"No vendors loaded yet."}
                    </span>
                    {" Procurement loads the first file on List: Vendors."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"briefcase"} title={"No vendors loaded"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Excel, PDF or image on List: Vendors; Tvastar parses build vendors and the design agency for one-tap save."}
                      </p>
                      {"\n          "}
                      <a href={"MasterListVendors.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open vendor list"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Read-only summary"}
                      </span>
                      {" (sample rows). Edit companies on List: Vendors."}
                    </p>
                    {"\n        "}
                    <a href={"MasterListVendors.dc.html"} style={{"textDecoration":"none","borderBottom":"0","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"}>
                          {"Open vendor list"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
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
                          <a href={"#rows"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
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
                  <section id={"rows"} aria-label={"Vendors as loaded"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Vendors (read-only · 8)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Vendors read-only"} title={"Companies vs outside people"} text={"Procurement maintains vendor and agency company rows on List: Vendors. The assigned PM adds and removes store people; phones stay signed in 30 days and end at once on removal."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Vendors table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.25fr) 104px 86px minmax(0, 0.9fr) 86px minmax(0, 1.6fr)","gap":"var(--sp-3)","padding":"0 0 var(--sp-2) var(--sp-2)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Vendor"}
                        </span>
                        <span role={"cell"}>
                          {"Kind"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        <span role={"cell"}>
                          {"Trades"}
                        </span>
                        <span role={"cell"}>
                          {"Cities"}
                        </span>
                        <span role={"cell"}>
                          {"People and emails"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," vendors ")).map((__it, __i) => { const v12 = { ...v, "v": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#selected-fold"} style={S(Rs(v12,["display: grid; grid-template-columns: 24px minmax(0, 1.25fr) 104px 86px minmax(0, 0.9fr) 86px minmax(0, 1.6fr); gap: var(--sp-3); align-items: start; min-height: 52px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-2); border-top: 1px solid var(--border-subtle); border-bottom: 0; border-left: "," v.rule ","; text-decoration: none; color: var(--text-body); font-size: var(--ft-3); line-height: 1.272"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," v.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," v.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-4); "," v.nSt ",""]))}>
                                {T(v12," v.name ")}
                              </span>
                              {"\n                "}
                              {R(v12," v.noRate ") ? (<>
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-accent)"}}>
                                  {"No live rate rows in city"}
                                </span>
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," v.kind ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-weight: 700; color: "," v.stInk ",""]))}>
                              {T(v12," v.status ")}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," v.trades ")}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," v.cities ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              {Arr(R(v12," v.people ")).map((__it, __i) => { const v16 = { ...v12, "p": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  <span style={{"display":"flex","gap":"var(--sp-2)","alignItems":"center","flexWrap":"wrap"}}>
                                    <span style={{"color":"var(--text-muted)"}}>
                                      {T(v16," p.role ")}
                                    </span>
                                    <span style={{"color":"var(--text-body)"}}>
                                      {T(v16," p.mail ")}
                                    </span>
                                    {R(v16," p.isOwed ") ? (<>
                                      <span style={{"color":"var(--text-danger)","fontWeight":"700"}}>
                                        {"Email owed"}
                                      </span>
                                    </>) : null}
                                  </span>
                                </React.Fragment>
                              ) })}
                              {"\n              "}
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
                  <section id={"links"} aria-label={"Related screens"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Edits and access (3)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Related screens table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," screenLinks ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," s.href ")} style={{"display":"grid","gridTemplateColumns":"280px minmax(0, 1fr) 16px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," s.desc ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-link)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"arrow-right"} size={R(v12," sixteen ")} />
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
                    <details id={"selected-fold"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Selected vendor: HVAC vendor (3 sample rate rows)"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.4fr)","gap":"var(--sp-7)","padding":"var(--sp-3) 0","alignItems":"start"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          {Arr(R(v," detail ")).map((__it, __i) => { const v14 = { ...v, "d": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div style={{"display":"flex","gap":"var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                <span style={{"width":"96px","flexShrink":"0","color":"var(--text-muted)"}}>
                                  {T(v14," d.k ")}
                                </span>
                                <span style={S(R(v14," d.st "))}>
                                  {T(v14," d.v ")}
                                </span>
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.DataTable columns={R(v," rateCols ")} rows={R(v," rateRows ")} />
                          </span>
                          {"\n              "}
                          <a href={"MasterListRateList.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                            </span>
                            {"Open List: Rate list"}
                          </a>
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
                          {"Version history (3 sample)"}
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
                        {Arr(R(v," history ")).map((__it, __i) => { const v13 = { ...v, "h": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," h.when ")}
                                {" · "}
                                {T(v13," h.what ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," h.proof ")}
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
const head = "var(--text-heading)", ok = "var(--text-success)", warn = "var(--text-accent)", bad = "var(--text-danger)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", true),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const mail = "[vendor email]";
const ven = (name, icon, kind, status, trades, cities, people, sel, noRate) => {
  const active = status === "Active";
  return {
    name, icon, kind, status, trades, cities, people, noRate: !!noRate,
    nSt: sel ? "font-weight: 700; color: var(--text-heading)" : "font-weight: 600; color: var(--text-heading)",
    iconInk: active ? head : "var(--text-faint)",
    stInk: active ? ok : "var(--text-muted)",
    rule: sel ? "1.5px solid var(--text-heading)" : "1.5px solid var(--surface-page)"
  };
};
const two = () => [{ role: "Person 1", mail, isOwed: false }, { role: "Person 2", mail, isOwed: false }];
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "Active", n: "7", sub: "6 build, 1 agency", ink: ok, hasTip: false, ...cell(0) },
    { label: "Closed", n: "1", sub: "History kept", ink: head, hasTip: true, tipAbout: "Closed vendors", tipTitle: "Closed, never deleted", tipText: "Retired vendors stay Closed rather than deleted so past stores keep their full historical vendor record.", ...cell(1) },
    { label: "Missing rates", n: "1", sub: "Flagged to Procurement", ink: warn, hasTip: true, tipAbout: "Missing rates", tipTitle: "Missing rate flag", tipText: "Procurement is flagged when an active vendor has trades with no live rate rows in a city.", ...cell(2) },
    { label: "Email owed", n: "1", sub: "Sample person", ink: bad, hasTip: false, ...cell(3) }
  ],
  vendors: [
    ven("HVAC vendor", "briefcase", "Build vendor", "Active", "HVAC", "Bengaluru", [{ role: "Person 1", mail, isOwed: false }, { role: "Person 2", mail: "", isOwed: true }], true, false),
    ven("Civil vendor", "briefcase", "Build vendor", "Active", "Civil and interiors", "Bengaluru", two(), false, false),
    ven("CCTV vendor", "briefcase", "Build vendor", "Active", "CCTV", "Bengaluru", two(), false, true),
    ven("UPS vendor", "briefcase", "Build vendor", "Active", "UPS", "Bengaluru", two(), false, false),
    ven("IT assets vendor", "briefcase", "Build vendor", "Active", "IT assets", "Bengaluru", two(), false, false),
    ven("OSNE vendor", "briefcase", "Build vendor", "Active", "OSNE (PO type 13)", "Bengaluru", two(), false, false),
    ven("Design agency", "pencil-ruler", "Design agency", "Active", "Design (external billing)", "Bengaluru", [{ role: "Architect", mail, isOwed: false }, { role: "Person 2", mail, isOwed: false }], false, false),
    ven("Signage vendor (prior)", "briefcase", "Build vendor", "Closed", "Signage", "Bengaluru", [{ role: "Person 1", mail, isOwed: false }], false, false)
  ],
  detail: [
    { k: "Kind", v: "Build vendor", st: "font-weight: 400; color: var(--text-heading)" },
    { k: "Status", v: "Active", st: "font-weight: 700; color: var(--text-success)" },
    { k: "Trades", v: "HVAC", st: "font-weight: 400; color: var(--text-heading)" },
    { k: "City", v: "Bengaluru", st: "font-weight: 400; color: var(--text-heading)" },
    { k: "People", v: "2 (1 email owed)", st: "font-weight: 700; color: var(--text-danger)" },
    { k: "Version", v: "Version 3 (sample)", st: "font-weight: 400; color: var(--text-heading)" }
  ],
  rateCols: [
    { key: "item", label: "Item", min: 90 },
    { key: "unit", label: "Unit", min: 50 },
    { key: "rate", label: "Rate", min: 70, align: "right" },
    { key: "from", label: "From", min: 80 }
  ],
  rateRows: [
    { item: "Split AC", unit: "nos", rate: "₹42,000", from: "Sample" },
    { item: "Duct work", unit: "sq ft", rate: "₹650", from: "Sample" },
    { item: "Gas top-up", unit: "kg", rate: "₹900", from: "Sample" }
  ],
  screenLinks: [
    { title: "List: Vendors and emails", desc: "Upload Excel, PDF or image; parsed rows confirm in one tap (all fields required).", href: "MasterListVendors.dc.html" },
    { title: "List: Rate list", desc: "Upload Excel, PDF or image by vendor & city (no GST); only end date optional.", href: "MasterListRateList.dc.html" },
    { title: "Users and access", desc: "Tool admin 30-day idle login review and login switch-off.", href: "../../004-tvastra-shared/design/canvas/Users.dc.html" }
  ],
  history: [
    { when: "Sample v1", what: "Procurement saved Version 1", proof: "5 build vendors, 0 failing rows." },
    { when: "Sample v2", what: "Procurement saved Version 2", proof: "Signage marked Closed and kept for past stores." },
    { when: "Sample v3", what: "Procurement added Design agency and OSNE vendor", proof: "7 active, 1 closed, 0 failing rows." }
  ],
  rules: [
    RL("Sign-in method & idle review", "Outside parties sign in by one-time code sent to their permitted email, never mobile number. Tool admin runs a 30-day idle account review in Users."),
    RL("Portal only & design agency", "Tvastar never issues POs or bills. External build POs upload as item-wise Excels; design agency invoicing stays outside Tvastar."),
    RL("Wrong master entry", "Saving a corrected version on List: Vendors lists every store that used the wrong entry so people fix them."),
    RL("Upload, parse & required fields", "Upload Excel, PDF or image on List: Vendors for one-tap save (unreadable files show Could not read this file). Any blank required cell refuses the upload.")
  ]
};
}
}

export default MasterVendors
