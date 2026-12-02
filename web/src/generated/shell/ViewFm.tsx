// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewFm.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewFm"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './ViewFm.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1155}

class ViewFm extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1155px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"Board.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0","alignSelf":"flex-start","color":"var(--text-link)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600"}}>
                  {"Board"}
                </span>
                {"\n    "}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"FM view"}
                </h1>
                {"\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                    {"No live stores in this view yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 visits due, 1 late;"}
                    </span>
                    {" 2 overdue repairs/upkeep."}
                  </p>
                  {"\n        "}
                  <a href={"Store.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {Tc(v,"Open Northwood 1")}
                      </__DS.Button>
                    </span>
                  </a>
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
                      {"Last loaded FM figures stay below. Filters are kept."}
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
                    <__DS.EmptyState icon={"wrench"} title={"No live stores yet"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"30-day visits, handover custody, licences, repeat faults and upkeep cost show here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <a href={"Board.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"chevron-left"} block={R(v," yes ")}>
                            {"Go back"}
                          </__DS.Button>
                        </span>
                      </a>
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
                  <div role={"group"} aria-label={"FM summary"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," tiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-3) var(--sp-2) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," t.label ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <InfoTip about={R(v11," t.tipAbout ")} title={R(v11," t.tipTitle ")} text={R(v11," t.tipText ")} side={"top"} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-6); line-height: 1.1; font-weight: 700; color: "," t.ink ",""]))}>
                            {T(v11," t.n ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," t.sub ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                    {"1 to 24 Nov, as of 24 Nov 10:40 IST"}
                  </span>
                  {"\n\n      "}
                  <section aria-label={"Overdue and active"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Overdue & active"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Urgent FM items"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 86px","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store & item"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," urgent ")).map((__it, __i) => { const v12 = { ...v, "u": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Store.dc.html"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 86px","gap":"var(--sp-2)","alignItems":"baseline"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," u.title ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," u.ink ","; text-align: right"]))}>
                                {T(v12," u.right ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," u.note ")}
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
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Live stores (5)"}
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
                      <div style={{"display":"flex","flexDirection":"column","padding":"var(--sp-2) 0"}}>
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
                                  {T(v13," s.meta ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," s.ink ","; white-space: nowrap"]))}>
                                {T(v13," s.visit ")}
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
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Actions, gaps, mod (11)"}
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
                      <div style={{"display":"flex","flexDirection":"column","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        {Arr(R(v," actionRows ")).map((__it, __i) => { const v13 = { ...v, "a": __it, $index: __i }; return (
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
                                  {T(v13," a.who ")}
                                  {" · "}
                                  {T(v13," a.kind ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," a.dueInk ","; white-space: nowrap"]))}>
                                {T(v13," a.due ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <div style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)"}}>
                          {"\n              "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Asset mod: Power backup panel upgrade"}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {Tc(v,"Northwood 1 · Held by Project Head since Thu 19 Nov · 3-day reminder, no fixed limit.")}
                          </span>
                          {"\n            "}
                        </div>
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
                          {"180-day & repeats (5)"}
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
                      <div style={{"display":"flex","flexDirection":"column","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={"Store.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," e.date ")}
                                  {" · "}
                                  {T(v13," e.store ")}
                                </span>
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," e.what ")}
                                  {" ("}
                                  {T(v13," e.who ")}
                                  {")"}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                {T(v13," e.away ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        {Arr(R(v," repeatFaults ")).map((__it, __i) => { const v13 = { ...v, "f": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={"Store.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," f.asset ")}
                                  {" ("}
                                  {T(v13," f.store ")}
                                  {")"}
                                </span>
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," f.d1 ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                {T(v13," f.count ")}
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
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {Tc(v,"Upkeep (₹58,000)")}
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
                      <div style={{"display":"flex","flexDirection":"column","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <span style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"2 Upkeep POs, 4 repairs (1 to 24 Nov 2026, without tax)."}
                        </span>
                        {"\n            "}
                        {Arr(R(v," costByStore ")).map((__it, __i) => { const v13 = { ...v, "cs": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," cs.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," cs.amount ")}
                                {" ("}
                                {T(v13," cs.share ")}
                                {")"}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <span style={{"padding":"var(--sp-3) 0 var(--sp-1)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"By cause (Central FM)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," costByCause ")).map((__it, __i) => { const v13 = { ...v, "cc": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," cc.cause ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," cc.amount ")}
                                {" ("}
                                {T(v13," cc.share ")}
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
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Filters"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <div style={{"display":"flex","justifyContent":"space-between"}}>
                          <span>
                            {"City"}
                          </span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Bengaluru"}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","justifyContent":"space-between"}}>
                          <span>
                            {"PM"}
                          </span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"All PMs"}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","justifyContent":"space-between"}}>
                          <span>
                            {"Vendor"}
                          </span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"All vendors"}
                          </span>
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","justifyContent":"space-between"}}>
                          <span>
                            {"Period"}
                          </span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"1 to 24 Nov"}
                          </span>
                        </div>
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
              <PhoneNav active={"board"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", warn = "var(--text-accent)", good = "var(--text-success)", head = "var(--text-heading)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-3)";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  tiles: [
    { label: "Visits", n: "1 late", sub: "2 due, 2 done", ink: bad, rule: "0", pad: "0", tipAlign: "left", tipAbout: "30-day visits and takeover", tipTitle: "Strict camera first", tipText: "City FM runs the 2-day Admin takeover and 30-day live-store visits. In-tool camera proof is required before saving any result." },
    { label: "Handover", n: "D2/3", sub: "3 gaps, 1 risk", ink: warn, rule: line, pad, tipAlign: "auto", tipAbout: "Handover custody and licences", tipTitle: "3-day handover and licences", tipText: "City FM signs handover in 3 d (3 calendar days, no auto-transfer, objections stay open). Licences have 4 states; Refused freezes go-live until Resolved with proof." },
    { label: "Upkeep", n: "₹58k", sub: "3 rep, 1 mod", ink: head, rule: line, pad, tipAlign: "right", tipAbout: "Upkeep cost and repeat faults", tipTitle: "Upkeep and repeats", tipText: "Costs exclude tax and count each Upkeep PO once. Repeat faults count reopened faults or new faults within 30 d on a named asset. No store ranking." }
  ],
  urgent: [
    { title: "Northwood 1 · 30-day visit", right: "4 d late", ink: bad, note: "Held by City FM · Due Fri 20 Nov, 18:00 IST" },
    { title: "Northwood 1 · AC unit 2 repair", right: "3 d late", ink: bad, note: "Held by Build vendor · Due Sat 21 Nov, 18:00 IST" },
    { title: "Greenwood 6 · Sample fridge upkeep", right: "2 d late", ink: bad, note: "Held by City FM · Due Sun 22 Nov, 18:00 IST" },
    { title: "Parkside 2 · Handover custody", right: "Day 2/3", ink: warn, note: "Held by City FM · Due Fri 27 Nov (3-day sign-off)" }
  ],
  stores: [
    { store: "Greenwood 6", meta: "2 actions · 1 gap · 1 repeat · ₹ 16,000", visit: "Due today", ink: warn },
    { store: "Parkside 2", meta: "1 action · 0 gaps · 0 repeats · ₹ 5,000", visit: "Visited 18 Nov", ink: good },
    { store: "Oakridge 5", meta: "1 action (Store mgr) · 0 gaps · ₹ 9,000", visit: "Due 27 Nov", ink: warn },
    { store: "Northwood 1", meta: "3 actions · 2 gaps · 2 repeats · ₹ 28,000", visit: "4 d late", ink: bad },
    { store: "Westside 4", meta: "0 actions · 0 gaps · ₹ 0", visit: "Visited 12 Nov", ink: good }
  ],
  actionRows: [
    { title: "AC unit 2 compressor repair", store: "Northwood 1", who: "Build vendor", kind: "Repair · Due Sat 21 Nov, 18:00 IST", due: "3 d late", dueInk: bad },
    { title: "Sample fridge upkeep check", store: "Greenwood 6", who: "City FM", kind: "Upkeep · Due Sun 22 Nov, 18:00 IST", due: "2 d late", dueInk: bad },
    { title: "Fire extinguisher pressure check", store: "Northwood 1", who: "City FM", kind: "Gap · Due Sun 22 Nov, 18:00 IST", due: "2 d late", dueInk: bad },
    { title: "HVAC duct cleaning follow-up", store: "Oakridge 5", who: "Reporting mgr (City FM away)", kind: "Upkeep · 18:00 IST", due: "Fri 27 Nov", dueInk: head }
  ],
  events: [
    { date: "Tue 8 Dec", store: "Northwood 1", what: "180-day store review", who: "City FM", away: "14 d" },
    { date: "Thu 17 Dec", store: "Oakridge 5", what: "180-day store review", who: "City FM", away: "23 d" }
  ],
  repeatFaults: [
    { asset: "Split AC unit 2", store: "Northwood 1", d1: "1 reopened + 1 new fault within 30 d", count: "2 repeats" },
    { asset: "Sample fridge 1", store: "Greenwood 6", d1: "1 reopened fault after confirmed fix", count: "1 repeat" }
  ],
  costByStore: [
    { store: "Northwood 1", amount: "₹ 28,000", share: "48.3%" },
    { store: "Greenwood 6", amount: "₹ 16,000", share: "27.6%" },
    { store: "Oakridge 5", amount: "₹ 9,000", share: "15.5%" },
    { store: "Parkside 2", amount: "₹ 5,000", share: "8.6%" },
    { store: "Westside 4", amount: "₹ 0", share: "0.0%" }
  ],
  costByCause: [
    { cause: "Cooling and HVAC", amount: "₹ 27,000", share: "46.6%" },
    { cause: "Cold chain", amount: "₹ 16,000", share: "27.6%" },
    { cause: "Electrical", amount: "₹ 11,000", share: "19.0%" },
    { cause: "Plumbing", amount: "₹ 4,000", share: "6.9%" }
  ],
  rules: [
    R("Read-only report and scope", "FM view is read-only. Central FM sees all cities by store and cause; City FM sees own city by store. Stores list A to Z with no ranking."),
    R("Closed live-store assets and mods", "Closed-store asset moves and asset modifications have no fixed day limit and send a reminder every 3 calendar days."),
    R("Away routing and calendar days", "Tasks for an away owner route to their reporting manager. All limits count calendar days in IST.")
  ]
};
}
}

export default ViewFm
