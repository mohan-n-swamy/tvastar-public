// GENERATED from "specs/004-tvastra-shared/design/canvas/InfoTip.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "InfoTip"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Icon
import './InfoTip.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "about": "Design set clock",
  "title": "Design set clock",
  "text": "One number kept with the design pack. Retail Coordinator sets it; design agency reads its own store only.",
  "side": "auto",
  "open": false
}

export const PREVIEW = {"width":320,"height":140}

class InfoTip extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <span data-theme={R(v," theme ")} data-infotip-root={"1"} ref={R(v," setWrap ")} onMouseEnter={R(v," onEnter ")} onMouseLeave={R(v," onLeave ")} style={S(Rs(v,["position: relative; display: inline-flex; align-items: center; vertical-align: middle; line-height: 1; z-index: "," zIdx ",""]))}>
            {"\n  "}
            <button type={"button"} className={"tv-tip-btn"} ref={R(v," setBtn ")} aria-label={R(v," ariaLabel ")} aria-expanded={R(v," expanded ")} aria-describedby={R(v," tipId ")} onClick={R(v," onToggle ")} onFocus={R(v," onFocus ")} onBlur={R(v," onBlur ")} onKeyDown={R(v," onKeyDown ")}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.Icon name={"info"} size={R(v," iconSize ")} />
              </span>
              {"\n  "}
            </button>
            {"\n  "}
            <div id={R(v," tipId ")} role={"tooltip"} className={"tv-tip-panel"} ref={R(v," setPanel ")} hidden={R(v," isClosed ")} style={S(Rs(v,["display: "," panelDisplay ","; flex-direction: column; gap: var(--sp-1); position: absolute; top: "," pTop ","; bottom: "," pBottom ","; left: "," pLeft ","; right: "," pRight ","; width: "," pWidth ","; box-sizing: border-box; z-index: 60; background: var(--surface-raised); color: var(--text-body); border: 1px solid var(--border-strong); border-radius: var(--radius-2); padding: var(--sp-3) var(--sp-4); font-family: var(--font-brand); font-size: var(--ft-3); line-height: 1.272; font-weight: 400; font-style: normal; letter-spacing: normal; text-transform: none; text-align: left; white-space: normal"]))}>
              {R(v," isOpen ") ? (<>
                {R(v," hasTitle ") ? (<>
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                    {T(v," title ")}
                  </span>
                </>) : null}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"400","color":"var(--text-body)"}}>
                  {T(v," text ")}
                </span>
              </>) : null}
            </div>
          </span>
        </div>
      </div>
    )
  }

  constructor(props) {
    super(props);
    Component._seq = (Component._seq || 0) + 1;
    this._tipId = "tv-tip-" + Component._seq;
    this._wrap = null;
    this._btn = null;
    this._panel = null;
    this._measured = false;
    this.state = {
      hovered: false,
      focused: false,
      pinned: false,
      dismissed: false,
      placed: null
    };
    this._setWrap = (el) => { this._wrap = el; };
    this._setBtn = (el) => { this._btn = el; };
    this._setPanel = (el) => { this._panel = el; };
    this._onEnter = () => {
      this.setState({ hovered: true, dismissed: false });
    };
    this._onLeave = () => {
      this.setState({ hovered: false, dismissed: false });
    };
    this._onFocus = () => {
      this.setState({ focused: true, dismissed: false });
    };
    this._onBlur = (e) => {
      const next = e && e.relatedTarget;
      if (next && this._wrap && this._wrap.contains(next)) return;
      this.setState({ focused: false, pinned: false, dismissed: false });
    };
    this._onToggle = (e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      if (e && e.preventDefault) e.preventDefault();
      this.setState((s) => (
        s.pinned
          ? { pinned: false, hovered: false, focused: false, dismissed: true }
          : { pinned: true, dismissed: false }
      ));
    };
    this._onKeyDown = (e) => {
      if (e && e.key === "Escape") {
        if (e.stopPropagation) e.stopPropagation();
        this.setState({ pinned: false, hovered: false, focused: false, dismissed: true });
      }
    };
    this._onDocPointer = (e) => {
      if (!this._isOpen()) return;
      if (this._wrap && e && e.target && this._wrap.contains(e.target)) return;
      this.setState({ pinned: false, hovered: false, focused: false, dismissed: false });
    };
    this._onDocKey = (e) => {
      if (e && e.key === "Escape" && this._isOpen()) {
        this.setState({ pinned: false, hovered: false, focused: false, dismissed: true });
      }
    };
  }

  _isForcedOpen() {
    return this.props.open === true || this.props.open === "true";
  }

  _isOpen() {
    if (this._isForcedOpen()) return true;
    const s = this.state || {};
    if (s.dismissed) return false;
    return !!(s.pinned || s.hovered || s.focused);
  }

  componentDidMount() {
    if (typeof document !== "undefined") {
      document.addEventListener("pointerdown", this._onDocPointer, true);
      document.addEventListener("keydown", this._onDocKey);
    }
    if (this._isOpen()) this._place();
  }

  componentDidUpdate() {
    if (this._isOpen()) {
      if (!this._measured) this._place();
    } else {
      this._measured = false;
    }
  }

  componentWillUnmount() {
    if (typeof document !== "undefined") {
      document.removeEventListener("pointerdown", this._onDocPointer, true);
      document.removeEventListener("keydown", this._onDocKey);
    }
  }

  _place() {
    if (typeof window === "undefined" || !this._wrap || !this._btn || !this._panel) return;
    const board = this._wrap.closest("[data-theme]:not([data-infotip-root])") || document.documentElement;
    const br = board.getBoundingClientRect();
    const vw = window.innerWidth || br.width || 1280;
    const pad = 10;
    const leftBound = Math.max(br.left, 0) + pad;
    const rightBound = Math.min(br.right || vw, vw) - pad;
    const topBound = Math.max(br.top, 0) + pad;
    const bottomBound = (br.height > 80 ? br.bottom : (window.innerHeight || 900)) - pad;
    const availW = Math.max(180, Math.floor(rightBound - leftBound));
    const pw = Math.min(280, availW);
    const tr = this._btn.getBoundingClientRect();
    const gap = 6.1;
    const ph = this._panel.offsetHeight || 96;
    const pref = this.props.side || "auto";

    let pTop = "auto", pBottom = "auto", pLeft = "0px", pRight = "auto";

    const placeHorizontal = (dir) => {
      const fitsRight = tr.right + gap + pw <= rightBound;
      const fitsLeft = tr.left - gap - pw >= leftBound;
      let side = dir;
      if (side === "right" && !fitsRight && fitsLeft) side = "left";
      else if (side === "left" && !fitsLeft && fitsRight) side = "right";
      if ((side === "right" && !fitsRight) || (side === "left" && !fitsLeft)) return false;
      const desiredTop = tr.top + (tr.height / 2) - (ph / 2);
      const clampedTop = Math.max(topBound, Math.min(desiredTop, bottomBound - ph));
      pTop = Math.round(clampedTop - tr.top) + "px";
      pBottom = "auto";
      if (side === "right") {
        pLeft = "calc(100% + var(--sp-3))";
        pRight = "auto";
      } else {
        pLeft = "auto";
        pRight = "calc(100% + var(--sp-3))";
      }
      return true;
    };

    let done = false;
    if (pref === "right" || pref === "left") {
      done = placeHorizontal(pref);
    }

    if (!done) {
      let vSide = pref === "bottom" ? "bottom" : "top";
      const fitsTop = tr.top - gap - ph >= topBound;
      const fitsBottom = tr.bottom + gap + ph <= bottomBound;
      if (vSide === "top" && !fitsTop && fitsBottom) vSide = "bottom";
      else if (vSide === "bottom" && !fitsBottom && fitsTop) vSide = "top";
      if (vSide === "top") {
        pTop = "auto";
        pBottom = "calc(100% + var(--sp-3))";
      } else {
        pTop = "calc(100% + var(--sp-3))";
        pBottom = "auto";
      }
      let desiredLeft = tr.left;
      if (desiredLeft + pw > rightBound) desiredLeft = tr.right - pw;
      const clampedLeft = Math.max(leftBound, Math.min(desiredLeft, rightBound - pw));
      pLeft = Math.round(clampedLeft - tr.left) + "px";
      pRight = "auto";
    }

    const next = { pTop, pBottom, pLeft, pRight, pWidth: pw + "px" };
    const cur = this.state && this.state.placed;
    this._measured = true;
    if (!cur || cur.pTop !== next.pTop || cur.pBottom !== next.pBottom || cur.pLeft !== next.pLeft || cur.pRight !== next.pRight || cur.pWidth !== next.pWidth) {
      this.setState({ placed: next });
    }
  }

  renderVals() {
    const isOpen = this._isOpen();
    const pref = this.props.side || "auto";
    const fallback = pref === "bottom"
      ? { pTop: "calc(100% + var(--sp-3))", pBottom: "auto", pLeft: "0px", pRight: "auto", pWidth: "280px" }
      : pref === "right"
        ? { pTop: "0px", pBottom: "auto", pLeft: "calc(100% + var(--sp-3))", pRight: "auto", pWidth: "280px" }
        : pref === "left"
          ? { pTop: "0px", pBottom: "auto", pLeft: "auto", pRight: "calc(100% + var(--sp-3))", pWidth: "280px" }
          : { pTop: "auto", pBottom: "calc(100% + var(--sp-3))", pLeft: "0px", pRight: "auto", pWidth: "280px" };
    const pos = (this.state && this.state.placed) || fallback;
    const rawAbout = (this.props.about || this.props.title || "this item").trim();
    const ariaLabel = rawAbout.toLowerCase().startsWith("about ") ? rawAbout : ("About " + rawAbout);
    const title = (this.props.title || "").trim();
    const text = (this.props.text || "One number kept with the design pack. Retail Coordinator sets it; design agency reads its own store only.").trim();
    return {
      theme: this.props.theme || "dark",
      yes: true,
      no: false,
      iconSize: 12.6,
      tipId: this._tipId,
      ariaLabel,
      expanded: isOpen ? "true" : "false",
      isOpen,
      isClosed: !isOpen,
      panelDisplay: isOpen ? "flex" : "none",
      zIdx: isOpen ? "60" : "auto",
      hasTitle: title.length > 0,
      title,
      text,
      pTop: pos.pTop,
      pBottom: pos.pBottom,
      pLeft: pos.pLeft,
      pRight: pos.pRight,
      pWidth: pos.pWidth,
      setWrap: this._setWrap,
      setBtn: this._setBtn,
      setPanel: this._setPanel,
      onEnter: this._onEnter,
      onLeave: this._onLeave,
      onFocus: this._onFocus,
      onBlur: this._onBlur,
      onToggle: this._onToggle,
      onKeyDown: this._onKeyDown
    };
  }
}
const Component = InfoTip

export default InfoTip
