// GENERATED from "specs/004-tvastra-shared/design/canvas/SignInDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "SignInDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import './SignInDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":900}

class SignInDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"1280px","minHeight":"900px"}}>
            {"\n\n  "}
            <header style={{"borderBottom":"1px solid var(--border-subtle)","padding":"var(--sp-5) var(--sp-7)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)"}}>
              {"\n    "}
              <svg xmlns={"http://www.w3.org/2000/svg"} viewBox={"24 24 472 112"} width={"185"} height={"44"} role={"img"} aria-label={"Tvastar"} style={{"display":"block","flexShrink":"0"}}>
                {"\n      "}
                <g transform={"translate(24,24) scale(0.8235)"}>
                  {"\n        "}
                  <g transform={"translate(-30,-32)"}>
                    {"\n          "}
                    <polygon fill={R(v," markFill ")} points={"60,34 68,50 66,58 54,58 52,50"} />
                    {"\n          "}
                    <polygon fill={R(v," markFill ")} points={"34,63.17 60,48 86,63.17 86,72.17 60,57 34,72.17"} />
                    {"\n          "}
                    <g transform={"matrix(1 0 0 -1 0 200)"}>
                      {"\n            "}
                      <polygon fill={R(v," markFill ")} points={"60,34 68,50 66,58 54,58 52,50"} />
                      {"\n            "}
                      <polygon fill={R(v," markFill ")} points={"34,63.17 60,48 86,63.17 86,72.17 60,57 34,72.17"} />
                      {"\n          "}
                    </g>
                    {"\n          "}
                    <polygon fill={R(v," markFill ")} points={"60,69.665 86,84.8317 60,99.9983 34,84.8317"} style={{"stroke":"var(--surface-page)","strokeWidth":"3px","strokeLinejoin":"round"}} />
                    {"\n          "}
                    <polygon fill={R(v," markFill ")} points={"34,84.8317 60,99.9983 60,130.335 34,115.1683"} style={{"stroke":"var(--surface-page)","strokeWidth":"3px","strokeLinejoin":"round"}} />
                    {"\n          "}
                    <polygon fill={R(v," markFill ")} points={"60,99.9983 86,84.8317 86,115.1683 60,130.335"} style={{"stroke":"var(--surface-page)","strokeWidth":"3px","strokeLinejoin":"round"}} />
                    {"\n        "}
                  </g>
                  {"\n      "}
                </g>
                {"\n      "}
                <text x={"96"} y={"104"} fill={R(v," logoInk ")} style={{"fontFamily":"Montserrat, var(--font-brand), sans-serif","fontWeight":"700","fontSize":"70px","letterSpacing":"2.45px"}}>
                  {"TVÁSTAR"}
                </text>
                {"\n    "}
              </svg>
              {"\n    "}
              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                {"Store openings and upkeep"}
              </span>
              {"\n  "}
            </header>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-7)","maxWidth":"1040px","width":"100%","margin":"0 auto","boxSizing":"border-box","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Sign in"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Sign in failed"}>
                      {"Contact [Tool admin's name] ([Tool admin's email], [Tool admin's phone]). Your entry is kept."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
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
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px","maxWidth":"var(--measure)"}}>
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
                    {" Signing in needs a connection. Saved drafts stay on this device."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <section aria-label={"Choose how to sign in"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"log-in"} title={"Choose how you sign in"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Staff use company Google. Outside parties get a one-time code by email."}
                      </p>
                      {"\n          "}
                      <div style={{"display":"flex","gap":"var(--sp-4)","justifyContent":"center","flexWrap":"wrap"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} icon={"log-in"}>
                            {"Send me a code"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"log-in"}>
                            {"Sign in with company Google"}
                          </__DS.Button>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </section>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n    "}
                <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1fr)","gap":"var(--sp-8)","alignItems":"start"}}>
                  {"\n\n      "}
                  <section aria-label={"Sign in with one-time code"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)","maxWidth":"520px"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-3)","minHeight":"52px"}}>
                      {"\n          "}
                      <span style={{"width":"26px","flexShrink":"0","color":"var(--text-faint)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"user"} size={R(v," twenty ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          <span>
                            {"Outside party"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Outside party sign-in"} title={"30-day device trust"} text={"Trusted devices stay signed in for 30 calendar days. Removing a person ends sign-in at once; vendor screens stay in English."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)","overflowWrap":"anywhere"}}>
                          {"[site supervisor's email]"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#change"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","minHeight":"44px","display":"inline-flex","alignItems":"center","flexShrink":"0","borderBottom":"0"}}>
                        {"Change"}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={"One-time code"} placeholder={"Code from your email"} inputMode={"numeric"} autoComplete={"one-time-code"} />
                    </span>
                    {"\n\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Code sent "}
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"10:38 IST"}
                        </span>
                      </span>
                      {"\n          "}
                      <a href={"#resend"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","minHeight":"44px","display":"inline-flex","alignItems":"center","borderBottom":"0"}}>
                        {"Send a new code"}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {"Sign in"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","minWidth":"0"}}>
                    {"\n        "}
                    <section aria-label={"NorthstarOps staff"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        <span>
                          {"Staff & Tool admin"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Staff sign-in"} title={"Company Google through Tvastar"} text={"Uses your NorthstarOps Google account through Tvastar's own sign-in. Sign in once more for Tvastar; a Tvastar account is still needed."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </h2>
                      {"\n          "}
                      <div>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"log-in"}>
                            {"Sign in with company Google"}
                          </__DS.Button>
                        </span>
                      </div>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                        <span>
                          {"Locked out?"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Locked out recovery"} title={"Same-day account recovery"} text={"Tool admin records lockout recovery in Users and access, starting the same-day clock."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Contact [Tool admin's name], [Tool admin's email], [Tool admin's phone]."}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Sign-in by role"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Sign-in by role"}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Sign-in methods by role"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"row"} style={{"display":"grid","gridTemplateColumns":"220px 210px minmax(0, 1fr)","gap":"var(--sp-5)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span role={"cell"}>
                        {"Account"}
                      </span>
                      <span role={"cell"}>
                        {"Method"}
                      </span>
                      <span role={"cell"}>
                        {"Opens & access"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    {Arr(R(v," roles ")).map((__it, __i) => { const v11 = { ...v, "m": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"grid","gridTemplateColumns":"220px 210px minmax(0, 1fr)","gap":"var(--sp-5)","alignItems":"baseline","borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {T(v11," m.who ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                            {T(v11," m.method ")}
                          </span>
                          {"\n            "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," m.opens ")}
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
                <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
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
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                    {"\n        "}
                    {Arr(R(v," rules ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," r.k ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {T(v11," r.v ")}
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
                {"\n    "}
              </>) : null}
              {"\n\n  "}
            </main>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const theme = this.props.theme ?? "dark";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme,
  markFill: theme === "light" ? "#E8850F" : "#F7941D",
  logoInk: theme === "light" ? "#232A4E" : "#FFFFFF",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  answerLead: st === "empty" ? "Choose your sign-in method." : "Enter the code sent to your email.",
  answerRest: st === "empty" ? "Staff Google or outside-party OTP." : "Staff and Tool admin sign in with company Google.",
  roles: [
    { who: "NorthstarOps staff", method: "Company Google", opens: "Opens My Tasks or an authorized saved destination" },
    { who: "Tool admin", method: "Company Google", opens: "Opens Users and access" },
    { who: "Agency, vendors, site", method: "Emailed one-time code", opens: "Opens My Tasks (30-day trusted device)" },
    { who: "Brokers & landlords", method: "No Tvastar login", opens: "Updates go through the assigned PM" },
    { who: "New accounts", method: "No self sign-up", opens: "Tool admin adds staff; assigned PM adds outside people" }
  ],
  rules: [
    R("Staff sessions", "Staff sessions expire after 12 hours idle or 7 days total. Sensitive changes require a fresh sign-in."),
    R("Revocation and offline drafts", "Any device session can be revoked at any time. Offline drafts saved on this device upload once signed in."),
    R("Assistant", "Ask Tvastar is available only after you sign in.")
  ]
};
}
}

export default SignInDesk
