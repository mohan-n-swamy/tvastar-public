// GENERATED from "specs/012-tvastra-master/design/canvas/MasterRates.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterRates"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterRates.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1604}

class MasterRates extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1604px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Procurement"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings: PO types and external PO upload limit"} breadcrumbs={"Settings / Rates & PO"} subtitle={"Procurement · Tue 24 Nov 2026, 10:40 IST"} />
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
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Your PO setting was not saved. What you entered is kept."}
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
                      {" Saving PO types or upload limit needs a connection. Saved values from 10:40 IST below."}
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
                      {"No PO settings saved yet."}
                    </span>
                    {" Set PO types and the external PO upload limit below."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"file-text"} title={"No PO settings saved yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Procurement keeps PO types and the 3-day external PO upload limit here; rate list and item catalogue upload on their own list screens."}
                      </p>
                      {"\n          "}
                      <a href={"MasterListRateList.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open List: Rate list"}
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
                      {"12 active PO types; 3-day external PO upload limit set."}
                    </span>
                    {" Tvastar never issues POs."}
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
                            {R(v11," f.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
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
                  <section id={"moved"} aria-label={"File-loaded lists"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"File-loaded lists (2)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Procurement list screens"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"270px 110px minmax(0, 1fr) 16px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"List screen"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Scope"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," movedLists ")).map((__it, __i) => { const v12 = { ...v, "m": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," m.href ")} style={{"display":"grid","gridTemplateColumns":"270px 110px minmax(0, 1fr) 16px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," m.title ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-weight: 700; color: "," m.ink ",""]))}>
                              {T(v12," m.state ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," m.desc ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-link)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"arrow-right"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"types"} aria-label={"Purchase order types"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"grid","gridTemplateColumns":"minmax(0, 1.35fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"PO types (12 active, 1 external)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"PO types table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"40px minmax(0, 1.3fr) minmax(0, 1fr) 76px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"#"}
                          </span>
                          <span role={"cell"}>
                            {"PO type"}
                          </span>
                          <span role={"cell"}>
                            {"Group"}
                          </span>
                          <span role={"cell"}>
                            {"Status"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," poTypes ")).map((__it, __i) => { const v13 = { ...v, "p": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"40px minmax(0, 1.3fr) minmax(0, 1fr) 76px","gap":"var(--sp-3)","alignItems":"center","minHeight":"40px","padding":"var(--sp-1) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-muted)"}}>
                                {T(v13," p.num ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," p.name ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"}>
                                {T(v13," p.group ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(Rs(v13,["font-weight: 700; color: "," p.stInk ",""]))}>
                                {T(v13," p.status ")}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Category mapping"}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Work-category to PO-type mapping"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n              "}
                          {Arr(R(v," pkgMap ")).map((__it, __i) => { const v14 = { ...v, "p": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.25fr) minmax(0, 1fr)","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                {"\n                  "}
                                <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                  {T(v14," p.pkg ")}
                                </span>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," p.po ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Add PO type"}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Type name *"} placeholder={"e.g. Cold-chain equipment"} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"Group *"} options={R(v," groupOpts ")} defaultValue={"Build"} />
                        </span>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"plus"} disabled={R(v," isOffline ")}>
                              {"Add PO type"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"po-limit"} aria-label={"External PO upload limit"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"External PO upload limit (3.6)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"External PO upload limit"} title={"Information portal only"} text={"Tvastar never generates, numbers, issues or sends POs. This sets how many calendar days Procurement or Finance has to upload item-wise PO Excels."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"150px minmax(0, 1fr) 170px auto","gap":"var(--sp-4)","alignItems":"end"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Days allowed *"} defaultValue={"3"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason *"} defaultValue={"External PO upload window (3.6)"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"In force *"} icon={"calendar"} defaultValue={"25 Nov 2026"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," isOffline ")}>
                          {"Save upload limit"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Saved versions"}
                        </span>
                        {"\n            "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <p style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"PO types:"}
                        </span>
                        {" 12 active (Design stays external). "}
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"External PO upload limit:"}
                        </span>
                        {" v1, 3 calendar days."}
                      </p>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n            "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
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
const head = "var(--text-heading)", ok = "var(--text-success)", warn = "var(--text-accent)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", true),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const RL = (k, v) => ({ k, v });
const pt = (num, name, group, ext) => ({
  num, name, group,
  status: ext ? "External" : "Active",
  stInk: ext ? "var(--text-muted)" : ok
});
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "PO types", n: "12 + 1", sub: "10 build, Upkeep, OSNE (Design ext.)", ink: ok, href: "#types", hasTip: true, tipAbout: "PO types", tipTitle: "External PO tracking", tipText: "Add PO types without a rebuild. Design agency billing stays outside Tvastar with no in-tool PO; retired types close and stay readable.", ...cell(0) },
    { label: "PO upload limit", n: "3 d", sub: "External PO Excel (3.6)", ink: ok, href: "#po-limit", hasTip: true, tipAbout: "External PO upload limit", tipTitle: "3-day PO proof upload", tipText: "POs are made and sent outside Tvastar, then uploaded as item-wise Excel proof within 3 days. Missing BOQ items alert Procurement Head, Project Head and VP of Projects.", ...cell(1) },
    { label: "File lists", n: "2", sub: "Upload, parse & confirm", ink: warn, href: "#moved", hasTip: true, tipAbout: "File-loaded lists", tipTitle: "Upload, parse and confirm", tipText: "Upload Excel, PDF or image on both List screens. Tvastar parses filled rows for one-tap save, or says Could not read this file. No row-by-row typing.", ...cell(2) }
  ],
  movedLists: [
    { title: "List: Rate list", state: "Awaited", ink: warn, desc: "Excel, PDF or image parsed by vendor & city (no GST); only end date is optional.", href: "MasterListRateList.dc.html" },
    { title: "List: Item catalogue", state: "Awaited", ink: warn, desc: "Excel, PDF or image parsed: item code, trade, canonical unit and spec.", href: "MasterListItemCatalogue.dc.html" }
  ],
  poTypes: [
    pt("1", "Civil and interiors", "Build", false),
    pt("2", "CCTV", "Build", false),
    pt("3", "HVAC", "Build", false),
    pt("4", "Signage and visual merchandising", "Build", false),
    pt("5", "Stationery", "Build", false),
    pt("6", "Water purifier", "Build", false),
    pt("7", "UPS", "Build", false),
    pt("8", "Blood mixer", "Build", false),
    pt("9", "Chemicals", "Build", false),
    pt("10", "IT assets", "Build", false),
    pt("11", "Upkeep", "Live store", false),
    pt("12", "Design", "Outside Tvastar", true),
    pt("13", "OSNE (Operating Supplies & Equipment)", "Own PO type", false)
  ],
  groupOpts: ["Build", "Live store", "OSNE / Special"],
  pkgMap: [
    { pkg: "Furniture, washroom, bought-out, electrical, lighting, fire extinguishers", po: "Under the vendor who supplies them" },
    { pkg: "Display units, branding, signages", po: "Signage and visual merchandising (or supplier vendor)" },
    { pkg: "Air conditioning", po: "HVAC" },
    { pkg: "OSNE", po: "Own PO type: 13. OSNE" }
  ],
  rules: [
    RL("External PO proof", "Procurement prices non-RC items within 2 calendar days before capex. POs are made outside Tvastar and uploaded as item-wise Excel proof so every BOQ item shows uploaded or not."),
    RL("Rate list activation", "Saved rate versions go live automatically on their start date with no separate Publish step; expired rows stay usable."),
    RL("Required fields on lists", "Every row field on all 20 file-loaded List screens is required except Rate list end date (optional). PO number pool and PO wording lists are retired."),
    RL("Wrong master entry", "Saving a corrected version lists every store that used the wrong entry so people fix them; earlier versions stay readable.")
  ]
};
}
}

export default MasterRates
