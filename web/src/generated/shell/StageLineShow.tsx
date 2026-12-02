// GENERATED from "specs/004-tvastra-shared/design/canvas/StageLineShow.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "StageLineShow"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system'
import RulesDrawer from '../shared/RulesDrawer'
import StageLine from '../shared/StageLine'
import StageSteps from '../shared/StageSteps'
import './StageLineShow.pseudo.css'

export const FIXTURE_PROPS = {}

export const PREVIEW = {"width":1080,"height":1740}

class StageLineShow extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={"dark"} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","padding":"var(--sp-6)","display":"flex","flexDirection":"column","gap":"var(--sp-6)","maxWidth":"1080px","minHeight":"1740px"}}>
            {"\n  "}
            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Stage line, rent-free band and shared Rules drawer"}
              </h1>
              {"\n    "}
              <p style={{"margin":"0","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)","maxWidth":"none"}}>
                <b style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Date above, stage below; rent-free band and shrinking buffer under the line."}
                </b>
                {" 43-day plan; 30-day max from later of PM pack review done and landlord handover to Retail takeover."}
              </p>
              {"\n  "}
            </div>
            {"\n  "}
            <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                {"In build: within 43-day plan (Design past usual 10d, within 13d max; rent-free loss stated)"}
              </h2>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <StageLine size={"desk"} at={"build"} whole={"g"} commercialAllowed={Boolean(v.__commercialAllowed)} />
              </span>
              {"\n  "}
            </section>
            {"\n  "}
            <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                {"Waiting on landlord handover (no handover mark until PM confirms) and Live store"}
              </h2>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <StageLine size={"desk"} at={"site"} whole={"r"} commercialAllowed={Boolean(v.__commercialAllowed)} />
              </span>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <StageLine size={"desk"} at={"live"} whole={"g"} commercialAllowed={Boolean(v.__commercialAllowed)} />
              </span>
              {"\n  "}
            </section>
            {"\n  "}
            <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                {"Light theme"}
              </h2>
              {"\n    "}
              <div data-theme={"light"} style={{"background":"var(--surface-page)","padding":"var(--sp-4)"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <StageLine size={"desk"} at={"build"} whole={"g"} theme={"light"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                </span>
              </div>
              {"\n  "}
            </section>
            {"\n  "}
            <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
              {"\n    "}
              <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                {"Inside a stage: Design (one-shot 10d + max 3d) and Construction (16d build, Day 16 finish)"}
              </h2>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <StageSteps size={"desk"} stage={"design"} commercialAllowed={Boolean(v.__commercialAllowed)} />
              </span>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <StageSteps size={"desk"} stage={"build"} commercialAllowed={Boolean(v.__commercialAllowed)} />
              </span>
              {"\n  "}
            </section>
            {"\n  "}
            <div style={{"display":"grid","gridTemplateColumns":"390px minmax(0, 1fr)","gap":"var(--sp-7)"}}>
              {"\n    "}
              <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                  {"On a phone"}
                </h2>
                {"\n      "}
                <div style={{"border":"1px solid var(--border-subtle)"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"phone"} at={"build"} whole={"g"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                </div>
                {"\n      "}
                <div style={{"border":"1px solid var(--border-subtle)"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageSteps size={"phone"} stage={"site"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                </div>
                {"\n    "}
              </section>
              {"\n    "}
              <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                  {"Compact stage run inside task and board rows (H12)"}
                </h2>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-subtle)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"baseline","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <b style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Confirm landlord handover"}
                    </b>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {Tc(v,"Southgate 2, Bengaluru")}
                    </span>
                    {"\n          "}
                    <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-accent)"}}>
                      {"Day 2 of 2"}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"site"} whole={"a"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </div>
                {"\n      "}
                <div style={{"borderBottom":"1px solid var(--border-subtle)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"baseline","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <b style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Confirm daily updates"}
                    </b>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {Tc(v,"Midtown 3, Bengaluru")}
                    </span>
                    {"\n          "}
                    <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                      {"Day 11 of 16"}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"build"} whole={"g"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </div>
                {"\n      "}
                <div style={{"borderBottom":"1px solid var(--border-subtle)","padding":"var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"baseline","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <b style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"30-day upkeep visit"}
                    </b>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {Tc(v,"Greenwood 6, Bengaluru")}
                    </span>
                    {"\n          "}
                    <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-success)"}}>
                      {"Live"}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"live"} whole={"g"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </section>
              {"\n  "}
            </div>
            {"\n  "}
            <section style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
              {"\n    "}
              <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                {"Shared Rules drawer (closed by default on every screen)"}
              </h2>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <RulesDrawer scope={"ch2"} size={"desk"} theme={"dark"} commercialAllowed={Boolean(v.__commercialAllowed)} />
              </span>
              {"\n  "}
            </section>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
return {};
}
}

export default StageLineShow
