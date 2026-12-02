// GENERATED from "specs/004-tvastra-shared/design/canvas/PhoneNav.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "PhoneNav"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Icon
import './PhoneNav.pseudo.css'

export const FIXTURE_PROPS = {
  "active": "tasks"
}

export const PREVIEW = {"width":390,"height":62}

class PhoneNav extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <nav aria-label={"Main"} style={{"width":"390px","boxSizing":"border-box","display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","background":"var(--surface-page)","fontFamily":"var(--font-brand)"}}>
            {"\n  "}
            {Arr(R(v," tabs ")).map((__it, __i) => { const v7 = { ...v, "t": __it, $index: __i }; return (
              <React.Fragment key={__i}>
                {"\n    "}
                <a href={R(v7," t.href ")} style={S(Rs(v7,["min-height: 60px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-2); text-decoration: none; border-bottom: 0; border-top: 1.5px solid "," t.tick ","; margin-top: -1px; color: "," t.ink ",""]))}>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={R(v7," t.icon ")} size={R(v7," twenty ")} />
                  </span>
                  {"\n      "}
                  <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600"}}>
                    {T(v7," t.label ")}
                  </span>
                  {"\n    "}
                </a>
                {"\n  "}
              </React.Fragment>
            ) })}
          </nav>
        </div>
      </div>
    )
  }

renderVals() {
const active = this.props.active ?? 'tasks';
const tabs = [
{ id: 'tasks', label: 'Tasks', icon: 'list-checks', href: 'Main.dc.html' },
{ id: 'board', label: 'Board', icon: 'layout-dashboard', href: 'Board.dc.html' },
{ id: 'today', label: 'Today', icon: 'hard-hat', href: '#today' },
{ id: 'more', label: 'More', icon: 'menu', href: '#more' } ];
return { twenty: 20.4, tabs: tabs.map((t) => ({ ...t, ink: t.id === active ? 'var(--text-accent)' : 'var(--text-muted)', tick: t.id === active ? 'var(--accent)' : 'transparent' })) };
}
}

export default PhoneNav
