// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewVendorAgencyDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewVendorAgencyDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, ChartFrame, EmptyState, Icon, LineChart, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './ViewVendorAgencyDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1572}

class ViewVendorAgencyDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1572px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"procurement"} header={"Tvastar"} footer={"Procurement Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Vendor and agency view"} subtitle={"Procurement Head · Bengaluru · 1 Sep to 24 Nov 2026"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-5) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"ViewProcurementDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"shopping-cart"} size={R(v," sixteen ")} />
                      </span>
                      {"Procurement"}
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
                        {"Your change was not saved. What you entered is kept."}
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
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"No signal."}
                      </span>
                      {" Last saved Tue 24 Nov, 10:40 IST. Nothing queued."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <div id={"filters"} role={"group"} aria-label={"Filters"} style={{"borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-4)","display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                  {"\n        "}
                  <div style={{"width":"155px","flexShrink":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"Bengaluru"} />
                    </span>
                  </div>
                  {"\n        "}
                  <div style={{"width":"155px","flexShrink":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"PM"} options={R(v," pmOpts ")} defaultValue={"All PMs"} />
                    </span>
                  </div>
                  {"\n        "}
                  <div style={{"width":"155px","flexShrink":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                    </span>
                  </div>
                  {"\n        "}
                  <div style={{"width":"190px","flexShrink":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"1 Sep to 24 Nov 2026"} />
                    </span>
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No vendors or agencies match this view."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"briefcase"} title={"No vendors or agencies"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"Vendor records, points, agency scores, misses, snags and billing show here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"filter"} onClick={R(v," toFilters ")}>
                          {"Reset filters"}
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
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"3 vendors, 1 flagged:"}
                      </span>
                      {" Vendor 1 (3 repeated misses, flagged bill)."}
                    </p>
                    {"\n        "}
                    <a href={"#vendor-detail"} onClick={R(v," selectV1 ")} style={{"textDecoration":"none","borderBottom":"0","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"md"} iconAfter={"arrow-right"}>
                          {"Inspect Vendor 1"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Summary"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} side={"top"} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," c.href ")} style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," c.ink ","; text-decoration: none; border-bottom: 0"]))}>
                            {T(v11," c.n ")}
                          </a>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," c.sub ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"vendors"} aria-label={"Vendors"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","padding":"var(--sp-2) 0 var(--sp-3)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Vendors (3)"}
                      </h2>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterMoney.dc.html"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Vendor point values v1"}
                        </a>
                        {"\n            "}
                        <span>
                          {"· Saved by Project Head, Mon 23 Nov"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Vendor point values"} title={"Vendor point values"} text={"Kept by Project Head in Settings: Money and points. Shows active version, saver and date, or Not set (kept by Project Head) while awaited."} side={"top"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Vendors table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 2fr) 110px 100px 90px 120px minmax(0, 1.3fr)","gap":"var(--sp-4)","padding":"0 0 var(--sp-2) var(--sp-3)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Vendor"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        <span role={"cell"}>
                          {"Misses"}
                        </span>
                        <span role={"cell"}>
                          {"Snags"}
                        </span>
                        <span role={"cell"}>
                          {"Billed"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Points"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," vendors ")).map((__it, __i) => { const v12 = { ...v, "v": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#vendor-detail"} onClick={R(v12," v.pick ")} style={S(Rs(v12,["display: grid; grid-template-columns: 26px minmax(0, 2fr) 110px 100px 90px 120px minmax(0, 1.3fr); gap: var(--sp-4); align-items: center; min-height: 52px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-top: 1px solid var(--border-subtle); border-left: "," v.mark ","; border-bottom: 0; text-decoration: none; color: var(--text-body)"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," v.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," v.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," v.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Badge tone={R(v12," v.badgeTone ")}>
                                  {T(v12," v.status ")}
                                </__DS.Badge>
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," v.misses ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," v.snags ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," v.billed ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," v.ink ","; text-align: right"]))}>
                              {T(v12," v.pointsVal ")}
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
                  <section id={"vendor-detail"} aria-label={"Selected vendor"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Selected: "}
                      {T(v," d.name ")}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start"}}>
                      {"\n          "}
                      <div role={"table"} aria-label={"Authorised records"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          <span role="cell">{"Authorised records (no tax)"}</span>
                        </div>
                        {"\n            "}
                        {Arr(R(v," d.records ")).map((__it, __i) => { const v13 = { ...v, "rec": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," rec.title ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," rec.note ")}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"table"} aria-label={"Source events and flags"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          <span role="cell">{"Source events & flags"}</span>
                        </div>
                        {"\n            "}
                        {R(v," d.hasFlag ") ? (<>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                              {Tc(v,"Repeated-miss flag: 3 misses (Midtown 3)")}
                            </span>
                            {"\n                "}
                            <span style={{"color":"var(--text-link)","fontWeight":"600"}}>
                              {"Open schedule and delay evidence"}
                            </span>
                            {"\n              "}
                          </a>
                          </span></span>
                          {"\n            "}
                        </>) : null}
                        {"\n            "}
                        {Arr(R(v," d.events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.date ")}
                                {" · "}
                                {T(v13," e.title ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," e.proof ")}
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
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"agencies"} aria-label={"Design agencies"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Design agencies (2)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Design agencies table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) 90px 140px 100px minmax(0, 1.8fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Agency"}
                        </span>
                        <span role={"cell"}>
                          {"Trend"}
                        </span>
                        <span role={"cell"}>
                          {"Score"}
                        </span>
                        <span role={"cell"}>
                          {"Streak"}
                        </span>
                        <span role={"cell"}>
                          {"Latest event"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," agencies ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) 90px 140px 100px minmax(0, 1.8fr)","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"color":"var(--text-heading)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"pencil-ruler"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," a.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Badge tone={"neutral"}>
                                  {T(v12," a.status ")}
                                </__DS.Badge>
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," a.score ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," a.streak ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," a.latest ")}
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
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <section aria-label={"Repeated misses"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Repeated misses (4)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Repeated misses table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"95px minmax(0, 1fr) 90px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"Group"}
                          </span>
                          <span role={"cell"}>
                            {"Name"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Count"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," misses ")).map((__it, __i) => { const v13 = { ...v, "m": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"95px minmax(0, 1fr) 90px","gap":"var(--sp-3)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," m.group ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," m.label ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," m.n ")}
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
                    </section>
                    {"\n        "}
                    <section id={"pricing-trend"} aria-label={"Non-RC pricing time"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"Non-RC pricing time"} subtitle={"Med 1.5 d · p90 2.0 d (18)"} series={R(v," trendSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.LineChart data={R(v," trendData ")} min={R(v," zero ")} max={R(v," three ")} height={R(v," chartH ")} tone={"var(--text-success)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n          "}
                      <a href={"StoreDesk.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Open 18 non-RC records"}
                      </a>
                      {"\n        "}
                    </section>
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
const bad = "var(--text-danger)", good = "var(--text-success)", head = "var(--text-heading)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const st = this.props.state ?? "main";
const sel = (this.state && this.state.sel) || "v1";
const R = (k, v) => ({ k, v });
const rawV = [
  { id: "v1", icon: "triangle-alert", ink: bad, badgeTone: "danger", status: "Flagged", name: "Vendor 1 · Civil & fit-out", misses: "3 misses", snags: "4 open", billed: "₹ 14.2 L", pointsVal: "48 (down from 64)", hasFlag: true,
    records: [
      { title: "Final bill flagged: ₹ 14.2 L (Northwood 1)", note: "4 lines differ from PO · Held by PM · Claimed 22 Nov" },
      { title: "4 open snags (Midtown 3)", note: "Logged 22 Nov with photos · Held by Vendor 1, due 26 Nov" },
      { title: "PO 2026-0418: ₹ 14.2 L (Northwood 1)", note: "Civil & fit-out · Issued Fri 2 Oct 2026" }
    ],
    events: [
      { date: "Wed 18 Nov, 17:10", title: "Oakridge 5: check passed first time", proof: "Signed by PM · Photo proof attached" },
      { date: "Mon 23 Nov, 22:00", title: "Midtown 3: 3 missed daily updates (21 to 23 Nov)", proof: "Recorded by tool · Opens schedule evidence" }
    ]
  },
  { id: "v2", icon: "briefcase", ink: head, badgeTone: "neutral", status: "Not flagged", name: "Vendor 2 · Electrical & HVAC", misses: "1 miss", snags: "2 open", billed: "₹ 9.8 L", pointsVal: "62 (unchanged)", hasFlag: false,
    records: [
      { title: "2 open snags (Greenwood 6)", note: "Logged 21 Nov with photos · Held by Vendor 2, due 27 Nov" },
      { title: "PO 2026-0431: ₹ 9.8 L (Greenwood 6)", note: "Electrical & HVAC · Issued Mon 5 Oct 2026" }
    ],
    events: [
      { date: "Fri 20 Nov, 22:00", title: "Greenwood 6: 1 missed daily update", proof: "Recorded by tool · Opens schedule evidence" }
    ]
  },
  { id: "v3", icon: "briefcase", ink: good, badgeTone: "neutral", status: "Not flagged", name: "Vendor 3 · Plumbing & signboards", misses: "0 misses", snags: "0 open", billed: "₹ 6.4 L", pointsVal: "86 (up from 78)", hasFlag: false,
    records: [
      { title: "PO 2026-0442: ₹ 6.4 L (Southgate 2)", note: "Plumbing & signboards · Issued Tue 13 Oct 2026" }
    ],
    events: [
      { date: "Mon 16 Nov, 15:30", title: "Southgate 2: check passed first time", proof: "Signed by PM · Photo proof attached" }
    ]
  }
];
const vendors = rawV.map((v) => ({ ...v,
  mark: sel === v.id ? "1.5px solid var(--text-heading)" : "1.5px solid var(--surface-page)",
  pick: () => this.setState({ sel: v.id })
}));
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, zero: 0, three: 3, sixteen: 16, chartH: 150,
  vendors,
  d: vendors.find((v) => v.id === sel) || vendors[0],
  selectV1: () => this.setState({ sel: "v1" }),
  toFilters: () => { const e = document.getElementById("filters"); if (e) e.scrollIntoView(); },
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  counts: [
    { n: "1", label: "Flagged", sub: "Score or billing", ink: bad, href: "#vendors", rule: "0", pad: "0", tipAlign: "left", tipAbout: "Flagged vendors", tipTitle: "Causes and chasing", tipText: "Procurement Head records cause, owner and fix-by date on Procurement view. Vendor chasing stays outside Tvastar." },
    { n: "3", label: "Vendors", sub: "No tax", ink: head, href: "#vendors", rule: line, pad, tipAlign: "auto", tipAbout: "Vendor amounts and scorecards", tipTitle: "Operational view", tipText: "All amounts exclude tax. Restricted project-wise scorecards stay in Insights for Project Head, VP of Projects, CEO and CFO." },
    { n: "2", label: "Design agencies", sub: "Score & streak", ink: head, href: "#agencies", rule: line, pad, tipAlign: "right", tipAbout: "Agency score and revisions", tipTitle: "Revision rounds", tipText: "Every round between the Retail Coordinator and design agency counts as a revision. Streak tracks zero-revision runs." }
  ],
  agencies: [
    { name: "Agency 1 · Store design", status: "Down", score: "71 (from 84)", streak: "0", latest: "Mon 23 Nov · Westside 4 v2 (1 rev) · Due today 18:00" },
    { name: "Agency 2 · Store design", status: "Up", score: "92 (from 88)", streak: "4", latest: "Fri 20 Nov · Oakridge 5 passed with no revision" }
  ],
  misses: [
    { group: "Vendor", label: "Vendor 1 · Civil & fit-out", n: "3 misses" },
    { group: "Vendor", label: "Vendor 2 · Electrical & HVAC", n: "1 miss" },
    { group: "Buyer", label: "Procurement civil packages", n: "3 misses" },
    { group: "Buyer", label: "Procurement MEP packages", n: "1 miss" }
  ],
  trendSeries: [ { label: "Median days", colour: "var(--text-success)" } ],
  trendData: [ { label: "Sep", value: 2.1 }, { label: "Oct", value: 1.7 }, { label: "Nov", value: 1.5 } ],
  cityOpts: ["Bengaluru"],
  pmOpts: ["All PMs", "The PM"],
  vendorOpts: ["All vendors", "Vendor 1", "Vendor 2", "Vendor 3"],
  periodOpts: ["1 Sep to 24 Nov 2026", "Last 30 days"],
  rules: [
    R("Company rows and outside people", "Procurement keeps vendor and agency company rows. Assigned PM adds or removes outside people on Users; removal ends the 30-day session at once."),
    R("On-time award and thresholds", "On-time award is construction done within 16 calendar days from site handover; snag days are judged apart. VP of Projects sets watched thresholds."),
    R("Read-only view and time", "Reading records starts no clock and hands nothing off. Non-RC cycle times use median and 90th percentile, never averages. Calendar days, IST.")
  ]
};
}
}

export default ViewVendorAgencyDesk
