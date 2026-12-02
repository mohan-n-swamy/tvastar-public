// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoSosWalkDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoSosWalkDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoSosWalkDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1480}

class CpoSosWalkDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1480px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Store manager"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"SOS store walk"} breadcrumbs={Tc(v,"My Tasks / Midtown 3 / SOS store walk")} subtitle={Tc(v,"Store manager · Midtown 3 (ServiceHub, Bengaluru) · 10 categories (76 items) · Tue 30 Nov 2026, 10:40 IST")} />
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
                    <a href={"#single"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wrench"} size={R(v," sixteen ")} />
                      </span>
                      {"Raise single issue"}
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
                        {"Flagged SOS items and category photos stay on this device."}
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
                      {" Ticked items stay on device; submitting the SOS walk needs a connection on desktop."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No SOS walk template loaded."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"list-checks"} title={"SOS walk template unavailable"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Select an assigned store to open its 10-category, 76-item out-of-spec inspection walk."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                          {"Load SOS template"}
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
                  <div role={"group"} aria-label={"SOS walk headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Prefilled store"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1.1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Midtown 3")}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                        {"ServiceHub · Bengaluru · BLR0003"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Issues flagged"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1.1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"3 of 76"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                        {"Across 2 of 10 categories"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Tightest target"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1.1","fontWeight":"700","color":"var(--text-accent)"}}>
                        {"E2 (24 h)"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                        {"Due Wed 01 Dec, 10:40 IST"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Stamped proof"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1.1","fontWeight":"700","color":"var(--text-success)"}}>
                        {"2 of 3"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                        {"Photos stamped in Structural"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.55fr) minmax(0, 1fr)","gap":"var(--sp-6)","alignItems":"start"}}>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                      {"\n\n          "}
                      <section aria-label={"Structural and Civil category"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Structural & Civil (12)"}
                          </h2>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                            {"2 out-of-spec · 2 of 3 photos stamped"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"table"} aria-label={"Structural and Civil checks"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," catStruct ")).map((__it, __i) => { const v14 = { ...v, "item": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"28px minmax(0, 1.4fr) minmax(0, 1.2fr) 125px","gap":"var(--sp-3)","alignItems":"start"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Checkbox defaultChecked={R(v14," item.checked ")} aria-label={R(v14," item.name ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <span style={S(Rs(v14,["font-size: var(--ft-3); font-weight: 600; color: "," item.nameInk ",""]))}>
                                    {T(v14," item.name ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                    {T(v14," item.zone ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                                  {T(v14," item.boq ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-2); font-weight: 700; color: "," item.ink ","; text-align: right"]))}>
                                  {T(v14," item.band ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-success)","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                            </span>
                            {Tc(v,"2 of 3 photos stamped · 14 m from Midtown 3 · IST + hash")}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                              {"Add photo (2/3)"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Washroom and Water category"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Washroom & Water (13)"}
                          </h2>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                            {"1 out-of-spec · 1 of 3 photos stamped"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"table"} aria-label={"Washroom and Water checks"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," catWash ")).map((__it, __i) => { const v14 = { ...v, "w": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"28px minmax(0, 1.4fr) minmax(0, 1.2fr) 125px","gap":"var(--sp-3)","alignItems":"start"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Checkbox defaultChecked={R(v14," w.checked ")} aria-label={R(v14," w.name ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <span style={S(Rs(v14,["font-size: var(--ft-3); font-weight: 600; color: "," w.nameInk ",""]))}>
                                    {T(v14," w.name ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                    {T(v14," w.zone ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                                  {T(v14," w.boq ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v14,["font-size: var(--ft-2); font-weight: 700; color: "," w.ink ","; text-align: right"]))}>
                                  {T(v14," w.band ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-success)","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                            </span>
                            {Tc(v,"1 of 3 photos stamped · 19 m from Midtown 3 · IST + hash")}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                              {"Add photo (1/3)"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Remaining 8 SOS categories"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <span style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Remaining 8 categories (51 items · All within spec)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," otherCats ")).map((__it, __i) => { const v13 = { ...v, "c": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","cursor":"pointer"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                  {T(v13," c.label ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                  {T(v13," c.trade ")}
                                </span>
                                {"\n                  "}
                                <span style={{"marginLeft":"auto","fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                  {"0 flagged"}
                                </span>
                                {"\n                  "}
                                <span style={{"display":"inline-flex","color":"var(--text-muted)"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"chevron-down"} size={R(v13," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                "}
                              </summary>
                              {"\n                "}
                              <div style={{"paddingBottom":"var(--sp-3)","display":"flex","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                                  {T(v13," c.sample ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)","flexShrink":"0"}}>
                                  {"Up to 3 stamped photos"}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </details>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </section>
                      {"\n\n        "}
                    </div>
                    {"\n\n        "}
                    <aside aria-label={"Flagged summary and submit"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                      {"\n\n          "}
                      <section aria-label={"Submit SOS walk block"} style={{"borderTop":"1.5px solid var(--accent)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Walk submission preview"}
                          </h2>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"SOS ticket split"} title={"Parent ticket + child issues"} text={"One SOS walk creates 1 parent walk ticket and 1 routed child issue per ticked fault, each with its own E1 to E5 clock."} theme={R(v," theme ")} side={"left"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div style={{"background":"var(--surface-inset)","borderLeft":"1.5px solid var(--accent)","padding":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"3 issues flagged · Tightest target E2 (24 h)"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                            {"1 parent SOS walk ticket + 3 routed trade issues"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <div role={"table"} aria-label={"Spawned issues"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," spawned ")).map((__it, __i) => { const v14 = { ...v, "s": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," s.title ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                                    {T(v14," s.band ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                                  {T(v14," s.route ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                                  {T(v14," s.note ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Walk note (optional)"} defaultValue={"Morning opening walk before 07:30 sample batch"} placeholder={"Add context for City FM"} />
                        </span>
                        {"\n\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")} disabled={R(v," offlineOn ")}>
                            {"Submit SOS walk (3 issues)"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section aria-label={"Walk rules"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"SOS inspection rules"}
                        </h2>
                        {"\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"76 checks across 10 store categories"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                            {"Tick only out-of-spec items; unticked items record as checked OK."}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Up to 3 stamped camera photos per category"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-body)"}}>
                            {"Category photos attach automatically to every issue in that category."}
                          </span>
                          {"\n            "}
                        </div>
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
  catStruct: [
    { name: "AC not working", checked: true, nameInk: "var(--text-heading)", zone: "Collection Room 1", boq: "HVAC · Daikin 1.5T Split AC (BOQ)", band: "E2 · 24 h", ink: "var(--text-accent)" },
    { name: "Water leakage (ceiling, wall or tap)", checked: true, nameInk: "var(--text-heading)", zone: "Reception & Waiting", boq: "Civil · Gypsum ceiling grid (BOQ)", band: "E2 · 24 h", ink: "var(--text-accent)" },
    { name: "Damaged flooring", checked: false, nameInk: "var(--text-body)", zone: "Whole store", boq: "Civil · Vitrified floor tile (BOQ)", band: "OK", ink: "var(--text-muted)" },
    { name: "Refrigerator not working", checked: false, nameInk: "var(--text-body)", zone: "Lab & Processing", boq: "HVAC · Cold-chain fridge (BOQ)", band: "OK (8 more)", ink: "var(--text-muted)" }
  ],
  catWash: [
    { name: "Taps leaking or broken", checked: true, nameInk: "var(--text-heading)", zone: "Washroom & Utility", boq: "Plumbing · Pillar tap assembly (BOQ)", band: "E3 · 72 h", ink: "var(--text-heading)" },
    { name: "Faucet jet spray not working", checked: false, nameInk: "var(--text-body)", zone: "Washroom & Utility", boq: "Plumbing · Health faucet set (BOQ)", band: "OK", ink: "var(--text-muted)" },
    { name: "Soap or paper towel dispenser", checked: false, nameInk: "var(--text-body)", zone: "Washroom & Utility", boq: "Housekeeping · Wall dispenser", band: "OK (10 more)", ink: "var(--text-muted)" }
  ],
  otherCats: [
    { label: "Lighting & Electrical (7)", trade: "Electrical · Power & IT", sample: "Interior/exterior lights, flickering bulbs, outlets, switches, fascia" },
    { label: "Housekeeping (13)", trade: "Housekeeping · All zones", sample: "Floors mopped, dust, mirrors, counters, entrance and waiting area" },
    { label: "IT & Clinical Tech (12)", trade: "IT · Reception & Lab", sample: "POS, printer, WiFi, CCTV, vein detector, centrifuge, analyzer, LIS" },
    { label: "Inventory (4)", trade: "Housekeeping · Storage", sample: "Key consumables, expired vials, tags and reagent stock" },
    { label: "Signage & VM (2)", trade: "Signage · Facade & Reception", sample: "Brand wall standards and faded or damaged posters" },
    { label: "Safety & Security (7)", trade: "Safety · Whole store", sample: "Fire extinguisher, exit signs, alarm, first aid kit, wet-floor sign" },
    { label: "Customer Areas (4)", trade: "Furniture · Waiting & Bay", sample: "Waiting seating, phlebotomy chair, air freshener, bins" },
    { label: "Storage & Utility (2)", trade: "Civil · Back utility", sample: "Back storage organisation and staff utility equipment" }
  ],
  spawned: [
    { title: "1. AC not working", band: "Sev 2 · E2 (24 h)", route: "HVAC · Collection Room 1 · Daikin 1.5T Split AC", note: "CoolAir DLP retention & warranty active till 14 May 2027" },
    { title: "2. Water leakage (ceiling)", band: "Sev 2 · E2 (24 h)", route: "Civil · Reception & Waiting · Gypsum ceiling grid", note: "24 h containment + 672 h (28 d) BIS plaster cure" },
    { title: "3. Taps leaking or broken", band: "Sev 3 · E3 (72 h)", route: "Plumbing · Washroom & Utility · Pillar tap assembly", note: "1 stamped photo attached · Routes to City FM" }
  ]
};
}
}

export default CpoSosWalkDesk
