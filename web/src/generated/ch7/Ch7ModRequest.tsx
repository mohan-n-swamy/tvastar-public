// GENERATED from "specs/011-tvastra-ch7/design/canvas/Ch7ModRequest.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch7ModRequest"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch7ModRequest.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1140}

class Ch7ModRequest extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1140px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <a href={"Main.dc.html"} style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
              </span>
              <span>
                {"My Tasks"}
              </span>
            </a>
            {"\n\n  "}
            <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Asset modification"}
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
                  <__DS.Alert tone={"danger"} title={"Not saved"}>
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
                  {" 1 change waits to send. Approvals need a connection."}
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
                <section aria-label={"Request summary"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"The request"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Cost and scope review"} title={"Parallel scope and cost"} text={Tc(v,"Scope sits on Review asset modification (Project Head); VP of Projects approves cost below ₹12 lakh (CEO at or above). Cost waits on PM's estimate; execution waits on both approvals. Rates stay hidden.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Request details"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," requestRows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-4)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)","flexShrink":"0"}}>
                            {T(v11," r.label ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                            {T(v11," r.value ")}
                          </span>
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
                <section aria-label={"Your act"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"borderLeft":"1.5px solid var(--border-accent)","paddingLeft":"var(--sp-3)","display":"flex","alignItems":"flex-start","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"paddingTop":"var(--sp-1)","display":"inline-flex","color":"var(--text-danger)","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"ban"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Point 2 open:"}
                      </span>
                      {" Say if old counter stays or goes."}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," yes ")}>
                          {"Resubmit"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Resubmit"} title={"Blocked reasons and resubmit"} text={"Resubmit stays closed while any returned point has no correction or reply (held by requester; no ticks). Approvals need a live connection; resubmitting keeps unchanged approvals."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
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
                        {"Revision points (1/2)"}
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
                      {Arr(R(v," points ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," p.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," p.from ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {"Reason:"}
                              </span>
                              {" "}
                              {T(v12," p.reason ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Input label={"Your reply"} multiline={R(v12," yes ")} rows={R(v12," two ")} defaultValue={R(v12," p.reply ")} placeholder={"Type a reply"} />
                            </span>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"sm"} icon={"paperclip"}>
                                  {"Attach correction"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," p.ink ",""]))}>
                                {T(v12," p.status ")}
                              </span>
                              {"\n              "}
                            </div>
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
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Review & carry-out"}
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
                    <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," review ")).map((__it, __i) => { const v12 = { ...v, "f": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","justifyContent":"space-between","alignItems":"flex-start","gap":"var(--sp-4)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," f.label ")}
                            </span>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","textAlign":"right"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," f.value ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," f.note ")}
                              </span>
                              {"\n              "}
                            </div>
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
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Withdraw"}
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
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {Tc(v,"Oakridge 5: records show no execution; PO status is not recorded. Confirm nothing is committed to withdraw directly.")}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Checkbox label={"No execution, order, payment or contract commitment exists"} />
                      </span>
                      {"\n          "}
                      <div>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} icon={"undo-2"}>
                            {Tc(v,"Withdraw Oakridge 5 request")}
                          </__DS.Button>
                        </span>
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Other assigned stores (2)"}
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
                    <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," otherStores ")).map((__it, __i) => { const v12 = { ...v, "o": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <a href={"#open"} style={{"minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," o.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," o.status ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                            </span>
                            {"\n            "}
                          </a>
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
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"History & store (4)"}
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
                      {Arr(R(v," events ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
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
                      {"\n          "}
                      <a href={"#versions"} style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span>
                          {"Earlier versions and decisions"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      {"\n          "}
                      <a href={"#store"} style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span>
                          {Tc(v,"Open store: Oakridge 5")}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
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
              <div style={{"padding":"var(--sp-5) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"wrench"} title={"No modification open"}>
                    {"Submit a change request; PM prices it before scope and cost review.\n      "}
                    <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)","textAlign":"left"}}>
                      {"\n        "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"New request"}
                      </h2>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Store"} options={R(v," assignedStores ")} hint={"Prefilled from Store page; pick an assigned live store from My Tasks."} />
                      </span>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Change and scope"} multiline={R(v," yes ")} rows={R(v," two ")} placeholder={"What changes, and where"} />
                      </span>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason"} placeholder={"Why it is needed"} />
                      </span>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Urgency"} defaultValue={"Normal"} />
                      </span>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Asset or ticket reference (optional)"} placeholder={"Asset or ticket number"} />
                      </span>
                      {"\n        "}
                      <div>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"sm"} icon={"camera"}>
                            {"Add photos (optional)"}
                          </__DS.Button>
                        </span>
                      </div>
                      {"\n        "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                          {"Submit modification"}
                        </__DS.Button>
                      </span>
                      {"\n      "}
                    </div>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n\n  "}
            <div style={{"flexGrow":"1"}} />
            {"\n  "}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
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
    ring: isCur ? G : muted,
    name: names[i],
    nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "D176" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, two: 2, sixteen: 16,
  answerLead: st === "empty" ? "No request open." : "Sent back: 2 points.",
  answerRest: st === "empty" ? "Fill and submit." : "Oakridge 5 · answer point 2.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  assignedStores: ["Oakridge 5", "Midtown 3", "Southgate 2"],
  requestRows: [
    { label: "Store", value: "Oakridge 5 · ST-BLR-05" },
    { label: "Asset", value: "AST-0412 · Ticket T-2031" },
    { label: "Change", value: "Second sample counter · Normal" },
    { label: "Why", value: "Queue blocks entrance · 2 photos" },
    { label: "Status", value: "Scope returned · Cost with VP of Projects" }
  ],
  otherStores: [
    { store: "Midtown 3 · ST-BLR-03", status: "Extra counter lighting · Waiting for PM estimate" },
    { store: "Southgate 2 · ST-BLR-02", status: "No open request · Raise modification" }
  ],
  points: [
    { title: "Point 1 of 2: Counter position", from: "Project Head · Mon 23 Nov, 16:00 IST", reason: "New counter blocks exit path.", reply: "Counter sits 1 m clear of exit.", ink: G, status: "Answered" },
    { title: "Point 2 of 2: Old counter", from: "Project Head · Mon 23 Nov, 16:00 IST", reason: "Say if old counter stays or goes.", reply: "", ink: A, status: "Unanswered" }
  ],
  review: [
    { label: "Scope review", value: "Sent back, 2 points", note: "Project Head" },
    { label: "Cost approval", value: "With VP of Projects", note: "No day limit · 3-day reminder" },
    { label: "Estimate", value: "Version 1 (PM, Fri 20 Nov)", note: "Rates hidden here" },
    { label: "PO and payment", value: "Not recorded", note: "Not proof of no commitment" },
    { label: "Execution", value: "Not started", note: "Opens after both approvals; City FM records in 1 d" }
  ],
  events: [
    { when: "Thu 19 Nov, 11:00 IST", what: "Store manager submitted request", proof: "Oakridge 5 · 2 photos · AST-0412" },
    { when: "Fri 20 Nov, 15:30 IST", what: "PM submitted estimate v1", proof: "Linked estimate; rates hidden" },
    { when: "Mon 23 Nov, 16:00 IST", what: "Project Head sent back 2 points", proof: "Reasons listed in Revision points" },
    { when: "Tue 24 Nov, 10:40 IST", what: "Held by Store manager", proof: "Answer point 2, then resubmit" }
  ],
  rules: [
    RL("Acts by role", "Requester submits, replies or withdraws; PM prices; VP of Projects or CEO decides cost; Project Head decides scope; City FM executes."),
    RL("Limits and reminders", "Cost approval has no day limit (3-day reminder); City FM records execution and asset outcome in 1 calendar day after both approvals."),
    RL("Revisions and threshold", "Escalates to Project Head after 2 scope or cost revisions. Crossing ₹12 lakh needs earlier then new cost approver."),
    RL("Multi-store and withdrawal", "Store manager works across assigned stores (prefilled from Store, picked from My Tasks). Commitments go to Project Head cancellation."),
    RL("Go-live and custody", "Missing historical go-live never blocks modifications. Central FM owns custody after handover. All limits count calendar days in IST.")
  ]
};
}
}

export default Ch7ModRequest
