// GENERATED from "specs/011-tvastra-ch7/design/canvas/Ch7Service.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch7Service"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch7Service.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1175}

class Ch7Service extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1175px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <a href={"#tasks"} style={{"margin":"0 var(--sp-5)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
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
                {"AC and inverter reminders"}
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
                  {" Date kept on phone. Mark done needs a connection."}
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
                <section aria-label={"Mark done"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Service date (IST)"} value={"Mon 23 Nov 2026"} />
                  </span>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")} disabled={R(v," markOff ")}>
                          {"Mark done"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Mark done"} title={"Prefilled date and completion"} text={"Date prefills from the vendor report (correct if wrong). Mark done needs a connection, reuses existing evidence with no routine photo, and starts the next 90-day clock on server receipt."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <a href={"#evidence"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"paperclip"} size={R(v," sixteen ")} />
                    </span>
                    {"\n        "}
                    <span>
                      {"Add supporting evidence"}
                    </span>
                    {"\n      "}
                  </a>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"This service"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"This service"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Separate service clocks"} title={"Separate clocks"} text={"AC servicing and inverter water run every 90 calendar days; batteries run 24 months from install or go-live fallback. Each service keeps its own clock."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Service details"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," facts ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-4)","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {T(v11," f.label ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," f.ink ","; text-align: right"]))}>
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
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Other reminders (3)"}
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
                    <div role={"table"} aria-label={"Other reminders table"} style={{"paddingBottom":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," clocks ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["padding-top: var(--sp-1); color: "," c.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," c.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div role={"cell"} style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," c.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," c.rule ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","alignItems":"flex-end","gap":"var(--sp-1)","textAlign":"right"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," c.ink ",""]))}>
                                {T(v12," c.due ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," c.when ")}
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
                        {"History (5)"}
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
                      {Arr(R(v," timeline ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," t.date ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                              {T(v12," t.what ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," t.proof ")}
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
                  <__DS.EmptyState icon={"wrench"} title={"No service reminders yet"}>
                    {"AC servicing, inverter water and batteries open once a store goes live.\n        "}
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
  markOff: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "Nothing due now." : "AC servicing 1 day late.",
  answerRest: st === "empty" ? "Opens after go-live." : "Confirm the date and mark done.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  facts: [
    { label: "Store", value: "Oakridge 5, Bengaluru", ink: head },
    { label: "Service", value: "AC servicing · 90 calendar days", ink: head },
    { label: "Original deadline", value: "Mon 23 Nov (1 day late)", ink: R },
    { label: "Escalation", value: "Daily digest · escalates at 3 d late", ink: head },
    { label: "Evidence", value: "Reused: vendor report, Mon 23 Nov", ink: head },
    { label: "Completed by", value: "Not done yet (City FM)", ink: muted },
    { label: "Receipt", value: "None yet (needs live sync)", ink: muted }
  ],
  clocks: [
    { icon: "alarm-clock", ink: R, name: "AC servicing", rule: "Every 90 calendar days", due: "Mon 23 Nov", when: "1 day late" },
    { icon: "circle-check", ink: head, name: "Inverter water", rule: "Every 90 calendar days", due: "Tue 8 Dec", when: "On track" },
    { icon: "circle-check", ink: head, name: "Inverter batteries", rule: "24 months from install", due: "Fri 25 Aug 2028", when: "On track" }
  ],
  timeline: [
    { date: "Tue 25 Aug 2026", what: "Oakridge 5 went live", proof: "Starts 90-day AC and water clocks" },
    { date: "Mon 23 Nov 2026", what: "Vendor service report filed", proof: "Dated report on store record" },
    { date: "Mon 23 Nov 2026", what: "AC servicing fell due", proof: "Reminder opened for City FM" },
    { date: "Tue 24 Nov, 09:00 IST", what: "Daily digest listed reminder", proof: "Repeats daily until done" },
    { date: "Tue 24 Nov, 10:40 IST", what: "Waiting on City FM", proof: "91 of 90 calendar days (1 d late)" }
  ],
  rules: [
    RL("Overdue and escalation", "Original deadline stays fixed; no extra missed cycles open while overdue. Escalates after 3 overdue calendar days to City FM's reporting manager."),
    RL("Control evidence", "Extra evidence is required only when a named safety, warranty or money control applies and shows why."),
    RL("Roles, custody and times", "City FM marks on-site reminders done; Central FM holds store custody and assignments. Away owners route to reporting manager. Calendar days in IST.")
  ]
};
}
}

export default Ch7Service
