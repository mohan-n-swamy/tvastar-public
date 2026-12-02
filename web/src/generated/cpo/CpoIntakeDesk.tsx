// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoIntakeDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoIntakeDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Radio, Select, Switch, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoIntakeDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1610}

class CpoIntakeDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1610px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Store manager"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Raise facility issue"} breadcrumbs={Tc(v,"My Tasks / Midtown 3 / Raise facility issue")} subtitle={Tc(v,"Store manager · Midtown 3 (ServiceHub, Bengaluru) · Tue 30 Nov 2026, 10:40 IST")} />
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
                    <a href={"#sos"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                      </span>
                      {"Run SOS 10-category walk"}
                    </a>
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
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Your fault choices, room pin and stamped photo stay on this device."}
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
                      {" Draft and photo held in browser IndexedDB; submitting needs a connection on desktop."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"Select an assigned store or scan an asset QR code."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"No store selected"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Pick one of your assigned stores to load its 3D room zones, installed BOQ lines and warranty state."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"store"}>
                          {"Choose assigned store"}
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
                  <div role={"group"} aria-label={"Store, QR and warranty summary"} style={{"display":"grid","gridTemplateColumns":"1.1fr 1.2fr 1.5fr","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Prefilled store"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3 · ServiceHub · Bengaluru")}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                        {"Store code BLR0003 · Live store (1 of 3 assigned)"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Scanned asset QR"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"BLR0003-HVAC-001"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                        {"Daikin 1.5T Split AC · Collection Room 1"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-success)","display":"inline-flex","flexShrink":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-success)"}}>
                          {"Contractor DLP & asset warranty"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Warranty active till 14 May 2027"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                          {Tc(v,"HVAC build retention held with CoolAir · Flags ₹0 warranty claim")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.55fr) minmax(0, 1fr)","gap":"var(--sp-6)","alignItems":"start"}}>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                      {"\n\n          "}
                      <section aria-label={"3D store render zone pinpoint"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Show where in this store the issue is (Ch 2 3D pack)"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"3D zone pinpoint"} title={"6-zone store 3D pack & BOQ filter"} text={"Clicking any room zone filters installed Store BOQ items in that room and links contractor DLP retention automatically."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"group"} aria-label={"Store 6-zone schematic"} style={{"background":"var(--surface-inset)","border":"1.5px solid var(--border-strong)","padding":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"3D Render View · Collection Room 1 (Ch 2 approved pack v2)"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--accent)"}}>
                              {"Pin at 62% X, 28% Y · Daikin 1.5T Split AC"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <svg viewBox={"0 0 560 176"} width={"100%"} height={"176"} role={"img"} aria-label={"3D perspective view of Collection Room 1 with fault pin on wall-mounted Split AC"} style={{"display":"block","border":"1px solid var(--border-default)","background":"var(--surface-page)"}}>
                            {"\n                "}
                            <polygon points={"0,0 560,0 462,34 98,34"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1"} />
                            {"\n                "}
                            <polygon points={"0,176 560,176 462,132 98,132"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1"} />
                            {"\n                "}
                            <line x1={"0"} y1={"0"} x2={"98"} y2={"34"} stroke={"var(--border-strong)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <line x1={"560"} y1={"0"} x2={"462"} y2={"34"} stroke={"var(--border-strong)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <line x1={"0"} y1={"176"} x2={"98"} y2={"132"} stroke={"var(--border-strong)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <line x1={"560"} y1={"176"} x2={"462"} y2={"132"} stroke={"var(--border-strong)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <rect x={"98"} y={"34"} width={"364"} height={"98"} fill={"none"} stroke={"var(--border-strong)"} stroke-width={"1.4"} />
                            {"\n                "}
                            <line x1={"188"} y1={"132"} x2={"140"} y2={"176"} stroke={"var(--border-subtle)"} stroke-width={"1"} />
                            {"\n                "}
                            <line x1={"280"} y1={"132"} x2={"280"} y2={"176"} stroke={"var(--border-subtle)"} stroke-width={"1"} />
                            {"\n                "}
                            <line x1={"372"} y1={"132"} x2={"420"} y2={"176"} stroke={"var(--border-subtle)"} stroke-width={"1"} />
                            {"\n                "}
                            <rect x={"210"} y={"10"} width={"62"} height={"12"} fill={"none"} stroke={"var(--border-strong)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <rect x={"304"} y={"10"} width={"62"} height={"12"} fill={"none"} stroke={"var(--border-strong)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <rect x={"118"} y={"50"} width={"44"} height={"82"} fill={"none"} stroke={"var(--border-default)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <rect x={"186"} y={"96"} width={"112"} height={"28"} rx={"3"} fill={"var(--surface-inset)"} stroke={"var(--border-strong)"} stroke-width={"1.3"} />
                            {"\n                "}
                            <text x={"194"} y={"114"} fill={"var(--text-muted)"} font-size={"10"} font-family={"Montserrat, sans-serif"}>
                              {"Phlebotomy Bay 1"}
                            </text>
                            {"\n                "}
                            <rect x={"392"} y={"88"} width={"52"} height={"44"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1.2"} />
                            {"\n                "}
                            <text x={"401"} y={"113"} fill={"var(--text-muted)"} font-size={"10"} font-family={"Montserrat, sans-serif"}>
                              {"Basin"}
                            </text>
                            {"\n                "}
                            <rect x={"296"} y={"44"} width={"106"} height={"24"} rx={"3"} fill={"var(--surface-inset)"} stroke={"var(--accent)"} stroke-width={"1.8"} />
                            {"\n                "}
                            <line x1={"304"} y1={"60"} x2={"394"} y2={"60"} stroke={"var(--border-strong)"} stroke-width={"1"} />
                            {"\n                "}
                            <line x1={"348"} y1={"68"} x2={"348"} y2={"92"} stroke={"var(--accent)"} stroke-width={"1.4"} stroke-dasharray={"3 3"} />
                            {"\n                "}
                            <circle cx={"348"} cy={"54"} r={"11"} fill={"none"} stroke={"var(--accent)"} stroke-width={"1.8"} />
                            {"\n                "}
                            <circle cx={"348"} cy={"54"} r={"4"} fill={"var(--accent)"} />
                            {"\n                "}
                            <text x={"296"} y={"82"} fill={"var(--accent)"} font-size={"10"} font-weight={"700"} font-family={"Montserrat, sans-serif"}>
                              {"PIN: Split AC (HVC-AC-01)"}
                            </text>
                            {"\n              "}
                          </svg>
                          {"\n              "}
                          <div style={{"display":"grid","gridTemplateColumns":"1fr 1.3fr 1.1fr","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <a href={"#zone-facade"} style={{"minHeight":"64px","padding":"var(--sp-3)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"Facade & Entry"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                {"Main board, ramp & shutter"}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n                "}
                            <a href={"#zone-reception"} style={{"minHeight":"64px","padding":"var(--sp-3)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"Reception & Waiting"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                {"Front desk, seating & brand wall"}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n                "}
                            <a href={"#zone-lab"} style={{"minHeight":"64px","padding":"var(--sp-3)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"Lab & Processing"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                {"Centrifuge, cold chain & bench"}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n\n              "}
                          <svg viewBox={"0 0 560 20"} width={"100%"} height={"20"} aria-hidden={"true"} style={{"display":"block"}}>
                            {"\n                "}
                            <line x1={"0"} y1={"10"} x2={"185"} y2={"10"} stroke={"var(--border-strong)"} stroke-width={"1.5"} />
                            {"\n                "}
                            <path d={"M185 10 A16 16 0 0 1 201 2"} fill={"none"} stroke={"var(--border-default)"} stroke-width={"1.3"} />
                            {"\n                "}
                            <line x1={"218"} y1={"10"} x2={"395"} y2={"10"} stroke={"var(--border-strong)"} stroke-width={"1.5"} />
                            {"\n                "}
                            <path d={"M395 10 A16 16 0 0 1 411 2"} fill={"none"} stroke={"var(--border-default)"} stroke-width={"1.3"} />
                            {"\n                "}
                            <line x1={"428"} y1={"10"} x2={"560"} y2={"10"} stroke={"var(--border-strong)"} stroke-width={"1.5"} />
                            {"\n              "}
                          </svg>
                          {"\n\n              "}
                          <div style={{"display":"grid","gridTemplateColumns":"1.4fr 1fr 1fr","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <a href={"#zone-collection"} aria-current={"true"} style={{"minHeight":"76px","padding":"var(--sp-3)","border":"1.5px solid var(--accent)","background":"var(--surface-inset)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                              {"\n                  "}
                              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                                {"\n                    "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {"Collection Room 1"}
                                </span>
                                {"\n                    "}
                                <span style={{"color":"var(--accent)","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"700"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"map-pin"} size={R(v," sixteen ")} />
                                  </span>
                                  {"Pinned"}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"Bay 1 wall · Daikin 1.5T Split AC"}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n                "}
                            <a href={"#zone-washroom"} style={{"minHeight":"76px","padding":"var(--sp-3)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"Washroom & Utility"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                {"Basin, taps & plumbing shaft"}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n                "}
                            <a href={"#zone-power"} style={{"minHeight":"76px","padding":"var(--sp-3)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {"Power & IT Rack"}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                {"Electrical DB, UPS & NVR"}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"table"} aria-label={"Installed Store BOQ items in Collection Room 1"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          <span role={"row"} style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            <span role="cell">{"Installed Store BOQ items in Collection Room 1 (3)"}</span>
                          </span>
                          {"\n              "}
                          {Arr(R(v," roomBoq ")).map((__it, __i) => { const v14 = { ...v, "b": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 150px 130px","gap":"var(--sp-3)","alignItems":"baseline"}}>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-3); font-weight: 600; color: "," b.itemInk ",""]))}>
                                  {T(v14," b.item ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                                  {T(v14," b.ceiling ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-2); font-weight: 600; color: "," b.ink ","; text-align: right"]))}>
                                  {T(v14," b.vendor ")}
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
                      {"\n\n          "}
                      <section aria-label={"Taxonomy and impact"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Trade, component, fault & extent"}
                        </h2>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Trade"} options={R(v," tradeOpts ")} defaultValue={"HVAC"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Component"} options={R(v," compOpts ")} defaultValue={"AC (split / window / cassette)"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Fault"} options={R(v," faultOpts ")} defaultValue={"Leaking"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Affected operation"} options={R(v," affectedOpts ")} defaultValue={"Sample collection"} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"1.2fr 1fr","gap":"var(--sp-4)","alignItems":"start","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Extent"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Radio name={"desk_extent"} label={"One unit, backup works"} defaultChecked={R(v," yes ")} />
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Radio name={"desk_extent"} label={"Several units"} />
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Radio name={"desk_extent"} label={"All or sole unit (no backup)"} />
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Safety floor"}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Switch label={"Safety hazard (sparks, slip, gas or biohazard)"} checked={R(v," yes ")} />
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                              {"Water dripping on bay floor activates E2 (24 h) safety floor."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Photo upload and guest kiosk mode"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"color":"var(--text-success)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"1 of 3 stamped · 18 m from store · Rear camera IST + SHA-256"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                              {"Add stamped photo"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Short note"} defaultValue={"Indoor unit dripping condensate near sample collection bay 1"} placeholder={"Describe what is happening and any immediate workaround"} />
                        </span>
                        {"\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"grid","gridTemplateColumns":"1fr 1fr","gap":"var(--sp-4)","alignItems":"end"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Switch label={"Shared clinic kiosk guest mode"} checked={R(v," no ")} />
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                              {"Lets floor phlebotomists log with corporate ORG work email."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Guest corporate email (when kiosk on)"} defaultValue={"phleb.Midtown3 (corporate ORG email)"} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n        "}
                    </div>
                    {"\n\n        "}
                    <aside aria-label={"Duplicate check and live SLA preview"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                      {"\n\n          "}
                      <section aria-label={"Open duplicate alert"} style={{"borderTop":"1.5px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Ticket #003412 already open on Collection 1 AC leaking · 2 reports"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {"Assigned to City FM · Promised visit today 14:30 IST"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {"Linking adds your photo, re-scores safety floor and notifies you."}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"plus"}>
                              {"Yes, link my report"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Live E1 to E5 preview"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Live containment & restoration"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Entitlement bands"} title={"Containment vs BIS cure"} text={"Containment clocks run 24/7 raw hours (E1=8h to E5=14d). Wet plaster and waterproofing hold a 672 h (28 d) BIS cure after containment."} theme={R(v," theme ")} side={"left"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"background":"var(--surface-inset)","borderLeft":"1.5px solid var(--accent)","padding":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Sev 2 · E2 · 24 h containment"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {"Due Wed 01 Dec 2026, 10:40 IST"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                            {"Full restoration: E5 · 14 d (336 h) · Runs 24/7 calendar hours"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"table"} aria-label={"Entitlement ladder"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," slaBands ")).map((__it, __i) => { const v14 = { ...v, "s": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-2); font-weight: 700; color: "," s.ink ",""]))}>
                                  {T(v14," s.band ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)","textAlign":"right"}}>
                                  {T(v14," s.desc ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"672 h plaster-cure note:"}
                          </span>
                          {" Civil dampness and wet plaster allow 672 h (28 d) BIS cure once active harm is contained."}
                        </span>
                        {"\n\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                            {"Submit facility issue"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"3-tier GPS photo rules"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"3-tier GPS & camera rules"}
                        </h2>
                        {"\n            "}
                        {Arr(R(v," gpsTiers ")).map((__it, __i) => { const v13 = { ...v, "g": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," g.tier ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                                {T(v13," g.rule ")}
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
                    {"\n      "}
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
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline", offlineOn: st === "offline",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Facility", items: [ { id: "issues", label: "My Issues", icon: "wrench" }, { id: "sos", label: "SOS Walk", icon: "clipboard-check" } ] }
  ],
  tradeOpts: ["HVAC", "Electrical", "Plumbing", "Civil", "IT", "Signage", "Furniture", "Safety", "Housekeeping"],
  compOpts: ["AC (split / window / cassette)", "Thermostat or remote", "Exhaust fan", "Air curtain"],
  faultOpts: ["Leaking", "Not cooling", "Noisy or vibrating", "Not turning on"],
  affectedOpts: ["Sample collection", "Patient waiting", "Cold chain", "Staff area"],
  roomBoq: [
    { item: "Daikin 1.5T Split AC · Matched QR", ceiling: "BOQ ceiling ₹80,812", vendor: "Vendor: CoolAir", itemInk: "var(--text-heading)", ink: "var(--text-success)" },
    { item: "Phlebotomy collection chair bay 1", ceiling: "Installed BOQ line", vendor: "Vendor: MedEquip", itemInk: "var(--text-body)", ink: "var(--text-muted)" },
    { item: "18W recessed LED panel (pair)", ceiling: "Installed BOQ line", vendor: "Vendor: BrightLite", itemInk: "var(--text-body)", ink: "var(--text-muted)" }
  ],
  slaBands: [
    { band: "E1 · 8 h", desc: "Sev 1: Business stopped", weight: "600", ink: "var(--text-muted)" },
    { band: "E2 · 24 h (Active)", desc: "Sev 2: Impaired or safety floor", weight: "700", ink: "var(--text-heading)" },
    { band: "E3 · 72 h", desc: "Sev 3: Customer impression", weight: "600", ink: "var(--text-muted)" },
    { band: "E4 · 7 d (168 h)", desc: "Sev 4: Backup working", weight: "600", ink: "var(--text-muted)" },
    { band: "E5 · 14 d (336 h)", desc: "Sev 5: Cosmetic / full restore", weight: "700", ink: "var(--text-heading)" }
  ],
  gpsTiers: [
    { tier: "Tier 1: Within 50 m of store (18 m verified)", rule: "Rear-camera JPEG stamped with IST time, GPS and SHA-256 hash." },
    { tier: "Tier 2: 51 to 250 m from store", rule: "Accepted with near-site distance badge visible on issue dossier." },
    { tier: "Tier 3: Beyond 250 m or desktop upload", rule: "Accepted for intake; technician closure still needs on-site camera proof." }
  ]
};
}
}

export default CpoIntakeDesk
