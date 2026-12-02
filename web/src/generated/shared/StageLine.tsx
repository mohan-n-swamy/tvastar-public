// GENERATED from "specs/004-tvastra-shared/design/canvas/StageLine.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "StageLine"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system'
import './StageLine.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "size": "desk",
  "at": "build",
  "whole": "g"
}

export const PREVIEW = {"width":1000,"height":160}

class StageLine extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={S(Rs(v,["width: "," w ","; box-sizing: border-box; background: var(--surface-page); color: var(--text-body); font-family: var(--font-brand); padding: "," padV "," "," padH ","; display: flex; flex-direction: column; gap: var(--sp-3)"]))}>
            {"\n  "}
            {R(v," full ") ? (<>
              {"\n  "}
              <div role={"list"} aria-label={"Stages of this store, with dates"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                {"\n    "}
                {Arr(R(v," stages ")).map((__it, __i) => { const v9 = { ...v, "s": __it, $index: __i }; return (
                  <React.Fragment key={__i}>
                    {"\n      "}
                    <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-2)","minWidth":"0"}}>
                      {"\n        "}
                      {R(v9," wide ") ? (<>
                        <span style={S(Rs(v9,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                          {T(v9," s.date ")}
                        </span>
                      </>) : null}
                      {"\n        "}
                      {R(v9," phone ") ? (<>
                        <span style={S(Rs(v9,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                          {T(v9," s.date ")}
                        </span>
                      </>) : null}
                      {"\n        "}
                      <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                        {"\n          "}
                        <span style={S(Rs(v9,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v9,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v9,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                        {"\n        "}
                      </div>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                        {T(v9," s.name ")}
                      </span>
                      {"\n        "}
                      <span style={S(Rs(v9,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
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
              <div aria-label={"Rent-free window, handover mark and rent start"} role={"group"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                {"\n    "}
                <div style={{"position":"relative","width":"100%","height":"18px"}}>
                  {"\n      "}
                  <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                  {"\n      "}
                  <span style={S(Rs(v,["position: absolute; left: "," rfLeft ","; width: "," rfWidth ","; top: 5px; height: 8px; border-radius: var(--r-pill); background: var(--border-strong); opacity: 0.75"]))} />
                  {"\n      "}
                  {R(v," hasLost ") ? (<>
                    <span style={S(Rs(v,["position: absolute; left: "," rfLeft ","; width: "," rfLostW ","; top: 5px; height: 8px; box-sizing: border-box; border-radius: var(--r-pill); background: var(--surface-inset); border: 1px dashed var(--text-muted)"]))} />
                  </>) : null}
                  {"\n      "}
                  {R(v," hasHandover ") ? (<>
                    <span style={S(Rs(v,["position: absolute; left: "," hoLeft ","; top: 1px; width: 2px; height: 16px; background: var(--text-heading)"]))} />
                  </>) : null}
                  {"\n      "}
                  <span style={S(Rs(v,["position: absolute; left: "," rentLeft ","; top: 4px; width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-bottom: 9px solid var(--text-heading)"]))} />
                  {"\n    "}
                </div>
                {"\n    "}
                <div style={{"display":"flex","flexWrap":"wrap","alignItems":"baseline","gap":"var(--sp-1) var(--sp-4)","fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                  {"\n      "}
                  <span>
                    <b style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                      {T(v," lossLead ")}
                    </b>
                    {" "}
                    {T(v," lossBody ")}
                  </span>
                  {"\n      "}
                  {R(v," wide ") ? (<>
                    <span style={{"marginLeft":"auto","whiteSpace":"nowrap"}}>
                      {T(v," bandMeta ")}
                    </span>
                  </>) : null}
                  {"\n    "}
                </div>
                {"\n    "}
                {R(v," phone ") ? (<>
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                    {T(v," bandMeta ")}
                  </span>
                </>) : null}
                {"\n  "}
              </div>
              {"\n  "}
              <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                {"\n    "}
                {Arr(R(v," legend ")).map((__it, __i) => { const v9 = { ...v, "k": __it, $index: __i }; return (
                  <React.Fragment key={__i}>
                    {"\n      "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","whiteSpace":"nowrap"}}>
                      <span style={S(Rs(v9,["width: 7px; height: 7px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                      {T(v9," k.word ")}
                    </span>
                    {"\n    "}
                  </React.Fragment>
                ) })}
                {"\n    "}
                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","whiteSpace":"nowrap"}}>
                  <span style={S(Rs(v,["width: 14px; height: 2px; background: "," all ",""]))} />
                  {"Line: "}
                  <b style={S(Rs(v,["font-weight: 700; color: "," all ",""]))}>
                    {T(v," allWord ")}
                  </b>
                </span>
                {"\n    "}
                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","whiteSpace":"nowrap"}}>
                  <span style={{"width":"2px","height":"9px","background":"var(--text-heading)"}} />
                  {"Handover"}
                </span>
                {"\n    "}
                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","whiteSpace":"nowrap"}}>
                  <span style={{"width":"0","height":"0","borderLeft":"4px solid transparent","borderRight":"4px solid transparent","borderBottom":"7px solid var(--text-heading)"}} />
                  {"Rent starts"}
                </span>
                {"\n  "}
              </div>
              {"\n  "}
            </>) : null}
            {"\n  "}
            {R(v," isRow ") ? (<>
              {"\n  "}
              <div role={"group"} aria-label={"Compact stage progress"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","width":"100%","minWidth":"0"}}>
                {"\n    "}
                <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-muted)","whiteSpace":"nowrap","flexShrink":"0"}}>
                  {T(v," rowStart ")}
                </span>
                {"\n    "}
                <div role={"list"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))","alignItems":"center","flex":"1 1 auto","maxWidth":"240px","minWidth":"120px"}}>
                  {"\n      "}
                  {Arr(R(v," rowDots ")).map((__it, __i) => { const v10 = { ...v, "d": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <div role={"listitem"} style={{"position":"relative","height":"16px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                        {"\n          "}
                        <span style={S(Rs(v10,["position: absolute; left: 0; right: 50%; top: 7px; height: 2px; opacity: "," d.fadeIn ","; background: "," d.lineIn ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v10,["position: absolute; left: 50%; right: 0; top: 7px; height: 2px; opacity: "," d.fadeOut ","; background: "," d.lineOut ",""]))} />
                        {"\n          "}
                        <span style={S(Rs(v10,["position: relative; width: "," d.dotW ","; height: "," d.dot ","; box-sizing: border-box; border-radius: "," d.round ","; background: "," d.fill ","; border: "," d.edge ","; outline: "," d.halo ",""]))} />
                        {"\n        "}
                      </div>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n    "}
                </div>
                {"\n    "}
                <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-muted)","whiteSpace":"nowrap","flexShrink":"0"}}>
                  {T(v," rowEnd ")}
                </span>
                {"\n    "}
                <span style={S(Rs(v,["margin-left: auto; font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," rowBadgeInk ","; white-space: nowrap; flex-shrink: 0"]))}>
                  {T(v," rowBadge ")}
                </span>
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
const row = this.props.size === 'row', phone = this.props.size === 'phone' || row;
const G = 'var(--text-success)', A = 'var(--text-accent)', R = 'var(--text-danger)', N = 'var(--border-strong)', none = 'transparent';
const ink = { 'g': G, 'a': A, 'r': R, 'n': N, 'e': G };
const order = ['site', 'design', 'buy', 'build', 'open', 'close', 'live'];
const atRaw = this.props.at || 'build';
const idx = order.indexOf(atRaw), k = idx === -1 ? 3 : idx;
const isLive = atRaw === 'live', isSite = atRaw === 'site';
const wholeKey = this.props.whole === 'r' ? 'r' : (this.props.whole === 'a' ? 'a' : 'g');
const all = ink[wholeKey];
ink['e'] = all;
const allWords = {
  g: isLive ? 'live store, opened within 43-day plan' : 'within 43-day plan',
  a: 'past usual pace, within max',
  r: 'past 43-day plan'
};
const was = isLive ? ['g', 'g', 'g', 'g', 'g', 'g', 'g'] : ['g', 'a', 'g', 'g', 'g', 'g', 'g'];
const over = isLive ? ['', '', '', '', '', '', ''] : ['', '12 d', '', '', '', '', ''];
const now = isLive ? ['g', 'g', 'g', 'g', 'g', 'g', 'g'] : ['a', 'a', 'g', 'g', 'g', 'g', 'g'];
if (wholeKey === 'r' && !isLive) { now[k] = 'r'; }
const nowWord = isLive
  ? ['', '', '', '', '', '', phone ? 'D176' : 'Day 176']
  : [wholeKey === 'r' ? '+3 d' : 'Day 2', '12 d', wholeKey === 'r' ? '+3 d' : '', phone ? 'D11/16' : 'Day 11 of 16', 'Day 3/7', '', 'Live'];
const st = function (i) {
  return k > i ? [was[i], false, over[i]] : (k === i ? [now[i], true, nowWord[i]] : ['n', false, '']);
};
const dList = isLive
  ? ['10 Apr', '17 Apr', '27 Apr', '28 Apr', '16 May', '23 May', '6 Jun', 'Now', '6 Jun']
  : (isSite
      ? ['10 Nov', '22 Nov*', '4 Dec', '5 Dec', '23 Dec', '28 Dec', '11 Jan', '12 Jan', '12 Jan']
      : ['20 Oct', '6 Nov', '8 Nov', '9 Nov', '2 Dec', '5 Dec', '19 Dec', '20 Dec', '20 Dec']);
const rows = [];
rows.push(['Start', 'Start', dList[0], 'e', false, '']);
const add = function (long, sh, d, i) { const v = st(i); rows.push([long, sh, d, v[0], v[1], v[2]]); };
add('Site', 'Site', dList[1], 0);
add('Design', 'Design', dList[2], 1);
add('Buy', 'Buy', dList[3], 2);
add('Build', 'Build', dList[4], 3);
add('Go-live', 'Open', dList[5], 4);
add('Closure', 'Close', dList[6], 5);
add('Live', 'Live', dList[7], 6);
rows.push([isLive ? 'Closed' : 'Proj. end', 'End', dList[8], 'e', false, '']);
const mon = { 'Apr': '4', 'May': '5', 'Jun': '6', 'Oct': '10', 'Nov': '11', 'Dec': '12', 'Jan': '1' };
const shortD = function (d) { if (d === 'Now') return 'Now'; const star = d.endsWith('*') ? '*' : ''; const clean = star ? d.slice(0, -1) : d; const a = clean.split(' '); return a[0] + '/' + (mon[a[1]] || a[1]) + star; };
const here = k + 1;
const last = rows.length - 1;
const stages = rows.map(function (r, i) {
  const o = { 'name': phone ? r[1] : r[0], date: phone ? shortD(r[2]) : r[2], note: r[5], ring: ink[r[3]] };
  o.edge = '2px solid ' + ink[r[3]];
  o.fill = r[3] === 'n' ? none : (r[4] ? 'var(--surface-page)' : ink[r[3]]);
  o.dot = r[4] ? '15px' : (r[3] === 'e' ? '12px' : '10px');
  o.dotW = r[3] === 'e' ? '3px' : o.dot;
  o.round = r[3] === 'e' ? '0' : '50%';
  o.halo = r[4] ? '2px solid ' + ink[r[3]] : '0';
  o.lineIn = i === 0 ? none : all;
  o.fadeIn = here >= i ? '1' : '0.35';
  o.lineOut = i === last ? none : all;
  o.fadeOut = here > i ? '1' : '0.35';
  o.dateInk = r[3] === 'n' ? 'var(--text-muted)' : 'var(--text-heading)';
  o.nameInk = (r[4] || r[3] === 'e') ? 'var(--text-heading)' : 'var(--text-muted)';
  return o;
});
const rowDots = rows.map(function (r, i) {
  const o = { ring: ink[r[3]] };
  o.edge = '1.5px solid ' + ink[r[3]];
  o.fill = r[3] === 'n' ? none : (r[4] ? 'var(--surface-page)' : ink[r[3]]);
  o.dot = r[4] ? '10px' : (r[3] === 'e' ? '8px' : '7px');
  o.dotW = r[3] === 'e' ? '2px' : o.dot;
  o.round = r[3] === 'e' ? '0' : '50%';
  o.halo = r[4] ? '1.5px solid ' + ink[r[3]] : '0';
  o.lineIn = i === 0 ? none : all;
  o.fadeIn = here >= i ? '1' : '0.35';
  o.lineOut = i === last ? none : all;
  o.fadeOut = here > i ? '1' : '0.35';
  return o;
});
const curRow = rows[here] || rows[4];
const rowBadge = curRow[1] + (curRow[5] && curRow[5] !== 'Live' ? ' ' + curRow[5] : '');
const rowBadgeInk = ink[curRow[3]] || 'var(--text-heading)';
const rfLeft = isLive ? '16.7%' : '12.5%';
const rfWidth = isLive ? '47.3%' : '37.5%';
const rfLostW = isLive ? '0%' : (isSite ? '6.5%' : '4.2%');
const hoLeft = '16.7%';
const rentLeft = isLive ? '64%' : '50%';
const hasHandover = !isSite;
const hasLost = !isLive;
const lossLead = isLive ? 'Rent-free closed:' : (isSite ? 'Landlord wait (apart from 43-day plan):' : 'Rent-free loss:');
const lossBody = isLive
  ? '0 days gone before handover; opened 3 days before rent started.'
  : (isSite
      ? '6 rent-free days gone; handover claimed 22 Nov*, awaiting PM on-site confirmation.'
      : '4 days gone before handover; build ends 3 days after rent starts.');
const bandMeta = isLive
  ? 'Rent-free 17 Apr to 26 May (39 d) · Buffer 8/8 d · Handover 17 Apr · Rent 26 May'
  : (isSite
      ? 'Rent-free 18 Nov to 18 Dec (30 d) · Buffer 8/8 d · Handover unconfirmed · Rent 18 Dec'
      : 'Rent-free 2 Nov to 2 Dec (30 d) · Buffer 6/8 d left (2 d design back-and-forth) · Handover 6 Nov · Rent 2 Dec');
const legend = [
  { word: 'Usual pace', fill: G, ring: G },
  { word: 'Past usual', fill: A, ring: A },
  { word: 'Past max', fill: R, ring: R },
  { word: 'Not started', fill: none, ring: N }
];
return {
  theme: this.props.theme || 'dark',
  wide: !phone,
  phone: phone && !row,
  full: !row,
  isRow: row,
  w: '100%',
  padV: row ? 'var(--sp-2)' : 'var(--sp-3)',
  padH: phone && !row ? 'var(--sp-2)' : '0',
  stages: stages,
  rowDots: rowDots,
  rowStart: shortD(dList[0]),
  rowEnd: shortD(dList[8]),
  rowBadge: rowBadge,
  rowBadgeInk: rowBadgeInk,
  rfLeft: rfLeft,
  rfWidth: rfWidth,
  rfLostW: rfLostW,
  hoLeft: hoLeft,
  rentLeft: rentLeft,
  hasHandover: hasHandover,
  hasLost: hasLost,
  lossLead: lossLead,
  lossBody: lossBody,
  bandMeta: bandMeta,
  legend: legend,
  all: all,
  allWord: allWords[wholeKey]
};
}
}

export default StageLine
