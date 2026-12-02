// GENERATED from "specs/004-tvastra-shared/design/canvas/PhoneHeader.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "PhoneHeader"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // IconButton
import './PhoneHeader.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark"
}

export const PREVIEW = {"width":390,"height":70}

class PhoneHeader extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <header data-theme={R(v," dataTheme ")} style={{"width":"390px","boxSizing":"border-box","display":"flex","alignItems":"center","gap":"var(--sp-4)","padding":"var(--sp-5) var(--sp-5) var(--sp-4)","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)"}}>
            {"\n  "}
            <div style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
              {"\n    "}
              <svg xmlns={"http://www.w3.org/2000/svg"} viewBox={"24 24 472 112"} width={"118"} height={"28"} role={"img"} aria-label={"Tvastar"} style={{"display":"block","flexShrink":"0"}}>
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
              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                {"Tue 24 Nov, 10:40 IST"}
              </span>
              {"\n  "}
            </div>
            {"\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.IconButton icon={"message-circle"} label={"Ask Tvastar"} outline={R(v," yes ")} />
            </span>
            {"\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.IconButton icon={"user"} label={"Profile and out of office"} outline={R(v," yes ")} />
            </span>
          </header>
        </div>
      </div>
    )
  }

renderVals() {
const hasTheme = this.props.theme === "dark" || this.props.theme === "light";
const markFill = hasTheme ? (this.props.theme === "light" ? "#E8850F" : "#F7941D") : "var(--tv-mark-fill)";
const logoInk = hasTheme ? (this.props.theme === "light" ? "#232A4E" : "#FFFFFF") : "var(--tv-logo-ink)";
return { dataTheme: hasTheme ? this.props.theme : undefined, markFill, logoInk, yes: true };
}
}

export default PhoneHeader
