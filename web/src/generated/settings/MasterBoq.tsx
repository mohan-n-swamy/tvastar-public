// GENERATED from "specs/012-tvastra-master/design/canvas/MasterBoq.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterBoq"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterBoq.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1223}

class MasterBoq extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1223px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings: BOQ and layout size guide"} breadcrumbs={"Settings / BOQ & layouts"} subtitle={"Read-only guide · 100 / 200 / 300 sq ft · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                    {"\n          "}
                    <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n          "}
                    <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                      {"\n            "}
                      <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                        </span>
                        {"Ask Tvastar"}
                      </a>
                      {"\n            "}
                      <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                        </span>
                        {"Profile"}
                      </a>
                      {"\n          "}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <nav className={"s-nav"} aria-label={"Settings sections"} style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-4)","borderBottom":"1px solid var(--border-subtle)"}}>
                    {"\n          "}
                    {Arr(R(v," navTabs ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <a href={R(v11," t.href ")} data-active={R(v11," t.active ")} style={{"display":"inline-flex","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","lineHeight":"1.272","whiteSpace":"nowrap","textDecoration":"none"}}>
                          {T(v11," t.label ")}
                        </a>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </nav>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Could not load"}>
                        {"BOQ and layout status could not be loaded. Nothing was changed."}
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
                      {" Uploads on the 3 list screens need a connection. Saved status from 10:40 IST below."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"No BOQ or layout templates loaded yet."}
                    </span>
                    {" Open each list on its own screen."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"file-text"} title={"No BOQ or layout templates yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Excel, PDF or image on each List screen; Tvastar parses filled rows for one-tap confirm with no row typing."}
                      </p>
                      {"\n          "}
                      <a href={"MasterListTemplateBoq.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open List: Template BOQs"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"All 3 BOQ and layout lists are awaited"}
                    </span>
                    {" on their own screens."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," f.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ",""]))}>
                              {T(v11," f.n ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"lists"} aria-label={"Store size pairing"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Size band pairing (100 / 200 / 300 sq ft)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Size band pairing"} title={"Nearest size only"} text={"Every store compares against its nearest size template (100, 200 or 300 sq ft) and never another size. Stores outside those sizes start from the nearest template."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Size pairing table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"150px 180px minmax(0, 1fr) minmax(0, 1fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Size band"}
                        </span>
                        <span role={"cell"}>
                          {"Store area"}
                        </span>
                        <span role={"cell"}>
                          {"Template BOQ (PM)"}
                        </span>
                        <span role={"cell"}>
                          {"Layout template (Retail Head)"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," sizes ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"150px 180px minmax(0, 1fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.band ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," s.range ")}
                            </span>
                            {"\n              "}
                            <a href={"MasterListTemplateBoq.dc.html"} role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"hourglass"} size={R(v12," sixteen ")} />
                              </span>
                              {"Awaited · Open Template BOQs"}
                            </a>
                            {"\n              "}
                            <a href={"MasterListLayoutTemplates.dc.html"} role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"hourglass"} size={R(v12," sixteen ")} />
                              </span>
                              {"Awaited · Open Layout templates"}
                            </a>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"rows"} aria-label={"Sample template BOQ comparison"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"200 sq ft BOQ comparison"}
                      </h2>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-5)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-accent)","fontWeight":"600"}}>
                          {"Sample rows"}
                        </span>
                        {"\n            "}
                        <a href={"MasterListRateList.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Rate list"}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                          </span>
                        </a>
                        {"\n            "}
                        <a href={"MasterListItemCatalogue.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Item catalogue"}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                          </span>
                        </a>
                        {"\n          "}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Sample BOQ rows table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"108px 74px 86px minmax(0, 1fr) 114px 48px 78px 78px","gap":"var(--sp-3)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"City"}
                        </span>
                        <span role={"cell"}>
                          {"Vendor"}
                        </span>
                        <span role={"cell"}>
                          {"Trade"}
                        </span>
                        <span role={"cell"}>
                          {"Item and spec"}
                        </span>
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Line tag"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Line tag"} title={"Three BOQ line tags"} text={"Every Template BOQ row carries one tag: Area-scaled adjusts with store area, Fixed stays constant per store, and Special is priced per site. Missing RC rates go to Procurement."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        <span role={"cell"}>
                          {"Unit"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Quoted"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"RC rate"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"108px 74px 86px minmax(0, 1fr) 114px 48px 78px 78px","gap":"var(--sp-3)","alignItems":"start","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"}>
                              {T(v12," r.city ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"}>
                              {T(v12," r.vendor ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"}>
                              {T(v12," r.trade ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," r.item ")}
                              </span>
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v12," r.spec ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 700; color: "," r.tagInk ",""]))}>
                              {T(v12," r.tag ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"}>
                              {T(v12," r.unit ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," r.quoted ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-weight: 700; color: "," r.rcInk ","; text-align: right"]))}>
                              {T(v12," r.rc ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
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
const head = "var(--text-heading)", warn = "var(--text-accent)", body = "var(--text-body)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const R = "₹";
const state = this.props.state ?? "main";
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", true),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const tagInk = (tag) => tag === "Special" ? warn : (tag === "Fixed" ? head : body);
const row = (vendor, trade, item, spec, tag, unit, q, rc) => ({
  city: "Sample city 1", vendor, trade, item, spec, tag, tagInk: tagInk(tag), unit,
  quoted: R + q, rc: rc ? R + rc : "No RC", rcInk: rc ? body : warn
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16,
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "Template BOQs", n: "Awaited", sub: "PM · 100 / 200 / 300", ink: warn, href: "MasterListTemplateBoq.dc.html", tipAbout: "Template BOQs", tipTitle: "Template BOQs (PM)", tipText: "PM uploads Excel, PDF or image per size band (100, 200, 300 sq ft) on List: Template BOQs. Tvastar parses rows for one-tap save, or says Could not read this file.", ...cell(0) },
    { label: "Layout templates", n: "Awaited", sub: "Retail Head · 3 bands", ink: warn, href: "MasterListLayoutTemplates.dc.html", tipAbout: "Layout templates", tipTitle: "Layout templates (Retail Head)", tipText: "Retail Head uploads layout files per size band (100, 200, 300 sq ft) on List: Layout templates; Tvastar parses details for one-tap save.", ...cell(1) },
    { label: "Past BOQs", n: "Awaited", sub: "Procurement · go-live", ink: warn, href: "MasterListPastBoq.dc.html", tipAbout: "Past BOQs", tipTitle: "Past BOQs (once at go-live)", tipText: "Procurement uploads past BOQs and rates by city once at go-live as Excel, PDF or image; Tvastar parses rows for one-tap save as benchmarks.", ...cell(2) }
  ],
  sizes: [
    { band: "100 sq ft", range: "Up to 150 sq ft" },
    { band: "200 sq ft", range: "151 to 250 sq ft" },
    { band: "300 sq ft", range: "Above 250 sq ft" }
  ],
  rows: [
    row("Vendor 1", "Civil", "Brick partition wall", "Fly ash brick, 100 mm, plastered", "Area-scaled", "sq ft", "180", "170"),
    row("Vendor 2", "Electrical", "Light point", "LED panel, 2 by 2 ft, with wiring", "Area-scaled", "each", "1,800", "1,700"),
    row("Vendor 2", "Electrical", "Power point", "5 A socket, concealed conduit", "Area-scaled", "each", "900", null),
    row("Vendor 3", "HVAC", "Split AC, 1.5 tonne", "5 star, with copper piping", "Fixed", "each", "45,000", "44,000"),
    row("Vendor 4", "Carpentry", "Reception counter", "Laminate finish, 18 mm ply", "Special", "each", "22,000", null)
  ],
  rules: [
    RL("One design set & wrong-store check", "3D, GFC drawings and unpriced BOQ Excel submit together on one screen. A BOQ upload naming another store is refused at upload."),
    RL("Upload, parse & canonical units", "All 3 list screens parse Excel, PDF or image for one-tap save with no row typing; unreadable files show Could not read this file. Units normalise via Item catalogue."),
    RL("Running stores & versions", "Each store pins the template BOQ and layout version it started with. Later saves create a new dated version without rewriting history."),
    RL("External POs & calendar days", "Tvastar matches parsed BOQs to parsed rate cards and never issues POs. Non-RC pricing takes 2 calendar days in IST before capex.")
  ]
};
}
}

export default MasterBoq
