// GENERATED from "specs/007-tvastra-ch3/design/canvas/Ch3ProcTrackerDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch3ProcTrackerDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, EmptyState, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch3ProcTrackerDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1860}

class Ch3ProcTrackerDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1860px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"procurement"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Procurement tracker"} breadcrumbs={Tc(v,"Stores / Southgate 2 / Procurement tracker")} subtitle={R(v," subtitle ")} />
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
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Could not read this file"}>
                        {"The uploaded PO Excel could not be read or saved. Check columns and try again; prior parsed rows are kept on this device."}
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
                    <span style={{"flexShrink":"0","width":"26px","color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline (10:40 IST)."}
                      </span>
                      {" Uploading PO Excels, passing requirements, recording advances and cancelling POs need a connection."}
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
                      {"Requirements not passed yet."}
                    </span>
                    {" Starts after capex approval."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"shopping-cart"} title={"Waiting for capex approval"}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"After capex approval, PM passes approved requirements (3.5). Upload item-wise PO Excels within 3 days (3.6)."}
                      </p>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasRows ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"1 PO late; C&I PO parsed."}
                      </span>
                      {" 52/58 BOQ uploaded; 6 missing."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"check"} disabled={R(v," isOffline ")}>
                        {"Confirm parsed PO"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                      {"\n          "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                              {T(v12," s.date ")}
                            </span>
                            {"\n              "}
                            <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                              {"\n                "}
                              <span style={S(Rs(v12,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                              {"\n                "}
                              <span style={S(Rs(v12,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                              {T(v12," s.name ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                              {T(v12," s.note ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <details className={"tv-fold"}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span>
                          {"What the colours mean"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <div style={{"position":"relative","width":"100%","height":"18px"}}>
                          {"\n              "}
                          <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Rent-free loss:"}
                            </span>
                            {" 4 days gone before handover; build ends 3 days after rent starts."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 3 of 5 d left"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"\n              "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                <span style={S(Rs(v14,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                {T(v14," k.word ")}
                              </span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <span>
                            {"Line: "}
                            <span style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                              {"past usual pace, within max"}
                            </span>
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
                  <div role={"group"} aria-label={"Packages by state"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
                                {T(v11," c.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; color: "," c.subInk ",""]))}>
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
                  <div role={"group"} aria-label={"Actions and filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"160px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"160px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"This quarter"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} disabled={R(v," isOffline ")}>
                        {"Upload PO Excel"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"arrow-right"} disabled={R(v," isOffline ")}>
                        {"Pass requirements (3.5)"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"#records"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Record advance"}
                    </a>
                    {"\n        "}
                    <a href={"Ch3PoMetadataDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"PO panel"}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"boq-coverage"} aria-label={"Parsed PO lines and BOQ coverage"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"BOQ coverage & parsed lines (52/58)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Parsed PO lines"} title={"Upload Excel, confirm 1 tap"} text={"Upload an externally issued item-wise PO Excel (3.6) with no row typing. Unreadable files flag to upload again; replacements keep dated version history."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"BOQ item PO coverage table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.35fr) 120px 84px minmax(0, 1.3fr) 216px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"BOQ item"}
                        </span>
                        <span role={"cell"}>
                          {"Package"}
                        </span>
                        <span role={"cell"}>
                          {"BOQ qty"}
                        </span>
                        <span role={"cell"}>
                          {"Parsed PO Excel line"}
                        </span>
                        <span role={"cell"}>
                          {"PO status"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," boqItems ")).map((__it, __i) => { const v12 = { ...v, "b": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.35fr) 120px 84px minmax(0, 1.3fr) 216px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["color: "," b.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," b.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," b.item ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," b.pkg ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {T(v12," b.boqQty ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["color: "," b.lineInk ",""]))}>
                              {T(v12," b.parsedLine ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Badge tone={R(v12," b.tone ")}>
                                {T(v12," b.status ")}
                              </__DS.Badge>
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
                  <section id={"records"} aria-label={"Packages"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Packages (6)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Procurement packages table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.25fr) 110px minmax(0, 1.5fr) 120px minmax(0, 1.25fr) 115px","gap":"var(--sp-4)","padding":"0 0 var(--sp-2) 1.5px","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Package"}
                        </span>
                        <span role={"cell"}>
                          {"Passed (3.5)"}
                        </span>
                        <span role={"cell"}>
                          {"PO Excel & BOQ items (3.6)"}
                        </span>
                        <span role={"cell"}>
                          {"PO & date"}
                        </span>
                        <span role={"cell"}>
                          {"Advance (3.7)"}
                        </span>
                        <span role={"cell"}>
                          {"Planned"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"rowgroup"} style={S(Rs(v12,["border-top: 1px solid var(--border-subtle); border-left: 1.5px solid "," r.edge ",""]))}>
                            {"\n              "}
                            {R(v12," r.isGroup ") ? (<>
                              <div style={{"display":"flex","alignItems":"center","minHeight":"40px","paddingLeft":"var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," r.group ")}
                              </div>
                            </>) : null}
                            {"\n              "}
                            {R(v12," r.isRow ") ? (<>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"#open"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.25fr) 110px minmax(0, 1.5fr) 120px minmax(0, 1.25fr) 115px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={S(Rs(v12,["padding-top: var(--sp-1); padding-left: var(--sp-2); color: "," r.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {R(v12," r.isSel ") ? (<>
                                    <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                      {T(v12," r.act ")}
                                    </span>
                                  </>) : null}
                                  {R(v12," r.notSel ") ? (<>
                                    <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                                      {T(v12," r.act ")}
                                    </span>
                                  </>) : null}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v12," r.vendor ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                  <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                    {T(v12," r.reqDate ")}
                                  </span>
                                  <span style={S(Rs(v12,["color: "," r.slaInk ",""]))}>
                                    {T(v12," r.sla ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                  <span style={S(Rs(v12,["font-weight: 700; color: "," r.stInk ",""]))}>
                                    {T(v12," r.status ")}
                                  </span>
                                  <span style={{"color":"var(--text-body)"}}>
                                    {T(v12," r.need ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                  <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.po ")}
                                  </span>
                                  <span style={{"color":"var(--text-muted)"}}>
                                    {T(v12," r.poDate ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                  <span style={{"color":"var(--text-heading)"}}>
                                    {T(v12," r.adv ")}
                                  </span>
                                  <span style={{"color":"var(--text-muted)"}}>
                                    {T(v12," r.advNote ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                  <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.planned ")}
                                  </span>
                                  <span style={{"color":"var(--text-muted)"}}>
                                    {"Actual: none"}
                                  </span>
                                </span>
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </>) : null}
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
                  <section aria-label={"Cancelled PO and held advance"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      <span>
                        {"Cancelled PO (1)"}
                      </span>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Cancel PO and adjust advance"} title={"Procurement cancel flow"} text={"Procurement only. Cancel sets 3104 Cancelled with a reason; adjusting links held advances to the next uploaded PO."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </h2>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"PO-20409"}
                        </span>
                        {Tc(v," · ₹6L held")}
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <a href={"../../013-tvastra-reports/design/canvas/PaymentsReportDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Payments"}
                        </a>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"ban"} disabled={R(v," isOffline ")}>
                            {"Cancel PO"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"check"} disabled={R(v," isOffline ")}>
                            {"Advance adjusted"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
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
const st = this.props.state ?? "main";
const head = "var(--text-heading)", G = "var(--text-success)", R = "var(--text-danger)", A = "var(--text-accent)", N = "var(--border-strong)", muted = "var(--text-muted)", body = "var(--text-body)", none = "var(--surface-page)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, N, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 3, isDone = i < 3, c = inks[i];
  return {
    date: d, dateInk: i > 3 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 3 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 3 ? "1" : "0.35",
    ring: isCur ? c : muted, name: names[i],
    nameInk: isCur || isEnd ? head : muted, note: isCur ? "2 d" : ""
  };
});
const grp = (g) => ({ isGroup: true, isRow: false, group: g, edge: none });
const row = (o) => Object.assign({ isGroup: false, isRow: true, group: "", edge: none, isSel: false, notSel: true, stInk: head, slaInk: muted }, o);
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", hasRows: st !== "empty",
  subtitle: st === "empty" ? "Southgate 2, Bengaluru · Tue 24 Nov 2026, 10:40 IST" : "Southgate 2, Bengaluru · 6 packages · 52 of 58 BOQ items PO uploaded · Tue 24 Nov 2026, 10:40 IST",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  vendorOpts: ["All vendors"],
  periodOpts: ["This quarter"],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  counts: [
    { label: "BOQ covered", n: "52/58", icon: "clipboard-check", ink: A, sub: "6 missing", subInk: muted, href: "#boq-coverage", hasTip: true, tipAbout: "BOQ item PO coverage", tipTitle: "Uploaded means sent", tipText: "Every BOQ item shows PO uploaded (sent) or PO not uploaded (not sent). Missing upload means that PO has not been sent.", ...cell(0) },
    { label: "Late (>3 d)", n: "1", icon: "alarm-clock", ink: R, sub: "HVAC (+1 d)", subInk: muted, href: "#records", hasTip: true, tipAbout: "Late PO flag", tipTitle: "3-day upload limit", tipText: "POs are made outside Tvastar and uploaded as item-wise Excel proof within 3 calendar days of step 3.5. Late flags alert Procurement Head, Project Head and VP of Projects.", ...cell(1) },
    { label: "POs uploaded", n: "4/6", icon: "check", ink: G, sub: "1 parsed", subInk: muted, href: "#records", hasTip: true, tipAbout: "Uploaded PO proof", tipTitle: "No tool-made POs", tipText: "Tvastar never generates, numbers or sends POs. Finance or Procurement uploads the item-wise PO Excel made outside; Tvastar parses lines for 1-tap confirm.", ...cell(2) },
    { label: "Advances", n: "3/6", icon: "hourglass", ink: A, sub: "1 partial", subInk: muted, href: "#records", hasTip: true, tipAbout: "Advance pass-through", tipTitle: "Pass-through, no promise", tipText: "Package advance PIs are parsed and passed to the Finance tracker (3.7). Finance pays outside and records UTR or zero advance with no payment promise.", ...cell(3) }
  ],
  boqItems: [
    { icon: "file-check", ink: G, item: "Vitrified floor tiling, 400 sq ft", pkg: "Civil & interiors", boqQty: "400 sq ft", parsedLine: "southgate-ci-po-4471.xlsx · 400 sq ft @ ₹1,050", lineInk: body, status: "PO uploaded (sent)", tone: "success" },
    { icon: "file-check", ink: G, item: "Gypsum ceiling and partition", pkg: "Civil & interiors", boqQty: "200 sq ft", parsedLine: "southgate-ci-po-4471.xlsx · 200 sq ft @ ₹730", lineInk: body, status: "PO uploaded (sent)", tone: "success" },
    { icon: "alarm-clock", ink: R, item: "Split AC 2T, 5 star (2 units)", pkg: "HVAC", boqQty: "2 nos", parsedLine: "No PO file uploaded (+1 day late)", lineInk: R, status: "PO not uploaded (not sent)", tone: "danger" },
    { icon: "triangle-alert", ink: R, item: "4-channel CCTV kit", pkg: "CCTV", boqQty: "1 set", parsedLine: "Could not read southgate-cctv-po-scan.xlsx: missing item code column", lineInk: R, status: "PO not uploaded (not sent)", tone: "danger" },
    { icon: "check", ink: G, item: "LED fascia & pylon signage", pkg: "Signage", boqQty: "1 set", parsedLine: "southgate-signage-po-4475.xlsx · 1 set @ ₹60,000", lineInk: body, status: "PO uploaded (sent)", tone: "success" }
  ],
  rows: [
    grp("Needs action"),
    row({ icon: "file-check", ink: G, edge: head, isSel: true, notSel: false, act: "Civil and interiors", vendor: "Civil vendor", reqDate: "Fri 20 Nov", sla: "On time", status: "Parsed · confirm 1 tap", need: "southgate-ci-po-4471.xlsx: 42/42 BOQ items parsed (₹6,20,000).", po: "PO-4471", poDate: "Sat 21 Nov", adv: "GC ₹6L paid (Ch 2)", advNote: "UTR 43182910 · reused", planned: "Fri 18 Dec" }),
    row({ icon: "alarm-clock", ink: R, act: "HVAC", vendor: "HVAC vendor", reqDate: "Fri 20 Nov", sla: "+1 d late", slaInk: R, status: "PO not uploaded (not sent)", stInk: R, need: "0 of 4 BOQ items covered. Late alert sent to Heads & VP.", po: "Missing", poDate: "Due Mon 23 Nov", adv: "Waiting for PO", advNote: "Not passed yet", planned: "Wed 9 Dec" }),
    row({ icon: "triangle-alert", ink: R, act: "CCTV", vendor: "CCTV vendor", reqDate: "Sun 22 Nov", sla: "Due Wed 25 Nov", status: "Could not read file", stInk: R, need: "southgate-cctv-po-scan.xlsx failed parse; 0 of 2 items. Upload again.", po: "Not sent", poDate: "Re-upload", adv: "Waiting for PO", advNote: "Not passed yet", planned: "Fri 4 Dec" }),
    row({ icon: "triangle-alert", ink: A, act: "UPS", vendor: "UPS vendor", reqDate: "Fri 20 Nov", sla: "On time", status: "PO uploaded (sent)", need: "southgate-ups-po-4474.xlsx: 4/4 BOQ items parsed.", po: "PO-4474", poDate: "Sat 21 Nov", adv: "₹1L of ₹1.5L synced", advNote: "Partial · holds 4.S", planned: "Fri 4 Dec" }),
    grp("PO uploaded"),
    row({ icon: "check", ink: G, act: "Signage", vendor: "Signage vendor", reqDate: "Sat 21 Nov", sla: "On time", status: "PO uploaded (sent)", need: "southgate-signage-po-4475.xlsx: 3/3 BOQ items parsed (₹60,000).", po: "PO-4475", poDate: "Tue 24 Nov", adv: "Zero advance", advNote: "Recorded by Finance", planned: "Fri 11 Dec" }),
    row({ icon: "check", ink: G, act: "IT", vendor: "IT vendor", reqDate: "Sat 21 Nov", sla: "On time", status: "PO uploaded (sent)", need: "southgate-it-po-4476.xlsx: 3/3 BOQ items parsed (₹1,10,000).", po: "PO-4476", poDate: "Mon 23 Nov", adv: "Paid synced", advNote: "UTR 43209412 · no promise", planned: "Fri 11 Dec" })
  ],
  rules: [
    RL("Step 3.5 & build gate (4.S)", "PM passes approved requirements (3.5) after capex approval. All POs (3.6) and recorded advances (3.7) close Chapter 3 and open Construction schedule (4.S)."),
    RL("Ch 2 GC advance & Sheets", "The Chapter 2 ₹6 lakh GC advance reuses automatically without double counting. Tvastar writes matching procurement and finance Sheet rows after in-tool entries."),
    RL("Visibility & calendar days (IST)", "Projects and Procurement see PO lines; others see number, date and status only. Every limit counts calendar days in IST; no holiday list."),
    RL("Live connection & offline", "Offline drafts autosave, but uploading PO Excels (3.6), passing requirements (3.5), recording Finance advances (3.7) and cancelling POs require a live connection.")
  ]
};
}
}

export default Ch3ProcTrackerDesk
