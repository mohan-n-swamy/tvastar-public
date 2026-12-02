// GENERATED from "specs/013-tvastra-reports/design/canvas/PhotoReview.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "PhotoReview"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, DataTable, EmptyState, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './PhotoReview.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1482}

class PhotoReview extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1482px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Daily photos"}
                </h1>
                {"\n      "}
                {R(v," showMain ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 missed 22:00."}
                    </span>
                    {" "}
                    <span style={{"fontWeight":"700"}}>
                      {"2 await PM"}
                    </span>
                    {"; browse only."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No reports for this day yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showSingle ") ? (<>
                {"\n      "}
                <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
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
                  <details className={"tv-fold"}>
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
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
                        {Tc(v,"Southgate 2: 4 rent-free days lost before handover; build ends 3 d after rent starts. Buffer 6 of 8 d left.")}
                      </span>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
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
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n      "}
                </section>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                      {"Could not refresh photos. Last saved data stays below."}
                    </__DS.Alert>
                  </span>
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
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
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
                    {" Photos saved 10:40 IST. Browse only; review stays on Confirm daily updates."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"camera"} title={"No photos for this day"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Vendor photos appear here by store and activity."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"calendar"}>
                        {"Pick another day"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n    "}
                <section aria-label={"Primary action"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"Mon 23 Nov · review due 12:00 IST"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Browse only"} title={"Browse only; review elsewhere"} text={"Daily photos is browse only. Photo review, confirmation and request correction stay on Confirm daily updates with no photo grade added; only returned points go back."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <a href={"Ch4ConfirmUpdates.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Open Confirm daily updates"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </a>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","borderBottom":"1px solid var(--border-subtle)"}}>
                  {"\n      "}
                  <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                    {"\n        "}
                    <span>
                      {"Filters (23 Nov · "}
                      {T(v," storeDefault ")}
                      {")"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                    </span>
                    {"\n      "}
                  </summary>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={"Day"} defaultValue={"23 Nov 2026"} icon={"calendar"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Store"} options={R(v," storeOpts ")} defaultValue={R(v," storeDefault ")} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Vendor"} options={R(v," vendors ")} defaultValue={"All vendors"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"Bengaluru"} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </details>
                {"\n\n    "}
                <section aria-label={"No report by 22:00"} style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"No report (2)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"No report by 22:00"} title={"22:00 IST cut-off"} text={"Vendors file daily updates with stamped photos before 22:00 IST. Three consecutive misses trigger a repeated-miss flag."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"No report vendors"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," missing ")).map((__it, __i) => { const v11 = { ...v, "m": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"flexShrink":"0","width":"22px","paddingTop":"var(--sp-1)","color":"var(--text-danger)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"alarm-clock"} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <div role={"cell"} style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," m.store ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v11," m.vendor ")}
                              {" · "}
                              <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                                {T(v11," m.late ")}
                              </span>
                              {" · 0 photos"}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Daily photo tiles"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Photos (3)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Photo stamps"} title={"Camera-stamped proof"} text={"Every tile shows who took it, IST time stamp, site location stamp, activity and linked quality check. Activities reported with no photo are flagged."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Photos by store"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," activeTiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n            "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                            {"\n              "}
                            <span style={{"flexGrow":"1","fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," t.store ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Badge tone={R(v11," t.tone ")} dot={R(v11," yes ")}>
                                {T(v11," t.status ")}
                              </__DS.Badge>
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," t.vendor ")}
                            {" · "}
                            {T(v11," t.received ")}
                            {" · "}
                            {T(v11," t.place ")}
                            {" · "}
                            {T(v11," t.checks ")}
                          </span>
                          {"\n            "}
                          <div role={"cell"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                            {"\n              "}
                            {Arr(R(v11," t.photos ")).map((__it, __i) => { const v15 = { ...v11, "p": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                  "}
                                  <span style={{"aspectRatio":"4 / 3","display":"flex","alignItems":"center","justifyContent":"center","boxSizing":"border-box","border":"1px solid var(--border-default)","background":"var(--surface-inset)","color":"var(--text-faint)"}}>
                                    <span className="sc-host-x" style={{ display: "contents" }}>
                                      <__DS.Icon name={"camera"} size={R(v15," twenty ")} />
                                    </span>
                                  </span>
                                  {"\n                  "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v15," p.act ")}
                                  </span>
                                  {"\n                  "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v15," p.meta ")}
                                  </span>
                                  {"\n                "}
                                </div>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          {R(v11," t.hasMissingPhoto ") ? (<>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-2)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
                              {"\n                "}
                              <span style={{"flexShrink":"0","color":"var(--text-accent)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"triangle-alert"} size={R(v11," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," t.missingPhoto ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </>) : null}
                          {"\n            "}
                          {R(v11," t.hasNote ") ? (<>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {"Returned: "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," t.point ")}
                              </span>
                            </span>
                            {"\n            "}
                          </>) : null}
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Confirmed (2)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Confirmed reports"} style={{"display":"flex","flexDirection":"column","paddingBottom":"var(--sp-2)"}}>
                      {"\n          "}
                      {Arr(R(v," doneTiles ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," t.store ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {T(v12," t.vendor ")}
                              {" · "}
                              {T(v12," t.received ")}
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
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"All 7 stores"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"paddingBottom":"var(--sp-2)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.DataTable columns={R(v," cols ")} rows={R(v," rows ")} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span>
                        {"Rules"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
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
                  {"\n    "}
                </div>
                {"\n\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"tasks"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)";
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, A, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 4, isDone = i < 4, c = inks[i];
  return {
    date: d, dateInk: i > 4 && !isEnd ? "var(--text-muted)" : head,
    dot: isCur ? "13px" : (isEnd ? "10px" : "8px"), dotW: isEnd ? "2.5px" : (isCur ? "13px" : "8px"),
    round: isEnd ? "0" : "50%", fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : "var(--text-muted)", name: names[i],
    nameInk: isCur || isEnd ? head : "var(--text-muted)", note: isCur ? "D11/16" : ""
  };
});
const missing = [
  { store: "Westside 4", vendor: "Civil vendor", late: "12 h 40 m late" },
  { store: "Greenwood 6", vendor: "Electrical vendor", late: "12 h 40 m late" }
];
const ph = (act, time, who, chk) => ({ act, meta: time + " · " + who + (chk ? " · QC" : " · No QC") });
const activeTiles = [
  { store: "Midtown 3", tone: "assigned", status: "Awaiting PM", vendor: "Interior vendor", received: "21:14 IST", place: "Midtown 3 site", checks: "2/2 QC", hasNote: false, hasMissingPhoto: false, missingPhoto: "", point: "", photos: [ph("Ceiling grid", "16:05", "Sup", 1), ph("Plaster & tiles", "17:30", "Sup", 1)] },
  { store: "Southgate 2", tone: "assigned", status: "Awaiting PM", vendor: "Civil vendor", received: "19:55 IST", place: "Southgate 2 site", checks: "2/3 QC", hasNote: false, hasMissingPhoto: true, missingPhoto: "No photo: Floor primer (0 photos)", point: "", photos: [ph("Plumbing", "14:10", "Sup", 1), ph("Paint", "15:40", "Sup", 0), ph("Fixtures", "17:05", "Sup", 1)] },
  { store: "Oakridge 5", tone: "neutral", status: "Returned", vendor: "Civil vendor", received: "20:40 IST", place: "Oakridge 5 site", checks: "1/2 QC", hasNote: true, hasMissingPhoto: false, missingPhoto: "", point: "Add floor photo", photos: [ph("Partition", "15:20", "Sup", 1), ph("Conduit", "16:45", "PM", 0)] }
];
const doneTiles = [
  { store: "Parkside 2", vendor: "Electrical vendor", received: "18:30 IST" },
  { store: "Northwood 1", vendor: "Interior vendor", received: "17:45 IST" }
];
const W = typeof window === "undefined" ? {} : window, R_ = W.React, B = W.NorthstarOpsDesignSystem_7cbced ? W.NorthstarOpsDesignSystem_7cbced.Badge : null;
const h = R_ ? R_.createElement : () => null;
const cols = [
  { key: "store", label: "Store", min: 112 },
  { key: "status", label: "Status", min: 120, render: (v, row) => (B ? h(B, { tone: row.tone, dot: true }, v) : v) },
  { key: "received", label: "Time", unit: "IST", min: 64 }
];
const rows = [
  { store: "Westside 4", status: "No report", tone: "danger", received: "None" },
  { store: "Greenwood 6", status: "No report", tone: "danger", received: "None" },
  { store: "Midtown 3", status: "Awaiting PM", tone: "assigned", received: "21:14" },
  { store: "Southgate 2", status: "Awaiting PM", tone: "assigned", received: "19:55" },
  { store: "Oakridge 5", status: "Returned", tone: "neutral", received: "20:40" },
  { store: "Parkside 2", status: "Confirmed", tone: "success", received: "18:30" },
  { store: "Northwood 1", status: "Confirmed", tone: "success", received: "17:45" }
];
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showSingle: st === "single", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  storeOpts: ["All stores", "Westside 4", "Midtown 3", "Southgate 2", "Oakridge 5", "Parkside 2", "Northwood 1", "Greenwood 6"],
  storeDefault: st === "single" ? "Southgate 2" : "All stores",
  cities: ["Bengaluru"], vendors: ["All vendors", "Civil vendor", "Electrical vendor", "Interior vendor"],
  missing, activeTiles, doneTiles, cols, rows,
  rules: [
    RL("Camera first & SDR", "Strict camera first on quality checks, takeovers, walkthrough, handover confirm and FM visits. SDR remains file upload and RFIs only."),
    RL("Cut-offs & returns", "PM confirms before 12:00 IST next day; original deadline stands on returns. 2 revisions escalate to Project Head."),
    RL("Schedule & calendar", "Reads Construction schedule template; calendar days in IST with no holiday list.")
  ]
};
}
}

export default PhotoReview
