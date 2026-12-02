// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoSosWalk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoSosWalk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoSosWalk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1498}

class CpoSosWalk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1498px"}}>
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
                {"SOS store walk"}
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
                    {"Flagged SOS checks and stamped photos stay on this phone."}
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
                  {" Walk queued in phone IndexedDB; sends on reconnect."}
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
                <section aria-label={"Store and walk summary"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"color":"var(--text-heading)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"store"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3 · ServiceHub · 10 cats (76)")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"SOS store walk"} title={"1 parent ticket + N routed issues"} text={"Ticking out-of-spec items spawns routed trade issues under one SOS walk ticket with up to 3 stamped photos per category."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"background":"var(--surface-inset)","borderLeft":"1.5px solid var(--accent)","padding":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"3 issues flagged · Tightest target E2 (24 h)"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Spawns 1 parent walk ticket + 3 trade issues on submit"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")}>
                      {"Submit SOS walk (3 issues)"}
                    </__DS.Button>
                  </span>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Expanded Structural and Civil"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Structural & Civil (12)"}
                    </h2>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                      {"2 flagged"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," catStruct ")).map((__it, __i) => { const v11 = { ...v, "item": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={{"padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <span style={{"paddingTop":"var(--sp-1)","display":"inline-flex","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Checkbox defaultChecked={R(v11," item.checked ")} aria-label={R(v11," item.name ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," item.nameInk ",""]))}>
                              {T(v11," item.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v11," item.boq ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," item.ink ",""]))}>
                              {T(v11," item.band ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-success)","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                      </span>
                      {"2 of 3 photos stamped"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                        {"Add photo (2/3)"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Expanded Washroom and Water"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Washroom & Water (13)"}
                    </h2>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                      {"1 flagged"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," catWash ")).map((__it, __i) => { const v11 = { ...v, "w": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={{"padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <span style={{"paddingTop":"var(--sp-1)","display":"inline-flex","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Checkbox defaultChecked={R(v11," w.checked ")} aria-label={R(v11," w.name ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," w.nameInk ",""]))}>
                              {T(v11," w.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v11," w.boq ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," w.ink ",""]))}>
                              {T(v11," w.band ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-success)","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                      </span>
                      {"1 of 3 photos stamped"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                        {"Add photo (1/3)"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Remaining 8 SOS categories"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <span style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Remaining 8 categories (51 items · 0 flagged)"}
                  </span>
                  {"\n      "}
                  {Arr(R(v," otherCats ")).map((__it, __i) => { const v10 = { ...v, "c": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n          "}
                        <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer"}}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {T(v10," c.label ")}
                          </span>
                          {"\n            "}
                          <span style={{"marginLeft":"auto","fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                            {T(v10," c.trade ")}
                          </span>
                          {"\n            "}
                          <span style={{"display":"inline-flex","color":"var(--text-muted)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-down"} size={R(v10," sixteen ")} />
                            </span>
                          </span>
                          {"\n          "}
                        </summary>
                        {"\n          "}
                        <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                            {T(v10," c.sample ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                            {"0 out-of-spec ticked · Up to 3 camera photos"}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </details>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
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
                  <__DS.EmptyState icon={"list-checks"} title={"SOS template not loaded"}>
                    {"Pick an assigned live store to load its 10-category (76-item) walk.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                        {"Load SOS template"}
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
  answerLead: st === "empty" ? "No walk loaded." : "Midtown 3:",
  answerRest: st === "empty" ? "Pick a store to start." : "3 issues flagged · Tightest E2 (24 h).",
  catStruct: [
    { name: "AC not working", checked: true, nameInk: "var(--text-heading)", boq: "HVAC · Daikin 1.5T Split AC (BOQ) · Collection 1", band: "E2 · 24 h containment · DLP warranty", ink: "var(--text-accent)" },
    { name: "Water leakage (ceiling or wall)", checked: true, nameInk: "var(--text-heading)", boq: "Civil · Gypsum ceiling grid (BOQ) · Reception", band: "E2 · 24 h containment · 28 d cure", ink: "var(--text-accent)" },
    { name: "Damaged flooring or wall stain", checked: false, nameInk: "var(--text-body)", boq: "Civil · Vitrified floor tile (BOQ) · All zones", band: "Not flagged (9 more checks OK)", ink: "var(--text-muted)" }
  ],
  catWash: [
    { name: "Taps leaking or broken", checked: true, nameInk: "var(--text-heading)", boq: "Plumbing · Pillar tap assembly (BOQ) · Washroom", band: "E3 · 72 h containment", ink: "var(--text-heading)" },
    { name: "Faucet jet spray or door lock", checked: false, nameInk: "var(--text-body)", boq: "Plumbing · Health faucet set (BOQ) · Washroom", band: "Not flagged (11 more checks OK)", ink: "var(--text-muted)" }
  ],
  otherCats: [
    { label: "Lighting & Electrical (7)", trade: "Electrical", sample: "Interior lights, flickering bulbs, outlets, switches" },
    { label: "Housekeeping (13)", trade: "Housekeeping", sample: "Floors, surfaces, mirrors, counters, waiting area" },
    { label: "IT & Clinical Tech (12)", trade: "IT", sample: "POS, WiFi, CCTV, vein detector, centrifuge, LIS" },
    { label: "Inventory (4)", trade: "Housekeeping", sample: "Vials, reagents, stock tags and expiry checks" },
    { label: "Signage & VM (2)", trade: "Signage", sample: "Brand wall standards, posters and fascia colours" },
    { label: "Safety & Security (7)", trade: "Safety", sample: "Fire extinguisher, exit signs, alarm, first aid kit" },
    { label: "Customer Areas (4)", trade: "Furniture", sample: "Waiting seating, collection chair, air freshener" },
    { label: "Storage & Utility (2)", trade: "Civil", sample: "Back storage racks and staff utility equipment" }
  ]
};
}
}

export default CpoSosWalk
