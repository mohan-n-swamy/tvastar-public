// GENERATED from "specs/004-tvastra-shared/design/canvas/MainLight.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MainLight"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system'
import Main from './Main'
import './MainLight.pseudo.css'

export const FIXTURE_PROPS = {}

export const PREVIEW = {"width":390,"height":1450}

class MainLight extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div style={{"width":"390px","height":"1450px"}}>
            <span className="sc-host-x" style={{ display: "contents" }}>
              <Main theme={"light"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
return {};
}
}

export default MainLight
