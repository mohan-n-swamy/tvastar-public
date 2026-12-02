// GENERATED from "specs/004-tvastra-shared/design/canvas/ReviewDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ReviewDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './ReviewDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1148}

class ReviewDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1148px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Review design pack"} breadcrumbs={"My Tasks / Review design pack"} subtitle={Tc(v,"Westside 4 · Tue 24 Nov 2026, 10:40 IST")} />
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
                      <__DS.Alert tone={"danger"} title={"Decision not saved"}>
                        {"What you entered is kept. Nothing changed on the submission."}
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
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-4)"}}>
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
                      {" Approve needs a connection; submission waits with you."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","color":"var(--text-heading)"}}>
                    {"No design pack waits for you."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"No design pack waiting"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"Design packs from the agency appear here with 3D, drawings and BOQ on one screen."}
                      </p>
                      {"\n          "}
                      <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"list-checks"}>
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
                {R(v," isFull ") ? (<>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Design pack round 2"}
                    </span>
                    {Tc(v," (Westside 4) awaits your pass. Due ")}
                    <span style={{"fontWeight":"700"}}>
                      {"today 18:00 IST"}
                    </span>
                    {"."}
                  </p>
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
                        <InfoTip about={"Stage line"} title={"Design stage and buffer"} text={"Design ends on Retail Coordinator accept. Up to 3 days of design back-and-forth come out of the 8-day buffer (6 of 8 d left)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                          <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Buffer 6 of 8 d left"}
                          </span>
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
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n\n          "}
                      <section aria-label={"Approve"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <a href={"Ch2RenderDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"ruler"} size={R(v," twenty ")} />
                          </span>
                          {"Open design set (3D, drawings, BOQ)"}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                          </span>
                        </a>
                        {"\n            "}
                        <div style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," isOffline ")}>
                              {"Approve design pack"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Approve design pack"} title={"After you approve"} text={"Drawings become usable. Tool prices BOQ (2 d non-RC), routes capex (1 d), opens item-wise PO upload (3 d), and returns you to My Tasks."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Submission"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"table"} aria-label={"Submission metadata"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-4)","fontSize":"var(--ft-3)"}}>
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Submission"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"3D, drawings, BOQ · Version 2, round 2"}
                            </span>
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-4)","fontSize":"var(--ft-3)"}}>
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Sent by"}
                            </span>
                            <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                              {"Design agency architect · Mon 23 Nov, 16:10 IST"}
                            </span>
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"grid","gridTemplateColumns":"120px minmax(0, 1fr)","gap":"var(--sp-4)","fontSize":"var(--ft-3)"}}>
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Held by"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"PM (3-day review limit)"}
                            </span>
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Versions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0 0 var(--sp-3)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Versions and decisions (4)"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Versions table"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 210px","gap":"var(--sp-4)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"\n                "}
                            <span role={"cell"}>
                              {"Version"}
                            </span>
                            {"\n                "}
                            <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                              <span>
                                {"Stamp"}
                              </span>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={"Version stamps"} title={"Which file to use"} text={"Use this: approved and current. Replaced: newer version exists. Waiting: not approved yet."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                              </span>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," versions ")).map((__it, __i) => { const v14 = { ...v, "v": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"Ch2RenderDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 210px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," v.name ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v14," v.note ")}
                                  </span>
                                  {"\n                  "}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," v.stamp ")}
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
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n          "}
                      <section aria-label={"Return with points"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Or return with points"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Return with points"} title={"Sent once as written"} text={"Architect answers each point (1-day limit) with a file or reply; only affected approvers review again. Each agency revision loses points (Settings)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        {Arr(R(v," pointFields ")).map((__it, __i) => { const v13 = { ...v, "p": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Input label={R(v13," p.label ")} multiline={R(v13," yes ")} rows={R(v13," two ")} defaultValue={R(v13," p.value ")} />
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} icon={"plus"}>
                              {"Add point"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} icon={"undo-2"}>
                              {"Return pack with points"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Compare with"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Compare with"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Compare records"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Signed agreement"}
                            </span>
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {Tc(v,"Prefilled for Westside 4")}
                            </span>
                          </a>
                          </span></span>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Approved 3D section (v3)"}
                            </span>
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Shown on same design screen"}
                            </span>
                          </a>
                          </span></span>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            <span>
                              {"Open store context"}
                            </span>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                            </span>
                          </a>
                          </span></span>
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
const ok = "var(--text-success)", warn = "var(--text-accent)", bad = "var(--text-danger)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)", edgeCol = "var(--border-subtle)";
const state = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
const raw = [
  { name: "Start", date: "20 Oct", st: "done" },
  { name: "Site", date: "6 Nov", st: "done" },
  { name: "Design", date: "8 Nov", st: "now", note: "12 d" },
  { name: "Buy", date: "9 Nov", st: "todo" },
  { name: "Build", date: "2 Dec", st: "todo" },
  { name: "Go-live", date: "5 Dec", st: "todo" },
  { name: "Closure", date: "19 Dec", st: "todo" },
  { name: "Live", date: "20 Dec", st: "todo" },
  { name: "End", date: "20 Dec", st: "todo" }
];
const stages = raw.map((s, i) => {
  const isNow = s.st === "now", isDone = s.st === "done";
  const ring = isNow ? ok : (isDone ? ok : faint);
  const fill = isDone || isNow ? ok : "var(--surface-page)";
  return {
    name: s.name, date: s.date, note: s.note || "",
    dateInk: isNow ? head : (isDone ? muted : faint),
    nameInk: isNow ? head : muted,
    ring, fill,
    dot: isNow ? "11px" : "8px", dotW: isNow ? "11px" : "8px", round: "50%",
    edge: isDone || isNow ? "0" : "1.5px solid " + faint,
    halo: isNow ? "3px solid var(--surface-inset)" : "0",
    lineIn: i === 0 ? "transparent" : (isDone || isNow ? ok : edgeCol),
    lineOut: i === raw.length - 1 ? "transparent" : (isDone ? ok : edgeCol),
    fadeIn: i === 0 ? "0" : "1", fadeOut: i === raw.length - 1 ? "0" : "1"
  };
});
return {
  theme: this.props.theme ?? "dark",
  yes: true, no: false, two: 2, sixteen: 16, twenty: 20.4,
  isEmpty: state === "empty", isFull: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  stages,
  legend: [
    { fill: ok, ring: ok, word: "On pace" },
    { fill: warn, ring: warn, word: "Past usual" },
    { fill: bad, ring: bad, word: "Past max" },
    { fill: "var(--surface-page)", ring: faint, word: "Ahead" }
  ],
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  pointFields: state === "failed"
    ? [ { label: "Point 1", value: "Sheet A-3: door swing clashes with fixture bay." }, { label: "Point 2", value: "Sheet A-5: ceiling height missing." } ]
    : [ { label: "Point 1", value: "" } ],
  versions: [
    { name: "Design set v2 (drawings)", note: "Mon 23 Nov · Sent by design agency · No approver yet", stamp: "Waiting on your pass" },
    { name: "Design set v1 (drawings)", note: "Fri 20 Nov · Returned by PM (door swing on sheet A-3)", stamp: "Replaced by v2" },
    { name: "3D section v3", note: "Thu 12 Nov · Approved by Retail Coordinator", stamp: "Use this" },
    { name: "BOQ section v1", note: "Mon 23 Nov · Uploaded in same design set", stamp: "Waiting on pack pass" }
  ],
  rules: [
    RL("One-screen design set", "3D, GFC drawings and BOQ sit in three sections on one screen. PM reviews the design pack once (3-day limit)."),
    RL("Out of office", "If PM is away, reporting manager acts. If also away or unset, the review waits there."),
    RL("Round and version", "Each upload carries a version, date and approver stamp. Round counts how many times the set went to review."),
    RL("Calendar days", "All limits count calendar days in IST.")
  ]
};
}
}

export default ReviewDesk
