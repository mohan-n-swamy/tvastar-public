// GENERATED from "specs/004-tvastra-shared/design/canvas/StageSteps.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "StageSteps"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system'
import './StageSteps.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "size": "desk",
  "stage": "design"
}

export const PREVIEW = {"width":1000,"height":190}

class StageSteps extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={S(Rs(v,["width: "," w ","; box-sizing: border-box; background: var(--surface-page); color: var(--text-body); font-family: var(--font-brand); padding: var(--sp-4) "," pad ","; display: flex; flex-direction: column; gap: var(--sp-3)"]))}>
            {"\n  "}
            <div style={{"display":"flex","alignItems":"baseline","gap":"var(--sp-3)","flexWrap":"wrap"}}>
              {"\n    "}
              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                {"Inside the stage"}
              </span>
              {"\n    "}
              <b style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                {T(v," stageTitle ")}
              </b>
              {"\n    "}
              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                {"With "}
                <b style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                  {T(v," holder ")}
                </b>
                {" now, "}
                {T(v," nowTask ")}
                {" "}
                <b style={S(Rs(v,["font-weight: 700; color: "," statusInk ","; white-space: nowrap"]))}>
                  {T(v," nowDelta ")}
                </b>
              </span>
              {"\n  "}
            </div>
            {"\n  "}
            {R(v," wide ") ? (<>
              {"\n  "}
              <div role={"list"} aria-label={"Steps of this stage, who does each and who it goes to"} style={S(Rs(v,["display: grid; grid-template-columns: "," cols ",""]))}>
                {"\n    "}
                {Arr(R(v," steps ")).map((__it, __i) => { const v9 = { ...v, "s": __it, $index: __i }; return (
                  <React.Fragment key={__i}>
                    {"\n      "}
                    <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-2)","minWidth":"0","padding":"0 var(--sp-1)"}}>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                        {T(v9," s.date ")}
                      </span>
                      {"\n        "}
                      <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                        {"\n          "}
                        <span style={S(Rs(v9,["position: absolute; left: calc(0px - var(--sp-1)); right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v9,["position: absolute; left: 50%; right: calc(0px - var(--sp-1)); top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v9,["position: relative; width: "," s.dot ","; height: "," s.dot ","; box-sizing: border-box; border-radius: 50%; background: "," s.fill ","; border: 2px solid "," s.ring ","; outline: "," s.halo ",""]))} />
                        {"\n        "}
                      </div>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center"]))}>
                        {T(v9," s.name ")}
                      </span>
                      {"\n        "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)","textAlign":"center"}}>
                        {T(v9," s.by ")}
                      </span>
                      {"\n        "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)","textAlign":"center"}}>
                        {"to "}
                        <b style={S(Rs(v9,["font-weight: 600; color: "," s.toInk ",""]))}>
                          {T(v9," s.to ")}
                        </b>
                      </span>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px"]))}>
                        {T(v9," s.note ")}
                      </span>
                      {"\n      "}
                    </div>
                    {"\n    "}
                  </React.Fragment>
                ) })}
                {"\n  "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n  "}
            {R(v," phone ") ? (<>
              {"\n  "}
              <div role={"list"} aria-label={"Steps of this stage, who does each and who it goes to"} style={{"display":"flex","flexDirection":"column"}}>
                {"\n    "}
                {Arr(R(v," steps ")).map((__it, __i) => { const v9 = { ...v, "s": __it, $index: __i }; return (
                  <React.Fragment key={__i}>
                    {"\n      "}
                    <div role={"listitem"} style={{"display":"grid","gridTemplateColumns":"20px 52px minmax(0, 1fr) auto","columnGap":"var(--sp-3)","alignItems":"start","minHeight":"44px"}}>
                      {"\n        "}
                      <div style={{"position":"relative","alignSelf":"stretch","display":"flex","justifyContent":"center"}}>
                        {"\n          "}
                        <span style={S(Rs(v9,["position: absolute; top: 0; bottom: 0; width: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v9,["position: relative; margin-top: var(--sp-1); width: "," s.dot ","; height: "," s.dot ","; box-sizing: border-box; border-radius: 50%; background: "," s.fillPhone ","; border: 2px solid "," s.ring ",""]))} />
                        {"\n        "}
                      </div>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                        {T(v9," s.dateShort ")}
                      </span>
                      {"\n        "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","paddingBottom":"var(--sp-3)","minWidth":"0"}}>
                        {"\n          "}
                        <span style={S(Rs(v9,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," s.nameInk ",""]))}>
                          {T(v9," s.name ")}
                        </span>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {T(v9," s.by ")}
                          {" to "}
                          <b style={S(Rs(v9,["font-weight: 600; color: "," s.toInk ",""]))}>
                            {T(v9," s.to ")}
                          </b>
                        </span>
                        {"\n        "}
                      </div>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; white-space: nowrap"]))}>
                        {T(v9," s.note ")}
                      </span>
                      {"\n      "}
                    </div>
                    {"\n    "}
                  </React.Fragment>
                ) })}
                {"\n  "}
              </div>
              {"\n  "}
            </>) : null}
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const phone = this.props.size === 'phone';
const stg = this.props.stage || 'design';
const G = 'var(--text-success)', A = 'var(--text-accent)', R = 'var(--text-danger)', N = 'var(--border-strong)', none = 'transparent';
const ink = { 'g': G, 'a': A, 'r': R, 'n': N };
const presets = {
  site: {
    title: 'Site and property', holder: 'the PM', task: 'to confirm landlord handover on site (1 to 2 d).', delta: 'Day 2', line: 'a', here: 5,
    rows: [
      ['Property & TDD A', 'Hunting', 'PM', '20 Oct', '20/10', 'g', false, ''],
      ['TDD Part B (3d)', 'PM', 'Reviewers', '23 Oct', '23/10', 'g', false, ''],
      ['TDD Part C (1d)', 'Reviewers', 'Hunting', '24 Oct', '24/10', 'g', false, ''],
      ['Agreement', 'Hunting', 'PM', '2 Nov', '2/11', 'g', false, 'Rent set'],
      ['Handover claim', 'Hunting', 'PM', '4 Nov', '4/11', 'g', false, 'Claimed'],
      ['PM confirm (1-2d)', 'PM', 'Build', '6 Nov', '6/11', 'a', true, 'Day 2']
    ]
  },
  design: {
    title: 'Design (10d + up to 3d from 8d buffer)', holder: 'Retail Coord', task: 'to accept final design (buffer: 6 of 8 d left).', delta: 'Day 12', line: 'a', here: 1,
    rows: [
      ['One-shot v1 (10d)', 'Agency', 'Retail Coord', '5 Nov', '5/11', 'g', false, '3D+GFC+BOQ'],
      ['Back & forth (<=3d)', 'RC & Agency', 'Retail Coord', '7 Nov', '7/11', 'a', true, '-2d buffer'],
      ['RC accepts', 'Retail Coord', 'Design end', '8 Nov', '8/11', 'n', false, 'Ends dot'],
      ['Design pack (1d)', 'Retail Coord', 'PM', '9 Nov', '9/11', 'n', false, 'In buffer'],
      ['Pack review (3d)', 'PM', 'Design ready', '12 Nov', '12/11', 'n', false, 'Starts 30d'],
      ['Vendors (1d)', 'PM & PH', 'Vendor', '6 Nov', '6/11', 'g', false, 'Parallel'],
      ['Vendor PI (2d)', 'Vendor', 'Finance', '8 Nov', '8/11', 'g', false, 'Parallel']
    ]
  },
  buy: {
    title: 'Procurement (parallel)', holder: 'VP of Projects', task: 'for capex approval (1 d; tool raises POs at once).', delta: '', line: 'g', here: 2,
    rows: [
      ['Non-RC rates (2d)', 'Procurement', 'PM', '7 Nov', '7/11', 'g', false, '2 d'],
      ['Store estimate', 'PM', 'VP Projects', '8 Nov', '8/11', 'g', false, ''],
      ['Capex sign-off (1d)', 'VP Projects', 'Tool', '9 Nov', '9/11', 'g', true, 'Day 1'],
      ['Upload item-wise POs', 'Procurement', 'Vendors', '9 Nov', '9/11', 'n', false, 'At once'],
      ['Advance paid', 'Finance', 'Vendors', '13 Nov', '13/11', 'n', false, '']
    ]
  },
  build: {
    title: 'Construction (16d build, Day 16 finish)', holder: 'the PM', task: 'to confirm 3 daily vendor reports.', delta: 'Day 11 of 16', line: 'g', here: 3,
    rows: [
      ['Site ready', 'PM', 'Vendor', '13 Nov', '13/11', 'g', false, ''],
      ['Day 1 start', 'PM', 'Vendor', '14 Nov', '14/11', 'g', false, ''],
      ['Stage 1 QC', 'Vendor', 'PM', '18 Nov', '18/11', 'g', false, 'Camera 1st'],
      ['Daily DPR', 'Vendor', 'PM', '24 Nov', '24/11', 'g', true, 'D11/16'],
      ['Stage 2 QC', 'Vendor', 'PM', '28 Nov', '28/11', 'n', false, 'Camera 1st'],
      ['Stage 3 QC', 'Vendor', 'PM', '1 Dec', '1/12', 'n', false, 'Camera 1st'],
      ['Day 16 finish', 'Vendor', 'PM', '2 Dec', '2/12', 'n', false, 'Morning']
    ]
  },
  open: {
    title: 'Go-live (7d snag; 30d max from handover)', holder: 'Central FM', task: 'to update 1 pending licence.', delta: '', line: 'g', here: 4,
    rows: [
      ['Admin check (2d)', 'City FM', 'PM', '3 Dec', '3/12', 'g', false, 'Camera 1st'],
      ['Retail check (2d)', 'Retail rep', 'PM', '3 Dec', '3/12', 'g', false, 'Camera 1st'],
      ['Walkthrough (2d)', 'PM', 'Proj Head', '4 Dec', '4/12', 'g', false, 'Camera 1st'],
      ['Snag clear (7d)', 'Vendor', 'PM', '5 Dec', '5/12', 'g', false, ''],
      ['Licences', 'Central FM', 'City Head', '5 Dec', '5/12', 'a', true, '4 states'],
      ['Go-live Fit (1d)', 'City Head', 'City FM', '6 Dec', '6/12', 'n', false, '']
    ]
  },
  close: {
    title: 'Closure (City FM 3d sign-off)', holder: 'City FM', task: 'to sign handover doc (3 calendar days; no auto-transfer).', delta: 'Day 2/3', line: 'a', here: 4,
    rows: [
      ['Final bill (15d)', 'Vendor', 'PM', '10 Dec', '10/12', 'g', false, ''],
      ['Bill ratified (7d)', 'PM', 'Finance', '13 Dec', '13/12', 'g', false, ''],
      ['Payment', 'Finance', 'Vendor', '15 Dec', '15/12', 'g', false, ''],
      ['Handover doc (7d)', 'PM', 'Central FM', '12 Dec', '12/12', 'g', false, ''],
      ['Central FM (7d)', 'Central FM', 'Live', '19 Dec', '19/12', 'a', true, 'Warn day 5'],
      ['NDC (3d rem.)', 'Vendor', 'PM', '20 Dec', '20/12', 'n', false, '']
    ]
  }
};
const p = presets[stg] || presets["design"];
const here = p.here, last = p.rows.length - 1, all = ink[p.line];
const steps = p.rows.map(function (r, i) {
  const o = { name: r[0], by: r[1], to: r[2], date: r[3], dateShort: r[4], note: r[7], ring: ink[r[5]] };
  o.fill = r[5] === "n" ? none : (r[6] ? "var(--surface-page)" : ink[r[5]]);
  o.fillPhone = r[5] === "n" || r[6] ? "var(--surface-page)" : ink[r[5]];
  o.dot = r[6] ? "15px" : "11px";
  o.halo = r[6] ? "2px solid " + ink[r[5]] : "0";
  o.lineIn = i === 0 ? none : all;
  o.fadeIn = here >= i ? "1" : "0.35";
  o.lineOut = i === last ? none : all;
  o.fadeOut = here > i ? "1" : "0.35";
  o.dateInk = r[5] === "n" ? "var(--text-muted)" : "var(--text-heading)";
  o.nameInk = r[5] === "n" ? "var(--text-body)" : "var(--text-heading)";
  o.toInk = r[6] ? "var(--text-heading)" : "var(--text-muted)";
  return o;
});
return {
  theme: this.props.theme || "dark",
  wide: !phone,
  phone: phone,
  w: "100%",
  pad: phone ? "var(--sp-4)" : "0",
  stageTitle: p.title,
  holder: p.holder,
  nowTask: p.task,
  nowDelta: p.delta,
  statusInk: all,
  cols: "repeat(" + p.rows.length + ", minmax(0, 1fr))",
  steps: steps
};
}
}

export default StageSteps
