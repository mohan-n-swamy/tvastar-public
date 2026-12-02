// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoIssueDossierDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoIssueDossierDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import StageLine from '../shared/StageLine'
import './CpoIssueDossierDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1466}

class CpoIssueDossierDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1466px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"fm"} header={"Tvastar"} footer={"Central FM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Facility issue dossier"} breadcrumbs={R(v," topCrumbs ")} subtitle={Tc(v,"Central FM · Midtown 3 (ServiceHub), Bengaluru · Tue 30 Nov 2026, 10:40 IST")} />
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
                    <a href={"#cockpit"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Back to triage cockpit"}
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Ask Tvastar"}
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Profile"}
                      </span>
                    </a>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Dossier update not saved"}>
                        {"Your visit time, cost entry, or override note is kept on this device."}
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
                {R(v," showOffline ") ? (<>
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
                      {" Draft notes stay on this device. Closing, holding retention, or saving costs needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No facility issue selected."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"Issue dossier not found"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Open an issue from the Facility triage cockpit or All issues ledger to inspect 3D pins, BOQ DLP, and proofs."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"arrow-right"}>
                          {"Open triage cockpit"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {T(v," ticketNo ")}
                        {" · Split AC drain leak"}
                      </span>
                      {Tc(v," at Midtown 3. ")}
                      <span style={{"fontWeight":"700"}}>
                        {"Floor fix confirmed;"}
                      </span>
                      {" contractor DLP retention is active."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Badge tone={"success"} dot={R(v," yes ")}>
                        {"SM confirmed · Ready to close"}
                      </__DS.Badge>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"desk"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.55fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n\n          "}
                      <section aria-label={"Store 3D view pin and stamped site photos"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Store 3D view pin & stamped site photos"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"3D view and stamps"} title={"Ch 2 3D pin and camera proof"} text={Tc(v,"Pins the fault directly onto Midtown 3's Ch 2 3D zone schematic alongside GPS, IST, store-code, and hash-watermarked photos.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.05fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"stretch"}}>
                          {"\n              "}
                          <div aria-label={"Ch 2 3D floor schematic"} role={"group"} style={{"border":"1px solid var(--border-default)","background":"var(--surface-inset)","padding":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {Tc(v,"Midtown 3 · Ch 2 3D render pin")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--accent)","fontWeight":"700"}}>
                                {"62% X · 28% Y"}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <svg viewBox={"0 0 360 116"} width={"100%"} height={"116"} role={"img"} aria-label={"3D render of Collection Room 1 showing fault pin on Split AC"} style={{"display":"block","border":"1px solid var(--border-default)","background":"var(--surface-page)"}}>
                              {"\n                  "}
                              <polygon points={"0,0 360,0 298,22 62,22"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1"} />
                              {"\n                  "}
                              <polygon points={"0,116 360,116 298,88 62,88"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1"} />
                              {"\n                  "}
                              <rect x={"62"} y={"22"} width={"236"} height={"66"} fill={"none"} stroke={"var(--border-strong)"} stroke-width={"1.3"} />
                              {"\n                  "}
                              <rect x={"112"} y={"64"} width={"78"} height={"18"} rx={"2"} fill={"var(--surface-inset)"} stroke={"var(--border-strong)"} stroke-width={"1.1"} />
                              {"\n                  "}
                              <rect x={"190"} y={"29"} width={"84"} height={"18"} rx={"2"} fill={"var(--surface-inset)"} stroke={"var(--accent)"} stroke-width={"1.6"} />
                              {"\n                  "}
                              <circle cx={"232"} cy={"38"} r={"8"} fill={"none"} stroke={"var(--accent)"} stroke-width={"1.6"} />
                              {"\n                  "}
                              <circle cx={"232"} cy={"38"} r={"3"} fill={"var(--accent)"} />
                              {"\n                  "}
                              <text x={"176"} y={"59"} fill={"var(--accent)"} font-size={"9"} font-weight={"700"} font-family={"Montserrat, sans-serif"}>
                                {"PIN: Split AC Bay 1"}
                              </text>
                              {"\n                "}
                            </svg>
                            {"\n                "}
                            <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-2)"}}>
                              {"\n                  "}
                              <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                                  {"Facade & Entry"}
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","color":"var(--text-faint)"}}>
                                  {"Signage & ramp clear"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                  "}
                              <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                                  {"Reception & Waiting"}
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","color":"var(--text-faint)"}}>
                                  {"Desk & router bay"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                  "}
                              <div style={{"border":"1.5px solid var(--accent)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"map-pin"} size={R(v," sixteen ")} />
                                  </span>
                                  <span>
                                    {"Collection Room 1"}
                                  </span>
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-body)"}}>
                                  {"Pinned: Split AC Bay 1"}
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-1)","color":"var(--text-muted)"}}>
                                  {"62% X · 28% Y · HVC-AC-01"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                  "}
                              <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-muted)"}}>
                                  {"Lab & DB Rack"}
                                </span>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-2)","color":"var(--text-faint)"}}>
                                  {"Cold chain & UPS"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            {Arr(R(v," sitePhotos ")).map((__it, __i) => { const v15 = { ...v, "p": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                  "}
                                <div style={{"border":"1px solid var(--border-subtle)","padding":"var(--sp-2) var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                                    {"\n                      "}
                                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                      <span className="sc-host-x" style={{ display: "contents" }}>
                                        <__DS.Icon name={"camera"} size={R(v15," sixteen ")} />
                                      </span>
                                      <span>
                                        {T(v15," p.kind ")}
                                      </span>
                                    </span>
                                    {"\n                      "}
                                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-success)"}}>
                                      {"Verified"}
                                    </span>
                                    {"\n                    "}
                                  </div>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                    {T(v15," p.meta ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v15," p.gps ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Dual clocks and execution actions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Dual SLA clocks, promised visit & closure"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Dual clocks"} title={"Containment vs BIS cure"} text={"Containment E2 (24 h) settles when hazard/drip stops on site; Restoration E5 (336 h) tracks full permanent cure."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4)","borderTop":"1px solid var(--border-subtle)","borderBottom":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Containment E2: 24 h"}
                            </span>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-success)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                              </span>
                              <span>
                                {"Met in 2 h 20 m"}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                              {"Marked contained Mon 29 Nov, 11:30 IST"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Restoration E5: 336 h"}
                            </span>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"clock"} size={R(v," sixteen ")} />
                              </span>
                              <span>
                                {"12 d 15 h left"}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                              {"Due Mon 13 Dec, 09:10 IST · 14-day cure window"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <div style={{"width":"240px","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Input label={"Promised visit (IST)"} value={"Mon 29 Nov 2026, 11:00 IST"} icon={"calendar"} />
                            </span>
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"calendar"} disabled={R(v," offlineOn ")}>
                              {"Save promised visit"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"check"} disabled={R(v," offlineOn ")}>
                              {"Mark contained"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," offlineOn ")}>
                              {"Accept and close issue"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"camera"} disabled={R(v," offlineOn ")}>
                              {"Submit repair proof"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                            {"Store manager confirmed fix Mon 29 Nov, 19:05 IST"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <div style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                          {"\n              "}
                          <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Sticky reasoned override (8 policy & routing fields + mandatory reason)"}
                            </span>
                            {"\n                "}
                            <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                          </summary>
                          {"\n              "}
                          <div style={{"padding":"var(--sp-2) 0 var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {"8 sticky fields: Trade · Component · Fault · Impact · Extent · Safety hazard · Severity · Entitlement band"}
                            </span>
                            {"\n                "}
                            <div style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr) auto","gap":"var(--sp-3)","alignItems":"end"}}>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Select label={"Entitlement band"} options={R(v," bandOpts ")} defaultValue={"E2 (24 h)"} />
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input label={"Mandatory override reason"} placeholder={"Condensate drip sits above sample tray"} />
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"md"} icon={"pencil"} disabled={R(v," offlineOn ")}>
                                  {"Save sticky override"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </details>
                        {"\n\n            "}
                        <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                          {"\n              "}
                          <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v," threadTitle ")}
                            </span>
                            {"\n                "}
                            <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                          </summary>
                          {"\n              "}
                          <div style={{"padding":"var(--sp-2) 0 var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            {Arr(R(v," thread ")).map((__it, __i) => { const v15 = { ...v, "m": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                  "}
                                <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v15," m.when ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                    {T(v15," m.body ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                "}
                              </React.Fragment>
                            ) })}
                            {"\n                "}
                            <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) auto","gap":"var(--sp-3)","alignItems":"end"}}>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Input label={"Reply to osTicket thread"} placeholder={"Drain slope verified; retention defect flagged"} />
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"md"} icon={"reply"} disabled={R(v," offlineOn ")}>
                                  {"Post reply"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </details>
                        {"\n          "}
                      </div>
                      {"\n\n        "}
                    </div>
                    {"\n\n        "}
                    <aside aria-label={"BOQ DLP, cost ceiling and recurrence"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                      {"\n\n          "}
                      <section aria-label={"Matched BOQ line and contractor DLP"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Matched store BOQ & DLP"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"DLP retention guard"} title={"Prevents paying twice"} text={"Links the fault to the store's Ch 2 BOQ line and held contractor retention so build defects never generate a second payout."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Item HVC-AC-01 · Daikin 1.5T Split AC"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {"Built by "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"CoolAir Systems"}
                            </span>
                            {" · Store build BOQ"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-accent)"}}>
                            {T(v," dlpLine ")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {"Manufacturer compressor warranty till 05 Jun 2028"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"shield-check"} disabled={R(v," offlineOn ")}>
                            {"Hold contractor retention for defect"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Cost, BOQ ceiling and Upkeep PO"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Cost, BOQ ceiling & Upkeep PO"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Rate card and PO"} title={"List 62 ceiling and single-count PO"} text={"Compares parsed invoices against List 62 service benchmarks and BOQ replacement ceilings. Quotes above ceiling require VP of Projects approval."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {"Parsed vendor invoice"}
                            </span>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v," invoiceAmt ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {"List 62 service benchmark"}
                            </span>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {T(v," benchAmt ")}
                              {" (within rate)"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {"BOQ replacement ceiling"}
                            </span>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v," ceilingAmt ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <a href={"#upkeep-po"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"shopping-cart"} size={R(v," sixteen ")} />
                            </span>
                            {"\n                "}
                            <span>
                              {T(v," upkeepPo ")}
                              {" · Single-count linked"}
                            </span>
                            {"\n              "}
                          </a>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {"Over-ceiling quotes pause for VP of Projects approval."}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"receipt-indian-rupee"} disabled={R(v," offlineOn ")}>
                            {"Save repair cost"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Recurrence chain"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Recurrence chain · 2 prior issues at this store in 60 d"}
                        </h2>
                        {"\n            "}
                        {Arr(R(v," chain ")).map((__it, __i) => { const v13 = { ...v, "c": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," c.head ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v13," c.sub ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </section>
                      {"\n\n        "}
                    </aside>
                    {"\n\n      "}
                  </div>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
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
const T = (n) => "\u0023" + n;
const INR = "\u20B9";
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty",
  showEmpty: st === "empty",
  showAlert: st === "failed",
  showOffline: st === "offline",
  offlineOn: st === "offline",
  yes: true,
  no: false,
  sixteen: 16,
  ticketNo: T("003418"),
  topCrumbs: "Views / FM / Facility triage cockpit / " + T("003418"),
  dlpLine: "Retention " + INR + "18,500 held till 14 May 2027",
  invoiceAmt: INR + "4,200",
  benchAmt: INR + "4,500",
  ceilingAmt: INR + "80,812",
  upkeepPo: "Upkeep PO " + T("UPK-BLR-019"),
  threadTitle: "osTicket thread (" + T("003418") + " · 3 synced messages)",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  bandOpts: ["E1 (8 h)", "E2 (24 h)", "E3 (72 h)", "E4 (7 d)", "E5 (14 d)"],
  sitePhotos: [
    { kind: "Stamped intake photo", meta: "BLR-IND-03 · Mon 29 Nov, 09:10 IST", gps: "14 m GPS from store pin · Hash 7a3c" },
    { kind: "Containment photo", meta: "BLR-IND-03 · Mon 29 Nov, 11:30 IST", gps: "12 m GPS from store pin · Hash 2e9b" },
    { kind: "Repair proof photo", meta: "BLR-IND-03 · Mon 29 Nov, 18:15 IST", gps: "14 m GPS from store pin · Hash 8f2b" }
  ],
  chain: [
    { head: T("003294") + " · 06 Nov 2026 · AC condensate drip", sub: "Promoted from Ch 7 30-day FM visit · Closed" },
    { head: T("003190") + " · 14 Oct 2026 · Filter & coil choke", sub: "Raised by Store manager · Closed within E2" }
  ],
  thread: [
    { when: "Mon 29 Nov, 09:11 IST · Tvastar outbox", body: "Ticket created with 3D pin Collection Room 1 and E2 24 h SLA plan." },
    { when: "Mon 29 Nov, 11:32 IST · CoolAir tech", body: "Condensate tray drained on site; containment photo attached." },
    { when: "Mon 29 Nov, 18:16 IST · CoolAir tech", body: "PVC drain slope corrected; 2 repair photos sent to Store manager." }
  ]
};
}
}

export default CpoIssueDossierDesk
