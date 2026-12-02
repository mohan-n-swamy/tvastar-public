// GENERATED from "specs/011-tvastra-ch7/design/canvas/Ch7EventDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch7EventDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch7EventDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1260}

class Ch7EventDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1260px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Cleaning event"} breadcrumbs={Tc(v,"Tasks / Westside 4 / Cleaning event")} subtitle={Tc(v,"PM · Westside 4, Bengaluru · Tue 24 Nov 2026, 10:40 IST")} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      {"Profile"}
                    </a>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Photo not saved"}>
                        {"What you entered is kept on this device."}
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
                {R(v," showOffline ") ? (<>
                  {"\n        "}
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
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
                      {" Photos queue on device and send online. Confirming proof or booking optional pest needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","maxWidth":"var(--measure)","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Go-live date missing."}
                    </span>
                    {" Event is locked."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"lock"} title={"No event yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Go-live date is missing (held by City Head), so this event is locked."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"chevron-left"}>
                          {"Back to My Tasks"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <p style={{"margin":"0","maxWidth":"var(--measure)","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"After photo missing."}
                    </span>
                    {" Take it before Sat 28 Nov."}
                  </p>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                      {"\n          "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                              {T(v12," s.date ")}
                            </span>
                            {"\n              "}
                            <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                              {"\n                "}
                              <span style={S(Rs(v12,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                              {"\n                "}
                              <span style={S(Rs(v12,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                              {T(v12," s.name ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                              {T(v12," s.note ")}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <div style={{"position":"relative","width":"100%","height":"18px"}}>
                          {"\n              "}
                          <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"16.7%","width":"47.3%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"64%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Rent-free closed:"}
                            </span>
                            {" 0 days gone before handover; opened 3 days before rent started."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 17 Apr to 26 May (39 d) · Buffer 8 of 8 d · Handover 17 Apr · Rent 26 May"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"\n              "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                <span style={S(Rs(v14,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                {T(v14," k.word ")}
                              </span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <span>
                            {"Line: "}
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {"live store, opened within 43-day plan"}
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Due (180-day)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"180-day cycle"} title={"Fixed 180-day cycle"} text={"Cleaning, paint and compulsory pest control run every 180 calendar days from go-live on Mon 1 Jun. Completion counts only after full server receipt."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Sat 28 Nov"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Day 176 of 180 (4 d left)"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Proof"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Event proof"} title={"Camera proof"} text={"Cleaning needs 1 before and 1 after camera-stamped photo (date, time, place). Any store user may upload; others' uploads stay evidence only until City FM confirms."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-accent)"}}>
                        {"1 of 2"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"After photo missing"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Completes it"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Event completion"} title={"City FM completion"} text={"Inherited from the store City FM assignment. Only the assigned City FM's final photo or one confirmation completes the event; no second acceptance."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"City FM"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"On site"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Build vendor"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Build vendor access"} title={"Read-only for build vendor"} text={"Build vendor gets no task or deadline for 180-day events. It sees open events on its assigned store and may upload optional photo evidence."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"View only"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"No task or deadline"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Action"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"camera"}>
                        {"Take the after photo"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <div style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"clipboard-check"} disabled={R(v," yes ")}>
                          {"Confirm existing event proof"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Confirm event proof"} title={"When completion is closed"} text={"Closed while required photos are missing (on-site uploader or City FM), store City FM is unassigned (Central FM), go-live date is missing (City Head), or offline."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Proof for this event"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Proof for this event"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Proof table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Photo"}
                        </span>
                        <span role={"cell"}>
                          {"Details"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"color":"var(--text-success)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Before photo"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"Vendor · Mon 23 Nov, 15:20 IST"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-success)"}}>
                          {"Received"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"After photo"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Held by on-site uploader or City FM · due Sat 28 Nov"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-accent)"}}>
                          {"Missing"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Other events at this store"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Other events at this store"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Midpoint pest service"} title={"Optional 90-day pest service"} text={"Defaults to not booked (never overdue). When Central FM books it, a 90-day task opens for the store's City FM; any store user may photo. Compulsory 180-day dates stay fixed."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Other events table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.6fr) 180px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Event"}
                        </span>
                        <span role={"cell"}>
                          {"Proof & owner"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Action"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," others ")).map((__it, __i) => { const v12 = { ...v, "o": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#open"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.6fr) 180px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," o.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," o.line ")}
                              {" · "}
                              {T(v12," o.who ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"inline-flex","justifyContent":"flex-end","color":"var(--text-faint)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.6fr) 180px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Midpoint pest service"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Optional at 90 calendar days · Not booked"}
                        </span>
                        {"\n            "}
                        <div role={"cell"} style={{"display":"flex","justifyContent":"flex-end"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"calendar"} disabled={R(v," offlineOn ")}>
                              {"Book pest service"}
                            </__DS.Button>
                          </span>
                        </div>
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
                          {"What happened (3)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                        {"\n            "}
                        {Arr(R(v," timeline ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"180px minmax(0, 1fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"baseline"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.when ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                                {T(v13," e.what ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)";
const dates = ["10 Apr", "17 Apr", "27 Apr", "28 Apr", "16 May", "23 May", "6 Jun", "Now", "6 Jun"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 7;
  const isDone = i < 7;
  return {
    date: d, dateInk: head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? G : "transparent"),
    edge: "2px solid " + G,
    halo: isCur ? "2px solid " + G : "0",
    lineIn: i === 0 ? "transparent" : G,
    fadeIn: i <= 7 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G,
    fadeOut: i < 7 ? "1" : "0.35",
    ring: isCur ? G : "var(--text-muted)",
    name: names[i],
    nameInk: isCur || isEnd ? head : "var(--text-muted)",
    note: isCur ? "Day 176" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline", offlineOn: st === "offline",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  others: [
    { title: "Paint", line: "Result and at least 2 photos", who: "City FM records" },
    { title: "Pest control", line: "Service report photo", who: "Compulsory every 180 calendar days" }
  ],
  timeline: [
    { when: "Mon 1 Jun, 09:00 IST", what: "Westside 4 went live", proof: "Proof: go-live date on store" },
    { when: "Mon 23 Nov, 15:20 IST", what: "Vendor uploaded before photo", proof: "Proof: camera stamp" },
    { when: "Tue 24 Nov, 10:40 IST", what: "Waiting for after photo", proof: "Next: City FM confirms by Sat 28 Nov" }
  ],
  rules: [
    RL("Paint and compulsory pest", "Paint records OK or Repaint needed with 2 photos (Repaint opens a 7-day action). Compulsory pest needs 1 service-report photo."),
    RL("Overdue and escalation", "Compulsory and booked-optional overdue events join the daily digest and escalate after 3 calendar days to the reporting manager."),
    RL("Day limits and custody", "Central FM owns store custody and sets store City FM. All day limits count calendar days in IST; away owners route to reporting manager.")
  ]
};
}
}

export default Ch7EventDesk
