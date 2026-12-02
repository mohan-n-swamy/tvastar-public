// GENERATED from "specs/011-tvastra-ch7/design/canvas/Ch7VisitChecklist.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch7VisitChecklist"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Meter, Radio
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch7VisitChecklist.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1260}

class Ch7VisitChecklist extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1260px"}}>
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
                {"FM visit workspace"}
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
                  {" 1 photo queued on phone. Finishes on server receipt."}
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
                <section aria-label={"Visit schedule"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Visit schedule"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Visit details"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," visitFacts ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-4)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)","flexShrink":"0"}}>
                            {T(v11," f.label ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                            {T(v11," f.value ")}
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
                <section aria-label={"Last visit open items"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Last visit open (2)"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Open items from last visit"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," openItems ")).map((__it, __i) => { const v11 = { ...v, "o": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"Ch7Action.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                          {"\n            "}
                          <span style={{"color":"var(--text-muted)","display":"inline-flex","flexShrink":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"wrench"} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," o.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," o.line ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-right"} size={R(v11," sixteen ")} />
                          </span>
                          {"\n          "}
                        </a>
                        </span></span>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Current check"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Check 10 of 24"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Camera first"} title={"Camera first strictly"} text={"Take the stamped camera photo (date, time, location) before saving OK or Not OK. Issued checklist has 24 checks and 11 photos kept by Central FM."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)","fontWeight":"600"}}>
                    {"Flooring, lighting, signage, reception intact"}
                  </p>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} icon={"camera"} block={R(v," yes ")}>
                      {"Take photo for check 10"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                  <div style={{"display":"flex","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} disabled={R(v," yes ")}>
                        {"OK"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"triangle-alert"} disabled={R(v," yes ")}>
                        {"Not OK"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Submit"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"flexGrow":"1"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")} disabled={R(v," yes ")}>
                        {"Submit visit"}
                      </__DS.Button>
                    </span>
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Submit visit"} title={"Submit and server receipt"} text={"15 results and 8 photos missing. Reached Central FM: Not yet. Completion counts on full server receipt and opens a 7-day action for each Not OK."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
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
                        {"Checks & queue (9/24)"}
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
                        <__DS.Meter value={R(v," nine ")} max={R(v," twentyFour ")} tone={"var(--border-strong)"} label={"Results saved: 9 of 24 checks"} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Meter value={R(v," three ")} max={R(v," eleven ")} tone={"var(--border-strong)"} label={"Photos taken: 3 of 11 (1 queued)"} />
                      </span>
                      {"\n          "}
                      {Arr(R(v," checks ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," c.title ")}
                              {" · "}
                              {T(v12," c.state ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," c.stamp ")}
                              {" · "}
                              {T(v12," c.place ")}
                            </span>
                            {"\n              "}
                            <a href={"#camera"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"camera"} size={R(v12," sixteen ")} />
                              </span>
                              {"Retake photo"}
                            </a>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <a href={"#all"} style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span>
                          {"All 24 checks and 11 photos"}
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
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Delegate or decline"}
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
                    <div style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Delegate visit (prefilled)"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                          <span style={{"fontWeight":"700"}}>
                            {Tc(v,"Midtown 3")}
                          </span>
                          {" · Due Wed 25 Nov 2026"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Assigned Store manager (prefilled) · Revoke once active"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Radio name={"delscope"} label={"This occurrence only"} defaultChecked={R(v," yes ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Radio name={"delscope"} label={Tc(v,"Recurring visits at Midtown 3")} />
                        </span>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"user-plus"}>
                              {"Delegate visit"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Decline delegated visit (Store manager)"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {Tc(v,"Bound to Midtown 3 before due date.")}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Decline reason"} placeholder={"Why this slot cannot be held"} />
                        </span>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"calendar-off"}>
                              {Tc(v,"Decline for Midtown 3")}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Set new time (City FM, due in 1 day)"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {Tc(v,"Prefilled: Midtown 3 · Prior slot Wed 25 Nov · Decline reason")}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"New visit time (IST)"} placeholder={"Thu 26 Nov, 10:00 IST"} />
                        </span>
                        {"\n            "}
                        <div>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"sm"} icon={"calendar"}>
                              {"Set new time"}
                            </__DS.Button>
                          </span>
                        </div>
                        {"\n          "}
                      </div>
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
                  <__DS.EmptyState icon={"list-checks"} title={"Checklist not loaded"}>
                    {"Issued checklist did not load; submit stays closed until it does.\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
                        {"Try again"}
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
  yes: true, no: false, sixteen: 16, three: 3, nine: 9, eleven: 11, twentyFour: 24,
  answerLead: st === "empty" ? "Checklist not loaded." : "Due Wed 25 Nov.",
  answerRest: st === "empty" ? "Try again." : "Midtown 3 · 9/24 checks.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  visitFacts: [
    { label: "Store & go-live", value: "Midtown 3 · Go-live Sat 26 Sep" },
    { label: "Fixed due (IST)", value: "Wed 25 Nov 2026 · On track" },
    { label: "Visitor", value: "City FM · Delegation none" }
  ],
  openItems: [
    { title: "Back door lock is loose", line: "Midtown 3 · Not OK Mon 26 Oct · Open 29 d" },
    { title: "Waiting area light flickers", line: "Midtown 3 · Not OK Mon 26 Oct · Open 29 d" }
  ],
  checks: [
    { title: "Check 9 of 24", state: "Not OK · Photo queued", stamp: "Tue 24 Nov, 10:31 IST", place: "Midtown 3, within 8 m" },
    { title: "Check 8 of 24", state: "OK · Photo received", stamp: "Tue 24 Nov, 10:22 IST", place: "Midtown 3, within 6 m" }
  ],
  rules: [
    RL("Fixed 30-day grid", "Visits fall every 30 days from go-live (Sat 26 Sep) and never move. Missed visits flag Central FM, then Project Head after 3 days."),
    RL("Multi-store delegation", "One Store manager can hold delegated visits across several assigned stores; each row, checklist and decline binds to its store."),
    RL("Decline and new time", "After a decline before due, City FM sets a new time in 1 day (not counted missed; Store manager told once, no task)."),
    RL("Offline, conflicts and IST", "Drafts queue offline; full server receipt closes with no approval. Conflicts keep both sets for Central FM. Calendar days in IST.")
  ]
};
}
}

export default Ch7VisitChecklist
