// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4Dpr.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4Dpr"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch4Dpr.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1110}

class Ch4Dpr extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1110px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <a href={"Store.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                  </span>
                  {"Store"}
                </a>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"DPR"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," leadBold ")}
                  </span>
                  {" "}
                  {T(v," leadRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <div style={{"alignSelf":"stretch"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh DPR. Saved copy stays below."}
                      </__DS.Alert>
                    </span>
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showOffline ") ? (<>
                {"\n      "}
                <div style={{"margin":"0 var(--sp-5)","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Showing saved read-only DPR from 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <div style={{"padding":"var(--sp-4) var(--sp-5) 0"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"hard-hat"} title={"No records for this date"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Plumbing update owed before 22:00 IST (held by vendor)."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"calendar"}>
                          {"Choose another date"}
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
              {R(v," showMain ") ? (<>
                {"\n\n      "}
                <section aria-label={"Stage progress"} style={{"padding":"0 var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n          "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                            {T(v11," s.date ")}
                          </span>
                          {"\n              "}
                          <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                            {"\n                "}
                            <span style={S(Rs(v11,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                            {"\n                "}
                            <span style={S(Rs(v11,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                            {"\n                "}
                            <span style={S(Rs(v11,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                            {T(v11," s.name ")}
                          </span>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                            {T(v11," s.note ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <details className={"tv-fold"} style={{"padding":"0 var(--sp-3)"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n            "}
                      <span>
                        {"What the colours mean"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </summary>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n            "}
                      <div style={{"position":"relative","width":"100%","height":"18px"}}>
                        {"\n              "}
                        <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Rent-free loss:"}
                        </span>
                        {" 4 d gone before handover; build ends 3 d after rent starts."}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec"}
                      </span>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"\n              "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
                            </span>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span>
                          {"Line: "}
                          <span style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                            {"past usual, within max"}
                          </span>
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <div style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                  {"\n\n        "}
                  <section aria-label={"Actions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <div style={{"flexGrow":"1"}}>
                        <a href={"Ch4ConfirmUpdates.dc.html"} style={{"textDecoration":"none","borderBottom":"0","display":"block"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")}>
                              {"Open evidence queue"}
                            </__DS.Button>
                          </span>
                        </a>
                      </div>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Read-only DPR"} title={"Read-only optional archive"} text={"One combined DPR per site and date. Daily review stays in the evidence queue; returned points open on their own fields in Today. Visiting the DPR is optional."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                      {"\n            "}
                      <a href={"#date"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"calendar"} size={R(v," sixteen ")} />
                        </span>
                        {"Change date"}
                      </a>
                      {"\n            "}
                      <a href={"Ch4Today.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                        {"Corrections"}
                      </a>
                      {"\n            "}
                      <a href={"#v1"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                        {"Version 1"}
                      </a>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Filed by activity"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Filed by activity (Mon 23 Nov)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Filed by activity"} title={"Photo attribution and links"} text={"Each photo keeps original photographer, time and location. One photo covers several activities only when ticked visible; otherwise each activity needs its own photo."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Activities table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 92px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Activity"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Status"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," acts ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 92px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={S(Rs(v12,["padding-top: var(--sp-1); color: "," a.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," a.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," a.name ")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," a.detail ")}
                              </span>
                              {"\n                  "}
                              {R(v12," a.hasNote ") ? (<>
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-danger)"}}>
                                  {T(v12," a.note ")}
                                </span>
                              </>) : null}
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span role={"cell"} style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," a.ink ","; text-align: right"]))}>
                              {T(v12," a.state ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Details, photos & timeline"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                        {"\n              "}
                        <div style={{"display":"flex","justifyContent":"space-between"}}>
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Site"}
                          </span>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Southgate 2, Day 14 of 16")}
                          </span>
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","justifyContent":"space-between"}}>
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Manpower"}
                          </span>
                          <a href={"#manpower"} style={{"fontWeight":"700","textDecoration":"none","borderBottom":"0"}}>
                            {"20 workers (3 reports)"}
                          </a>
                        </div>
                        {"\n              "}
                        <a href={"#photos-civil"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Civil work: 6 photos (15:20 IST)"}
                        </a>
                        {"\n              "}
                        <a href={"#photos-electrical"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Electrical: 3 photos (18:10 IST)"}
                        </a>
                        {"\n              "}
                        {Arr(R(v," timeline ")).map((__it, __i) => { const v13 = { ...v, "b": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," b.head ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-body)"}}>
                                {T(v13," b.what ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v13," b.proof ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <a href={"#v1"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Version 1 (Mon 23 Nov, 18:10 IST)"}
                        </a>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                        {"\n              "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n        "}
                  </div>
                  {"\n\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"today"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const head = "var(--text-heading)";
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, G, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 4;
  const isDone = i > 0 && i < 4;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 4 && !isEnd ? "var(--text-muted)" : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A,
    fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A,
    fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : "var(--text-muted)",
    name: names[i],
    nameInk: isCur || isEnd ? head : "var(--text-muted)",
    note: isCur ? "D14/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  leadBold: st === "empty" ? "No DPR yet." : "Mon 23 Nov (v2).",
  leadRest: st === "empty" ? "Plumbing update owed before 22:00." : "1 awaits PM; Plumbing missing.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  acts: [
    { icon: "triangle-alert", ink: R, name: "Plumbing", detail: "Plumbing vendor · No daily update filed (due before 22:00 IST)", hasNote: false, note: "", state: "Missing" },
    { icon: "circle-check", ink: G, name: "Civil work", detail: "Civil vendor · 14 workers · 6 stamped photos · Mon 23 Nov, 17:40 IST", hasNote: false, note: "", state: "Confirmed" },
    { icon: "undo-2", ink: A, name: "Electrical", detail: "Electrical vendor · 6 workers · 3 stamped photos · Mon 23 Nov, 18:10 IST", hasNote: true, note: "Cable tray arrived 1 calendar day late", state: "Returned" }
  ],
  timeline: [
    { head: "Mon 23 Nov, 18:10 IST", what: "Electrical vendor sent update", proof: "3 photos taken on site" },
    { head: "Mon 23 Nov, 19:30 IST", what: "PM returned 1 point", proof: "Cable tray photo missed floor" },
    { head: "Tue 24 Nov, 09:15 IST", what: "Vendor replied; waits for PM", proof: "1 new photo attached" }
  ],
  rules: [
    RL("Access scope", "Internal viewers see the combined DPR for permitted stores. Vendors see only their own contributions and photos; agencies see only assigned sites."),
    RL("Counting", "Received reports show here at once; vendor completion counts only after PM confirmation."),
    RL("Desk work and calendar", "PM desk work joins from its completion tap with no second submission. All dates count calendar days in IST.")
  ]
};
}
}

export default Ch4Dpr
