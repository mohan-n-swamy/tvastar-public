// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1TddADesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1TddADesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch1TddADesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1545}

class Ch1TddADesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1545px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Hunting team"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"TDD Part A: Property Scout"} subtitle={Tc(v,"Southgate 2, Bengaluru · Hunting (Retail sign-in) · Tue 24 Nov 2026, 10:40 IST")} />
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
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Last change was not saved. Your entries stay on this device."}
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
                      {" 2 photos wait to send. Submit needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","flexWrap":"wrap"}}>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {T(v," answerLead ")}
                    </span>
                    {" "}
                    {T(v," answerRest ")}
                  </p>
                  {"\n        "}
                  {R(v," showMain ") ? (<>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"camera"}>
                        {"Open camera for item 12"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </>) : null}
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"store"} title={"No property scout open"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Start Part A to enter property details, 35 scout items and the 15-document list in one place."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"md"} icon={"plus"}>
                          {"Start Part A"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"list"} aria-label={"Store stages"} style={{"flexGrow":"1","display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                        {"\n            "}
                        {Arr(R(v," stages ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                                {T(v13," s.date ")}
                              </span>
                              {"\n                "}
                              <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                                {T(v13," s.name ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                                {T(v13," s.note ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage line"} title={"Site stage and 43-day plan"} text={"Site work runs before the 43-day plan starts. The 43-day plan covers 10 d design, 5 d buy, 16 d build, 7 d snag and 5 d buffer."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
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
                          <span style={{"position":"absolute","left":"12.5%","width":"6.5%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Landlord wait:"}
                            </span>
                            {" 6 rent-free days gone; handover claimed 22 Nov*, awaiting PM confirmation."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 8 of 8 d · Rent 18 Dec"}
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
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {"within 43-day plan"}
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Scout checks"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Scout checks"} title={"Template and camera proof"} text={"35 scout items and Critical flags load from the Retail Head template. Camera opens first with date, time and location; missing photo or location saves as draft."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#items"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"31 / 35"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"4 open, 2 drafts"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Documents"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#docs"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"12 / 14"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"15-doc list (1 N/A)"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Uploads"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Uploads"} title={"Complete receipt and offline"} text={"Submission counts only when Tvastar confirms receipt of every upload. Saved continuously offline; downloaded work stays for the assignment's life."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"2 sending"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Synced 10:40 IST"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.55fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section id={"items"} aria-label={"Scout items"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Scout items (4 of 35 shown)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Scout items table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 150px 104px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Item"}
                            </span>
                            <span role={"cell"}>
                              {"Recorded"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Status"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," items ")).map((__it, __i) => { const v14 = { ...v, "r": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={R(v14," r.href ")} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 150px 104px","gap":"var(--sp-3)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={S(Rs(v14,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," r.icon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," r.title ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v14," r.note ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                  {T(v14," r.date ")}
                                </span>
                                {"\n                  "}
                                <span style={S(Rs(v14,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.figInk ","; text-align: right"]))}>
                                  {T(v14," r.fig ")}
                                </span>
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"docs"} aria-label={"Document list"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Document list (3 of 15 shown)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Document list table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 150px 104px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"} />
                            <span role={"cell"}>
                              {"Document"}
                            </span>
                            <span role={"cell"}>
                              {"Attached"}
                            </span>
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {"Status"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," docs ")).map((__it, __i) => { const v14 = { ...v, "r": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={R(v14," r.href ")} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 150px 104px","gap":"var(--sp-3)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={S(Rs(v14,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v14," r.icon ")} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," r.title ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v14," r.note ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                  {T(v14," r.date ")}
                                </span>
                                {"\n                  "}
                                <span style={S(Rs(v14,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.figInk ","; text-align: right"]))}>
                                  {T(v14," r.fig ")}
                                </span>
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Property details"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Property details"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Property details"} title={"Entered once and past rejections"} text={"Address, photos, rent and area enter once here; no separate shortlisting step. Confirming address or landlord checks past rejections without blocking."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Property form fields"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-3)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"color":"var(--text-accent)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Past rejection (Fri 14 Aug):"}
                              </span>
                              {" approach road width did not meet site norms. You can still go on."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"rowgroup"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4)"}}>
                            {"\n                "}
                            <div role={"row"}>
                              <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                                <__DS.Input label={"Confirmed address"} icon={"map-pin"} defaultValue={"100 Oak Avenue, Zone 1, Southgate, Bengaluru"} />
                              </span>
                            </div>
                            {"\n                "}
                            <div role={"row"}>
                              <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                                <__DS.Input label={"Landlord"} icon={"user"} defaultValue={"Landlord record, Southgate Zone 1"} />
                              </span>
                            </div>
                            {"\n                "}
                            <div role={"row"}>
                              <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                                <__DS.Input label={Tc(v,"Monthly rent (₹)")} icon={"indian-rupee"} defaultValue={"1,20,000"} />
                              </span>
                            </div>
                            {"\n                "}
                            <div role={"row"}>
                              <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                                <__DS.Input label={"Area (sq ft)"} icon={"ruler"} defaultValue={"1,100"} />
                              </span>
                            </div>
                            {"\n                "}
                            <div role={"row"}>
                              <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                                <__DS.Input label={"Rent-free days"} icon={"calendar"} defaultValue={"45"} />
                              </span>
                            </div>
                            {"\n                "}
                            <div role={"row"}>
                              <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                                <__DS.Input label={"Rent-free start (optional)"} icon={"calendar"} defaultValue={"Mon 01 Dec 2026"} />
                              </span>
                            </div>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Shortlist photos: 6 uploaded (5 stamped)"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Hunting, Tue 24 Nov 09:40 IST · Original date and place kept"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                              {"\n                  "}
                              <a href={"#upload-photos"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                                </span>
                                <span>
                                  {"Add photos"}
                                </span>
                              </a>
                              {"\n                  "}
                              <a href={"#maps"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"map-pin"} size={R(v," sixteen ")} />
                                </span>
                                <span>
                                  {"Maps link"}
                                </span>
                              </a>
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <section aria-label={"Submit Part A"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Submit"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Submit Part A"} title={"When Submit opens"} text={"Requires loaded template, all 35 checks, 14 required docs, stamped photos and complete upload receipt. Creates the property record, locks this version and queues PM."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} block={R(v," yes ")} disabled={R(v," yes ")}>
                            {"Submit Part A"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"x"} disabled={R(v," isOffline ")}>
                              {"Drop property"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Drop property"} title={"Drop property"} text={"Hunting or Retail Head can drop with reason Landlord withdrew. Kept for analytics with no recovery flow."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"revision-points"} aria-label={"Revision points"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Revision points (1 open, round 1)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Revision points table"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Point 1 (Open): Attach landlord 25 kW load letter"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"City Head, Wed 18 Nov, 18:00 IST. Other approvals stand."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Input label={"Reply to point 1"} multiline={R(v," yes ")} rows={R(v," two ")} placeholder={"Reply or describe corrected file"} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"}>
                                {"Attach file"}
                              </__DS.Button>
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"} disabled={R(v," isOffline ")}>
                                {"Resubmit"}
                              </__DS.Button>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Point 2 (Answered): Approach road photo"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-success)"}}>
                              {"road-width-v2.jpg, Thu 19 Nov, 12:10 IST."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)";
const dates = ["10 Nov", "22 Nov*", "4 Dec", "5 Dec", "23 Dec", "28 Dec", "11 Jan", "12 Jan", "12 Jan"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, A, N, N, N, N, N, N, G];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 1;
  const c = inks[i];
  return {
    date: d, dateInk: i > 1 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : G, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 2" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  yes: true, no: false, two: 2, sixteen: 16,
  answerLead: st === "empty" ? "No Part A scout is open." : "Southgate 2: 4 checks, 2 docs, 2 drafts left.",
  answerRest: st === "empty" ? "Start Part A here." : (st === "offline" ? "Changes save on this device." : "Finish item 12 first."),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  items: [
    { icon: "triangle-alert", ink: head, title: "Item 12 (Critical)", note: "Marked, camera photo missing (draft).", date: "", href: "#items", fig: "No photo", figInk: head },
    { icon: "camera", ink: head, title: "Item 14", note: "Photo has no location stamp (draft).", date: "", href: "#items", fig: "No location", figInk: head },
    { icon: "clock", ink: faint, title: "Item 27", note: "Not marked yet. Camera opens first.", date: "", href: "#items", fig: "Open", figInk: muted },
    { icon: "check", ink: G, title: "Item 19", note: "Marked with camera photo (accuracy 8 m).", date: "Tue 24 Nov, 10:12 IST", href: "#items", fig: "Done", figInk: G }
  ],
  docs: [
    { icon: "file-text", ink: head, title: "Document 4 of 15", note: "Required evidence missing.", date: "", href: "#docs", fig: "Missing", figInk: head },
    { icon: "file-check", ink: G, title: "Document 7 of 15", note: "Version on file.", date: "Tue 24 Nov, 09:48 IST", href: "#docs", fig: "On file", figInk: G },
    { icon: "file-text", ink: faint, title: "Document 11 of 15", note: "Not required for this property.", date: "", href: "#docs", fig: "N/A", figInk: muted }
  ],
  rules: [
    RL("After submission", "Shows receipt time, assigned PM, and Part C verdict with reason. While assignment or PM notification waits, Hunting has nothing to do."),
    RL("Rejections and revisions", "Past decisions stay in version history and the attempt is kept. Hunting corrects inline and sends straight to approvers; untouched approvals stand."),
    RL("Template and photo stamp", "Submission waits until the approved template loads. Photos carry date, time, location and accuracy with no site boundary check."),
    RL("Freeze, access and IST", "A hard blocker freezes progression, not evidence or corrections. Away owner routes to reporting manager. All limits count calendar days in IST.")
  ]
};
}
}

export default Ch1TddADesk
