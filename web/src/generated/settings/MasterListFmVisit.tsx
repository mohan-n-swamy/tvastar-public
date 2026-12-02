// GENERATED from "specs/012-tvastra-master/design/canvas/MasterListFmVisit.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterListFmVisit"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterListFmVisit.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1360}

class MasterListFmVisit extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1360px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Central FM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"List: FM 30-day visit checklist"} breadcrumbs={"Settings / Master home / List: FM 30-day visit"} subtitle={"Central FM · Tue 24 Nov 2026, 10:40 IST"} />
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
                      {" Saving needs a connection. Version 1 from 10:40 IST shown below."}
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
                      {"No visit checks loaded yet."}
                    </span>
                    {" Upload Excel, PDF or image (VIS-01 to VIS-24)."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"No FM visit checklist loaded"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Excel, PDF or image; Tvastar parses all 24 visit checks and shows rows for one-tap save."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"paperclip"}>
                          {"Upload visit checklist"}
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
                      {"Version 1 active (24 checks, 9 zones)."}
                    </span>
                    {" Upload Excel, PDF or image for one-tap save."}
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
                          <__DS.Input label={"Reason *"} defaultValue={"Add QR spot scan note"} />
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
                            <InfoTip about={"Confirm and save"} title={"One-tap save by Central FM"} text={"Central FM saves updates directly with a reason and effective date, with no Project Head approval and no row-by-row typing."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                          <InfoTip about={"Parse check"} title={"Parse and 8 required columns"} text={"Reads Excel, PDF or image. All 8 columns are required; write None for no reading. Unreadable files show Could not read this file; blank cells refuse the file."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </span>
                      {"\n          "}
                      {R(v," parseOk ") ? (<>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                          </span>
                          {"24 rows parsed."}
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
                              {"8 required fields:"}
                            </span>
                            {" VIS-01 to VIS-24 read."}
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
                  <section id={"rows"} aria-label={"Parsed FM visit checks"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"flex-end","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"210px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Zone"} options={R(v," zoneOpts ")} defaultValue={"All 9 zones"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"150px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Photo"} options={R(v," photoOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"190px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Find"} icon={"search"} placeholder={"VIS-01 to 24"} />
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-5)","paddingBottom":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={S(Rs(v,["font-size: var(--ft-3); color: "," rowsStatusInk ","; font-weight: 600"]))}>
                          {T(v," rowsStatus ")}
                        </span>
                        {"\n            "}
                        <a href={"MasterUpkeep.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                          {"Upkeep"}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                          </span>
                        </a>
                        {"\n          "}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"FM visit checklist table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"70px 124px minmax(0, 1fr) 86px 64px 76px 118px 112px","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Item ID *"}
                        </span>
                        <span role={"cell"}>
                          {"Zone *"}
                        </span>
                        <span role={"cell"}>
                          {"Check *"}
                        </span>
                        <span role={"cell"}>
                          {"How *"}
                        </span>
                        <span role={"cell"}>
                          {"Group *"}
                        </span>
                        <span role={"cell"}>
                          {"Photo *"}
                        </span>
                        <span role={"cell"}>
                          {"Reading *"}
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
                            <div role={"row"} style={S(Rs(v13,["display: grid; grid-template-columns: 70px 124px minmax(0, 1fr) 86px 64px 76px 118px 112px; gap: var(--sp-3); align-items: start; min-height: 44px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-top: 1px solid var(--border-subtle); border-left: "," r.rule ","; color: var(--text-body); font-size: var(--ft-3); line-height: 1.272"]))}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," r.id ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.zone ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(R(v13," r.tw "))}>
                                {T(v13," r.check ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                                {T(v13," r.how ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," r.group ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                                {T(v13," r.photoCond ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={S(R(v13," r.readW "))}>
                                {T(v13," r.reading ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.results ")}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n            "}
                        {Arr(R(v," history ")).map((__it, __i) => { const v13 = { ...v, "h": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                {T(v13," h.when ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-heading)"}}>
                                {T(v13," h.what ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," h.proof ")}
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
const head = "var(--text-heading)", ok = "var(--text-success)", bad = "var(--text-danger)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const mkRow = (id, zone, check, how, group, photoCond, reading, results, sel) => ({
  id, zone, check, how, group, photoCond, reading, results,
  readW: reading !== "None" ? "font-weight: 700; color: var(--text-heading)" : "color: var(--text-muted)",
  tw: sel ? "font-weight: 700; color: var(--text-heading)" : "font-weight: 600; color: var(--text-heading)",
  rule: sel ? "1.5px solid var(--text-heading)" : "1.5px solid var(--surface-page)"
});
const RL = (k, v) => ({ k, v });
const isFailed = st === "failed", isOffline = st === "offline";
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed, isOffline,
  parseOk: !isFailed,
  saveDisabled: isOffline || isFailed,
  uploadFile: isFailed ? "fm-visit-v2.pdf" : "fm-visit-v2.xlsx",
  rowsStatus: isFailed ? "Could not read file · 0 rows parsed" : "Parsed (8 of 24 rows)",
  rowsStatusInk: isFailed ? bad : ok,
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "State", n: "Loaded v1", sub: "24 checks · 9 zones", ink: ok, hasTip: false, ...cell(0) },
    { label: "Row key", n: "VIS-01 to 24", sub: "8 required columns (*)", ink: head, hasTip: false, ...cell(1) },
    { label: "Capture rule", n: "Camera first", sub: "Photo before result", ink: head, hasTip: true, tipAbout: "Camera-first rule", tipTitle: "Strict camera first", tipText: "No 30-day visit result saves before its stamped photo in the named photo group. Marking Not OK opens a timed upkeep action task.", ...cell(2) }
  ],
  zoneOpts: ["All 9 zones", "Exterior", "Entry and area", "Counter", "Collection and BOH", "Washroom", "Services", "Safety", "Whole store", "Assets"],
  photoOpts: ["All", "Day", "Reading", "QR scan"],
  rows: [
    mkRow("VIS-01", "Exterior", "Signboard and side sign clean, undamaged and fully lit", "Test", "P01", "Day", "None", "OK / Not OK / NA", false),
    mkRow("VIS-04", "Entry & area", "Brand posters, wall graphics and screens current and straight", "Look", "P02", "Day", "None", "OK / Not OK / NA", false),
    mkRow("VIS-08", "Counter", "Reception counter and logo light clean; no visible wires", "Look", "P03", "Day", "None", "OK / Not OK / NA", false),
    mkRow("VIS-12", "Collection & BOH", "Sample fridge at 2 to 8 °C", "Measure", "P05", "Reading", "Fridge temp (°C)", "OK / Not OK / NA", true),
    mkRow("VIS-15", "Services", "AC cooling to about 24 °C with no drip or noise", "Measure", "P07", "Reading", "Room temp (°C)", "OK / Not OK / NA", false),
    mkRow("VIS-20", "Safety", "Fire extinguisher in place, gauge green, within date", "Look", "P10", "Day", "None", "OK / Not OK / NA", false),
    mkRow("VIS-23", "Whole store", "Licences displayed and valid", "Document", "P11", "Day", "None", "OK / Not OK / NA", false),
    mkRow("VIS-24", "Assets", "Assets match register (QR scan of 5 assets); no unapproved edits", "Scan", "P12", "QR scan", "None", "OK / Not OK / NA", false)
  ],
  history: [
    { when: "Wed 18 Nov 2026, 10:15 IST", what: "Version 1 active (Central FM)", proof: "24 visit items (VIS-01 to VIS-24)" }
  ],
  rules: [
    RL("Applies from & in-flight", "Effective date applies to new visits after that date. Stores and visits already open keep the checklist version they started with."),
    RL("Corrections & retirement", "Upload a new dated Excel, PDF or image with a reason (tool lists affected stores). Removed checks are omitted in a new version, never deleted."),
    RL("Screens reading this list", "FM 30-day visit (Ch 7), Upkeep actions and FM view audit trail. All visit schedules count calendar days in IST.")
  ]
};
}
}

export default MasterListFmVisit
