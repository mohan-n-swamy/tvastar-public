// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoIntake.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoIntake"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Radio, Select, Switch
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoIntake.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1874}

class CpoIntake extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1874px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <a href={"#tasks"} style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
              </span>
              {"\n    "}
              <span>
                {"My Tasks"}
              </span>
              {"\n  "}
            </a>
            {"\n\n  "}
            <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Raise facility issue"}
              </h1>
              {"\n    "}
              <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                <span style={{"fontWeight":"700"}}>
                  {T(v," answerLead ")}
                </span>
                {" "}
                {T(v," answerRest ")}
              </p>
              {"\n  "}
            </div>
            {"\n\n  "}
            {R(v," showAlert ") ? (<>
              {"\n    "}
              <div style={{"padding":"var(--sp-4) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Alert tone={"danger"} title={"Not saved"}>
                    {"Your fault choices and stamped photo stay on this phone."}
                  </__DS.Alert>
                </span>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                    {"Try again"}
                  </__DS.Button>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showOffline ") ? (<>
              {"\n    "}
              <div style={{"margin":"var(--sp-4) var(--sp-5) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                  </span>
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {"Offline."}
                  </span>
                  {" Queued in phone IndexedDB; sends on reconnect."}
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showMain ") ? (<>
              {"\n  "}
              <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n    "}
                <section aria-label={"Store and scanned asset"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minWidth":"0"}}>
                      {"\n          "}
                      <span style={{"color":"var(--text-heading)","display":"inline-flex","flexShrink":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"store"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3 · ServiceHub · Bengaluru")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <a href={"#store"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","textDecoration":"none","borderBottom":"0","flexShrink":"0"}}>
                      {"Switch"}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"color":"var(--text-success)","display":"inline-flex","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"smartphone"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"BLR0003-HVAC-001"}
                      </span>
                      {" · Daikin 1.5T Split AC"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"borderLeft":"1.5px solid var(--border-strong)","background":"var(--surface-inset)","padding":"var(--sp-3)","display":"flex","alignItems":"flex-start","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-success)","display":"inline-flex","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Warranty active till 14 May 2027"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"HVAC build retention held with CoolAir"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"3D store pinpoint"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Tap where the issue is in this store"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"3D store pinpoint"} title={"Store 3D zone & BOQ match"} text={"Tapping a room filters installed Store BOQ items and flags active build contractor retention or equipment warranty."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Store room-zone schematic"} style={{"background":"var(--surface-inset)","border":"1.5px solid var(--border-strong)","padding":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <svg viewBox={"0 0 320 118"} width={"100%"} height={"118"} role={"img"} aria-label={"3D view of Collection 1 with pin on Split AC"} style={{"display":"block","border":"1px solid var(--border-default)","background":"var(--surface-page)"}}>
                      {"\n          "}
                      <polygon points={"0,0 320,0 266,22 54,22"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1"} />
                      {"\n          "}
                      <polygon points={"0,118 320,118 266,90 54,90"} fill={"var(--surface-inset)"} stroke={"var(--border-default)"} stroke-width={"1"} />
                      {"\n          "}
                      <rect x={"54"} y={"22"} width={"212"} height={"68"} fill={"none"} stroke={"var(--border-strong)"} stroke-width={"1.3"} />
                      {"\n          "}
                      <rect x={"102"} y={"66"} width={"74"} height={"18"} rx={"2"} fill={"var(--surface-inset)"} stroke={"var(--border-strong)"} stroke-width={"1.1"} />
                      {"\n          "}
                      <rect x={"166"} y={"29"} width={"76"} height={"18"} rx={"2"} fill={"var(--surface-inset)"} stroke={"var(--accent)"} stroke-width={"1.6"} />
                      {"\n          "}
                      <circle cx={"204"} cy={"38"} r={"8"} fill={"none"} stroke={"var(--accent)"} stroke-width={"1.6"} />
                      {"\n          "}
                      <circle cx={"204"} cy={"38"} r={"3"} fill={"var(--accent)"} />
                      {"\n          "}
                      <text x={"148"} y={"60"} fill={"var(--accent)"} font-size={"9"} font-weight={"700"} font-family={"Montserrat, sans-serif"}>
                        {"PIN: Split AC (62%, 28%)"}
                      </text>
                      {"\n        "}
                    </svg>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"1fr 1.25fr","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <a href={"#zone-facade"} style={{"minHeight":"48px","padding":"var(--sp-2)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Facade"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","color":"var(--text-muted)"}}>
                          {"Entry & shutter"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n          "}
                      <a href={"#zone-reception"} style={{"minHeight":"48px","padding":"var(--sp-2)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Reception"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","color":"var(--text-muted)"}}>
                          {"Desk & waiting"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <svg viewBox={"0 0 320 18"} width={"100%"} height={"18"} aria-hidden={"true"} style={{"display":"block"}}>
                      {"\n          "}
                      <line x1={"0"} y1={"9"} x2={"118"} y2={"9"} stroke={"var(--border-strong)"} stroke-width={"1.5"} />
                      {"\n          "}
                      <path d={"M118 9 A14 14 0 0 1 132 2"} fill={"none"} stroke={"var(--border-default)"} stroke-width={"1.2"} />
                      {"\n          "}
                      <line x1={"146"} y1={"9"} x2={"320"} y2={"9"} stroke={"var(--border-strong)"} stroke-width={"1.5"} />
                      {"\n        "}
                    </svg>
                    {"\n\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"1.35fr 0.85fr 0.85fr","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <a href={"#zone-collection"} aria-current={"true"} style={{"minHeight":"68px","padding":"var(--sp-2)","border":"1.5px solid var(--accent)","background":"var(--surface-inset)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Collection 1"}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--accent)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"map-pin"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Pinned: Split AC"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n          "}
                      <a href={"#zone-washroom"} style={{"minHeight":"68px","padding":"var(--sp-2)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Washroom"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","color":"var(--text-muted)"}}>
                          {"Water shaft"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n          "}
                      <a href={"#zone-power"} style={{"minHeight":"68px","padding":"var(--sp-2)","border":"1px solid var(--border-default)","textDecoration":"none","display":"flex","flexDirection":"column","justifyContent":"space-between"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Power & IT"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-1)","color":"var(--text-muted)"}}>
                          {"DB & UPS"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Matched Store BOQ line"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {Tc(v,"Daikin 1.5T Split AC · BOQ ceiling ₹80,812")}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Vendor: CoolAir · Installed in Collection 1"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Open duplicate check"} style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Ticket #003412 already open on Collection 1 AC leaking · 2 reports"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Linking re-scores safety floor and updates you on technician visit."}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"sm"} icon={"plus"}>
                        {"Yes, link my report"}
                      </__DS.Button>
                    </span>
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Fault details"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Fault & operational impact"}
                  </h2>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Select label={"Trade"} options={R(v," tradeOpts ")} defaultValue={"HVAC"} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Select label={"Component"} options={R(v," compOpts ")} defaultValue={"AC (split / window / cassette)"} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Select label={"Fault"} options={R(v," faultOpts ")} defaultValue={"Leaking"} />
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Select label={"Affected"} options={R(v," affectedOpts ")} defaultValue={"Sample collection"} />
                  </span>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","paddingTop":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Extent"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Radio name={"extent"} label={"One unit, backup works"} defaultChecked={R(v," yes ")} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Radio name={"extent"} label={"Several units"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Radio name={"extent"} label={"All or sole unit"} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Switch label={"Safety hazard (sparks, slip, gas or biohazard)"} checked={R(v," yes ")} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Containment and restoration preview"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Live containment & restoration"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Containment and restoration"} title={"24/7 calendar-hour clocks"} text={"Safety hazard floors at Sev 2 (E2, 24 h containment). Full restoration runs on E5 (14 d) in raw IST hours."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"background":"var(--surface-inset)","borderLeft":"1.5px solid var(--accent)","padding":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Sev 2 · E2 · 24 h containment due Wed 01 Dec, 10:40 IST"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Restoration E5 · 14 d · Safety floor active on water slip"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Camera proof and submit"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"color":"var(--text-success)","display":"inline-flex","flexShrink":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"1 of 3 stamped · 18 m from store · IST + hash"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                        {"Add rear-camera photo"}
                      </__DS.Button>
                    </span>
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Short note"} defaultValue={"Indoor unit dripping near sample bay 1"} placeholder={"Where it leaks or blocks work"} />
                  </span>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"color":"var(--text-muted)","display":"inline-flex","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"mail"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Shared kiosk guest? Switch to corporate ORG email mode."}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                      {"Submit facility issue"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <RulesDrawer scope={"ch7"} size={"phone"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
                {"\n\n  "}
              </main>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showEmpty ") ? (<>
              {"\n    "}
              <div style={{"flexGrow":"1","padding":"var(--sp-5) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"wrench"} title={"Pick a store or scan asset QR"}>
                    {"Scan an equipment QR sticker or pick your assigned store to load 3D zones.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"store"}>
                        {"Choose assigned store"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"tasks"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "No store selected." : "Collection 1 Split AC:",
  answerRest: st === "empty" ? "Scan QR or pick a store." : "Sev 2 · E2 (24 h) · Warranty active.",
  tradeOpts: ["HVAC", "Electrical", "Plumbing", "Civil", "IT", "Signage", "Furniture", "Safety", "Housekeeping"],
  compOpts: ["AC (split / window / cassette)", "Thermostat or remote", "Exhaust fan", "Air curtain"],
  faultOpts: ["Leaking", "Not cooling", "Noisy or vibrating", "Not turning on"],
  affectedOpts: ["Sample collection", "Patient waiting", "Cold chain", "Staff area"]
};
}
}

export default CpoIntake
