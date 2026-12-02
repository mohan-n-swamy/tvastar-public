// GENERATED from "specs/011-tvastra-ch7/design/canvas/Ch7ActionDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch7ActionDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './Ch7ActionDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1389}

class Ch7ActionDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1389px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Central FM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Post go-live action items"} breadcrumbs={"My Tasks / Post go-live action items"} subtitle={"Central FM · All stores · Tue 24 Nov 2026, 10:40 IST"} />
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
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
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
                      {" Selections kept on device. Accepting needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No action items are open."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"No action items open"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Each photographed Not OK finding becomes a 7-day action item here."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"settings"}>
                          {"Set standing defaults"}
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
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 repairs ready to accept."}
                    </span>
                    {" 1 item is 5 days late."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Ready to accept"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Ready to accept"} title={"Two-step closure and blocks"} text={"Central FM accepts after proof and Store Manager confirm; needs a connection. Closed when no executor is named (Central FM), proof is missing (executor), or confirm is pending (Store Manager)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#ready"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-success)"}}>
                          {"2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Proof: 2 of 2"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Late"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Late items"} title={"Original deadline and escalation"} text={"The 7-calendar-day original deadline never moves, even when reopened. Overdue items join the daily digest and escalate after 3 days to the owner's reporting manager."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#late"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-danger)"}}>
                          {"1"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"5 days past due"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Open total"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#waiting"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"6"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"3 waiting on others"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Standing default"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Standing default"} title={"Standing defaults"} text={"Central FM sets standing assignment defaults or names an authorised City FM, Store Manager or vendor supervisor per item. Each item records its named executor."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#defaults"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"City FM"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"All stores · 2 applied"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Action bar"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," offlineOn ")}>
                        {"Accept 2 repairs"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <a href={"#executors"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user-plus"} size={R(v," sixteen ")} />
                      </span>
                      {"Name executors"}
                    </a>
                    {"\n        "}
                    <a href={"#return"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"undo-2"} size={R(v," sixteen ")} />
                      </span>
                      {"Return or reopen"}
                    </a>
                    {"\n        "}
                    <span style={{"marginLeft":"auto","display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                      {"\n          "}
                      <a href={"#defaults"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                        </span>
                        {"Set defaults"}
                      </a>
                      {"\n          "}
                      <a href={"#history"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                        </span>
                        {"Accepted history"}
                      </a>
                      {"\n        "}
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"ready"} aria-label={"Ready to accept"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Ready to accept (2)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Repairs ready to accept"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"28px minmax(0, 1.8fr) 170px 210px 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Repair & store"}
                        </span>
                        <span role={"cell"}>
                          {"Executor"}
                        </span>
                        <span role={"cell"}>
                          {"Confirmed & proof"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Deadline"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," accepts ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"28px minmax(0, 1.8fr) 170px 210px 110px","gap":"var(--sp-4)","alignItems":"start","minHeight":"56px","padding":"var(--sp-3) 0"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Checkbox defaultChecked={R(v12," yes ")} aria-label={R(v12," a.pick ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," a.act ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," a.store ")}
                                {" · Created "}
                                {T(v12," a.made ")}
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <StageLine size={"row"} at={"live"} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," a.exec ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," a.proof ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {"SM confirmed "}
                                {T(v12," a.conf ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," a.due ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"late"} aria-label={"Late"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Late (1)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Late action items"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"28px minmax(0, 1.8fr) 170px 210px 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Action item"}
                        </span>
                        <span role={"cell"}>
                          {"Executor"}
                        </span>
                        <span role={"cell"}>
                          {"Created & due"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Late"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"#open"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"28px minmax(0, 1.8fr) 170px 210px 110px","gap":"var(--sp-4)","alignItems":"start","minHeight":"56px","padding":"var(--sp-3) 0","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                        {"\n            "}
                        <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-danger)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                        <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Cracked floor tile"}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {Tc(v,"Westside 4, Bengaluru")}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={"live"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-danger)"}}>
                          {"Central FM · no executor"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"Thu 12 Nov · Due "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Thu 19 Nov"}
                          </span>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-danger)","textAlign":"right"}}>
                          {"5 days late"}
                        </span>
                        {"\n          "}
                      </a>
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"waiting"} aria-label={"Waiting on others"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Waiting on others (3)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Waiting action items"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"28px minmax(0, 1.8fr) 170px 210px 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Action item"}
                        </span>
                        <span role={"cell"}>
                          {"Held by"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Deadline"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," waiting ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#open"} style={{"borderTop":"1px solid var(--border-subtle)","display":"grid","gridTemplateColumns":"28px minmax(0, 1.8fr) 170px 210px 110px","gap":"var(--sp-4)","alignItems":"start","minHeight":"56px","padding":"var(--sp-3) 0","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-muted)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.act ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.store ")}
                                {" · Created "}
                                {T(v12," r.made ")}
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <StageLine size={"row"} at={"live"} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," r.holder ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," r.status ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," r.due ")}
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
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {Tc(v,"History: Midtown 3, AC drain (4)")}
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
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"24px 180px minmax(0, 1fr) minmax(0, 1fr)","gap":"var(--sp-4)","alignItems":"baseline"}}>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," e.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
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
                        {"\n            "}
                        <a href={"#visit"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"\n              "}
                          <span>
                            {"Open source visit, Tue 17 Nov"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                          </span>
                          {"\n            "}
                        </a>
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
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline", offlineOn: st === "offline",
  yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  accepts: [
    { act: "AC drain leak fixed", store: "Midtown 3", exec: "City FM", made: "Tue 17 Nov", proof: "2 photos", conf: "Mon 23 Nov, 16:20 IST", due: "Tue 24 Nov", pick: "Select AC drain leak fixed" },
    { act: "Door closer replaced", store: "Oakridge 5", exec: "Vendor supervisor", made: "Fri 20 Nov", proof: "Service report", conf: "Mon 23 Nov, 18:05 IST", due: "Fri 27 Nov", pick: "Select door closer replaced" }
  ],
  waiting: [
    { icon: "hourglass", act: "Water seep in store room", store: "Parkside 2, Bengaluru", made: "Thu 19 Nov", holder: "Vendor supervisor", status: "Awaiting repair proof", due: "Thu 26 Nov" },
    { icon: "hourglass", act: "Signage light out", store: "Southgate 2, Bengaluru", made: "Sat 21 Nov", holder: "Store Manager", status: "Pending fix confirmation (Mon 23 Nov)", due: "Sat 28 Nov" },
    { icon: "undo-2", act: "Shutter latch broken", store: "Greenwood 6, Bengaluru", made: "Wed 18 Nov", holder: "City FM", status: "Reopened by Store Manager Mon 23 Nov", due: "Wed 25 Nov" }
  ],
  events: [
    { icon: "triangle-alert", when: "Tue 17 Nov, 09:30 IST", what: "Visit marked drain Not OK", proof: "Proof: visit photo" },
    { icon: "camera", when: "Thu 19 Nov, 14:00 IST", what: "City FM recorded the repair", proof: "Proof: 2 stamped photos" },
    { icon: "check", when: "Mon 23 Nov, 16:20 IST", what: "Store Manager confirmed it works", proof: "First of two decisions" },
    { icon: "clipboard-check", when: "Tue 24 Nov, 10:40 IST", what: "Waiting for Central FM to accept", proof: "In My Tasks & Slack · 7-day limit Tue 24 Nov" }
  ],
  rules: [
    RL("7-day action items", "Each Not OK or paint Repaint needed opens a 7-day action at server receipt. Notes, asset IDs and warranty stay with repair proof."),
    RL("Role acts and hand-off", "Executors record proof and promised time. Proof sends Central FM a My Tasks and Slack link inside the 7-day limit."),
    RL("Multi-store faults", "A Store manager works across all assigned stores; every fault, action, confirm and reopen row labels its store."),
    RL("Raise a fault", "Store manager raises faults with text and optional photo: prefilled from Store page, or picked from assigned stores via My Tasks."),
    RL("Closed stores and custody", "Retail Head closes a live store with a reason; Central FM moves assets (3-day reminder). Central FM holds custody; calendar days IST.")
  ]
};
}
}

export default Ch7ActionDesk
