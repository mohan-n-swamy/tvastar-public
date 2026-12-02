// GENERATED from "specs/004-tvastra-shared/design/canvas/AssistantDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "AssistantDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './AssistantDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":916}

class AssistantDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"916px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Ask Tvastar"} breadcrumbs={"My Tasks / Ask Tvastar"} subtitle={"PM · Release 3 · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"MainDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"My Tasks"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Question not sent"}>
                        {"Could not reach live data. What you typed stays below."}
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
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-4)","padding":"var(--sp-3) 0","maxWidth":"var(--measure)"}}>
                    {"\n          "}
                    <span style={{"flexShrink":"0","color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," twenty ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"flexGrow":"1","fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Ask Tvastar needs a connection"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                        {"Retry"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                    {"\n          "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      {T(v," lead ")}
                    </p>
                    {"\n\n          "}
                    {R(v," showForm ") ? (<>
                      {"\n            "}
                      <section aria-label={"Your question"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Start here"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Dictation"} title={"Dictation and sending"} text={"Device speech to text in English. Does not send on a pause; click Send question when done."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Your question"} multiline={R(v," yes ")} rows={R(v," three ")} defaultValue={R(v," qValue ")} placeholder={Tc(v,"For example: where is Westside 4 stuck?")} />
                        </span>
                        {"\n              "}
                        <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)"}}>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"primary"} size={"lg"} disabled={R(v," sendOff ")}>
                              {"Send question"}
                            </__DS.Button>
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"lg"} disabled={R(v," sendOff ")}>
                              {"Dictate your question"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </>) : null}
                    {"\n\n          "}
                    {R(v," showAnswer ") ? (<>
                      {"\n            "}
                      <section aria-label={"Action requested"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Asked for an action"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Action requests"} title={"You confirm on that screen"} text={"Ask Tvastar never approves, rejects or submits for you. Action requests open the chapter form prefilled for you to confirm."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {Tc(v,"Q: Confirm daily updates for Midtown 3.")}
                        </span>
                        {"\n              "}
                        <a href={"#form"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"56px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0"}}>
                          {"\n                "}
                          <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"clipboard-check"} size={R(v," twenty ")} />
                            </span>
                          </span>
                          {"\n                "}
                          <span style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                  "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Confirm daily updates"}
                            </span>
                            {"\n                  "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Prefilled: 3 vendor reports for Mon 23 Nov"}
                            </span>
                            {"\n                "}
                          </span>
                          {"\n                "}
                          <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                        </a>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </>) : null}
                    {"\n\n          "}
                    {R(v," isEmpty ") ? (<>
                      {"\n            "}
                      <section aria-label={"Empty answer"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.EmptyState icon={"message-circle"} title={"No question asked yet"}>
                            {"Type a question or select a suggestion."}
                            <div style={{"marginTop":"var(--sp-4)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"primary"} size={"lg"} icon={"message-circle"}>
                                  {"Ask a question"}
                                </__DS.Button>
                              </span>
                            </div>
                          </__DS.EmptyState>
                        </span>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </>) : null}
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                    {"\n          "}
                    {R(v," showAnswer ") ? (<>
                      {"\n            "}
                      <section aria-label={"Last answer"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span>
                            {"Last answer"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Last answer"} title={"Live role-scoped data"} text={"Read from live data at 10:40 IST within PM role and city access only. Wrong answer? Ask again or open the source link."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Last answer details"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          <div role={"row"} style={{"padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {Tc(v,"Q: Where is Westside 4 stuck?")}
                            </span>
                            {"\n                  "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {Tc(v,"Westside 4 waits for capex approval.")}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Held by"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"VP of Projects"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Held since"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Mon 23 Nov"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                            {"\n                  "}
                            <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                              {"Due"}
                            </span>
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                              {"Tue 24 Nov (1-day limit)"}
                            </span>
                            {"\n                "}
                          </div>
                          {"\n                "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#source"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"48px","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","justifyContent":"space-between","textDecoration":"none","borderBottom":"0"}}>
                            {"\n                  "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600"}}>
                              {Tc(v,"Source: Westside 4, capex approval")}
                            </span>
                            {"\n                  "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                            </span>
                            {"\n                "}
                          </a>
                          </span></span>
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </>) : null}
                    {"\n\n          "}
                    {R(v," showAsks ") ? (<>
                      {"\n            "}
                      <section aria-label={"Suggested questions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                        {"\n              "}
                        <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Suggested for PM"}
                        </h2>
                        {"\n              "}
                        <div role={"table"} aria-label={"Suggested questions list"} style={{"display":"flex","flexDirection":"column"}}>
                          {"\n                "}
                          {Arr(R(v," asks ")).map((__it, __i) => { const v14 = { ...v, "a": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"#ask"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-heading)","borderBottom":"0"}}>
                                {"\n                    "}
                                <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"message-circle"} size={R(v14," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                    "}
                                <span style={{"flexGrow":"1","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                                  {T(v14," a.q ")}
                                </span>
                                {"\n                  "}
                              </a>
                              </span></span>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </section>
                      {"\n          "}
                    </>) : null}
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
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
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                    {"\n          "}
                    {Arr(R(v," rules ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," r.k ")}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {T(v11," r.v ")}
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
                {"\n\n    "}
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
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  showAnswer: st === "main", sendOff: st === "offline",
  showForm: st !== "empty", showAsks: st !== "offline",
  lead: { main: "Ask in plain words for live data and its source.", empty: "Ask about a store, task or record.", failed: "Question did not send. Try again.", offline: "Ask Tvastar needs a connection." }[st],
  qValue: st === "failed" ? "Where is Westside 4 stuck?" : "",
  yes: true, no: false, sixteen: 16, twenty: 20.4, three: 3,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  asks: [
    { q: "Which of my tasks are past their limit?" },
    { q: "Where is Westside 4 stuck?" },
    { q: "Who holds capex approval for Parkside 2?" }
  ],
  rules: [
    RL("Access and sign-out", "Answers use live data within your role and city scope only. Conversation clears on sign-out."),
    RL("Connection and limits", "Ask Tvastar requires a live connection. All limits count calendar days in IST.")
  ]
};
}
}

export default AssistantDesk
