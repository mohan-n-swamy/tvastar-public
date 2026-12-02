// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4TodayDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4TodayDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './Ch4TodayDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1520}

class Ch4TodayDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1520px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"today"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Today"} subtitle={"PM · Bengaluru sites · Tue 24 Nov 2026, 10:40 IST"} />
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
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Recovery failed"}>
                        {"Automatic upload recovery failed. Drafts are kept on this device."}
                      </__DS.Alert>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                        {"Retry failed recovery"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showOffline ") ? (<>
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
                      {" 1 draft queued (captured 10:12 IST). PM confirmation needs a live connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"All reported."}
                    </span>
                    {" View activity records anytime."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"No work left to report today"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Owned work appears here before 22:00 IST."}
                      </p>
                      {"\n          "}
                      <a href={"Ch4DprDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} icon={"file-text"}>
                            {"View activity records"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Report today's site work before 22:00 IST."}
                    </span>
                    {" 3 of 7 activities left."}
                  </p>
                  {"\n\n        "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n          "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n                "}
                            {R(v11," f.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <a href={R(v11," f.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ","; white-space: nowrap"]))}>
                              {T(v11," f.n ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
                            </span>
                            {"\n              "}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"md"} iconAfter={"arrow-right"}>
                        {"Submit report"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"sm"} icon={"reply"} disabled={R(v," yes ")}>
                        {"Resubmit corrections"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"sm"} icon={"refresh-cw"} disabled={R(v," retryLocked ")}>
                        {"Retry failed recovery"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <a href={"Ch4DelayDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Add delay reason"}
                    </a>
                    {"\n          "}
                    <a href={"Ch4ConfirmUpdatesDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Confirm updates (3)"}
                    </a>
                    {"\n          "}
                    <a href={"Ch4DprDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","marginLeft":"auto"}}>
                      {"View activity records"}
                    </a>
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <section id={"todo"} aria-label={"Still to report"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Still to report (3)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Still to report"} title={"Camera proof & blocked holder"} text={"Submit report needs stamped photo and location per activity; Resubmit corrections needs a fix or reply per point. Reporting vendor or PM holds missing proof or unanswered points. Completed PM desk work needs no repeat."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Still to report table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.4fr) 120px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Activity & site"}
                        </span>
                        <span role={"cell"}>
                          {"Proof & note"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," todo ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#open"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.4fr) 120px","gap":"var(--sp-2) var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.title ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," r.site ")}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.note ")}
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," r.figInk ","; text-align: right"]))}>
                              {T(v12," r.fig ")}
                            </span>
                            {"\n                "}
                            <div style={{"gridColumn":"2 / -1","minWidth":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <StageLine size={"row"} at={"build"} whole={R(v12," r.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                              </span>
                            </div>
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
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n          "}
                    <section id={"week"} aria-label={"Your week"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <span>
                          {"Your week (4)"}
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"PM week view"} title={"Built from due dates"} text={"Reads quality stages, hold points, handovers and takeovers due per site; no visit booking needed. Vendors see if a PM visit is due today and which work waits."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n            "}
                      </h2>
                      {"\n            "}
                      <div role={"table"} aria-label={"PM week table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n              "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"96px minmax(0, 1.2fr) minmax(0, 1fr) 16px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n                "}
                          <span role={"cell"}>
                            {"Day"}
                          </span>
                          <span role={"cell"}>
                            {"Work & site"}
                          </span>
                          <span role={"cell"}>
                            {"Holds"}
                          </span>
                          <span role={"cell"} />
                          {"\n              "}
                        </div>
                        {"\n              "}
                        {Arr(R(v," week ")).map((__it, __i) => { const v13 = { ...v, "w": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={R(v13," w.href ")} style={{"display":"grid","gridTemplateColumns":"96px minmax(0, 1.2fr) minmax(0, 1fr) 16px","gap":"var(--sp-2) var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," w.day ")}
                              </span>
                              {"\n                  "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," w.title ")}
                                </span>
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v13," w.site ")}
                                </span>
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," w.line ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"chevron-right"} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                  "}
                              <div style={{"gridColumn":"2 / -1","minWidth":"0"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <StageLine size={"row"} at={R(v13," w.at ")} whole={R(v13," w.whole ")} theme={R(v13," theme ")} commercialAllowed={Boolean(v13.__commercialAllowed)} />
                                </span>
                              </div>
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
                    <section aria-label={"Vendor start-ready"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <span>
                          {"Vendor start-ready (2)"}
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Vendor start-ready"} title={"Access, drawings & prior trade"} text={"Shows site access (handover), released GFC drawings and the earlier trade, with who holds any gap. Materials on site are not tracked; no PM confirmation step."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n            "}
                      </h2>
                      {"\n            "}
                      <div role={"table"} aria-label={"Start-ready table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n              "}
                        {Arr(R(v," startReady ")).map((__it, __i) => { const v13 = { ...v, "sr": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 64px","gap":"var(--sp-3)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                  "}
                              <span role={"cell"} style={S(Rs(v13,["padding-top: var(--sp-1); color: "," sr.ink ","; display: inline-flex"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," sr.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                  "}
                              <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," sr.vendor ")}
                                </span>
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v13," sr.detail ")}
                                </span>
                              </span>
                              {"\n                  "}
                              <span role={"cell"} style={S(Rs(v13,["font-size: var(--ft-3); font-weight: 700; color: "," sr.ink ","; text-align: right"]))}>
                                {T(v13," sr.state ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </section>
                    {"\n\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Already recorded (1) & awaiting confirmation (3)"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Already recorded"}
                          </span>
                          {"\n                "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","justifyContent":"space-between"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {Tc(v,"Floor tiling · Midtown 3")}
                            </span>
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {"Done 09:05 IST"}
                            </span>
                          </div>
                          {"\n                "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Completed and confirmed at its source; no repeat needed."}
                          </span>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Awaiting PM confirmation (due Tue 24 Nov, 12:00 IST)"}
                          </span>
                          {"\n                "}
                          <a href={"Ch4ConfirmUpdatesDesk.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {Tc(v,"AC vendor · Midtown 3 (20:03 IST)")}
                          </a>
                          {"\n                "}
                          <a href={"Ch4ConfirmUpdatesDesk.dc.html"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {Tc(v,"CCTV vendor · Westside 4 (21:40 IST)")}
                          </a>
                          {"\n                "}
                          <a href={"Ch4DprDesk.dc.html"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"Archive of confirmed reports"}
                          </a>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n              "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n        "}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)";
const head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  retryLocked: st !== "failed",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "Left today", n: "3 of 7", sub: "Due 22:00 IST (11h 20m)", ink: head, hasTip: true, tipAbout: "Daily cutoff", tipTitle: "Before 22:00 IST", tipText: "One daily report per vendor per store before 22:00 IST. Receipt updates the Gantt and expected completion at once; server receipt time decides timeliness.", href: "#todo", rule: "0", pad: "0" },
    { label: "On this device", n: "1 draft", sub: "0 queued · Sync 09:05", ink: A, hasTip: true, tipAbout: "Offline drafts", tipTitle: "Auto upload recovery", tipText: "Missing photo or location leaves a draft. Interrupted uploads recover automatically keeping uploaded parts; manual Retry shows only if automatic recovery fails.", href: "#todo", rule: line, pad },
    { label: "Awaiting confirm", n: "3", sub: "Due today 12:00 IST", ink: A, hasTip: false, tipAbout: "", tipTitle: "", tipText: "", href: "Ch4ConfirmUpdatesDesk.dc.html", rule: line, pad },
    { label: "PM visits", n: "4", sub: "Tue 24 to Fri 27 Nov", ink: head, hasTip: false, tipAbout: "", tipTitle: "", tipText: "", href: "#week", rule: line, pad }
  ],
  todo: [
    { icon: "camera", iconInk: A, title: "Ceiling grid", site: "Westside 4, Bengaluru", note: "Submit report blocked: missing stamped photo or location (held by reporting vendor or PM)", fig: "Draft", figInk: A, whole: "a" },
    { icon: "ban", iconInk: R, title: "Electrical conduit", site: "Greenwood 6, Bengaluru", note: "Past Day 16 · No 2nd floor access · 1 photo kept (Mon 23 Nov)", fig: "Blocked", figInk: R, whole: "r" },
    { icon: "undo-2", iconInk: A, title: "Wall painting", site: "Oakridge 5, Bengaluru", note: "Resubmit corrections blocked: 1 unanswered point (held by reporting vendor or PM)", fig: "Returned", figInk: A, whole: "a" }
  ],
  week: [
    { day: "Tue 24 Nov", title: "Sign quality stage 2", site: "Oakridge 5", line: "Crew holds work until signed", at: "build", whole: "a", href: "Ch4QualityDesk.dc.html" },
    { day: "Wed 25 Nov", title: "Sign hold point", site: "Westside 4", line: "Ceiling grid waits for sign", at: "build", whole: "a", href: "Ch4QualityDesk.dc.html" },
    { day: "Thu 26 Nov", title: "Day 16 handover sign-off", site: "Greenwood 6", line: "Stage 5 & PM sign-off (4.L) due", at: "build", whole: "r", href: "Ch4QualityDesk.dc.html" },
    { day: "Fri 27 Nov", title: "Takeover review", site: "Northwood 1", line: "Opens review directly", at: "open", whole: "g", href: "Ch4ScheduleDesk.dc.html" }
  ],
  startReady: [
    { icon: "check", ink: G, vendor: "HVAC · Westside 4", detail: "Access, drawings and civil ready", state: "Ready" },
    { icon: "alarm-clock", ink: A, vendor: "Glass & doors · Greenwood 6", detail: "Prior civil late (Day 6)", state: "Wait" }
  ],
  rules: [
    RL("Continued reporting after Day 16", "Daily reporting runs Days 1 to 16 and continues after Day 16 while work is unfinished; earlier unfinished work stays in Today."),
    RL("Returns & Project Head advice", "Returned points need an attached correction or reply for one-tap resubmit; 2 revisions escalate to Project Head, who may record advice Days 1 to 16 while PM confirms."),
    RL("Scoring hold", "Vendor Done counts only after PM confirmation (provisional scoring hold reconciles on confirm); Blocked and streak scoring stay unset."),
    RL("Sign-in and calendar", "Vendors sign in by email code for 30 days in English. All limits count calendar days in IST; away owners route to reporting manager.")
  ]
};
}
}

export default Ch4TodayDesk
