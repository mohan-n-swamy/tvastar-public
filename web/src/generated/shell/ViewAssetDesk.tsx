// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewAssetDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewAssetDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, ExportMenu, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './ViewAssetDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1602}

class ViewAssetDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1602px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"fm"} header={"Tvastar"} footer={"Central FM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Asset view"} subtitle={"Central FM · Bengaluru · 5 stores · Tue 24 Nov 2026, 10:40 IST"} />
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
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Last loaded assets stay below. Your search and filters are kept."}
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
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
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
                      {" Showing last loaded register from Tue 24 Nov, 10:40 IST."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No assets match these filters."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"package"} title={"No assets in this view"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"Store asset register, transfers, disposals and verification appear here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"}>
                          {"Clear filters"}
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
                  <div role={"group"} aria-label={"Filters"} style={{"borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-4)","display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOptions ")} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOptions ")} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOptions ")} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOptions ")} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Export register"} title={"Authorised register export"} text={"Exports authorised register fields including PO number, invoice and cost without tax. Commercial PO files stay restricted to Projects and Procurement."} side={"top"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"148 assets, 4 pending verification."}
                    </span>
                    {Tc(v," Start with Northwood 1.")}
                  </p>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1","minWidth":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Find an asset"} icon={"search"} placeholder={"Asset ID, store, vendor, PO or invoice number"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"md"} icon={"search"}>
                        {"Find asset"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Register summary"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                            {R(v11," c.hasTip ") ? (<>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} side={"top"} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                              {"\n              "}
                            </>) : null}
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
                  <section id={"stores"} aria-label={"Register by store"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Register by store (5)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Register by store table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) minmax(0, 1.4fr) minmax(0, 1.5fr) minmax(0, 1.2fr) 120px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Assets"}
                        </span>
                        <span role={"cell"}>
                          {"Held by"}
                        </span>
                        <span role={"cell"}>
                          {"Re-check"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Pending"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," stores ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#register"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) minmax(0, 1.4fr) minmax(0, 1.5fr) minmax(0, 1.2fr) 120px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," s.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," s.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," s.store ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," s.counts ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," s.hold ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," s.task ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," s.statusInk ",""]))}>
                              {T(v12," s.status ")}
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
                  <section id={"register"} aria-label={"Assets in register"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Assets in register (4 of 148)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"PO fields in register"} title={"PO visibility"} text={"Central FM, City FM and Finance see store, vendor, PO number and invoice here. Central FM sees PO values in the handover doc; PO files stay restricted to Projects and Procurement."} side={"top"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Assets table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1.1fr) minmax(0, 1.8fr) 110px","gap":"var(--sp-4)","padding":"0 0 var(--sp-2) var(--sp-3)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Asset"}
                        </span>
                        <span role={"cell"}>
                          {"Store & vendor"}
                        </span>
                        <span role={"cell"}>
                          {"PO & invoice"}
                        </span>
                        <span role={"cell"}>
                          {"Latest"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Status"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," assets ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#detail"} style={S(Rs(v12,["display: grid; grid-template-columns: 26px minmax(0, 1.5fr) minmax(0, 1.2fr) minmax(0, 1.1fr) minmax(0, 1.8fr) 110px; gap: var(--sp-4); align-items: center; min-height: 48px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-top: 1px solid var(--border-subtle); border-left: 1.5px solid "," a.mark ","; border-bottom: 0; text-decoration: none; color: var(--text-body)"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," a.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," a.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," a.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," a.store ")}
                              {" · "}
                              {T(v12," a.vendor ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," a.po ")}
                              {" · "}
                              {T(v12," a.inv ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," a.latest ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," a.statusInk ",""]))}>
                              {T(v12," a.status ")}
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
                  <section id={"changes"} aria-label={"Transfers and disposals"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Transfers & disposals (3)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Transfers and disposals table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) minmax(0, 1.4fr) minmax(0, 1.3fr) minmax(0, 1.2fr) 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Record"}
                        </span>
                        <span role={"cell"}>
                          {"Route & reason"}
                        </span>
                        <span role={"cell"}>
                          {"Approval"}
                        </span>
                        <span role={"cell"}>
                          {"Proof"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Status"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," changes ")).map((__it, __i) => { const v12 = { ...v, "ch": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#detail"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) minmax(0, 1.4fr) minmax(0, 1.3fr) minmax(0, 1.2fr) 110px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," ch.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," ch.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," ch.kind ")}
                              {" · "}
                              {T(v12," ch.id ")}
                              {" ("}
                              {T(v12," ch.name ")}
                              {")"}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," ch.route ")}
                              {" · "}
                              {T(v12," ch.reason ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," ch.ap ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," ch.proof ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," ch.statusInk ",""]))}>
                              {T(v12," ch.status ")}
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
                    <details id={"detail"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {Tc(v,"Selected asset: AST-BLR-0142 (proof & history)")}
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
                      <div style={{"padding":"var(--sp-4) 0","display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)","alignItems":"start"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"AST-BLR-0142 · Sample fridge 1")}
                          </span>
                          {"\n              "}
                          {Arr(R(v," detailFields ")).map((__it, __i) => { const v14 = { ...v, "f": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                  {T(v14," f.label ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                  {T(v14," f.val ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Documents & open transfer"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Handover doc:"}
                            </span>
                            {" Signed Wed 14 Oct (PO values visible inside)."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Invoice & QR photo:"}
                            </span>
                            {" INV-2026-4412, added Mon 12 Oct, 16:20 IST."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"PO 1018 file:"}
                            </span>
                            {" Restricted to Projects and Procurement."}
                          </span>
                          {"\n              "}
                          <span style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Transfer:"}
                            </span>
                            {Tc(v," Northwood 1 to Midtown 3 (spare capacity). Awaits Project Head; returned items go back to the requester.")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Change history (nothing deleted)"}
                          </span>
                          {"\n              "}
                          {Arr(R(v," history ")).map((__it, __i) => { const v14 = { ...v, "h": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," h.date ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                  {T(v14," h.what ")}
                                  {" ("}
                                  {T(v14," h.who ")}
                                  {")"}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <a href={"StoreDesk.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","paddingTop":"var(--sp-2)"}}>
                            {"Open full store asset record"}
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
const good = "var(--text-success)", warn = "var(--text-accent)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cityOptions: ["Bengaluru (5)", "All cities"],
  pmOptions: ["All PMs", "PM, Northwood 1", "PM, Greenwood 6", "PM, Oakridge 5"],
  vendorOptions: ["All vendors", "Cold-chain vendor", "HVAC vendor", "Electrical vendor"],
  periodOptions: ["1 to 24 Nov 2026", "October 2026", "All time"],
  counts: [
    { n: "148", label: "Assets", sub: "5 live stores", ink: head, href: "#register", rule: "0", pad: "0", hasTip: false },
    { n: "4", label: "Pending verification", sub: "City FM check", ink: warn, href: "#register", rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "Asset custody and verification", tipTitle: "Custody and re-checks", tipText: "PM creates entries and prints QR tags. City FM holds custody after signed 3-day handover. City FM runs 2-day takeover and camera-first re-checks." },
    { n: "3", label: "Transfers & disposals", sub: "2 moves · 1 disposal", ink: head, href: "#changes", rule: line, pad, hasTip: true, tipAlign: "right", tipAbout: "Transfers, disposals and closures", tipTitle: "Approvals and store closures", tipText: "Project Head approves transfers and disposals before execution. When Retail Head closes a live store, Central FM moves or writes off assets." }
  ],
  stores: [
    { icon: "store", iconInk: head, store: "Northwood 1", counts: "32 assets · 2 add, 1 move, 1 out", hold: "Central FM since Wed 14 Oct", task: "City FM re-check", status: "2 pending", statusInk: head },
    { icon: "store", iconInk: muted, store: "Oakridge 5", counts: "30 assets · 1 add in Nov", hold: "City FM away till Fri 27 Nov", task: "Reporting Manager", status: "1 pending", statusInk: head },
    { icon: "store", iconInk: head, store: "Greenwood 6", counts: "28 assets · 2 add, 1 move", hold: "Central FM since Fri 2 Oct", task: "City FM re-check", status: "1 pending", statusInk: head },
    { icon: "check", iconInk: good, store: "Parkside 2", counts: "26 assets · 1 add in Nov", hold: "Verified Tue 17 Nov", task: "Done", status: "Verified", statusInk: good },
    { icon: "check", iconInk: good, store: "Westside 4", counts: "32 assets · 0 changes", hold: "Verified Thu 12 Nov", task: "Done", status: "Verified", statusInk: good }
  ],
  assets: [
    { mark: head, icon: "package", iconInk: head, title: "AST-BLR-0142 · Sample fridge 1", store: "Northwood 1", vendor: "Cold-chain", po: "PO 1018", inv: "INV-2026-4412", latest: "Transfer awaits Project Head", status: "Pending", statusInk: warn },
    { mark: "var(--surface-page)", icon: "clipboard-check", iconInk: muted, title: "AST-BLR-0189 · Split AC unit 2", store: "Oakridge 5", vendor: "HVAC", po: "PO 1024", inv: "INV-2026-4590", latest: "Re-check routed to Reporting Manager", status: "Pending", statusInk: head },
    { mark: "var(--surface-page)", icon: "check", iconInk: good, title: "AST-BLR-0104 · Centrifuge 1", store: "Greenwood 6", vendor: "Cold-chain", po: "PO 1009", inv: "INV-2026-4108", latest: "Added 19 Nov, verified 20 Nov", status: "Verified", statusInk: good },
    { mark: "var(--surface-page)", icon: "check", iconInk: faint, title: "AST-BLR-0071 · Reception desk", store: "Northwood 1", vendor: "Electrical", po: "PO 0984", inv: "INV-2026-3812", latest: "Disposal approved 18 Nov, done 20 Nov", status: "Disposed", statusInk: muted }
  ],
  detailFields: [
    { label: "Asset ID", val: "AST-BLR-0142 (QR tag printed)" },
    { label: "Place", val: "Northwood 1, sample room" },
    { label: "Vendor", val: "Cold-chain vendor" },
    { label: "PO number", val: "PO 1018 (sent Fri 2 Oct)" },
    { label: "Invoice", val: "INV-2026-4412 (Mon 12 Oct)" },
    { label: "Verification", val: "Pending, held by City FM" }
  ],
  history: [
    { date: "Mon 12 Oct, 16:20 IST", what: "Initial entry created and QR tag printed", who: "PM" },
    { date: "Wed 14 Oct, 18:05 IST", what: "Handover doc signed; custody moved to Central FM", who: "Central FM" },
    { date: "Mon 23 Nov, 14:10 IST", what: "Transfer to Midtown 3 requested (2 photos)", who: "Central FM" }
  ],
  changes: [
    { icon: "hourglass", iconInk: head, kind: "Transfer", id: "AST-BLR-0142", name: "Sample fridge 1", route: "Northwood 1 to Midtown 3", reason: "Spare capacity", ap: "Held by Project Head", proof: "2 condition photos", status: "Awaiting", statusInk: warn },
    { icon: "check", iconInk: good, kind: "Transfer", id: "AST-BLR-0118", name: "Backup inverter", route: "Greenwood 6 to Parkside 2", reason: "Load upgrade", ap: "Approved Tue 17 Nov", proof: "Signed handover slip", status: "Completed", statusInk: good },
    { icon: "check", iconInk: good, kind: "Disposal", id: "AST-BLR-0071", name: "Reception desk", route: "Northwood 1", reason: "Water damage", ap: "Approved Wed 18 Nov", proof: "Scrap slip & 2 photos", status: "Completed", statusInk: good }
  ],
  rules: [
    R("Search scope", "Searches authorised stores only. Central FM sees all cities; City FM sees own city."),
    R("Audit history", "Every change is logged with proof and nothing is deleted, including closed live stores."),
    R("Calendar days and away routing", "All limits count calendar days in IST. Tasks for an away owner route to their reporting manager.")
  ]
};
}
}

export default ViewAssetDesk
