// GENERATED from "specs/012-tvastra-master/design/canvas/MasterDesign.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterDesign"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterDesign.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1417}

class MasterDesign extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1417px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Retail Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings: design rule book, file kinds and opening targets"} breadcrumbs={"Settings / Cities & design"} subtitle={"Retail Head · Tue 24 Nov 2026, 10:40 IST"} />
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
                        {"Your design setting was not saved. Your entries are kept."}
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
                      {" Saving needs a connection. Saved entries from 10:40 IST below."}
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
                      {"No design rules or targets loaded yet."}
                    </span>
                    {" Retail Head saves them here."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"map-pin"} title={"No design rules or targets loaded"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Upload Cities, 3D checklists and Layout templates as Excel, PDF or image on their List screens. Store IDs auto-generate from city code."}
                      </p>
                      {"\n          "}
                      <a href={"MasterListCities.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open List: Cities"}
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
                      {"1 exception awaits review (2 d);"}
                    </span>
                    {" 2 settings, 3 lists awaited."}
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
                  <section id={"book"} aria-label={"Design rule book"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.35fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","minWidth":"0"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Design rule book"}
                        </h2>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Sample rules"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"table"} aria-label={"Design rules table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"58px minmax(0, 1.5fr) minmax(0, 1fr) 86px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span role={"cell"}>
                            {"Rule"}
                          </span>
                          <span role={"cell"}>
                            {"Text"}
                          </span>
                          <span role={"cell"}>
                            {"Reason"}
                          </span>
                          <span role={"cell"}>
                            {"Date"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," rulesRows ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"58px minmax(0, 1.5fr) minmax(0, 1fr) 86px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," r.num ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-heading)"}}>
                                {T(v13," r.text ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.reason ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," r.date ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","gap":"var(--sp-4)","flexWrap":"wrap","paddingTop":"var(--sp-2)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"md"} icon={"check"} disabled={R(v," isOffline ")}>
                            {"Save book"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"plus"} disabled={R(v," isOffline ")}>
                            {"Propose rule"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Pending exception"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Pending rule exception"} title={"2-day Retail Head decision"} text={"Retail Head decides architect proposals and exceptions within 2 calendar days. Returned proposals show the architect the outcome, who holds it and by when."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n            "}
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"R-04 counter clearance"}
                        </span>
                        {"\n            "}
                        <span style={{"color":"var(--text-body)"}}>
                          {"Architect (Mon 23 Nov): 900 mm vs 1,050 mm clearance."}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"badge-check"} disabled={R(v," isOffline ")}>
                            {"Approve"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"ghost"} size={"md"} icon={"reply"} disabled={R(v," isOffline ")}>
                            {"Return"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <section id={"kinds"} aria-label={"Design file kinds"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","minWidth":"0"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"File kinds (awaited)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"File kinds table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 110px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          <span role={"cell"}>
                            {"Kind"}
                          </span>
                          <span role={"cell"}>
                            {"Format"}
                          </span>
                        </div>
                        {"\n            "}
                        {Arr(R(v," fileKinds ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 110px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," k.name ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                                {T(v13," k.ext ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"flexGrow":"1"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"File kind *"} placeholder={"MEP layout (.pdf)"} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"check"} disabled={R(v," isOffline ")}>
                            {"Save"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <section id={"targets"} aria-label={"Store opening targets"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-6)","minWidth":"0"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Opening targets (awaited)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Opening targets table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 80px 80px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          <span role={"cell"}>
                            {"City"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Q4 2026"}
                          </span>
                          <span role={"cell"} style={{"textAlign":"right"}}>
                            {"Q1 2027"}
                          </span>
                        </div>
                        {"\n            "}
                        {Arr(R(v," targets ")).map((__it, __i) => { const v13 = { ...v, "t": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) 80px 80px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," t.city ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"textAlign":"right"}}>
                                {T(v13," t.q4 ")}
                              </span>
                              {"\n                "}
                              <span role={"cell"} style={{"textAlign":"right"}}>
                                {T(v13," t.q1 ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"flexGrow":"1"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Note *"} defaultValue={"Initial quarter baseline"} />
                          </span>
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"check"} disabled={R(v," isOffline ")}>
                            {"Save"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"moved"} aria-label={"Retail Head list screens"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"List screens (3)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Retail Head lists table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) minmax(0, 1.8fr) 110px 16px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"List screen"}
                        </span>
                        <span role={"cell"}>
                          {"Scope"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," movedLists ")).map((__it, __i) => { const v12 = { ...v, "m": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," m.href ")} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) minmax(0, 1.8fr) 110px 16px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," m.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," m.desc ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontWeight":"700","color":"var(--text-accent)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"hourglass"} size={R(v12," sixteen ")} />
                              </span>
                              {"Awaited"}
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
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details id={"ids"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Store IDs & readiness (sample)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"150px 130px repeat(5, minmax(0, 1fr))","gap":"var(--sp-3)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"City"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Next ID"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"City list"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"4 heads"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"PM"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Vendors"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Rates"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        {Arr(R(v," cities ")).map((__it, __i) => { const v13 = { ...v, "c": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"150px 130px repeat(5, minmax(0, 1fr))","gap":"var(--sp-3)","alignItems":"center","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," c.name ")}
                                {" ("}
                                {T(v13," c.code ")}
                                {")"}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                                {T(v13," c.nextId ")}
                              </span>
                              {"\n                "}
                              {Arr(R(v13," c.checks ")).map((__it, __i) => { const v16 = { ...v13, "k": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  {"\n                  "}
                                  <span style={S(Rs(v16,["display: inline-flex; align-items: center; gap: var(--sp-2); font-weight: 700; color: "," k.ink ",""]))}>
                                    <span className="sc-host-x" style={{ display: "contents" }}>
                                      <__DS.Icon name={R(v16," k.icon ")} size={R(v16," sixteen ")} />
                                    </span>
                                    {T(v16," k.word ")}
                                  </span>
                                  {"\n                "}
                                </React.Fragment>
                              ) })}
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
const head = "var(--text-heading)", good = "var(--text-success)", warn = "var(--text-accent)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", false),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", true),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const M = { word: "Met", icon: "check", ink: good }, O = { word: "Owed", icon: "hourglass", ink: warn };
const ck = (a) => a.map((x) => ({ word: x.word, icon: x.icon, ink: x.ink }));
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures: [
    { label: "Rule book", n: "12", sub: "Sample · 1 exception", ink: head, href: "#book", tipAbout: "Design rule book", tipTitle: "Design rule book", tipText: "Retail Head owns and saves the book; only the agency architect proposes rules. While empty or unwritten, points show no rule written and route to the architect.", ...cell(0) },
    { label: "List screens", n: "0 of 3", sub: "Upload, parse & confirm", ink: warn, href: "#moved", tipAbout: "Retail Head list screens", tipTitle: "3 upload-and-parse lists", tipText: "Cities, 3D checklists and Layout templates open on their own List screens. Upload Excel, PDF or image; Tvastar parses rows for one-tap save, or says Could not read this file.", ...cell(1) },
    { label: "Opening target", n: "Awaited", sub: "City & quarter", ink: warn, href: "#targets", tipAbout: "Store opening target", tipTitle: "Opening target baseline", tipText: "Planned openings by city and quarter, kept by Retail Head. The first saved plan stays as the baseline; later edits create a new dated version.", ...cell(2) },
    { label: "Store IDs", n: "Auto", sub: "City + sequence", ink: good, href: "#ids", tipAbout: "Store IDs", tipTitle: "Tool-generated Store IDs", tipText: "The tool builds each Store ID from city code plus a running number. One confirmation before assign; no correction act and no pool upload.", ...cell(3) }
  ],
  movedLists: [
    { title: "List: List of cities", desc: "City name and city code for all active cities. Key: city code.", href: "MasterListCities.dc.html" },
    { title: "List: 3D checklists", desc: "Fixture layout, agency 3D and Retail Coordinator 3D reference checks.", href: "MasterList3dChecklists.dc.html" },
    { title: "List: Layout templates", desc: "100, 200 and 300 sq ft store layout template files. Key: size band.", href: "MasterListLayoutTemplates.dc.html" }
  ],
  rulesRows: [
    { num: "R-01", text: "Reception desk faces entry with clear patient sightline", reason: "Patient flow", date: "Mon 2 Nov" },
    { num: "R-04", text: "Minimum 1,050 mm clearance behind phlebotomy counter", reason: "Staff movement", date: "Mon 2 Nov" },
    { num: "R-08", text: "Sample storage fridge sits outside public waiting zone", reason: "Clinical safety", date: "Mon 16 Nov" },
    { num: "R-12", text: "Backlit fascia uses standard NorthstarOps colour ratio", reason: "Brand visibility", date: "Mon 16 Nov" }
  ],
  fileKinds: [
    { name: "Final 3D renders", ext: ".pdf / .jpg" },
    { name: "Fixture layout plan", ext: ".dwg / .pdf" },
    { name: "GFC drawing set", ext: ".pdf" },
    { name: "Unpriced BOQ sheet", ext: ".xlsx" }
  ],
  targets: [
    { city: "Sample city 1", q4: "7", q1: "9" },
    { city: "Sample city 2", q4: "4", q1: "6" },
    { city: "Sample city 3", q4: "3", q1: "5" }
  ],
  cities: [
    { name: "Sample city 1", code: "CT1", nextId: "CT1-0001", checks: ck([M, M, M, O, O]) },
    { name: "Sample city 2", code: "CT2", nextId: "CT2-0001", checks: ck([M, M, O, O, O]) },
    { name: "Sample city 3", code: "CT3", nextId: "CT3-0001", checks: ck([M, O, O, O, O]) }
  ],
  rules: [
    RL("Design file kinds & agency billing", "Editable Settings list of actual file kinds uploaded with final 3D (BOQ Excel parsed on upload). Design agency invoicing stays outside Tvastar."),
    RL("Versioning & running stores", "Every save creates a new dated version with reason and effective date. Running stores keep the versions they started with; earlier versions stay readable."),
    RL("City readiness & calendar days", "City codes come from List: Cities, and a store starts once all 5 city checks pass. All limits count calendar days in IST.")
  ]
};
}
}

export default MasterDesign
