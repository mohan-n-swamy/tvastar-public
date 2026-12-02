// GENERATED from "specs/011-tvastra-ch7/design/canvas/Ch7Event.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch7Event"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch7Event.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1148}

class Ch7Event extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1148px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <a href={"Main.dc.html"} style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
              </span>
              {"My Tasks"}
            </a>
            {"\n\n  "}
            <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Cleaning event"}
              </h1>
              {"\n    "}
              <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                <span style={{"fontWeight":"700"}}>
                  {T(v," answerLead ")}
                </span>
                {" "}
                {T(v," answerRest ")}
              </p>
              {"\n  "}
            </div>
            {"\n\n  "}
            {R(v," showAlert ") ? (<>
              {"\n    "}
              <div style={{"padding":"var(--sp-4) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Alert tone={"danger"} title={"Photo not saved"}>
                    {"What you entered is kept on this phone."}
                  </__DS.Alert>
                </span>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                    {"Try again"}
                  </__DS.Button>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showOffline ") ? (<>
              {"\n    "}
              <div style={{"margin":"var(--sp-4) var(--sp-5) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                  </span>
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {"Offline."}
                  </span>
                  {" Photos queue on phone. Confirming proof or booking optional pest needs a connection."}
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showMain ") ? (<>
              {"\n  "}
              <section aria-label={"Stage progress"} style={{"padding":"var(--sp-4) var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                {"\n    "}
                <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"0.85fr 0.8fr 1fr 0.8fr 0.9fr 1.15fr 1.15fr 0.9fr 0.8fr"}}>
                  {"\n      "}
                  {Arr(R(v," stages ")).map((__it, __i) => { const v10 = { ...v, "s": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                        {"\n          "}
                        <span style={S(Rs(v10,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                          {T(v10," s.date ")}
                        </span>
                        {"\n          "}
                        <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                          {"\n            "}
                          <span style={S(Rs(v10,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                          {"\n            "}
                          <span style={S(Rs(v10,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                          {"\n            "}
                          <span style={S(Rs(v10,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                          {"\n          "}
                        </div>
                        {"\n          "}
                        <span style={S(Rs(v10,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                          {T(v10," s.name ")}
                        </span>
                        {"\n          "}
                        <span style={S(Rs(v10,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                          {T(v10," s.note ")}
                        </span>
                        {"\n        "}
                      </div>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n    "}
                </div>
                {"\n    "}
                <div style={{"padding":"0 var(--sp-4)"}}>
                  {"\n      "}
                  <details className={"tv-fold"}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span>
                        {"What the colours mean"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <div style={{"position":"relative","width":"100%","height":"18px"}}>
                        {"\n            "}
                        <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"16.7%","width":"47.3%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"64%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Rent-free closed:"}
                        </span>
                        {" 0 days gone before handover; opened 3 days before rent started."}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 17 Apr to 26 May (39 d) · Buffer 8 of 8 d · Handover 17 Apr · Rent 26 May"}
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"\n            "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <span>
                          {"Line: "}
                          <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                            {"live store, within 43-day plan"}
                          </span>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </div>
                {"\n  "}
              </section>
              {"\n\n  "}
              <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"camera"} block={R(v," yes ")}>
                          {"Take the after photo"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Take the after photo"} title={"Camera proof and completion"} text={"Camera stamps date, time and location. Any store user may upload; uploads by others stay evidence only until the assigned City FM confirms once on this row."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"clipboard-check"} block={R(v," yes ")} disabled={R(v," yes ")}>
                          {"Confirm existing event proof"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Confirm event proof"} title={"When completion is closed"} text={"Closed while required photos are missing (on-site uploader or City FM), store City FM is unassigned (Central FM), go-live date is missing (City Head), or offline."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Proof"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Proof (1 of 2)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"180-day cycle"} title={"Fixed 180-day cycle"} text={"Cleaning, paint and compulsory pest control run every 180 calendar days from go-live (Mon 1 Jun). Completion counts at full server receipt."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Cleaning proof table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span role={"cell"} style={{"color":"var(--text-success)","paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"check"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <div role={"cell"} style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Before photo received"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Vendor · Mon 23 Nov, 15:20 IST · Camera stamp"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span role={"cell"} style={{"color":"var(--text-accent)","paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <div role={"cell"} style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"After photo missing"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Held by uploader or City FM · Due Sat 28 Nov"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Other store events"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Other store events"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Midpoint pest service"} title={"Optional 90-day pest service"} text={"Defaults to not booked (never overdue). When Central FM books it, a 90-day task opens for the store's City FM; any store user may photo. Compulsory 180-day dates stay fixed."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Other events table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"#open"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Paint assessment"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"OK or Repaint + 2 photos · Assigned City FM"}
                        </span>
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </a>
                    </span></span>
                    {"\n        "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"#open"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Pest control (180 d)"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Service report photo · Assigned City FM"}
                        </span>
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </a>
                    </span></span>
                    {"\n        "}
                    <div role={"row"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Midpoint pest (90 d)"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Optional · Not booked · Central FM books"}
                        </span>
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"sm"} icon={"calendar"} disabled={R(v," offlineOn ")}>
                          {"Book pest"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"History (3)"}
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
                    <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Meter value={R(v," day ")} max={R(v," cap ")} tone={"var(--border-strong)"} label={"Day 176 of 180 calendar days (4 days left)"} />
                      </span>
                      {"\n          "}
                      {Arr(R(v," timeline ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," e.when ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                              {T(v12," e.what ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," e.proof ")}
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
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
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
                {"\n\n  "}
              </main>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            {R(v," showEmpty ") ? (<>
              {"\n    "}
              <div style={{"flexGrow":"1","padding":"var(--sp-5) var(--sp-5) 0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"lock"} title={"No event yet"}>
                    {"Go-live date is missing (held by City Head), so this event is locked.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"chevron-left"}>
                        {"Back to My Tasks"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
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
const dates = ["10/4", "17/4", "27/4", "28/4", "16/5", "23/5", "6/6", "Now", "6/6"];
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
    note: isCur ? "D176" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline", offlineOn: st === "offline",
  yes: true, no: false, sixteen: 16, day: 176, cap: 180,
  answerLead: st === "empty" ? "Go-live date missing." : "After photo missing.",
  answerRest: st === "empty" ? "Event is locked." : "Westside 4 · due Sat 28 Nov.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  timeline: [
    { when: "Mon 1 Jun, 09:00 IST", what: "Westside 4 went live", proof: "Go-live anchor for 180-day grid" },
    { when: "Mon 23 Nov, 15:20 IST", what: "Vendor uploaded before photo", proof: "Proof: camera stamp" },
    { when: "Tue 24 Nov, 10:40 IST", what: "Waiting for after photo", proof: "City FM confirms by Sat 28 Nov" }
  ],
  rules: [
    RL("Build vendor access", "Build vendor gets no task or deadline for 180-day events. It sees open events on its store and may upload optional photos."),
    RL("Paint and compulsory pest", "Paint records OK or Repaint needed with 2 photos (Repaint opens a 7-day action). Pest needs 1 service-report photo."),
    RL("Overdue and escalation", "Compulsory and booked-optional overdue events join the daily digest and escalate after 3 calendar days to the reporting manager."),
    RL("Day limits and custody", "Central FM owns store custody and sets store City FM. All day limits count calendar days in IST; away owners route to reporting manager.")
  ]
};
}
}

export default Ch7Event
