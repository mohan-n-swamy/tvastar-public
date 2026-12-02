// GENERATED from "specs/012-tvastra-master/design/canvas/MasterListTakeoverRetail.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterListTakeoverRetail"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterListTakeoverRetail.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1410}

class MasterListTakeoverRetail extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1410px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Retail Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"List: Retail takeover checklist"} breadcrumbs={"Settings / Master home / List: Retail takeover"} subtitle={"Retail Head · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px","borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-2)"}}>
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n          "}
                    <a href={"MasterHome.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                      </span>
                      {"Master home"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      {"Profile"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Could not read this file"}>
                        {"Upload could not be parsed and nothing was saved. Reason and date are kept; upload a clearer Excel, PDF or image."}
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
                      {" Saving needs a connection. Loaded v1 rows from 10:40 IST shown below."}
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
                      {"No Retail takeover rows loaded yet."}
                    </span>
                    {" Upload Excel, PDF or image (44 rows, 17 columns)."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"Retail takeover checklist is empty"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Excel, PDF or image; Tvastar parses all 44 checks and shows them filled for one-tap save."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"paperclip"}>
                          {"Upload takeover file"}
                        </__DS.Button>
                      </span>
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
                      {"Loaded (v1): 44 checks."}
                    </span>
                    {" Upload Excel, PDF or image; review parsed rows for one-tap save."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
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
                          <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ",""]))}>
                            {T(v11," f.n ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," f.sub ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"upload"} aria-label={"Upload, parse and save version"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.15fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} disabled={R(v," isOffline ")}>
                            {"Choose file"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                            {T(v," uploadFile ")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Excel, PDF or image"}
                          </span>
                          {"\n            "}
                        </span>
                        {"\n            "}
                        <a href={"#template"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","marginLeft":"auto"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"download"} size={R(v," sixteen ")} />
                          </span>
                          {"Template (.xlsx)"}
                        </a>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 170px","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Reason *"} defaultValue={"Refresh takeover photo instructions"} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Effective date *"} icon={"calendar"} defaultValue={"25 Nov 2026"} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," saveDisabled ")}>
                              {"Confirm and save"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Confirm and save"} title={"One-tap save by Retail Head"} text={"Only Retail Head saves Retail takeover items directly with a reason and effective date, with no second approver and no row-by-row typing."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"} disabled={R(v," isOffline ")}>
                            {"Re-read"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)"}}>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        <span>
                          {"Parse check"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Parse check"} title={"Parse and 17 required columns"} text={"Reads Excel, PDF or image. All 17 fields are required; write None where not used. Unreadable files show Could not read this file; any blank cell refuses the file."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </span>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                          </span>
                          {"44 rows parsed."}
                        </span>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-success)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"17 required fields:"}
                            </span>
                            {" RTL-01 to RTL-44 read."}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-muted)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"One-tap confirm:"}
                            </span>
                            {" review rows below, then save."}
                          </span>
                        </div>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Unreadable file: \"Could not read this file\"."}
                        </span>
                        {"\n          "}
                      </>) : null}
                      {"\n          "}
                      {R(v," isFailed ") ? (<>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-danger)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                          </span>
                          {"Could not read this file."}
                        </span>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-danger)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"No rows parsed:"}
                            </span>
                            {" blurry scan or missing required columns."}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          <span style={{"color":"var(--text-danger)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Nothing saved:"}
                            </span>
                            {" v1 stays active; upload a clearer file."}
                          </span>
                        </div>
                        {"\n          "}
                      </>) : null}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"rows"} aria-label={"Parsed Retail takeover rows"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"flex-end","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"220px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Section"} options={R(v," secFilterOpts ")} defaultValue={"All 6 sections"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"160px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Severity"} options={R(v," sevFilterOpts ")} defaultValue={"All severities"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"200px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Search"} icon={"search"} placeholder={"RTL-01 to 44"} />
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={S(Rs(v,["font-size: var(--ft-3); color: "," rowsStatusInk ","; font-weight: 600; padding-bottom: var(--sp-2)"]))}>
                        {T(v," rowsStatus ")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Retail takeover table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"78px 130px minmax(0, 1fr) 118px 72px 128px 106px 124px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Item ID *"}
                        </span>
                        <span role={"cell"}>
                          {"Section *"}
                        </span>
                        <span role={"cell"}>
                          {"Element *"}
                        </span>
                        <span role={"cell"}>
                          {"Severity *"}
                        </span>
                        <span role={"cell"}>
                          {"Grade *"}
                        </span>
                        <span role={"cell"}>
                          {"Fix owner *"}
                        </span>
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Photo *"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Photo gate"} title={"Strict camera first"} text={"Stamped camera photos must be captured on site before any OK, Not OK or NA result can save."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        <span role={"cell"}>
                          {"Results *"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        {Arr(R(v," rows ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={"#inspector-fold"} onClick={R(v13," r.pick ")} style={S(Rs(v13,["display: grid; grid-template-columns: 78px 130px minmax(0, 1fr) 118px 72px 128px 106px 124px; gap: var(--sp-3); align-items: start; min-height: 44px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-top: 1px solid var(--border-subtle); border-left: "," r.edge ","; text-decoration: none; border-bottom: 0; color: var(--text-body); font-size: var(--ft-3); line-height: 1.272"]))}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," r.id ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.secShort ")}
                              </span>
                              {"\n                "}
                              <span style={S(R(v13," r.elSt "))}>
                                {T(v13," r.element ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["display: inline-flex; align-items: center; gap: var(--sp-1); font-weight: 700; color: "," r.sevInk ",""]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," r.sevIcon ")} size={R(v13," sixteen ")} />
                                </span>
                                {T(v13," r.severity ")}
                              </span>
                              {"\n                "}
                              <span>
                                {T(v13," r.grade ")}
                              </span>
                              {"\n                "}
                              <span>
                                {T(v13," r.fixOwner ")}
                              </span>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"camera"} size={R(v13," sixteen ")} />
                                </span>
                                {T(v13," r.photoCond ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.results ")}
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </>) : null}
                      {"\n          "}
                      {R(v," isFailed ") ? (<>
                        {"\n            "}
                        <div role={"row"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"56px","padding":"var(--sp-4) var(--sp-3)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span role={"cell"} style={{"color":"var(--text-danger)","display":"inline-flex","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <span role={"cell"}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Could not read "}
                              {T(v," uploadFile ")}
                              {"."}
                            </span>
                            {" 0 rows parsed (v1 stays active). Upload a clearer Excel, PDF or image."}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </>) : null}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details id={"inspector-fold"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Inspect parsed row "}
                          {T(v," sel.id ")}
                          {" (17 fields *)"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-3) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," inspectorFields ")).map((__it, __i) => { const v13 = { ...v, "f": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," f.label ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," f.val ")}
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
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Versions (1 saved)"}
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
                          {"Version 1 (active, Mon 16 Nov 2026):"}
                        </span>
                        {" Retail Head loaded 44 items (7 Critical, 37 Non-critical)."}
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
const pickedId = (this.state && this.state.picked) || "RTL-36";
const good = "var(--text-success)", warn = "var(--text-accent)", bad = "var(--text-danger)", head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const wideDay = "One wide photo with all in frame. Not OK needs close-up.";
const darkPhoto = "One photo after dark with all lit. Not OK needs close-up.";
const rawRows = [
  { id: "RTL-01", section: "1. OUTSIDE THE STORE", secShort: "1. Outside", element: "Fascia signage", question: "Does the primary fascia signboard match approved design and local spelling?", how: "Look", compare: "Slide 39", severity: "Critical", grade: "Critical", fixOwner: "Signage Vendor", photoGroup: "RTL-P01", photoCond: "Day", photoInstr: wideDay, reading: "None", applies: "All formats", related: "ADM-001", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-02", section: "1. OUTSIDE THE STORE", secShort: "1. Outside", element: "Fascia signage (lit)", question: "After dark, is every letter of the signboard lit with no dark patch?", how: "Test", compare: "Slide 39", severity: "Non-critical", grade: "Major", fixOwner: "Signage Vendor", photoGroup: "RTL-P02", photoCond: "After dark", photoInstr: darkPhoto, reading: "None", applies: "All formats", related: "ADM-002", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-09", section: "2. ENTRY AND RECEPTION", secShort: "2. Entry", element: "First impression", question: "Standing at the door, does the store match the approved 3D views?", how: "Look", compare: "Slides 41, 58", severity: "Non-critical", grade: "Major", fixOwner: "PM", photoGroup: "RTL-P03", photoCond: "Day", photoInstr: wideDay, reading: "None", applies: "All formats", related: "ADM-029", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-17", section: "3. WAITING AREAS", secShort: "3. Waiting", element: "Vertical garden", question: "Is the green wall covered with tagline lit evenly?", how: "Test", compare: "Slide 41", severity: "Non-critical", grade: "Major", fixOwner: "Main Contractor", photoGroup: "RTL-P05", photoCond: "Day", photoInstr: wideDay, reading: "None", applies: "All formats", related: "ADM-039", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-23", section: "4. SAMPLE COLLECTION AND WORK COUNTER", secShort: "4. Collection", element: "Patient chair", question: "Is the patient chair clean, comfortable and steady?", how: "Test", compare: "Slide 44", severity: "Critical", grade: "Critical", fixOwner: "Main Contractor", photoGroup: "RTL-P06", photoCond: "Day", photoInstr: wideDay, reading: "None", applies: "All formats", related: "ADM-047", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-28", section: "5. WASHROOM", secShort: "5. Washroom", element: "Drain smell", question: "Is the washroom spotless, with no smell?", how: "Look", compare: "Slide 44", severity: "Critical", grade: "Critical", fixOwner: "Main Contractor", photoGroup: "RTL-P07", photoCond: "Day", photoInstr: wideDay, reading: "None", applies: "All formats", related: "ADM-074", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-36", section: "6. WHOLE STORE", secShort: "6. Whole store", element: "Cooling", question: "Is the store cool and comfortable (about 24 °C)?", how: "Measure", compare: "3D views", severity: "Critical", grade: "Critical", fixOwner: "AC Vendor", photoGroup: "RTL-P10", photoCond: "Reading", photoInstr: "Photo of instrument or app screen showing reading. Type reading in.", reading: "Room temperature (°C)", applies: "All formats", related: "ADM-115", secK: "None", results: "OK / Not OK / NA" },
  { id: "RTL-44", section: "6. WHOLE STORE", secShort: "6. Whole store", element: "Customer-eye walk", question: "Sitting in each chair, is nothing broken, dirty or unfinished?", how: "Look", compare: "3D views", severity: "Non-critical", grade: "Major", fixOwner: "PM", photoGroup: "RTL-P11", photoCond: "Day", photoInstr: wideDay, reading: "None", applies: "All formats", related: "ADM-143", secK: "None", results: "OK / Not OK / NA" }
];
const sel = rawRows.find((r) => r.id === pickedId) || rawRows[6];
const rows = rawRows.map((r) => ({
  ...r,
  edge: r.id === sel.id ? "1.5px solid var(--text-heading)" : "1.5px solid var(--surface-page)",
  elSt: r.id === sel.id ? "font-weight: 700; color: var(--text-heading)" : "font-weight: 600; color: var(--text-heading)",
  sevInk: r.severity === "Critical" ? warn : muted,
  sevIcon: r.severity === "Critical" ? "triangle-alert" : "clipboard-check",
  pick: () => this.setState({ picked: r.id })
}));
const inspectorFields = [
  { label: "1. Item ID *", val: sel.id },
  { label: "2. Section *", val: sel.section },
  { label: "3. Element *", val: sel.element },
  { label: "4. Question to answer *", val: sel.question },
  { label: "5. How to check *", val: sel.how },
  { label: "6. Compare with *", val: sel.compare },
  { label: "7. Severity (tool) *", val: sel.severity },
  { label: "8. Grade *", val: sel.grade },
  { label: "9. Fix owner *", val: sel.fixOwner },
  { label: "10. Photo group *", val: sel.photoGroup },
  { label: "11. Photo condition *", val: sel.photoCond },
  { label: "12. Photo instruction *", val: sel.photoInstr },
  { label: "13. Reading to record *", val: sel.reading },
  { label: "14. Applies to *", val: sel.applies },
  { label: "15. Related item *", val: sel.related },
  { label: "16. Section K overlap *", val: sel.secK },
  { label: "17. Result options *", val: sel.results }
];
const R = (k, v) => ({ k, v });
const isFailed = st === "failed", isOffline = st === "offline";
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed, isOffline,
  parseOk: !isFailed,
  saveDisabled: isOffline || isFailed,
  uploadFile: isFailed ? "takeover-retail-v2.pdf" : "takeover-retail-v2.xlsx",
  rowsStatus: isFailed ? "Could not read file · 0 rows parsed" : "Parsed (8 of 44 rows)",
  rowsStatusInk: isFailed ? bad : good,
  yes: true, no: false, sixteen: 16,
  rows, sel, inspectorFields,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "State", n: "Loaded", sub: "v1 active", ink: good, hasTip: false, ...cell(0) },
    { label: "Checklist rows", n: "44", sub: "7 Critical · 6 sections", ink: head, hasTip: true, tipAbout: "Checklist rows", tipTitle: "44 checks across 6 sections", tipText: "7 Critical and 37 Non-critical items (RTL-01 to RTL-44) in 11 photo groups. Function head keeps all items; nothing is invented.", ...cell(1) },
    { label: "Row key", n: "Item ID", sub: "17 required columns (*)", ink: head, hasTip: false, ...cell(2) }
  ],
  secFilterOpts: ["All 6 sections", "1. Outside (8)", "2. Entry (8)", "3. Waiting (6)", "4. Collection (5)", "5. Washroom (7)", "6. Whole store (10)"],
  sevFilterOpts: ["All severities", "Critical (7)", "Non-critical (37)"],
  rules: [
    R("Applies from", "Effective date set on Save; applies to stores starting Retail takeover after that date."),
    R("Running stores", "Stores already in takeover keep the checklist version they started with and record it."),
    R("Corrections and retirement", "Upload a new dated Excel, PDF or image with a reason; the tool lists affected stores. Removed checks are omitted, never deleted."),
    R("Screens reading this list", "Retail takeover (phone and desktop, 2-day visit) and Snag tracker. All day limits count calendar days in IST.")
  ]
};
}
}

export default MasterListTakeoverRetail
