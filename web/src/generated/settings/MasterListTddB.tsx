// GENERATED from "specs/012-tvastra-master/design/canvas/MasterListTddB.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterListTddB"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterListTddB.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1460}

class MasterListTddB extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1460px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"List: TDD Part B checklist"} breadcrumbs={"Settings / Master home / List: TDD Part B"} subtitle={"Project Head · Tue 24 Nov 2026, 10:40 IST"} />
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
                        {"Upload could not be parsed and nothing was saved. Your reason and effective date are kept; upload a clearer Excel, PDF or image."}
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
                      {"No TDD Part B rows loaded yet."}
                    </span>
                    {" Upload Excel, PDF or image (58 technical items)."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"TDD Part B checklist is empty"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Excel, PDF or image; Tvastar parses and shows filled rows for one-tap save."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"paperclip"}>
                          {"Upload TDD Part B file"}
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
                      {"Loaded (v1): 58 items"}
                    </span>
                    {" across 7 sections (33 BLOCKER, 25 CHECK)."}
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
                          <__DS.Input label={"Reason *"} defaultValue={"Update cold-chain power criteria"} />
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
                            <InfoTip about={"Confirm and save"} title={"One-tap save by Project Head"} text={"Only Project Head loads and edits TDD Part B, with no second approver and no row-by-row typing. Every save creates a dated version."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                          <InfoTip about={"Parse check"} title={"Parse and 5 required columns"} text={"Reads Excel, PDF or image. Every row needs id, section, parameter, criteria and blocker. Unreadable files show Could not read this file; any blank cell refuses the file."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </span>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                          </span>
                          {"58 rows parsed."}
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
                              {"7 sections (C to J):"}
                            </span>
                            {" 5 fields read."}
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
                            {" review below, then save."}
                          </span>
                        </div>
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
                            {" upload a clearer Excel, PDF or image."}
                          </span>
                        </div>
                        {"\n          "}
                      </>) : null}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"rows"} aria-label={"Parsed TDD Part B rows"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"flex-end","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"170px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Section"} options={R(v," sectionOpts ")} defaultValue={"All 7"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"150px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Blocker"} options={R(v," blockerOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"210px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Search"} icon={"search"} placeholder={"id or parameter"} />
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
                    <div role={"table"} aria-label={"TDD Part B table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"56px 176px 180px minmax(0, 1fr) 120px","gap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"id *"}
                        </span>
                        <span role={"cell"}>
                          {"section *"}
                        </span>
                        <span role={"cell"}>
                          {"parameter *"}
                        </span>
                        <span role={"cell"}>
                          {"criteria *"}
                        </span>
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"blocker *"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Blocker flag"} title={"BLOCKER vs CHECK"} text={"BLOCKER flags deal-stopping technical failures during the PM site visit; CHECK items record standard technical observations."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        {Arr(R(v," rows ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={S(Rs(v13,["display: grid; grid-template-columns: 56px 176px 180px minmax(0, 1fr) 120px; gap: var(--sp-3); align-items: start; min-height: 44px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-top: 1px solid var(--border-subtle); border-left: 1.5px solid "," r.edge ","; color: var(--text-body); font-size: var(--ft-3); line-height: 1.272"]))}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," r.id ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.section ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(R(v13," r.pSt "))}>
                                {T(v13," r.parameter ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"}>
                                {T(v13," r.criteria ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(Rs(v13,["display: inline-flex; align-items: center; gap: var(--sp-2); font-weight: 700; color: "," r.bInk ",""]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," r.bIcon ")} size={R(v13," sixteen ")} />
                                </span>
                                {T(v13," r.blocker ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </>) : null}
                      {"\n          "}
                      {R(v," isFailed ") ? (<>
                        {"\n            "}
                        <div role={"row"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"56px","padding":"var(--sp-4) var(--sp-2)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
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
                          {"Version 1 (active, Fri 13 Nov):"}
                        </span>
                        {" Project Head loaded 58 rows (33 BLOCKER, 25 CHECK)."}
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
const good = "var(--text-success)", head = "var(--text-heading)", bad = "var(--text-danger)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const row = (id, section, parameter, criteria, blocker, sel) => ({
  id, section, parameter, criteria, blocker,
  edge: sel ? "var(--text-heading)" : "var(--surface-page)",
  pSt: sel ? "font-weight: 700; color: var(--text-heading)" : "font-weight: 600; color: var(--text-heading)",
  bIcon: blocker === "BLOCKER" ? "triangle-alert" : "check",
  bInk: blocker === "BLOCKER" ? "var(--text-accent)" : "var(--text-muted)"
});
const R = (k, v) => ({ k, v });
const isFailed = st === "failed", isOffline = st === "offline";
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed, isOffline,
  parseOk: !isFailed,
  saveDisabled: isOffline || isFailed,
  uploadFile: isFailed ? "tdd-part-b-v2.pdf" : "tdd-part-b-v2.xlsx",
  rowsStatus: isFailed ? "Could not read file · 0 rows parsed" : "Parsed (10 of 58 rows)",
  rowsStatusInk: isFailed ? bad : good,
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "State", n: "Loaded", sub: "v1 active", ink: good, hasTip: false, ...cell(0) },
    { label: "Total rows", n: "58", sub: "33 BLOCKER · 25 CHECK", ink: head, hasTip: true, tipAbout: "Total rows", tipTitle: "58 checks across 7 sections", tipText: "Covers sections C through J. Function head keeps all items as versions; a stage with no list loaded shows none, and nothing is invented.", ...cell(1) },
    { label: "Row key", n: "id", sub: "C1 to J10 · 5 columns (*)", ink: head, hasTip: false, ...cell(2) }
  ],
  sectionOpts: ["All 7", "C. Civil", "D. Electrical", "E. Plumbing", "F. HVAC", "G. IT", "H. Space", "J. Build"],
  blockerOpts: ["All", "BLOCKER", "CHECK"],
  rows: [
    row("C1", "C. Structural & Civil", "Structural Integrity: External", "No visible cracks in external columns, beams, walls. Note building age.", "BLOCKER", false),
    row("C6", "C. Structural & Civil", "Flooring Condition", "Existing flooring level, no hollow tiles, no major damage. Note finish.", "CHECK", false),
    row("C7", "C. Structural & Civil", "Clear Ceiling Height", "Minimum clear height 10 ft (3.0 m). Measure actual height and note.", "BLOCKER", false),
    row("D1", "D. Electrical", "Sanctioned Power Load", "Minimum 5 kW sanctioned load required. Verify DISCOM sanction letter.", "BLOCKER", true),
    row("D4", "D. Electrical", "DB Panel & Wiring", "Existing DB panel MCBs and ELCBs working. Note PVC or open wiring.", "CHECK", false),
    row("E1", "E. Plumbing & Water", "Municipal Water Supply", "Municipal water connection exists. Continuous supply or tanker dependent.", "BLOCKER", false),
    row("F1", "F. HVAC & Ventilation", "AC Outdoor Unit Space", "Load-bearing wall or ledge for outdoor AC unit with clear airflow.", "BLOCKER", false),
    row("G1", "G. IT & Telecom", "Broadband / Fiber", "Fiber broadband available (Jio, ACT, Airtel). Confirm ISP serviceability.", "BLOCKER", false),
    row("H1", "H. Space Planning", "Carpet Area: Minimum", "Minimum carpet area 350 sq ft. Measure actual carpet and built-up area.", "BLOCKER", false),
    row("J1", "J. Fit-Out & Build", "Landlord Written NOC", "Written NOC authorising civil, electrical, and plumbing works in unit.", "BLOCKER", false)
  ],
  rules: [
    R("Applies from", "Effective date set on Save; applies to properties starting TDD Part B after that date."),
    R("Running properties", "Properties already under way keep the checklist version they started with; nothing is rewritten."),
    R("Corrections and retirement", "Upload a corrected dated file (Excel, PDF or image); the tool lists affected properties. Removed items are omitted in new versions, never deleted."),
    R("Screens reading this list", "TDD Part B (PM visit, phone and desktop) and Master home. All day limits count calendar days in IST.")
  ]
};
}
}

export default MasterListTddB
