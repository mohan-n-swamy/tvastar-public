// GENERATED from "specs/004-tvastra-shared/design/canvas/ProgrammePacks.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ProgrammePacks"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Tabs
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageLine from '../shared/StageLine'
import './ProgrammePacks.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1182}

class ProgrammePacks extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1182px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"#more"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","alignSelf":"flex-start","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"More"}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Programme packs"}
                </h1>
                {"\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No programme packs yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"4 exceptions"}
                    </span>
                    {" · "}
                    {T(v," periodLabel ")}
                    {"."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                      {"Sent packs could not refresh. Last loaded archive stays below."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"refresh-cw"} block={R(v," yes ")}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Archive saved Tue 24 Nov, 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"file-text"} title={"No programme packs yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Sent Monday 09:00 IST weekly and day 1 09:00 IST monthly."}
                    </p>
                    {"\n        "}
                    <a href={"../../013-tvastra-reports/design/canvas/ProgrammeProgressDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                          {"Programme progress"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n\n    "}
                <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"flexGrow":"1","minWidth":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Tabs tabs={R(v," packTabs ")} active={R(v," activeTab ")} onSelect={R(v," pickTab ")} />
                    </span>
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Pack schedule"} title={"Automatic delivery"} text={"Tool builds and sends both the Monday 09:00 IST weekly pack and 1st-of-month 09:00 IST monthly review automatically, with no draft hold or manual send gate."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Health counts"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Health (7 stores)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Health counts"} title={"Counts and percentiles"} text={"Green, amber and red store counts only, never one colour. Site to Retail shows median, 90th percentile and count (30 d max), never averages."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"group"} aria-label={"Projects by health"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <a href={"../../013-tvastra-reports/design/canvas/ProgrammeProgressDesk.dc.html"} style={S(Rs(v11,["min-height: 44px; padding: var(--sp-3) var(--sp-2) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); text-decoration: none; border-bottom: 0; border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," c.label ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," c.icon ")} size={R(v11," sixteen ")} />
                            </span>
                            <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700"}}>
                              {T(v11," c.n ")}
                            </span>
                          </span>
                          {"\n          "}
                        </a>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                    {"\n        "}
                    <span style={{"color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Site to Retail:"}
                      </span>
                      {" 24 d (90th: 29 d)"}
                    </span>
                    {"\n        "}
                    <a href={"../../013-tvastra-reports/design/canvas/ProgrammeProgressDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      {"Live"}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Red exceptions"} style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-3) 0 var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Red exceptions (2)"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Red exceptions list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," redExceptions ")).map((__it, __i) => { const v11 = { ...v, "ex": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"Store.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                          {"\n            "}
                          <span style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," ex.store ")}
                            </span>
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)","whiteSpace":"nowrap"}}>
                              {T(v11," ex.tag ")}
                            </span>
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            {T(v11," ex.summary ")}
                            {" · "}
                            {T(v11," ex.holder ")}
                          </span>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={R(v11," ex.stage ")} whole={R(v11," ex.whole ")} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                          </span>
                          {"\n          "}
                        </a>
                        </span></span>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Pack readers group"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Pack readers (6)"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Pack readers group"} title={"Company staff only"} text={"Starts with CEO, CFO, VP of Projects, Retail Head and Project Head. Staff or managers ask here to join or leave (1-day Tool admin task). Never outsiders."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"user-plus"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                        {"Join group"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"log-out"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                        {"Leave group"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"All exceptions (4) and AI summary"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      {Arr(R(v," exceptions ")).map((__it, __i) => { const v12 = { ...v, "ex": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <a href={"Store.dc.html"} style={{"padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," ex.store ")}
                              {" ("}
                              {T(v12," ex.health ")}
                              {")"}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," ex.summary ")}
                              {" · "}
                              {T(v12," ex.holder ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <div style={{"borderLeft":"1.5px solid var(--border-strong)","paddingLeft":"var(--sp-3)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {Tc(v,"3 of 7 stores green; Southgate 2 and Midtown 3 red. Westside 4 electrical up ₹ 4 lakh (approved).")}
                      </div>
                      {"\n          "}
                      {Arr(R(v," evidence ")).map((__it, __i) => { const v12 = { ...v, "ev": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <a href={"Store.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {T(v12," ev ")}
                          </a>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Quarter slip (2) and changes (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)"}}>
                      {"\n          "}
                      {Arr(R(v," postQuarter ")).map((__it, __i) => { const v12 = { ...v, "q": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span style={{"padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," q.store ")}
                              {":"}
                            </span>
                            {" "}
                            {T(v12," q.forecast ")}
                            {" ("}
                            {T(v12," q.slip ")}
                            {") · "}
                            {T(v12," q.why ")}
                          </span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      {Arr(R(v," changes ")).map((__it, __i) => { const v12 = { ...v, "ch": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span style={{"padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","color":"var(--text-muted)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," ch.when ")}
                              {" · "}
                              {T(v12," ch.store ")}
                              {":"}
                            </span>
                            {" "}
                            {T(v12," ch.what ")}
                          </span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Archive (5 of 6) and Payments"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)"}}>
                      {"\n          "}
                      <span style={{"color":"var(--text-danger)","fontWeight":"700"}}>
                        {"1 delivery failed: CFO (Slack not linked · 1-day Tool admin repair task on Delivery history)"}
                      </span>
                      {"\n          "}
                      <a href={"DeliveryHistory.dc.html"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Open Delivery history"}
                      </a>
                      {"\n          "}
                      <span style={{"color":"var(--text-body)"}}>
                        {"Readers (6, v2 · Tool admin, Fri 20 Nov): CEO, CFO, VP of Projects, Retail Head, Project Head, VP of Retail."}
                      </span>
                      {"\n          "}
                      {Arr(R(v," sentPacks ")).map((__it, __i) => { const v12 = { ...v, "sp": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span style={{"padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," sp.title ")}
                            </span>
                            {" · "}
                            {T(v12," sp.result ")}
                          </span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <a href={"../../013-tvastra-reports/design/canvas/PaymentsReportDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"indian-rupee"} size={R(v," sixteen ")} />
                        </span>
                        {"Open Payments report"}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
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
                    <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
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
                  {"\n    "}
                </div>
                {"\n\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"more"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", warn = "var(--text-accent)", ok = "var(--text-success)";
const none = "0", line = "1px solid var(--border-subtle)";
const state = this.props.state ?? "main";
const activeTab = (this.state && this.state.packTab) ? this.state.packTab : "weekly";
const isMonthly = activeTab === "monthly";
const RL = (k, v) => ({ k, v });
const exceptions = [
  { stage: "design", whole: "r", store: "Southgate 2, Bengaluru", health: "Red", tag: "2 d late", summary: "Design pack review 2 days late (reason missing)", holder: "Held by PM" },
  { stage: "build", whole: "r", store: "Midtown 3, Bengaluru", health: "Red", tag: "D21 vs D19", summary: "Handover moved to day 21 (unapproved scope)", holder: "Held by PM" },
  { stage: "buy", whole: "a", store: "Westside 4, Bengaluru", health: "Amber", tag: "Approved", summary: "Electrical up ₹ 4 lakh (approved)", holder: "VP of Projects" },
  { stage: "design", whole: "a", store: "Parkside 2, Bengaluru", health: "Amber", tag: "Approved", summary: "Go-live 15 Jan 2027 (landlord meter)", holder: "Held by PM" }
];
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16,
  activeTab, pickTab: (id) => this.setState({ packTab: id }),
  packTabs: [ { id: "weekly", label: "Weekly", count: 1 }, { id: "monthly", label: "Monthly", count: 1 } ],
  periodLabel: isMonthly ? "Oct 2026" : "Mon 16 to Sun 22 Nov",
  counts: [
    { n: "2", icon: "alarm-clock", label: "Red", ink: bad, rule: none, pad: "0" },
    { n: "2", icon: "triangle-alert", label: "Amber", ink: warn, rule: line, pad: "var(--sp-3)" },
    { n: "3", icon: "circle-check", label: "Green", ink: ok, rule: line, pad: "var(--sp-3)" }
  ],
  redExceptions: exceptions.slice(0, 2),
  exceptions,
  evidence: [
    "Southgate 2: design review log (2 d late)",
    "Midtown 3: scope change log (day 21)",
    "Westside 4: electrical request (₹ 45 vs ₹ 41 lakh)"
  ],
  postQuarter: [
    { store: "Parkside 2", forecast: "15 Jan 2027", slip: "+15 d", why: "Landlord meter delay" },
    { store: "Westside 4", forecast: "22 Jan 2027", slip: "+22 d", why: "Electrical sign-off" }
  ],
  changes: [
    { when: "20 Nov", store: "Parkside 2", what: "Go-live moved to 15 Jan 2027" },
    { when: "22 Nov", store: "Westside 4", what: "Electrical ₹ 41 to ₹ 45 lakh" },
    { when: "23 Nov", store: "Midtown 3", what: "Handover moved to day 21" }
  ],
  sentPacks: [
    { title: "Weekly status (23 Nov, 09:00 IST)", result: "5 of 6 delivered" },
    { title: "Monthly review (1 Nov, 09:00 IST)", result: "6 of 6 delivered" }
  ],
  rules: [
    RL("Snapshot and scope", "Read-only sent snapshot with live link. Doubt a figure? Open its source record. Excludes Insights scorecards and PO docs."),
    RL("Retries and calendar", "Transient delivery failures retry 3 times; persistent failures open a 1-day Tool admin repair task on Delivery history. Calendar days, IST.")
  ]
};
}
}

export default ProgrammePacks
