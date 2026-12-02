// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoAdoptionFlyer.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoAdoptionFlyer"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Logo
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoAdoptionFlyer.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1075}

class CpoAdoptionFlyer extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"1280px","minHeight":"1075px"}}>
            {"\n\n  "}
            <header style={{"padding":"var(--sp-6) var(--sp-7) var(--sp-5)","borderBottom":"1.5px solid var(--border-strong)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)"}}>
              {"\n    "}
              <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Logo variant={"horizontal"} tone={R(v," logoTone ")} height={R(v," thirtySix ")} assetPath={"ds/brand/assets"} alt={"Northstar Operations"} />
                </span>
                {"\n      "}
                <div style={{"borderLeft":"1px solid var(--border-default)","paddingLeft":"var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Tvastar Store Floor Poster · Pin near Bay 1 & DB Room"}
                  </span>
                  {"\n        "}
                  <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1.05","fontWeight":"700","color":"var(--text-heading)"}}>
                    {"Something broken in this store? Raise it in 60 seconds"}
                  </h1>
                  {"\n      "}
                </div>
                {"\n    "}
              </div>
              {"\n    "}
              <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexShrink":"0"}}>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","textAlign":"right"}}>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                    {Tc(v,"Midtown 3 · ServiceHub · BLR0003")}
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                    {"Printable A4 / A3 · Updated Nov 2026"}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </div>
              {"\n  "}
            </header>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
              {"\n\n    "}
              {R(v," showFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Poster PDF not generated"}>
                      {"Store QR metadata stayed cached on this device; retry when connected."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"width":"26px","flexShrink":"0","color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Cached floor poster ready to print; live QR download needs a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"store"} title={"Pick a store to generate its floor poster"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Each live ServiceHub, Lab or Hub gets a store-coded QR and 3D room pinpoint sheet."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"store"}>
                        {"Choose store"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n    "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"No WhatsApp chasers: every store fault gets a live target clock and requires store sign-off before closure."}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"md"} icon={"download"} disabled={R(v," offlineOn ")}>
                      {"Download printable PDF"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Three-step store floor workflow"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)","padding":"var(--sp-5) 0"}}>
                  {"\n      "}
                  {Arr(R(v," steps ")).map((__it, __i) => { const v10 = { ...v, "st": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <div style={S(Rs(v10,["background: var(--surface-inset); border-top: 2px solid "," st.bar ","; padding: var(--sp-5); display: flex; flex-direction: column; gap: var(--sp-3)"]))}>
                        {"\n          "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-accent)"}}>
                            {T(v10," st.step ")}
                          </span>
                          {"\n            "}
                          <span style={{"color":"var(--text-heading)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v10," st.icon ")} size={R(v10," twenty ")} />
                            </span>
                          </span>
                          {"\n          "}
                        </div>
                        {"\n          "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.2","fontWeight":"700","color":"var(--text-heading)"}}>
                          {T(v10," st.title ")}
                        </h2>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {T(v10," st.line1 ")}
                        </span>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                          {T(v10," st.line2 ")}
                        </span>
                        {"\n        "}
                      </div>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"grid","gridTemplateColumns":"1.05fr 1.35fr","gap":"var(--sp-6)","alignItems":"start"}}>
                  {"\n\n      "}
                  <section aria-label={"Store QR, 3D room map and guest kiosk"} style={{"background":"var(--surface-inset)","border":"1.5px solid var(--border-strong)","padding":"var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"124px minmax(0, 1fr)","gap":"var(--sp-5)","alignItems":"center"}}>
                      {"\n          "}
                      <div role={"img"} aria-label={"Store intake QR code for BLR0003"} style={{"width":"112px","height":"112px","padding":"var(--sp-2)","boxSizing":"border-box","background":"var(--surface-page)","border":"1.5px solid var(--text-heading)","display":"grid","gridTemplateColumns":"repeat(7, 1fr)","gridTemplateRows":"repeat(7, 1fr)","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        {Arr(R(v," qrCells ")).map((__it, __i) => { const v13 = { ...v, "q": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span style={S(Rs(v13,["display: block; background: "," q.ink ",""]))} />
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-success)"}}>
                          {"Scan with phone camera"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-5)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"tvastar / store / BLR0003"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {Tc(v,"Prefills Midtown 3, room 3D zones, installed BOQ lines and active warranty.")}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Equipment sticker QR? Scan the AC, UPS or fridge tag directly."}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"3D store zones auto-matched to installed BOQ"}
                      </span>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        {Arr(R(v," zones ")).map((__it, __i) => { const v13 = { ...v, "z": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={S(Rs(v13,["padding: var(--sp-2); border: 1px solid "," z.edge ","; background: var(--surface-page); display: flex; align-items: center; justify-content: space-between; gap: var(--sp-1)"]))}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," z.name ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["color: "," z.pinInk ","; display: inline-flex"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," z.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"users"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Shared clinic tablet & offline floor mode"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Store Managers sign in normally; floor staff on clinic tablets toggle Guest Kiosk with corporate ORG email."}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"No signal in basement or washroom? Phone IndexedDB queues your stamped photo and sends on reconnect."}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Locked E1 to E5 containment table"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Locked containment & restoration targets (24/7 IST hours)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Containment clocks"} title={"Containment vs full restoration"} text={"Containment stops active harm on a 24/7 raw-hour clock. Wet plaster or waterproofing holds a 672 h (28 d) BIS cure before final paint."} theme={R(v," theme ")} side={"left"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"E1 to E5 containment bands"} style={{"display":"flex","flexDirection":"column","borderBottom":"1px solid var(--border-default)"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"95px 115px minmax(0, 1.5fr) 150px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Band"}
                        </span>
                        <span role={"cell"}>
                          {"Containment"}
                        </span>
                        <span role={"cell"}>
                          {"When this applies"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Store rule"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," bands ")).map((__it, __i) => { const v12 = { ...v, "b": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"95px 115px minmax(0, 1.5fr) 150px","gap":"var(--sp-3)","alignItems":"baseline"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," b.ink ",""]))}>
                              {T(v12," b.code ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," b.target ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," b.when ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," b.rule ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"background":"var(--surface-inset)","borderLeft":"1.5px solid var(--accent)","padding":"var(--sp-4)","display":"grid","gridTemplateColumns":"1fr 1fr","gap":"var(--sp-5)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-accent)"}}>
                          {"Safety hazard floor"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                          {"Sparks, water slip, gas odour or biohazard always floors at Sev 2 · E2 (24 h), even when backup works."}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-success)"}}>
                          {"Two-step closure guarantee"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                          {"Technicians upload stamped proof; Store Manager confirms on site in 2 calendar days before closure."}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n    "}
                </div>
                {"\n\n    "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n\n    "}
              </>) : null}
              {"\n  "}
            </main>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const th = this.props.theme ?? "dark";
const H = "var(--text-heading)", P = "var(--surface-page)";
const qrBits = [
  1,1,1,0,1,1,1,
  1,0,1,1,1,0,1,
  1,1,1,0,1,1,1,
  0,1,0,1,0,1,0,
  1,1,1,1,1,0,1,
  1,0,1,0,0,1,1,
  1,1,1,0,1,0,1
];
return {
  theme: th,
  logoTone: th === "light" ? "colour" : "white",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline", offlineOn: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20, thirtySix: 36,
  qrCells: qrBits.map((b) => ({ ink: b ? H : P })),
  steps: [
    {
      step: "Step 1 · Pinpoint",
      icon: "smartphone",
      bar: "var(--accent)",
      title: "1. Scan asset QR or open Store 3D view",
      line1: "Scan the QR tag on the AC, UPS or fridge, or tap the room zone on your store 3D floorplan in Tvastar.",
      line2: "Auto-loads installed Store BOQ item, build vendor DLP retention & warranty."
    },
    {
      step: "Step 2 · Snap & Submit",
      icon: "camera",
      bar: "var(--border-strong)",
      title: "2. Tap the fault & snap 1 rear-camera photo",
      line1: "Pick Trade, Component and Fault, or tap 'Yes, link my report' if a ticket is already open on that unit.",
      line2: "Rear camera stamps GPS distance, IST timestamp and hash automatically."
    },
    {
      step: "Step 3 · Track & Confirm",
      icon: "badge-check",
      bar: "var(--text-success)",
      title: "3. Track promised visit & confirm fix before closure",
      line1: "See the live containment countdown and promised visit slot; escalate a missed promise in one tap.",
      line2: "No ticket closes until your store confirms the fix works on site."
    }
  ],
  zones: [
    { name: "Facade", icon: "store", edge: "var(--border-default)", pinInk: "var(--text-muted)" },
    { name: "Reception", icon: "users", edge: "var(--border-default)", pinInk: "var(--text-muted)" },
    { name: "Collection 1", icon: "map-pin", edge: "var(--accent)", pinInk: "var(--accent)" },
    { name: "Lab & Fridge", icon: "gauge", edge: "var(--border-default)", pinInk: "var(--text-muted)" },
    { name: "Washroom", icon: "wrench", edge: "var(--border-default)", pinInk: "var(--text-muted)" },
    { name: "Power & IT", icon: "lightbulb", edge: "var(--border-default)", pinInk: "var(--text-muted)" }
  ],
  bands: [
    { code: "E1 · Sev 1", target: "8 hours", when: "Business stopped: sole AC, power or collection bay down with no workaround", rule: "Immediate call + dispatch", ink: "var(--text-danger)" },
    { code: "E2 · Sev 2", target: "24 hours", when: "Business impaired or active safety hazard (sparks, water slip, gas, biohazard)", rule: "Safety floor guarantee", ink: "var(--text-accent)" },
    { code: "E3 · Sev 3", target: "72 hours", when: "Customer impression: reception signage, washroom tap or waiting area fault", rule: "Promised visit tracked", ink: "var(--text-heading)" },
    { code: "E4 · Sev 4", target: "7 days", when: "Operator inconvenience where a redundant backup unit keeps working", rule: "Scheduled trade visit", ink: "var(--text-heading)" },
    { code: "E5 · Sev 5", target: "14 days", when: "Preventive or cosmetic upkeep (672 h / 28 d BIS cure allowed on wet plaster)", rule: "Store confirms fix", ink: "var(--text-muted)" }
  ]
};
}
}

export default CpoAdoptionFlyer
