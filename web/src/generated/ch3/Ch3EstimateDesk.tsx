// GENERATED from "specs/007-tvastra-ch3/design/canvas/Ch3EstimateDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch3EstimateDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch3EstimateDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2380}

class Ch3EstimateDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2380px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Priced BOQ and store estimate"} breadcrumbs={Tc(v,"Tasks / Parkside 2 / Store estimate")} subtitle={Tc(v,"Parkside 2, Bengaluru · 200 sq ft · Excl. tax · Tue 24 Nov 2026, 10:40 IST")} />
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
                        {"The uploaded Excel, PDF or image could not be read or saved. Check columns and try again; prior parsed values are kept on this device."}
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
                      {" Uploads, submit and approval need a connection."}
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
                      {"No estimate yet."}
                    </span>
                    {" Starts after PM accepts the design pack."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"file-text"} title={"Waiting for accepted design pack"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Matches parsed BOQ to rate cards; Procurement adds non-RC items (2 d); PM adds fixed packages and submits (1 d)."}
                      </p>
                      {"\n          "}
                      <a href={"#early"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"eye"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Open early uploads, marked not approved"}
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showFull ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {Tc(v,"v3 parsed (₹10,80,000, ₹5,400/sq ft).")}
                      </span>
                      {" Submit to VP of Projects."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} disabled={R(v," isOffline ")}>
                        {"Submit store estimate"}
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) "," f.pad ","; border-left: "," f.rule ","; display: flex; flex-direction: column; gap: var(--sp-2)"]))}>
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
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ","; white-space: nowrap"]))}>
                              {T(v11," f.n ")}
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
                  <section id={"uploads"} aria-label={"Upload and parse files"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} disabled={R(v," isOffline ")}>
                            {"Upload priced BOQ / sheet"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} disabled={R(v," yes ")}>
                              {"Request revision"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Request revision"} title={"What returning holds"} text={"VP of Projects or CEO decide in 1 day. Returning holds passing requirements (3.5), PO uploads (3.6), advances (3.7) and construction start (4.S) until revised."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <a href={"#design-pack"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                          </span>
                          {"Design pack"}
                        </a>
                        {"\n            "}
                        <a href={"#gfc"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"ruler"} size={R(v," sixteen ")} />
                          </span>
                          {"GFC"}
                        </a>
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterListRateList.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                          </span>
                          {"Rate list"}
                        </a>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <a href={"#override"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"pencil"} size={R(v," sixteen ")} />
                            </span>
                            {"Override rate"}
                          </a>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Override a matched rate"} title={"Override with reason"} text={"PM may override a matched rate with a recorded reason. Saves as a new version visible to approvers while keeping approved records intact."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Uploaded source files"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.3fr) 150px 150px minmax(0, 1.6fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Uploaded file"}
                        </span>
                        <span role={"cell"}>
                          {"Step"}
                        </span>
                        <span role={"cell"}>
                          {"Parse status"}
                        </span>
                        <span role={"cell"}>
                          {"Parsed result (no typing)"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," uploads ")).map((__it, __i) => { const v12 = { ...v, "u": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.3fr) 150px 150px minmax(0, 1.6fr)","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["color: "," u.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," u.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," u.file ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," u.step ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Badge tone={R(v12," u.tone ")}>
                                {T(v12," u.badge ")}
                              </__DS.Badge>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["color: "," u.subInk ",""]))}>
                              {T(v12," u.note ")}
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
                  <section id={"fixed-pkg"} aria-label={"Package-wise store estimate"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {Tc(v,"Store estimate (3.3 · ₹10,80,000)")}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Package-wise store estimate table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.4fr) 150px 120px 130px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Package"}
                        </span>
                        <span role={"cell"}>
                          {"Source"}
                        </span>
                        <span role={"cell"}>
                          {"Parsed status"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Per sq ft"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Excl. tax"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," packages ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#package"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.4fr) 150px 120px 130px","gap":"var(--sp-4)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," p.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," p.basis ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," p.parsed ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)","textAlign":"right"}}>
                              {T(v12," p.perSqft ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," p.amount ")}
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.4fr) 150px 120px 130px","gap":"var(--sp-4)","alignItems":"baseline","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-default)"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Store total (excl. GST)"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"VP approves (3.4) · Triggers no PO"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                          {Tc(v,"₹5,400")}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                          {Tc(v,"₹10,80,000")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"boq-lines"} aria-label={"Parsed BOQ lines"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {Tc(v,"C&I BOQ (3.1, 3.B · ₹6,20,000)")}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"BOQ Quote vs RC table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) 86px 96px 86px 96px 146px minmax(0, 1.25fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Item"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Quote rate"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Quote amt"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"RC rate"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"RC amt"}
                        </span>
                        <span role={"cell"}>
                          {"Match"}
                        </span>
                        <span role={"cell"}>
                          {"Remarks"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," boqRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) 86px 96px 86px 96px 146px minmax(0, 1.25fr)","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","color":"var(--text-body)"}}>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," r.item ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.meta ")}
                              </span>
                            </div>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","textAlign":"right"}}>
                              {T(v12," r.qRate ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," r.qAmt ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; color: "," r.rcInk ","; text-align: right"]))}>
                              {T(v12," r.rcRate ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.rcInk ","; text-align: right"]))}>
                              {T(v12," r.rcAmt ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Badge tone={R(v12," r.flagTone ")}>
                                {T(v12," r.flag ")}
                              </__DS.Badge>
                            </span>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              <span>
                                {T(v12," r.remark ")}
                              </span>
                              {R(v12," r.hasPast ") ? (<>
                                <a href={"#po"} style={{"fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                                  {T(v12," r.past ")}
                                </a>
                              </>) : null}
                            </div>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) 86px 96px 86px 96px 146px minmax(0, 1.25fr)","gap":"var(--sp-4)","alignItems":"baseline","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-default)"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"BOQ subtotal"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                          {Tc(v,"₹6,40,000")}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                          {Tc(v,"₹6,20,000")}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Parsed RC + Procurement non-RC, excl. GST"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"points"} aria-label={"Returned points"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Returned (2)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Returned points table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"44px minmax(0, 1.1fr) minmax(0, 1.4fr) 170px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"#"}
                        </span>
                        <span role={"cell"}>
                          {"Returned by VP of Projects"}
                        </span>
                        <span role={"cell"}>
                          {"Parsed correction or reply"}
                        </span>
                        <span role={"cell"}>
                          {"Returned"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"44px minmax(0, 1.1fr) minmax(0, 1.4fr) 170px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"1"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Cut flooring to GFC quantity"}
                        </span>
                        {"\n            "}
                        <a href={"#attached"} role={"cell"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                          </span>
                          <span>
                            {"boq-parkside-v3.xlsx parsed (400 sq ft)"}
                          </span>
                        </a>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Mon 23 Nov, 16:10 IST"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"44px minmax(0, 1.1fr) minmax(0, 1.4fr) 170px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"2"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Explain HVAC rate above template"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"Larger unit needed for ceiling height; vendor quote PDF parsed."}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Mon 23 Nov, 16:10 IST"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <section id={"checker"} aria-label={"Checker results"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Checker results (4)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Checker table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.4fr) 150px 84px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"} />
                          <span role={"cell"}>
                            {"Check"}
                          </span>
                          <span role={"cell"}>
                            {"Proof"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Result"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," checks ")).map((__it, __i) => { const v13 = { ...v, "c": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"#proof"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.4fr) 150px 84px","gap":"var(--sp-3)","alignItems":"start","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["color: "," c.ink ","; display: inline-flex; padding-top: var(--sp-1)"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," c.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," c.title ")}
                                </span>
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v13," c.detail ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," c.proof ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-3); font-weight: 700; color: "," c.figInk ","; text-align: right"]))}>
                                {T(v13," c.fig ")}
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
                    {"\n\n        "}
                    <section id={"contracts"} aria-label={"Parsed rate cards"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Rate cards (3)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Rate cards table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 52px minmax(0, 1.2fr) 90px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"Vendor"}
                          </span>
                          <span role={"cell"}>
                            {"Ver"}
                          </span>
                          <span role={"cell"}>
                            {"Validity"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Status"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," contracts ")).map((__it, __i) => { const v13 = { ...v, "rc": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 52px minmax(0, 1.2fr) 90px","gap":"var(--sp-3)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," rc.vendor ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"}>
                                {T(v13," rc.ver ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," rc.dates ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(Rs(v13,["font-weight: 700; color: "," rc.ink ","; text-align: right"]))}>
                                {T(v13," rc.status ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"History (3)"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," history ")).map((__it, __i) => { const v13 = { ...v, "h": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," h.title ")}
                                {" · "}
                                {T(v13," h.fig ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," h.when ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                {T(v13," h.note ")}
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
const R = "var(--text-danger)", G = "var(--text-success)", A = "var(--text-accent)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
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
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showFull: st !== "empty",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  figures: [
    { label: "Store total", n: "₹10,80,000", ink: head, sub: "₹5,400/sq ft, VP", href: "#fixed-pkg", tipAbout: "Store total", tipTitle: "Capex threshold, no auto-PO", tipText: "Whole-store total without tax. VP of Projects approves below ₹12 lakh (1 day); CEO at or above. Approval triggers no PO; PM passes approved requirements (3.5) next.", ...cell(0) },
    { label: "RC matched", n: "57 of 58", ink: head, sub: "1 No RC, 1 expired", href: "#contracts", tipAbout: "Rate card matching", tipTitle: "Parsed rate cards (3.1, 3.B)", tipText: "Parsed BOQ matches parsed Bengaluru rate cards; upload Excel, PDF or image with no row typing. Procurement prices No RC items in 2 days; expired RC stays usable.", ...cell(1) },
    { label: "Checker flag", n: "+14.8%", ink: R, sub: "HVAC, limit 10%", href: "#checker", tipAbout: "Line-by-line checker", tipTitle: "Checker flags only", tipText: "Compares parsed BOQ against GFC legend, nearest 200 sq ft template and past BOQs. Flags >10% overage or clashes; approves nothing and never adds 5% twice.", ...cell(2) },
    { label: "Revisions", n: "1 of 2", ink: head, sub: "2 points answered", href: "#points", tipAbout: "Revisions and direction", tipTitle: "Narrow return review", tipText: "Answer points with uploaded files or replies, no tick boxes. Unchanged approvals stand; Project Head gives direction after 2 revisions without replacing approver.", ...cell(3) }
  ],
  uploads: [
    { icon: "file-check", ink: G, file: "boq-parkside-v3.xlsx", step: "3.1 Priced BOQ", badge: "Parsed", tone: "success", note: "PM, Tue 24 Nov · 58 lines filled; 57 matched to Bengaluru rate cards, 1 No RC priced.", subInk: muted },
    { icon: "file-check", ink: G, file: "fixed-packages-blr-v2.xlsx", step: "3.2 Fixed packages", badge: "Parsed", tone: "success", note: "PM, Tue 24 Nov · 5 fixed-rate packages filled (AC, IT, OSNE, screens, signage: ₹4,60,000).", subInk: muted },
    { icon: "triangle-alert", ink: R, file: "mirror-quote-scan.jpg", step: "3.B No RC quote", badge: "Could not read", tone: "danger", note: "Could not read this file (blurry scan); Procurement replaced with mirror-quote-v2.pdf (Parsed, ₹36,000).", subInk: R }
  ],
  packages: [
    { name: "Civil and interiors", basis: "Parsed BOQ + Bengaluru RC + 1 No RC (3.1, 3.B)", parsed: "58 lines filled", perSqft: "₹3,100", amount: "₹6,20,000" },
    { name: "AC", basis: "Fixed-rate sheet (3.2)", parsed: "Parsed", perSqft: "₹700", amount: "₹1,40,000" },
    { name: "IT", basis: "Fixed-rate sheet (3.2)", parsed: "Parsed", perSqft: "₹550", amount: "₹1,10,000" },
    { name: "OSNE", basis: "Fixed-rate sheet (3.2)", parsed: "Parsed", perSqft: "₹400", amount: "₹80,000" },
    { name: "Display screens", basis: "Fixed-rate sheet (3.2)", parsed: "Parsed", perSqft: "₹350", amount: "₹70,000" },
    { name: "Signage", basis: "Fixed-rate sheet (3.2)", parsed: "Parsed", perSqft: "₹300", amount: "₹60,000" }
  ],
  boqRows: [
    { item: "Vitrified floor tiling, 400 sq ft", meta: "Civil, Area-scaled", qRate: "₹1,100", qAmt: "₹4,40,000", rcRate: "₹1,050", rcAmt: "₹4,20,000", rcInk: head, flag: "RC matched", flagTone: "success", remark: "Cut to GFC 400 sq ft per point 1", hasPast: false, past: "" },
    { item: "Gypsum ceiling and partition", meta: "Civil, Area-scaled", qRate: "₹730", qAmt: "₹1,46,000", rcRate: "₹730", rcAmt: "₹1,46,000", rcInk: head, flag: "RC matched", flagTone: "success", remark: "Matches GFC sheet 3 height", hasPast: false, past: "" },
    { item: "Mirror panel, made to order", meta: "Civil, Special", qRate: "₹36,000", qAmt: "₹36,000", rcRate: "None", rcAmt: "₹36,000", rcInk: R, flag: "No RC", flagTone: "danger", remark: "Parsed from mirror-quote-v2.pdf (Tue 24 Nov)", hasPast: true, past: "Last paid ₹32,000 · Oakridge 5, PO 0412" },
    { item: "Entrance door hardware", meta: "Civil, Fixed", qRate: "₹18,000", qAmt: "₹18,000", rcRate: "₹18,000", rcAmt: "₹18,000", rcInk: A, flag: "Ran out 15 Nov", flagTone: "assigned", remark: "Hardware v1 ran out 15 Nov; usable", hasPast: false, past: "" }
  ],
  checks: [
    { icon: "triangle-alert", ink: R, title: "HVAC above template", detail: "₹1,40,000 vs ₹1,22,000 (₹18,000 over)", proof: "Template line 31", fig: "+14.8%", figInk: R },
    { icon: "info", ink: muted, title: "Fire: not on GFC", detail: "Legend states no fire total", proof: "GFC sheet 4", fig: "Skipped", figInk: muted },
    { icon: "check", ink: G, title: "Quantities within limits", detail: "Flooring 400 sq ft, skirting, lighting, HVAC, CCTV", proof: "GFC sheet 4", fig: "Pass", figInk: G },
    { icon: "check", ink: G, title: "No omissions or clashes", detail: "No copied tabs, wrong area or unmatched lines", proof: "BOQ v3", fig: "Pass", figInk: G }
  ],
  contracts: [
    { vendor: "Civil vendor", ver: "v4", dates: "2 Nov to 31 Jan", status: "Parsed", ink: G },
    { vendor: "HVAC vendor", ver: "v2", dates: "12 Oct, open end", status: "Parsed", ink: G },
    { vendor: "Hardware vendor", ver: "v1", dates: "Ran out 15 Nov", status: "Usable", ink: A }
  ],
  history: [
    { title: "Version 3, parsed", fig: "₹10,80,000", when: "Tue 24 Nov, 10:40 IST", note: "Flooring cut to 400 sq ft (₹40,000 less). Ready for 1-tap submit." },
    { title: "Version 2, sent back", fig: "₹11,20,000", when: "Mon 23 Nov, 16:10 IST", note: "VP of Projects returned 2 points (flooring and HVAC)." },
    { title: "Version 1, parsed", fig: "₹11,40,000", when: "Fri 20 Nov, 11:00 IST", note: "Matched to Bengaluru rate cards without tax." }
  ],
  rules: [
    RL("Portal rule & calendar days", "Tvastar is an information and action portal and never generates, numbers or sends POs. Every limit counts calendar days in IST; no holiday list."),
    RL("Start & 1-day flow", "Starts after PM accepts Design Pack (2.G). PM confirms matched BOQ (3.1), fixed packages (3.2) and submits store estimate (3.3) in 1 day."),
    RL("Vendor grouping & packages", "A BOQ package without its own PO type sits under its supplying vendor; OSNE has its own type. Fixed packages load from parsed rate sheets."),
    RL("Past BOQs & prices", "Past BOQs load once at go-live by Procurement; non-standard areas use nearest 100/200/300 sq ft template. Past item prices are read-only; vendors never see them."),
    RL("Out of office & offline", "Capex approval needs a connection and waits for its named approver when away (does not move to reporting manager). Versions and overrides stay readable.")
  ]
};
}
}

export default Ch3EstimateDesk
