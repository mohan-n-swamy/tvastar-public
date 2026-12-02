// GENERATED from "specs/012-tvastra-master/design/canvas/MasterMoney.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterMoney"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterMoney.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1966}

class MasterMoney extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1966px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"VP of Projects"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings: money, thresholds and points"} breadcrumbs={"Settings / Money & points"} subtitle={"VP of Projects & Project Head · Tue 24 Nov 2026, 10:40 IST"} />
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
                        {"The setting was not saved. What you entered is kept."}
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
                      {" Saving money or point rules needs a connection. Values from 10:40 IST below."}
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
                      {"No money or point values loaded yet."}
                    </span>
                    {" Start with Thresholds on watched numbers."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wallet"} title={"No money, threshold or point values loaded"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"VP of Projects keeps 7 money and threshold settings. Project Head keeps 4 point and delay settings."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"}>
                          {"Enter first values"}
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
                      {"VP: 6 of 7 loaded;"}
                    </span>
                    {" Project Head: 1 of 4 (3 awaited)."}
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
                  <section id={"edit"} aria-label={"Edit setting"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Edit setting"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Edit setting"} title={"Only keeper saves"} text={"VP of Projects saves the 7 money and threshold settings; Project Head saves the 4 delay and point settings. A blank watched threshold disables red or amber."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) repeat(3, 148px)","gap":"var(--sp-4)","alignItems":"end"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Setting *"} options={R(v," vpOpts ")} defaultValue={"Watched thresholds"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Vendor miss *"} defaultValue={"3"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"PM load *"} defaultValue={"6"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"At risk (d) *"} defaultValue={"2"} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 170px auto","gap":"var(--sp-4)","alignItems":"end"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason *"} defaultValue={"Adjust watched-number thresholds"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Effective *"} icon={"calendar"} defaultValue={"25 Nov 2026"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"check"} disabled={R(v," isOffline ")}>
                          {"Save setting"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"vp-lists"} aria-label={"VP of Projects settings"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"VP of Projects (7)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"VP of Projects settings table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 74px 116px 56px 140px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Setting"}
                        </span>
                        <span role={"cell"}>
                          {"Chapter"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Ver"}
                        </span>
                        <span role={"cell"}>
                          {"Saved"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," vpRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#edit"} style={S(Rs(v12,["display: grid; grid-template-columns: 24px minmax(0, 1fr) 74px 116px 56px 140px; gap: var(--sp-3); align-items: start; min-height: 48px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-2); border-top: 1px solid var(--border-subtle); border-left: "," r.mark ","; text-decoration: none; border-bottom: 0; color: var(--text-body); font-size: var(--ft-3); line-height: 1.272"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-4); "," r.tw ",""]))}>
                                {T(v12," r.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v12," r.sub ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," r.ch ")}
                            </span>
                            {"\n              "}
                            <span style={S(R(v12," r.sw "))}>
                              {T(v12," r.state ")}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," r.version ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," r.loaded ")}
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
                  <section id={"ph-lists"} aria-label={"Project Head settings"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Project Head (4)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Project Head settings table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 74px 116px 56px 140px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Setting"}
                        </span>
                        <span role={"cell"}>
                          {"Chapter"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Ver"}
                        </span>
                        <span role={"cell"}>
                          {"Saved"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," phRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#edit"} style={S(Rs(v12,["display: grid; grid-template-columns: 24px minmax(0, 1fr) 74px 116px 56px 140px; gap: var(--sp-3); align-items: start; min-height: 48px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-2); border-top: 1px solid var(--border-subtle); border-left: "," r.mark ","; text-decoration: none; border-bottom: 0; color: var(--text-body); font-size: var(--ft-3); line-height: 1.272"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-4); "," r.tw ",""]))}>
                                {T(v12," r.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v12," r.sub ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," r.ch ")}
                            </span>
                            {"\n              "}
                            <span style={S(R(v12," r.sw "))}>
                              {T(v12," r.state ")}
                            </span>
                            {"\n              "}
                            <span>
                              {T(v12," r.version ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," r.loaded ")}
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
                  <section id={"v1-lists"} aria-label={"Loaded v1 values"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.3fr)","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Thresholds (v1)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Watched thresholds"} title={"Optional red and amber flags"} text={"VP of Projects sets watched thresholds here. Leaving a measure blank shows no red or amber on reports. The PO pool is retired."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Watched thresholds table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," watchedRows ")).map((__it, __i) => { const v13 = { ...v, "d": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"165px minmax(0, 1fr)","gap":"var(--sp-4)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," d.k ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," d.v ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <h2 style={{"margin":"var(--sp-3) 0 0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Related screens"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Related screens table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," relatedLinks ")).map((__it, __i) => { const v13 = { ...v, "l": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                            <a href={R(v13," l.href ")} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 16px","gap":"var(--sp-3)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," l.title ")}
                                {" "}
                                <span style={{"fontWeight":"400","color":"var(--text-muted)"}}>
                                  {"· "}
                                  {T(v13," l.desc ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-link)","display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"arrow-right"} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n              "}
                            </a>
                            </span></span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Delay reasons (10)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Delay reasons"} title={"Weather and Other"} text={"Weather is decided by the PM within 2 days with no weather API in R1. Choosing Other requires a note and PM decides responsibility."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Delay reasons table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," delayRows ")).map((__it, __i) => { const v13 = { ...v, "d": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"108px minmax(0, 1fr)","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={S(Rs(v13,["font-weight: 700; color: "," d.ink ",""]))}>
                                {T(v13," d.g ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                                {T(v13," d.t ")}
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
                          {"History (3)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.when ")}
                                {" · "}
                                {T(v13," e.what ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," e.proof ")}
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
const bold = "font-weight: 700; color: var(--text-heading)";
const boldWarn = "font-weight: 700; color: var(--text-accent)";
const boldOk = "font-weight: 700; color: var(--text-success)";
const head = "var(--text-heading)", ok = "var(--text-success)", warn = "var(--text-accent)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-5)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const R = "₹";
const state = this.props.state ?? "main";
const ink = "1.5px solid var(--text-heading)";
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", true),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const wait = (name, ch, sub) => ({
  icon: "hourglass", ink: warn, name, ch, sub,
  state: "Awaited", sw: boldWarn, version: "None", loaded: "Not loaded",
  tw: bold, mark: "1.5px solid var(--surface-page)"
});
const done = (name, ch, sub, version, loaded, sel) => ({
  icon: "check", ink: ok, name, ch, sub,
  state: "Loaded", sw: boldOk, version, loaded,
  tw: sel ? bold : "font-weight: 600; color: var(--text-heading)",
  mark: sel ? ink : "1.5px solid var(--surface-page)"
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  sixteen: 16, yes: true, no: false,
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  vpOpts: [
    "Watched thresholds",
    "Capex threshold",
    "Retention terms",
    "BOQ check limits",
    "Default GC advance",
    "Kaizen window",
    "Project health rules"
  ],
  figures: [
    { label: "VP of Projects", n: "6 of 7", sub: "Health awaited", ink: ok, href: "#vp-lists", hasTip: false, ...cell(0) },
    { label: "Project Head", n: "1 of 4", sub: "Delays loaded", ink: warn, href: "#ph-lists", hasTip: true, tipAbout: "Project Head settings", tipTitle: "Points and snags apart", tipText: "Delay reasons v1 (10 reasons) is loaded. Fitment, vendor points (on-time award within 16 d build, snags judged apart) and agency revision points are awaited.", ...cell(1) },
    { label: "Capex limit", n: R + "12 lakh", sub: "CEO at/above", ink: head, href: "#vp-lists", hasTip: true, tipAbout: "Capex limit", tipTitle: "Alerts CEO at once", tipText: "Below ₹12 lakh approves with VP of Projects; ₹12 lakh or above goes to CEO. Saving a change alerts the CEO at once with old and new value, with no approval step.", ...cell(2) }
  ],
  vpRows: [
    done("Thresholds on watched numbers", "Ch 1-7", "Vendor miss 3, PM load 6, store at risk 2 d.", "v1", "Active", true),
    done("Capex and store cost threshold", "Ch 3 & 7", "Threshold " + R + "12 lakh. Below: VP of Projects; at or above: CEO.", "v1", "Active", false),
    done("Retention rate and retention period", "Ch 3 & 6", "Tracked for Chapter 6 closure; POs are made outside Tvastar.", "v1", "Active", false),
    done("BOQ check thresholds", "Ch 3", "Quantity variance, add-on, and rate variance thresholds.", "v1", "Active", false),
    done("Default GC early advance (PI)", "Ch 2", "GC " + R + "6 lakh PI advance; paid outside via Finance tracker.", "v1", "Active", false),
    done("Kaizen before-and-after window", "Ch 7", "Window and least number of finished stores.", "v1", "Active", false),
    wait("Project health rules: green, amber, red; gate wait targets", "Ch 7", "Store counts only, never one programme colour.")
  ],
  phRows: [
    done("Delay reasons", "Ch 4", "10 first reasons: 3 vendor\x27s, 6 not vendor\x27s, 1 Other.", "v1", "Active", false),
    wait("Fitment score values and severity scale", "Ch 1", "Property fitment scoring and severity scale."),
    wait("Vendor point values", "Ch 4", "On-time award within 16 d build (Day 1 to Day 16); snags apart."),
    wait("Agency points lost per revision", "Ch 2", "Tracks design agency revision points; no challenge deadline.")
  ],
  watchedRows: [
    { k: "Vendor repeated miss", v: "3 missed dates on one store" },
    { k: "PM load high", v: "6 open sites" },
    { k: "Store at risk", v: "2 days before the limit" }
  ],
  delayRows: [
    { g: "Vendor\x27s", ink: "var(--text-danger)", t: "Material not delivered on time" },
    { g: "Vendor\x27s", ink: "var(--text-danger)", t: "Not enough workers on site" },
    { g: "Vendor\x27s", ink: "var(--text-danger)", t: "Rework after a failed quality check" },
    { g: "Not vendor\x27s", ink: warn, t: "Site not available (landlord, mall or society stopped work)" },
    { g: "Not vendor\x27s", ink: warn, t: "Drawing or BOQ changed after start" },
    { g: "Not vendor\x27s", ink: warn, t: "Decision or approval from our side was late" },
    { g: "Not vendor\x27s", ink: warn, t: "Payment from our side was late" },
    { g: "Not vendor\x27s", ink: warn, t: "Another vendor\x27s work was not finished" },
    { g: "Not vendor\x27s", ink: warn, t: "Weather (PM decides in 2 days, no weather API in R1)" },
    { g: "Other", ink: "var(--text-muted)", t: "Other (note required; PM decides whose)" }
  ],
  relatedLinks: [
    { title: "Settings: House rules (H1 to H27)", desc: "VP of Projects · Rules drawer reads live", href: "MasterCalendar.dc.html#house-rules" },
    { title: "List: Rate list", desc: "Per-vendor rates parsed from Excel/PDF/image", href: "MasterListRateList.dc.html" },
    { title: "List: Vendors", desc: "Build vendors and design agency", href: "MasterListVendors.dc.html" },
    { title: "Settings: Rates & PO", desc: "12 active PO types & 3-day PO upload limit", href: "MasterRates.dc.html" }
  ],
  events: [
    { when: "Sample v1", what: "VP of Projects loaded Thresholds on watched numbers (3 values)", proof: "Vendor miss 3, PM load 6, store at risk 2 d." },
    { when: "Sample v1", what: "Project Head loaded Delay reasons (10 reasons)", proof: "3 vendor\x27s, 6 not vendor\x27s (Weather: no API in R1), 1 Other." },
    { when: "Sample v1", what: "VP of Projects loaded Capex threshold (" + R + "12 lakh)", proof: "Below " + R + "12 lakh approves with VP of Projects; at or above goes to CEO." }
  ],
  rules: [
    RL("Programme health", "Shows store counts across green, amber and red only; never rolls up into one programme colour."),
    RL("Wrong master entry", "Saving a corrected version lists every store that used the wrong entry so people fix them; earlier versions stay readable."),
    RL("Portal only, no payment promises", "Store opening target sits in Cities & design. Retention tracks closure in Ch 6; Tvastar never issues POs or promises payment dates."),
    RL("File-loaded lists", "All 20 List screens parse Excel, PDF or image for one-tap save (no row typing) and require every field except Rate list end date.")
  ]
};
}
}

export default MasterMoney
