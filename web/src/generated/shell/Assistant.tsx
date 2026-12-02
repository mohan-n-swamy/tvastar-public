// GENERATED from "specs/004-tvastra-shared/design/canvas/Assistant.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Assistant"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Assistant.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1002}

class Assistant extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1002px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","minHeight":"44px"}}>
                {"\n      "}
                <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                  </span>
                  {"My Tasks"}
                </a>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                  {"Release 3"}
                </span>
                {"\n    "}
              </div>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Ask Tvastar"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  {T(v," lead ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Question not sent"}>
                      {"Could not reach live data. Your text stays below."}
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
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," twenty ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Ask Tvastar needs a connection"}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"} block={R(v," yes ")}>
                      {"Retry"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showForm ") ? (<>
                {"\n      "}
                <section aria-label={"Your question"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Ask"}
                    </h2>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Voice dictation"} title={"Dictation and sending"} text={"English speech to text. Does not send on a pause; tap Send question when ready. Ask Tvastar never approves, rejects or submits for you."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Input label={"Your question"} multiline={R(v," yes ")} rows={R(v," three ")} defaultValue={R(v," qValue ")} placeholder={Tc(v,"Where is Westside 4 stuck?")} />
                  </span>
                  {"\n        "}
                  <div style={{"display":"grid","gridTemplateColumns":"1fr 1fr","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} block={R(v," yes ")} disabled={R(v," sendOff ")}>
                        {"Send"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} block={R(v," yes ")} disabled={R(v," sendOff ")}>
                        {"Dictate"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <section aria-label={"Empty state"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"message-circle"} title={"No question asked yet"}>
                      {"Type a question or tap a suggestion below."}
                      <div style={{"marginTop":"var(--sp-4)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"message-circle"} block={R(v," yes ")}>
                            {"Ask a question"}
                          </__DS.Button>
                        </span>
                      </div>
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </section>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showAsks ") ? (<>
                {"\n      "}
                <section aria-label={"Suggested questions"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Suggested"}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Suggested questions list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    {Arr(R(v," asks ")).map((__it, __i) => { const v11 = { ...v, "a": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"#ask"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-heading)","borderBottom":"0"}}>
                          {"\n              "}
                          <span style={{"flexShrink":"0","color":"var(--text-faint)","display":"inline-flex"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={"message-circle"} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <span style={{"flexGrow":"1","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600"}}>
                            {T(v11," a.q ")}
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
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showAnswer ") ? (<>
                {"\n      "}
                <section aria-label={"Last answer"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Last answer"}
                    </h2>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Last answer"} title={"Live role-scoped data"} text={"Read from live data at 10:40 IST within your PM role and city access only. Wrong answer? Ask again or open the source below."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div role={"table"} aria-label={"Answer record"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"row"} style={{"padding":"var(--sp-2) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {Tc(v,"Q: Where is Westside 4 stuck?")}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"Westside 4 waits for capex approval.")}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Held by"}
                      </span>
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"VP of Projects"}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Since / due"}
                      </span>
                      <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Mon 23 Nov · Due Tue 24 Nov (1 d)"}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"#source"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600"}}>
                        {Tc(v,"Source: Westside 4, Bengaluru · capex approval")}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </a>
                    </span></span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <section aria-label={"Action requested"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Action form"}
                    </h2>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Action form"} title={"You confirm on the screen"} text={"Asking for an action opens its chapter form prefilled. You review and confirm on that screen."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <a href={"#form"} style={{"minHeight":"48px","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","textDecoration":"none","borderBottom":"0"}}>
                    {"\n          "}
                    <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Confirm daily updates"}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {Tc(v,"Midtown 3 · 3 reports (Mon 23 Nov)")}
                      </span>
                      {"\n          "}
                    </span>
                    {"\n          "}
                    <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                  </a>
                  {"\n      "}
                </section>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                {"\n      "}
                <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                    {"Rules"}
                  </span>
                  {"\n        "}
                  <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n      "}
                </summary>
                {"\n      "}
                <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                  {"\n        "}
                  {Arr(R(v," rules ")).map((__it, __i) => { const v10 = { ...v, "r": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {T(v10," r.k ")}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {T(v10," r.v ")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </React.Fragment>
                  ) })}
                  {"\n      "}
                </div>
                {"\n    "}
              </details>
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
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline",
  showAnswer: st === "main", sendOff: st === "offline",
  showForm: st !== "empty", showAsks: st !== "offline",
  lead: { main: "Live data with its source.", empty: "Ask about a store, task or record.", failed: "Could not send. Try again.", offline: "Ask Tvastar needs a connection." }[st],
  qValue: st === "failed" ? "Where is Westside 4 stuck?" : "",
  yes: true, no: false, sixteen: 16, twenty: 20.4, three: 3,
  asks: [
    { q: "Which of my Bengaluru tasks are past their calendar-day limit?" },
    { q: "Where is Westside 4 stuck right now and who holds it?" },
    { q: "Who holds capex approval for Parkside 2, Bengaluru?" }
  ],
  rules: [
    RL("Access and privacy", "Answers read live records within your role and city access only. Conversation clears on sign-out."),
    RL("No silent actions", "Ask Tvastar never approves, rejects or submits for you. Action requests open the chapter form prefilled."),
    RL("Connection", "Ask Tvastar needs a live connection. All times count calendar days in IST.")
  ]
};
}
}

export default Assistant
