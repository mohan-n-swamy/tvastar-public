// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewAsset.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewAsset"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, ExportMenu, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './ViewAsset.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1151}

class ViewAsset extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1151px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"#more"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0","alignSelf":"flex-start","color":"var(--text-link)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600"}}>
                  {"More"}
                </span>
                {"\n    "}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Asset view"}
                </h1>
                {"\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                    {"No assets match these filters."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"148 assets, 4 pending."}
                    </span>
                    {Tc(v," Start with Northwood 1.")}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                      {"Last loaded assets stay below. Your filters are kept."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"refresh-cw"} block={R(v," yes ")}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                    <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                      {"No signal."}
                    </span>
                    {" Last loaded Tue 24 Nov, 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <div style={{"paddingTop":"var(--sp-4)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"package"} title={"No assets in this view"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"Store asset register, transfers, disposals and verification appear here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} block={R(v," yes ")}>
                          {"Clear filters"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                  {"\n\n      "}
                  <section aria-label={"Find an asset"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={"Find an asset"} icon={"search"} placeholder={"Asset ID, store, vendor, PO or invoice"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"search"} block={R(v," yes ")}>
                        {"Find asset"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Register summary"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-3) var(--sp-2) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," c.hasTip ") ? (<>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} side={"top"} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                              {"\n              "}
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={R(v11," c.href ")} style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," c.ink ","; text-decoration: none; border-bottom: 0"]))}>
                            {T(v11," c.n ")}
                          </a>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," c.sub ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Pending now"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Pending now"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Pending assets table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 88px","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Asset / Store"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," activeNow ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Store.dc.html"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 88px","gap":"var(--sp-2)","alignItems":"baseline"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," a.title ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," a.ink ","; text-align: right"]))}>
                                {T(v12," a.status ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," a.note ")}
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
                    <details id={"detail"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {Tc(v,"Selected: AST-BLR-0142")}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        {Arr(R(v," detailFields ")).map((__it, __i) => { const v13 = { ...v, "f": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," f.label ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                {T(v13," f.val ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","paddingTop":"var(--sp-2)"}}>
                          {"History (nothing deleted)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," history ")).map((__it, __i) => { const v13 = { ...v, "h": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," h.date ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                {T(v13," h.what ")}
                                {" ("}
                                {T(v13," h.who ")}
                                {")"}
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
                    <details id={"register"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Stores (5), register & changes (3)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Stores (5)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," stores ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={"Store.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," s.store ")}
                                </span>
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," s.counts ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," s.ink ","; white-space: nowrap"]))}>
                                {T(v13," s.status ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","paddingTop":"var(--sp-2)"}}>
                          {"Other assets (3 of 148)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," assets ")).map((__it, __i) => { const v13 = { ...v, "a": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={"Store.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," a.title ")}
                                </span>
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," a.store ")}
                                  {" · "}
                                  {T(v13," a.refs ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," a.ink ","; white-space: nowrap"]))}>
                                {T(v13," a.status ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <span id={"changes"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","paddingTop":"var(--sp-2)"}}>
                          {"Transfers & disposals (3)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," changes ")).map((__it, __i) => { const v13 = { ...v, "ch": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={"Store.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," ch.title ")}
                                </span>
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," ch.route ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," ch.ink ","; white-space: nowrap"]))}>
                                {T(v13," ch.status ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details id={"filters"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Filters & export"}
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
                      <div style={{"padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"City"} options={R(v," cityOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"PM"} options={R(v," pmOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Vendor"} options={R(v," vendorOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Period"} options={R(v," periodOptions ")} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                        </span>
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                  {"\n\n    "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"more"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const good = "var(--text-success)", warn = "var(--text-accent)", head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-3)";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  cityOptions: ["Bengaluru (5)", "All cities"],
  pmOptions: ["All PMs", "PM, Northwood 1", "PM, Greenwood 6", "PM, Oakridge 5"],
  vendorOptions: ["All vendors", "Cold-chain vendor", "HVAC vendor", "Electrical vendor"],
  periodOptions: ["1 to 24 Nov 2026", "October 2026", "All time"],
  counts: [
    { n: "148", label: "Assets", sub: "5 stores", ink: head, href: "#register", rule: "0", pad: "0", hasTip: false },
    { n: "4", label: "Pending", sub: "City FM", ink: warn, href: "#register", rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "Asset custody and verification", tipTitle: "Custody and re-checks", tipText: "PM creates entries and prints QR tags. City FM holds custody after signed 3-day handover. City FM runs 2-day takeover and camera-first re-checks." },
    { n: "3", label: "Changes", sub: "2 move · 1 out", ink: head, href: "#changes", rule: line, pad, hasTip: true, tipAlign: "right", tipAbout: "Transfers, disposals and closures", tipTitle: "Approvals and store closures", tipText: "Project Head approves transfers and disposals before execution. When Retail Head closes a live store, Central FM moves or writes off assets." }
  ],
  activeNow: [
    { title: "AST-BLR-0142 · Sample fridge 1", status: "Pending", ink: warn, note: "Northwood 1 to Midtown 3 · PO 1018 · Awaits Project Head & City FM" },
    { title: "AST-BLR-0189 · Split AC unit 2", status: "Pending", ink: head, note: "Oakridge 5 · PO 1024 · Re-check routed to Reporting Manager" },
    { title: "Northwood 1 · 32 assets", status: "2 pending", ink: head, note: "City FM custody since Wed 14 Oct · 2 additions, 1 disposal in Nov" }
  ],
  detailFields: [
    { label: "Asset ID", val: "AST-BLR-0142 (QR tag printed)" },
    { label: "Place", val: "Northwood 1, sample room" },
    { label: "Vendor", val: "Cold-chain vendor" },
    { label: "PO number", val: "PO 1018 (sent Fri 2 Oct)" },
    { label: "Invoice", val: "INV-2026-4412 (Mon 12 Oct)" },
    { label: "Custody", val: "Central FM (re-check: City FM)" }
  ],
  history: [
    { date: "Mon 12 Oct, 16:20 IST", what: "Initial entry created and QR tag printed", who: "PM" },
    { date: "Wed 14 Oct, 18:05 IST", what: "Handover doc signed; register and doc set owned by Central FM", who: "Central FM" },
    { date: "Mon 23 Nov, 14:10 IST", what: "Transfer to Midtown 3 requested (2 photos)", who: "Central FM" }
  ],
  stores: [
    { store: "Northwood 1", counts: "32 assets · Central FM since 14 Oct", status: "2 pending", ink: head },
    { store: "Oakridge 5", counts: "30 assets · City FM away till 27 Nov", status: "1 pending", ink: head },
    { store: "Greenwood 6", counts: "28 assets · Central FM since 2 Oct", status: "1 pending", ink: head },
    { store: "Parkside 2", counts: "26 assets · Verified Tue 17 Nov", status: "Verified", ink: good },
    { store: "Westside 4", counts: "32 assets · Verified Thu 12 Nov", status: "Verified", ink: good }
  ],
  assets: [
    { title: "AST-BLR-0189 · Split AC unit 2", store: "Oakridge 5", refs: "PO 1024", status: "Pending", ink: head },
    { title: "AST-BLR-0104 · Centrifuge 1", store: "Greenwood 6", refs: "PO 1009", status: "Verified", ink: good },
    { title: "AST-BLR-0071 · Reception desk", store: "Northwood 1", refs: "PO 0984", status: "Disposed", ink: muted }
  ],
  changes: [
    { title: "Transfer · AST-BLR-0142", route: "Northwood 1 to Midtown 3 · Project Head", status: "Awaiting", ink: head },
    { title: "Transfer · AST-BLR-0118", route: "Greenwood 6 to Parkside 2 · Approved 17 Nov", status: "Completed", ink: good },
    { title: "Disposal · AST-BLR-0071", route: "Northwood 1 · Water damage, scrap slip", status: "Completed", ink: good }
  ],
  rules: [
    R("Access scope", "Search covers authorised stores only. Central FM sees all cities; City FM sees own city."),
    R("PO commercial terms", "Projects, Procurement, Finance, CEO and CFO see PO terms; Central FM sees handover values; others see ref only."),
    R("Audit history", "Every addition, transfer and disposal is logged with proof and nothing is deleted."),
    R("Calendar days", "All limits count calendar days in IST. Away owner tasks route to their reporting manager.")
  ]
};
}
}

export default ViewAsset
