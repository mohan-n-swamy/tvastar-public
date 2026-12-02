// GENERATED from "specs/012-tvastra-master/design/canvas/MasterChecklists.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterChecklists"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterChecklists.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1831}

class MasterChecklists extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1831px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings: checklists overview and GFC legend"} breadcrumbs={"Settings / Checklists"} subtitle={"Project Head · Tue 24 Nov 2026, 10:40 IST"} />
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
                        {"Could not read this file or save changes. Your entries are kept; upload a clear Excel, PDF or image."}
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
                      {" Saving or attaching needs a connection. Saved list from 10:40 IST below."}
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
                      {"No checklists loaded yet."}
                    </span>
                    {" Open each list on its own screen."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"Nothing loaded yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"GFC legend categories and the HR and Legal memo live here; all 13 checklists upload as Excel, PDF or image on their own screens."}
                      </p>
                      {"\n          "}
                      <a href={"MasterListSdrFormat.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open List: SDR format"}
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
                      {"9 of 13 checklists loaded;"}
                    </span>
                    {" HR & Legal memo pending."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <section id={"gfc"} aria-label={"GFC legend categories"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","minWidth":"0"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"GFC legend (v1)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"GFC legend categories"} title={"Drawing review categories"} text={"Project Head edits GFC legend categories directly here. Checked when reviewing Good for Construction drawings; every save creates a dated version."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"GFC categories table"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-2) var(--sp-5)"}}>
                        {"\n            "}
                        {Arr(R(v," gfcCategories ")).map((__it, __i) => { const v13 = { ...v, "g": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-muted)"}}>
                                {T(v13," g.num ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," g.name ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Category *"} placeholder={"Fire and life safety legend"} />
                        </span>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 160px","gap":"var(--sp-4)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Reason *"} defaultValue={"Add safety legend"} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Effective *"} icon={"calendar"} defaultValue={"25 Nov 2026"} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"md"} icon={"check"} disabled={R(v," isOffline ")}>
                              {"Save GFC categories"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <section id={"memo"} aria-label={"Written HR and Legal review memo"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"HR & Legal memo"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"HR and Legal review memo"} title={"Pilot-entry review memo"} text={"One VP of Projects coordinated review precedes real pilot data (earlier tests use synthetic data). Covers measures, scores, identities, location, hosting, devices, retention and AI. Upload once; no separate sign-off."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"HR and Legal memo status"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <__DS.Icon name={"hourglass"} size={R(v," sixteen ")} />
                          </span>
                          <span role="cell">{"Pending upload"}</span>
                        </div>
                        {"\n            "}
                        <div role={"row"} style={{"color":"var(--text-body)"}}>
                          <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Held by:"}
                          </span>
                          <span role="cell">{" VP of Projects & Project Head"}</span>
                        </div>
                        {"\n            "}
                        <div role={"row"} style={{"color":"var(--text-muted)"}}>
                          <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Due:"}
                          </span>
                          <span role="cell">{" Before real pilot data"}</span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} disabled={R(v," isOffline ")}>
                            {"Attach memo"}
                          </__DS.Button>
                        </span>
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"directory"} aria-label={"Checklist directory"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","alignItems":"flex-end","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","paddingBottom":"var(--sp-2)"}}>
                        {"Checklists (13)"}
                      </h2>
                      {"\n          "}
                      <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"width":"170px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Keeper"} options={R(v," keeperOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"150px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"State"} options={R(v," stateOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"width":"150px","flexShrink":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Chapter"} options={R(v," chapterOpts ")} defaultValue={"All"} />
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Checklists directory table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) minmax(0, 1.1fr) 122px 96px 110px 16px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"List screen"}
                        </span>
                        <span role={"cell"}>
                          {"Chapter & scope"}
                        </span>
                        <span role={"cell"}>
                          {"Kept by"}
                        </span>
                        <span role={"cell"}>
                          {"Version"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," lists ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," r.href ")} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) minmax(0, 1.1fr) 122px 96px 110px 16px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.name ")}
                              </span>
                              <span style={S(Rs(v12,["color: "," r.declInk ",""]))}>
                                {T(v12," r.declared ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," r.note ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," r.keeper ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["display: flex; flex-direction: column; gap: var(--sp-1); color: "," r.verInk ",""]))}>
                              <span style={{"fontWeight":"700"}}>
                                {T(v12," r.version ")}
                              </span>
                              <span>
                                {T(v12," r.loaded ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["display: inline-flex; align-items: center; gap: var(--sp-2); font-weight: 700; color: "," r.ink ",""]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                              {T(v12," r.state ")}
                            </span>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-link)","display":"inline-flex"}}>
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
const head = "var(--text-heading)", ok = "var(--text-success)", faint = "var(--text-faint)", warn = "var(--text-accent)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const state = this.props.state ?? "main";
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", true),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const awaited = (name, declared, keeper, note, href) => ({
  name, note, declared, declInk: faint, version: "None", verInk: faint,
  loaded: "Not loaded", keeper, state: "Awaited", icon: "hourglass", ink: warn, href
});
const loaded = (name, note, declared, version, on, keeper, href) => ({
  name, note, declared, declInk: head, version: "v" + version, verInk: head,
  loaded: on, keeper, state: "Loaded", icon: "check", ink: ok, href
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
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  gfcCategories: [
    { num: "01", name: "Civil & partition dimensions" },
    { num: "02", name: "Electrical load & circuit legend" },
    { num: "03", name: "Lighting lux & fixture placement" },
    { num: "04", name: "Plumbing & drainage routing" },
    { num: "05", name: "HVAC tonnage & ducting clearances" },
    { num: "06", name: "IT, CCTV & UPS point locations" },
    { num: "07", name: "Signage, fascia & branding zones" },
    { num: "08", name: "Lab sample cold-chain & safety" }
  ],
  keeperOpts: ["All", "Project Head", "Retail Head", "Central FM"],
  stateOpts: ["All", "Loaded", "Awaited"],
  chapterOpts: ["All", "Ch 1", "Ch 2", "Ch 4", "Ch 5", "Ch 6", "Ch 7"],
  figures: [
    { label: "List screens", n: "9 of 13", sub: "4 awaited", ink: ok, href: "#directory", hasTip: true, tipAbout: "Checklist list screens", tipTitle: "Upload, parse and confirm", tipText: "Each of the 13 checklists opens on its own List screen. Keepers upload Excel, PDF or image, review parsed rows and confirm in one tap; unreadable files show Could not read this file.", ...cell(0) },
    { label: "GFC legend", n: "8", sub: "v1 · PH edits", ink: ok, href: "#gfc", hasTip: false, ...cell(1) },
    { label: "HR & Legal memo", n: "Pending", sub: "Before pilot", ink: warn, href: "#memo", hasTip: false, ...cell(2) },
    { label: "Build template", n: "16 d", sub: "39 activities, 5 holds", ink: head, href: "MasterListSchedule.dc.html", hasTip: false, ...cell(3) }
  ],
  lists: [
    awaited("List: SDR format", "Format file not loaded", "Project Head", "Ch 2. Offline file uploaded on SDR screen.", "MasterListSdrFormat.dc.html"),
    awaited("List: 3D checklists (with fixture layout)", "0 rows loaded", "Retail Head", "Ch 2. Fixture layout, agency 3D and RC reference.", "MasterList3dChecklists.dc.html"),
    awaited("List: Handover docs & Ch 6 templates", "0 rows loaded", "Project Head", "Ch 6. Handover slots and templates.", "MasterListHandoverDocs.dc.html"),
    awaited("List: Store review contents", "0 rows loaded", "Project Head", "Ch 6. Closure review sections and source links.", "MasterListStoreReview.dc.html"),
    loaded("List: TDD Part A & 15-doc list", "Ch 1. Fill-in checklist by hunting team.", "35 items, 15 docs", "1", "Fri 13 Nov", "Retail Head", "MasterListTddA.dc.html"),
    loaded("List: TDD Part B checklist", "Ch 1. Fill-in checklist by PM.", "58 items", "1", "Fri 13 Nov", "Project Head", "MasterListTddB.dc.html"),
    loaded("List: TDD Part C form", "Ch 1. Decision and risk approval form.", "44 fields, 7 parts", "1", "Thu 19 Nov", "Project Head", "MasterListTddC.dc.html"),
    loaded("List: Construction schedule", "Ch 4. 39 activities (5 phases), Day 1 to 16, 5 hold points.", "39 rows", "3", "Mon 23 Nov", "Project Head", "MasterListSchedule.dc.html"),
    loaded("List: Quality checklist", "Ch 4. 5 hold points (Days 1, 6, 12, 14, 16), camera first.", "45 items, 5 stages", "1", "Mon 16 Nov", "Project Head", "MasterListQuality.dc.html"),
    loaded("List: Admin takeover checklist", "Ch 5. Strict camera first (2 d visit).", "155 items", "1", "Tue 17 Nov", "Central FM", "MasterListTakeoverAdmin.dc.html"),
    loaded("List: Retail takeover checklist", "Ch 5. Strict camera first (2 d visit).", "44 items", "1", "Tue 17 Nov", "Retail Head", "MasterListTakeoverRetail.dc.html"),
    loaded("List: Compliance checklist, section K", "Ch 5. 4 licence states per store.", "11 items", "1", "Mon 2 Nov", "Central FM", "MasterListCompliance.dc.html"),
    loaded("List: FM 30-day visit checklist", "Ch 7. Strict camera first.", "24 items", "1", "Wed 18 Nov", "Central FM", "MasterListFmVisit.dc.html")
  ],
  rules: [
    RL("Three checklist kinds", "Built-in per-role store list auto-ticks as steps finish; stage fill-in lists run during each stage; function heads save only their own lists and may add lists later."),
    RL("Pinning & corrections", "A store pins each checklist version when it first opens it; earlier versions stay readable. Saving a corrected version lists stores that used the wrong entry."),
    RL("Required fields & calendar days", "All 13 checklist List screens parse Excel, PDF or image for one-tap save with no row typing; blank required cells refuse the file. Calendar days in IST.")
  ]
};
}
}

export default MasterChecklists
