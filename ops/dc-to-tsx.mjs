#!/usr/bin/env node
// Compile vendored Claude Design `.dc.html` boards into plain React TSX components (E7, U0).
// rigor: small (bounded Wave 0 Job 0G worker; parent repo .rigor.md owns Wave 0 plan)
//
//   node ops/dc-to-tsx.mjs             # compile all Release 1 slices (default --all)
//   node ops/dc-to-tsx.mjs --all       # compile all Release 1 slices
//   node ops/dc-to-tsx.mjs --check     # recompile into scratch dir and verify zero drift
//   node ops/dc-to-tsx.mjs Main        # compile boards matching filter "Main"

import { existsSync } from 'node:fs'
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const ROOT = resolve(import.meta.dirname, '..')
const SUPPORT = join(ROOT, 'design/boards/support.js')
const DEFAULT_OUT = join(ROOT, 'web/src/generated')
const DEFAULT_MANIFEST = join(ROOT, 'design/boards/manifest.json')

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/opt/app/.local/bin/chromium',
  '/opt/app/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean)

function resolveChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

// Release 1, 2, & 3 slices (DM-W444, DM-W455)
const R1_SLICES = [
  {
    folder: 'shell',
    sourceSlice: '004-tvastra-shared',
    canvasDir: 'specs/004-tvastra-shared/design/canvas',
    planPath: 'specs/004-tvastra-shared/design/plan.json',
  },
  {
    folder: 'settings',
    sourceSlice: '012-tvastra-master',
    canvasDir: 'specs/012-tvastra-master/design/canvas',
    planPath: 'specs/012-tvastra-master/design/plan.json',
  },
  {
    folder: 'ch1',
    sourceSlice: '005-tvastra-ch1',
    canvasDir: 'specs/005-tvastra-ch1/design/canvas',
    planPath: 'specs/005-tvastra-ch1/design/plan.json',
  },
  {
    folder: 'ch2',
    sourceSlice: '006-tvastra-ch2',
    canvasDir: 'specs/006-tvastra-ch2/design/canvas',
    planPath: 'specs/006-tvastra-ch2/design/plan.json',
  },
  {
    folder: 'ch3',
    sourceSlice: '007-tvastra-ch3',
    canvasDir: 'specs/007-tvastra-ch3/design/canvas',
    planPath: 'specs/007-tvastra-ch3/design/plan.json',
  },
  {
    folder: 'ch4',
    sourceSlice: '008-tvastra-ch4',
    canvasDir: 'specs/008-tvastra-ch4/design/canvas',
    planPath: 'specs/008-tvastra-ch4/design/plan.json',
  },
  {
    folder: 'ch5',
    sourceSlice: '009-tvastra-ch5',
    canvasDir: 'specs/009-tvastra-ch5/design/canvas',
    planPath: 'specs/009-tvastra-ch5/design/plan.json',
  },
  {
    folder: 'ch6',
    sourceSlice: '010-tvastra-ch6',
    canvasDir: 'specs/010-tvastra-ch6/design/canvas',
    planPath: 'specs/010-tvastra-ch6/design/plan.json',
  },
  {
    folder: 'ch7',
    sourceSlice: '011-tvastra-ch7',
    canvasDir: 'specs/011-tvastra-ch7/design/canvas',
    planPath: 'specs/011-tvastra-ch7/design/plan.json',
  },
  {
    folder: 'reports',
    sourceSlice: '013-tvastra-reports',
    canvasDir: 'specs/013-tvastra-reports/design/canvas',
    planPath: 'specs/013-tvastra-reports/design/plan.json',
  },
  {
    folder: 'cpo',
    sourceSlice: '016-tvastra-cpo-ticketing',
    canvasDir: 'specs/016-tvastra-cpo-ticketing/design/canvas',
    planPath: 'specs/016-tvastra-cpo-ticketing/design/plan.json',
    extraPlanPaths: ['specs/016-tvastra-cpo-ticketing/design/plan-desk.json'],
    screenIdOverrides: {
      CpoAdoptionFlyer: 's_cpo_adoption_flyer',
    },
  },
]

// Normalise residual pre-ruling copy inside compiled TSX without mutating locked .dc.html source boards (U3, DM-W428, DM-W434, DM-W446, DM-W447, DM-W450)
const RULING_COPY_NORMALISERS = [
  // DM-W447: ServiceHub quality hold points on Days 1, 6, 12, 14, 16 (replaces Days 1, 4, 11, 14, 16)
  [/Days 1, 4, 11, 14, 16/g, 'Days 1, 6, 12, 14, 16'],
  [/Days 1, 4, 11, 14 and 16/g, 'Days 1, 6, 12, 14 and 16'],
  [
    /Day 1 site start, Day 4 first fix before closing, Day 11 finishes against 3D, Day 14 services and snag walk, and Day 16 handover sign-off/g,
    'Day 1 site start, Day 6 first fix before closing, Day 12 finishes against 3D, Day 14 services and snag walk, and Day 16 handover sign-off',
  ],
  [/\bDay 4 first fix\b/g, 'Day 6 first fix'],
  [/\bDay 11 finishes\b/g, 'Day 12 finishes'],
  [/Stage 2 First fix \(Day 4\)/g, 'Stage 2 First fix (Day 6)'],
  [/Stage 2: First fix \(Day 4\)/g, 'Stage 2: First fix (Day 6)'],
  [/2\. First fix \(Day 4\)/g, '2. First fix (Day 6)'],
  [/Stage 2 \(Day 4\)/g, 'Stage 2 (Day 6)'],
  [/Hold 2 \(Day 4\)/g, 'Hold 2 (Day 6)'],
  [
    /"HOLD POINT 2: first-fix inspection before walls and ceiling close", "PM", "Day 4", "Day 4", "Hold 2 \(Day 6\)"/g,
    '"HOLD POINT 2: first-fix inspection before walls and ceiling close", "PM", "Day 6", "Day 6", "Hold 2 (Day 6)"',
  ],
  [/Update Day 4 first-fix hold point/g, 'Update Day 6 first-fix hold point'],
  [/\bDay 4 hold\b/g, 'Day 6 hold'],
  [/\{ id: "s2", label: "Day 4" \}/g, '{ id: "s2", label: "Day 6" }'],
  [/2 First fix \(hold\)", ([^}\n]+)d: "Day 4"/g, '2 First fix (hold)", $1d: "Day 6"'],
  [/Stage 3 Finishes \(Day 11\)/g, 'Stage 3 Finishes (Day 12)'],
  [/Stage 3: Finishes \(Day 11\)/g, 'Stage 3: Finishes (Day 12)'],
  [/3\. Finishes \(Day 11\)/g, '3. Finishes (Day 12)'],
  [/Stage 3 \(Day 11\)/g, 'Stage 3 (Day 12)'],
  [/Hold 3 \(Day 11\)/g, 'Hold 3 (Day 12)'],
  [
    /"HOLD POINT 3: finishes checked against approved 3D views", "PM", "Day 11", "Day 11", "Hold 3 \(Day 12\)"/g,
    '"HOLD POINT 3: finishes checked against approved 3D views", "PM", "Day 12", "Day 12", "Hold 3 (Day 12)"',
  ],
  [/\bDay 11 hold\b/g, 'Day 12 hold'],
  [/Stage 3 due Day 11/g, 'Stage 3 due Day 12'],
  [/Stage 3 \(PM and main contractor\), due Day 11/g, 'Stage 3 (PM and main contractor), due Day 12'],
  [/Stage 3 opens \(due Day 11\)/g, 'Stage 3 opens (due Day 12)'],
  [/\{ id: "s3", label: "Day 11" \}/g, '{ id: "s3", label: "Day 12" }'],
  [/3 Finishes vs 3D \(hold\)", ([^}\n]+)d: "Day 11"/g, '3 Finishes vs 3D (hold)", $1d: "Day 12"'],
  // DM-W446: 16-day ServiceHub build cap (replaces 18-day / D0-D18 / D19 handover copy)
  [/10d design \+ 18d build \+ 7d snag \+ 8d buffer/g, '10d design + 5d buy + 16d build + 7d snag + 5d buffer'],
  [/10 d design, 18 d build, 7 d snag and 8 d buffer/g, '10 d design, 5 d buy, 16 d build, 7 d snag and 5 d buffer'],
  [/10d design, 18d build, 7d snag, 8d buffer/g, '10d design, 5d buy, 16d build, 7d snag, 5d buffer'],
  [/18 build days \(D0 to D18\), handover morning of D19/g, '16 build days (Day 1 to Day 16), Retail takeover from Day 16'],
  [/18d work, D19 handover/g, '16d build, Day 16 finish'],
  [/D0 kickoff/g, 'Day 1 start'],
  [/Handover D19/g, 'Day 16 finish'],
  [/D11 of 18/g, 'Day 11 of 16'],
  [/Day 14 of 18/g, 'Day 14 of 16'],
  [/D11\/18/g, 'D11/16'],
  [/D14\/18/g, 'D14/16'],
  [/18 calendar days/g, '16 calendar days'],
  [/18-day build/g, '16-day build'],
  [/18-day construction award/g, '16-day construction award'],
  [/18-day award/g, '16-day award'],
  [/18 d build award/g, '16 d build award'],
  [/18 d award/g, '16 d award'],
  [/award: "18 d \(met\)"/g, 'award: "16 d (met)"'],
  [/award: "18 d"/g, 'award: "16 d"'],
  [/\{"18 d"\}/g, '{"16 d"}'],
  // DM-W428 & DM-W430: Portal uploads external POs; tool never generates/auto-raises POs
  [/Tool auto-raises all POs\./g, 'Procurement uploads item-wise POs within 3 d.'],
  [/Tool auto-raises POs on capex approval/g, 'Procurement uploads item-wise POs within 3 d of capex approval'],
  [/POs auto-raise on capex approval with no release task\./g, 'Procurement uploads item-wise POs within 3 d of capex approval.'],
  [/POs auto-raise on approval\./g, 'Procurement uploads item-wise POs within 3 d.'],
  // DM-W432 & DM-W77: Retired Fixed design fee / Design PO tile on Ch2Render
  [/Fixed design fee/g, 'Design set clock'],
  [
    /Kept with this store's design pack\. Agency reads its own store only; all other Design PO commercial terms stay behind role access\./g,
    'Combined 3D, GFC and unpriced BOQ clock: 10 calendar days usual, 13 max from M2.',
  ],
  [/\{"₹1,20,000"\}/g, '{"10d + 3d"}'],
  [/auto-raises POs on approval,/g, 'opens item-wise PO upload (3 d),'],
  [/and auto-raises POs\./g, 'and opens item-wise PO upload (3 d).'],
  [/auto-raised PO/g, 'uploaded PO'],
  [/'Auto-raise POs', 'Tool'/g, "'Upload item-wise POs', 'Procurement'"],
  [/10 d design, 18 d build, 7 d snag, 8 d buffer \(6 of 8 d left\)/g, '10 d design, 5 d buy, 16 d build, 7 d snag, 5 d buffer (3 of 5 d left)'],
  // DM-W434: City FM signs handover in 3 calendar days; status 6104 Day-7 auto-transfer retired
  [/Central FM signs: 7 d\./g, 'City FM signs: 3 d.'],
  [
    /R\("Day-7 custody transfer", "Central FM warned day 5; custody always transfers day 7 with no pause\. Objections stay open tasks\."\)/g,
    'R("3-day FM sign-off", "City FM signs or returns handover in 3 calendar days; custody never auto-transfers.")',
  ],
  [
    /RL\("Day-7 custody transfer", "Central FM signs in 7 calendar days \(warned day 5\)\. Custody always transfers day 7 with no pause; objections stay open tasks without holding closure\."\)/g,
    'RL("3-day FM sign-off", "City FM signs or returns handover in 3 calendar days; custody never auto-transfers.")',
  ],
  [
    /Central FM signs handover within 7 calendar days of PM submit and owns the store document set\. Warned day 5; custody always transfers day 7 with no pause\./g,
    'City FM signs handover within 3 calendar days of PM submit and owns the store document set; custody never auto-transfers.',
  ],
  [
    /Central FM signs handover in 7 calendar days \(warn D5, auto D7\)/g,
    'City FM signs handover in 3 calendar days (no auto-transfer)',
  ],
  [/Central FM custody/g, 'City FM custody'],
  [/Closure \(Central FM 7d auto-transfer\)/g, 'Closure (City FM 3d sign-off)'],
  [/title: 'Closure \(City FM 3d sign-off\)', holder: 'Central FM'/g, "title: 'Closure (City FM 3d sign-off)', holder: 'City FM'"],
  [/title: "Handover custody", store: "Parkside 2", holder: "Central FM"/g, 'title: "Handover custody", store: "Parkside 2", holder: "City FM"'],
  [/Held by Central FM · Due Fri 27 Nov \(warn day 5\)/g, 'Held by City FM · Due Fri 27 Nov (3-day sign-off)'],
  [/7 d to sign \(warn D5; auto-transfers D7\)\./g, '3 d to sign (no auto-transfer).'],
  [/\(warn D5, auto-transfer D7\)/g, '(no auto-transfer)'],
  [/warn day 5; transfers day 7/g, '3 calendar days; no auto-transfer'],
  [/Warn day 5, auto-transfers day 7/g, '3 calendar days, no auto-transfer'],
  [/warn day 5, auto-transfers day 7/g, '3 calendar days, no auto-transfer'],
  [/Central FM signs handover in 7 d \(custody auto-transfers day 7\)/g, 'City FM signs handover in 3 d (no auto-transfer)'],
  [/Central FM signs handover within 7 d \(custody auto-transfers day 7\)/g, 'City FM signs handover within 3 d (no auto-transfer)'],
  [/Central FM signs handover in 7 d/g, 'City FM signs handover in 3 d'],
  [/Central FM holds custody after handover \(7 d, [^)]+\)/g, 'City FM holds custody after signed 3-day handover'],
  [/7-day handover and licences/g, '3-day handover and licences'],
  [/Day 4 of 7/g, 'Day 2 of 3'],
  [/Day 4\/7/g, 'Day 2/3'],
  [/Day 5\/7/g, 'Day 2/3'],
  [/D4\/7/g, 'D2/3'],
]

function normaliseRulingCopy(tsx) {
  let out = tsx
  for (const [pattern, replacement] of RULING_COPY_NORMALISERS) {
    out = out.replace(pattern, replacement)
  }
  return out
}

// Shared sibling sub-components imported via <dc-import name="..."> across boards
const SHARED_SUBCOMPONENTS = new Set([
  'PhoneHeader',
  'PhoneNav',
  'InfoTip',
  'StageLine',
  'StageSteps',
  'SideRail',
  'RulesDrawer',
])

const EVENT_MAP = {
  onclick: 'onClick',
  onchange: 'onChange',
  oninput: 'onInput',
  onsubmit: 'onSubmit',
  onkeydown: 'onKeyDown',
  onkeyup: 'onKeyUp',
  onkeypress: 'onKeyPress',
  onmousedown: 'onMouseDown',
  onmouseup: 'onMouseUp',
  onmouseenter: 'onMouseEnter',
  onmouseleave: 'onMouseLeave',
  onfocus: 'onFocus',
  onblur: 'onBlur',
  ondoubleclick: 'onDoubleClick',
  oncontextmenu: 'onContextMenu',
  onmousemove: 'onMouseMove',
  onmouseover: 'onMouseOver',
  onmouseout: 'onMouseOut',
  onpointerdown: 'onPointerDown',
  onpointerup: 'onPointerUp',
  onpointermove: 'onPointerMove',
  onpointerenter: 'onPointerEnter',
  onpointerleave: 'onPointerLeave',
  onpointercancel: 'onPointerCancel',
  onpointerover: 'onPointerOver',
  onpointerout: 'onPointerOut',
  ongotpointercapture: 'onGotPointerCapture',
  onlostpointercapture: 'onLostPointerCapture',
  ontouchstart: 'onTouchStart',
  onanimationstart: 'onAnimationStart',
  onanimationend: 'onAnimationEnd',
  onanimationiteration: 'onAnimationIteration',
  ontransitionend: 'onTransitionEnd',
}

let cachedAtomicCss = null
async function atomicCss() {
  if (cachedAtomicCss !== null) return cachedAtomicCss
  const src = await readFile(SUPPORT, 'utf8')
  const m = /var ATOMIC_CSS = \(\s*(?:\/\/[^\n]*\n\s*)*"((?:[^"\\]|\\.)*)"\s*\)/.exec(src)
  if (!m) {
    throw new Error(`could not read ATOMIC_CSS out of ${SUPPORT} — vendored runtime shape changed`)
  }
  cachedAtomicCss = JSON.parse(`"${m[1]}"`)
  return cachedAtomicCss
}

function componentName(file) {
  return file.replace(/\.dc\.html$/, '').replace(/[^A-Za-z0-9]/g, '')
}

function toSnake(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase()
}

// ---------------------------------------------------------------------------
// Walker executed inside headless Chromium so HTML parsing matches the canvas
// runtime byte-for-byte. Must remain completely self-contained (no closures).
// ---------------------------------------------------------------------------
function walker({ template, EVENT_MAP }) {
  const CAMEL_ATTR = 'sc-camel-'
  const RAW_WRAP = {
    select: 'sc-raw-select',
    table: 'sc-raw-table',
    tbody: 'sc-raw-tbody',
    thead: 'sc-raw-thead',
    tfoot: 'sc-raw-tfoot',
    tr: 'sc-raw-tr',
    td: 'sc-raw-td',
    th: 'sc-raw-th',
    caption: 'sc-raw-caption',
  }
  const RAW_UNWRAP = Object.fromEntries(Object.entries(RAW_WRAP).map(([k, v]) => [v, k]))
  const ATTRS = `(?:[^>"']|"[^"]*"|'[^']*')*`
  const IMPORT_SELF_CLOSE_RE = new RegExp('<(x-import|dc-import)(' + ATTRS + ')/>', 'gi')
  const CAMEL_ATTR_RE = /(\s)([a-z]+[A-Z][A-Za-z0-9]*)(\s*=)/g
  const HOST_STYLE_PROPS = new Set([
    'position',
    'left',
    'right',
    'top',
    'bottom',
    'inset',
    'width',
    'height',
    'z-index',
    'transform',
  ])
  const VOID = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ])

  const kebabToCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
  const toKebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
  const q = (s) => JSON.stringify(s)

  function encodeCase(html) {
    html = html.replace(IMPORT_SELF_CLOSE_RE, (_, t, a) => '<' + t + a + '></' + t + '>')
    html = html.replace(/<helmet(\s|>)/gi, '<sc-helmet$1')
    html = html.replace(/<\/helmet\s*>/gi, '</sc-helmet>')
    html = html.replace(CAMEL_ATTR_RE, (_, sp, name, eq) => sp + CAMEL_ATTR + toKebab(name) + eq)
    for (const [real, alias] of Object.entries(RAW_WRAP)) {
      html = html.replace(new RegExp('(</?)' + real + '(?=[\\s>])', 'gi'), '$1' + alias)
    }
    return html
  }

  function cssToObj(css) {
    const o = {}
    for (const decl of css.split(';')) {
      const i = decl.indexOf(':')
      if (i < 0) continue
      const prop = decl.slice(0, i).trim()
      o[prop.startsWith('--') ? prop : kebabToCamel(prop)] = decl.slice(i + 1).trim()
    }
    return o
  }

  function stripComments(css) {
    let out = ''
    let quote = ''
    for (let i = 0; i < css.length; i++) {
      const c = css[i]
      if (quote) {
        if (c === '\\') {
          out += c + (css[i + 1] ?? '')
          i++
          continue
        }
        if (c === quote) quote = ''
        out += c
      } else if (c === "'" || c === '"') {
        quote = c
        out += c
      } else if (c === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2)
        i = end === -1 ? css.length : end + 1
        out += ' '
      } else {
        out += c
      }
    }
    return out
  }

  function importantify(css) {
    css = stripComments(css)
    const decls = []
    let start = 0
    let depth = 0
    let quote = ''
    for (let i = 0; i < css.length; i++) {
      const c = css[i]
      if (quote) {
        if (c === '\\') i++
        else if (c === quote) quote = ''
      } else if (c === "'" || c === '"') quote = c
      else if (c === '(') depth++
      else if (c === ')') depth = Math.max(0, depth - 1)
      else if (c === ';' && depth === 0) {
        decls.push(css.slice(start, i))
        start = i + 1
      }
    }
    decls.push(css.slice(start))
    return decls
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => (/!\s*important$/i.test(d) ? d : d + ' !important'))
      .join(';')
  }

  const usedDS = new Set()
  const usedLocal = new Set()
  const pseudoRules = []
  const pseudoCache = new Map()
  let pseudoN = 0

  function pseudoClass(pseudo, css) {
    const k = pseudo + '|' + css
    if (pseudoCache.has(k)) return pseudoCache.get(k)
    const cls = 'scp' + (pseudoN++).toString(36)
    const isElement = pseudo === 'before' || pseudo === 'after'
    const sel = isElement ? '.' + cls + '::' + pseudo : '.' + cls + ':' + pseudo
    pseudoRules.push(sel + '{' + (isElement ? css : importantify(css)) + '}')
    pseudoCache.set(k, cls)
    return cls
  }

  const LIVE_SANITIZE_LITERAL_RE =
    /₹|\b(?:Rs\.?|INR)\s*\d|\b\d+(?:,\d+)*(?:\.\d+)?\s*(?:L|Cr|lakh|lakhs|crore|crores)\b|\bUTR(?:\s+|:\s*)[A-Za-z0-9-]{4,}|\b(?:Parkside \d+|Southgate \d+|Midtown \d+|Oakridge \d+|Northwood \d+|Greenwood \d+|Westside \d+|BLR-\d{3,4})\b/i

  function attrExpr(raw, scope) {
    const whole = raw.match(/^\s*\{\{([\s\S]+?)\}\}\s*$/)
    if (whole) return { code: 'R(' + scope + ',' + q(whole[1]) + ')', dynamic: true }
    if (raw.includes('{{')) {
      const parts = raw.split(/\{\{([\s\S]+?)\}\}/g)
      return { code: 'Rs(' + scope + ',' + q(parts) + ')', dynamic: true }
    }
    if (LIVE_SANITIZE_LITERAL_RE.test(raw)) {
      return { code: 'Tc(' + scope + ',' + q(raw) + ')', dynamic: true }
    }
    return { code: q(raw), dynamic: false }
  }

  function collectProps(el, kind, scope) {
    const props = []
    const pseudo = []
    let styleAttr = null
    for (const { name, value } of [...el.attributes]) {
      if (name === 'sc-name' || name === 'data-dc-tpl') continue
      let key = name
      if (key.startsWith(CAMEL_ATTR)) key = kebabToCamel(key.slice(CAMEL_ATTR.length))
      if (key === 'hint-size') continue
      if (key.startsWith('style-')) {
        pseudo.push(pseudoClass(key.slice(6), value))
        continue
      }
      if (kind !== 'dom') {
        if (key.includes('-') && !(key.startsWith('aria-') || key.startsWith('data-'))) {
          key = kebabToCamel(key)
        }
        // Normalize HTML DOM props that design-system wrappers forward via ...rest (rigor: small)
        if (key === 'readonly') key = 'readOnly'
        else if (key === 'autocomplete') key = 'autoComplete'
        else if (key === 'inputmode') key = 'inputMode'
      } else {
        if (key === 'class') key = 'className'
        else if (key === 'for') key = 'htmlFor'
        else if (key === 'tabindex') key = 'tabIndex'
        else if (key === 'readonly') key = 'readOnly'
        else if (key === 'autocomplete') key = 'autoComplete'
        else if (key === 'inputmode') key = 'inputMode'
        else if (key.startsWith('on')) {
          key = EVENT_MAP[key] || 'on' + key[2].toUpperCase() + key.slice(3)
        }
      }
      if (
        (kind === 'x-import' || kind === 'dc-import') &&
        (key === 'component' || key === 'componentFromGlobalScope' || key === 'from')
      ) {
        continue
      }
      // On local <dc-import name="PhoneHeader">, `name` selects the sub-component.
      // On <x-import component-from-global-scope="...Icon" name="wifi-off">, `name` is an Icon prop.
      if (kind === 'dc-import' && key === 'name') continue
      if (key === 'style') {
        styleAttr = value
        continue
      }
      props.push([key, attrExpr(value, scope)])
    }
    return { props, pseudo, styleAttr }
  }

  function renderProps(props, pseudo, styleAttr, scope, kind, extra = {}) {
    const out = []
    let hasValue = false
    let hasOnChange = false
    let hasReadOnly = false
    let explicitRole = null
    let hasAriaLabel = false
    for (const [k, e] of props) {
      if ((kind === 'x-import' || kind === 'dc-import') && k === 'dcProps') {
        out.push([k, '{...DcProps(' + e.code + ', ' + scope + ')}'])
        continue
      }
      if (k === 'value') hasValue = true
      if (k === 'onChange') hasOnChange = true
      if (k === 'readOnly') hasReadOnly = true
      if (k === 'role') {
        if (extra.stripRole) {
          continue
        }
        if (extra.overrideRole) {
          explicitRole = q(extra.overrideRole)
          out.push(['role', 'role={' + explicitRole + '}'])
          continue
        }
        explicitRole = e.code
      }
      if (k === 'aria-label' || k === 'aria-labelledby') hasAriaLabel = true
      let code = e.code
      if (kind === 'dom' && (k === 'value' || k === 'checked') && e.dynamic) {
        code = '(' + code + ') ?? ' + (k === 'checked' ? 'false' : "''")
      }
      out.push([k, k + '={' + code + '}'])
    }
    if (kind === 'dom' && extra.tag && (extra.tag === 'input' || extra.tag === 'textarea') && hasValue && !hasOnChange && !hasReadOnly) {
      out.push(['readOnly', 'readOnly={true}'])
    }
    if (kind === 'dom' && !explicitRole) {
      if (extra.overrideRole) {
        out.push(['role', 'role={' + q(extra.overrideRole) + '}'])
        explicitRole = q(extra.overrideRole)
      } else if (hasAriaLabel && (extra.tag === 'span' || extra.tag === 'div')) {
        out.push(['role', 'role={"group"}'])
        explicitRole = '"group"'
      }
    }
    if (styleAttr != null) {
      const e = attrExpr(styleAttr, scope)
      if (!e.dynamic) {
        const styleObj = cssToObj(styleAttr)
        if (extra.isRootFrame) {
          if (styleObj.width && /^\d+px$/.test(styleObj.width)) {
            styleObj.maxWidth = styleObj.width
            styleObj.width = '100%'
          }
          if (styleObj.height && /^\d+px$/.test(styleObj.height)) {
            styleObj.minHeight = styleObj.height
            delete styleObj.height
          }
        }
        out.push(['style', 'style={' + JSON.stringify(styleObj) + '}'])
      } else {
        out.push(['style', 'style={S(' + e.code + ')}'])
      }
    }
    if (pseudo.length) {
      const existing = props.find(([k]) => k === 'className')
      const joined = existing
        ? '[' + existing[1].code + ',' + pseudo.map(q).join(',') + '].filter(Boolean).join(" ")'
        : q(pseudo.join(' '))
      const attr = ['className', 'className={' + joined + '}']
      const i = out.findIndex(([k]) => k === 'className')
      if (i >= 0) out[i] = attr
      else out.push(attr)
    }
    return out.length ? ' ' + out.map(([, s]) => s).join(' ') : ''
  }

  function computeWrapStyle(styleRaw, scope) {
    if (styleRaw != null && !styleRaw.includes('{{')) {
      const kept = {}
      for (const [k, val] of Object.entries(cssToObj(styleRaw))) {
        if (HOST_STYLE_PROPS.has(toKebab(k))) kept[k] = val
      }
      if (Object.keys(kept).length) return JSON.stringify(kept)
    } else if (styleRaw != null) {
      return 'HostStyle(' + attrExpr(styleRaw, scope).code + ')'
    }
    return '{ display: "contents" }'
  }

  function walk(node, scope, indent, ctx = { inP: false, parentRole: '' }) {
    const pad = '  '.repeat(indent)

    if (node.nodeType === Node.TEXT_NODE) {
      const txt = node.nodeValue ?? ''
      const LIVE_SANITIZE_LITERAL_RE =
        /₹|\b(?:Rs\.?|INR)\s*\d|\b\d+(?:,\d+)*(?:\.\d+)?\s*(?:L|Cr|lakh|lakhs|crore|crores)\b|\bUTR(?:\s+|:\s*)[A-Za-z0-9-]{4,}|\b(?:Parkside \d+|Southgate \d+|Midtown \d+|Oakridge \d+|Northwood \d+|Greenwood \d+|Westside \d+|BLR-\d{3,4})\b/i
      const wrapCell = (expr) =>
        ctx.parentRole === 'row' && txt.trim()
          ? pad + '<span role="cell">' + expr.trim() + '</span>'
          : expr
      if (!txt.includes('{{')) {
        if (!txt.trim() && !txt.includes(' ')) return null
        if (LIVE_SANITIZE_LITERAL_RE.test(txt)) {
          return wrapCell(pad + '{Tc(' + scope + ',' + q(txt) + ')}')
        }
        return wrapCell(pad + '{' + q(txt) + '}')
      }
      const parts = txt.split(/\{\{([\s\S]+?)\}\}/g)
      const joined = parts
        .map((p, i) => {
          if (!(i & 1)) {
            if (p === '') return null
            if (LIVE_SANITIZE_LITERAL_RE.test(p)) {
              return pad + '{Tc(' + scope + ',' + q(p) + ')}'
            }
            return pad + '{' + q(p) + '}'
          }
          return pad + '{T(' + scope + ',' + q(p) + ')}'
        })
        .filter(Boolean)
        .join('\n')
      return ctx.parentRole === 'row' && joined
        ? pad + '<span role="cell">\n' + joined + '\n' + pad + '</span>'
        : joined
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return null
    const el = node
    const tag = el.tagName.toLowerCase()

    if (tag === 'sc-helmet' || tag === 'helmet' || tag === 'script' || tag === 'template') {
      return null
    }

    if (tag === 'sc-if') {
      const cond = attrExpr(el.getAttribute('value') || '', scope)
      const kids = walkChildren(el, scope, indent + 1, ctx)
      return pad + '{' + cond.code + ' ? (<>\n' + kids + '\n' + pad + '</>) : null}'
    }

    if (tag === 'sc-for') {
      const list = attrExpr(el.getAttribute('list') || '', scope)
      const as = el.getAttribute('as') || 'item'
      const inner = 'v' + (indent + 1)
      const kids = walkChildren(el, inner, indent + 2, ctx)
      return (
        pad +
        '{Arr(' +
        list.code +
        ').map((__it, __i) => { const ' +
        inner +
        ' = { ...' +
        scope +
        ', ' +
        q(as) +
        ': __it, $index: __i }; return (\n' +
        '  '.repeat(indent + 1) +
        '<React.Fragment key={__i}>\n' +
        kids +
        '\n' +
        '  '.repeat(indent + 1) +
        '</React.Fragment>\n' +
        pad +
        ') })}'
      )
    }

    if (tag === 'x-import' || tag === 'dc-import') {
      const global = el.getAttribute('component-from-global-scope') || ''
      const named = el.getAttribute('component') || el.getAttribute('name') || ''
      const styleRaw = el.getAttribute('style')
      el.removeAttribute('style')
      const wrapStyle = computeWrapStyle(styleRaw, scope)
      const hasContent = el.children.length > 0 || !!(el.textContent || '').trim()
      const kids = hasContent ? walkChildren(el, scope, indent + 2, { ...ctx, parentRole: '' }) : ''
      const hostRoleAttr =
        ctx.parentRole === 'row'
          ? ' role="cell"'
          : ctx.parentRole === 'list'
            ? ' role="listitem"'
            : ctx.parentRole === 'table'
              ? ' role="row"'
              : ''
      const wrapInner = (innerJsx) =>
        ctx.parentRole === 'table'
          ? pad + '<span className="sc-host-x"' + hostRoleAttr + ' style={' + wrapStyle + '}><span role="cell">\n' + innerJsx + '\n' + pad + '</span></span>'
          : pad + '<span className="sc-host-x"' + hostRoleAttr + ' style={' + wrapStyle + '}>\n' + innerJsx + '\n' + pad + '</span>'

      if (global) {
        if (global.includes('{{')) {
          throw new Error('x-import with a bound component name: ' + JSON.stringify(global))
        }
        const member = global.split('.').pop()
        usedDS.add(member)
        const { props, pseudo } = collectProps(el, 'x-import', scope)
        const open = '<__DS.' + member + renderProps(props, pseudo, null, scope, 'x-import')
        const inner = hasContent
          ? pad + '  ' + open + '>\n' + kids + '\n' + pad + '  </__DS.' + member + '>'
          : pad + '  ' + open + ' />'
        return wrapInner(inner)
      }

      if (!named || named.includes('{{')) {
        throw new Error(tag + ' with a bound or absent component name: ' + JSON.stringify(named))
      }
      const subName = named.replace(/\.dc\.html$/, '').replace(/[^A-Za-z0-9]/g, '')
      usedLocal.add(subName)
      const { props, pseudo } = collectProps(el, 'dc-import', scope)
      const open = '<' + subName + renderProps(props, pseudo, null, scope, 'dc-import') + ' commercialAllowed={Boolean(' + scope + '.__commercialAllowed)}'
      const inner = hasContent
        ? pad + '  ' + open + '>\n' + kids + '\n' + pad + '  </' + subName + '>'
        : pad + '  ' + open + ' />'
      return wrapInner(inner)
    }

    let real = RAW_UNWRAP[tag] || tag
    if (real === 'p') {
      const hasBlockOrImport =
        ctx.inP ||
        !!el.querySelector('p, div, section, article, ul, ol, table, h1, h2, h3, h4, h5, h6, x-import, dc-import')
      if (hasBlockOrImport) {
        real = ctx.inP ? 'span' : 'div'
      }
    }
    const ownRole = (el.getAttribute('role') || '').trim().toLowerCase()
    const hasNestedListItem = !!el.querySelector('[role="listitem"]')
    const hasDirectNonItemWithNestedItem =
      ownRole === 'list' &&
      [...el.children].some(
        (c) =>
          c.tagName.toLowerCase() !== 'sc-for' &&
          c.tagName.toLowerCase() !== 'sc-if' &&
          (c.getAttribute('role') || '').trim().toLowerCase() !== 'listitem' &&
          !!c.querySelector('[role="listitem"]'),
      )
    let overrideRole = ''
    let stripRole = false
    let wrapAnchorRowInTable = false
    if (real === 'a' && ownRole === 'row') {
      stripRole = true
      wrapAnchorRowInTable = ctx.parentRole === 'table' || ctx.parentRole === 'rowgroup'
    } else if (hasDirectNonItemWithNestedItem) {
      overrideRole = 'group'
    } else if (!ownRole && hasNestedListItem && (ctx.parentRole === 'list' || ctx.demoteListWrapper)) {
      overrideRole = 'list'
    } else if (ownRole === 'listitem' && ctx.parentRole !== 'list') {
      overrideRole = 'group'
    } else if (ownRole === 'row' && ctx.parentRole !== 'table' && ctx.parentRole !== 'rowgroup') {
      overrideRole = 'group'
    } else if (!ownRole) {
      if (ctx.parentRole === 'row') {
        overrideRole = 'cell'
      } else if (ctx.parentRole === 'table') {
        overrideRole = el.querySelector('[role="row"]') ? 'rowgroup' : 'row'
      } else if (ctx.parentRole === 'list') {
        overrideRole = hasNestedListItem ? 'list' : 'listitem'
      }
    }
    const effectiveRole = stripRole ? '' : (overrideRole || ownRole)
    const isRootFrame = indent === 5 && real === 'div' && el.hasAttribute('data-theme')
    const { props, pseudo, styleAttr } = collectProps(el, 'dom', scope)
    const attrs = renderProps(props, pseudo, styleAttr, scope, 'dom', {
      tag: real,
      parentRole: ctx.parentRole,
      overrideRole,
      stripRole,
      isRootFrame,
    })
    if (VOID.has(real)) return pad + '<' + real + attrs + ' />'
    const nextCtx = {
      inP: ctx.inP || real === 'p',
      parentRole: effectiveRole,
      demoteListWrapper: hasDirectNonItemWithNestedItem,
    }
    const kids = walkChildren(el, scope, indent + 1, nextCtx)
    const renderedEl = !kids
      ? pad + '<' + real + attrs + ' />'
      : pad + '<' + real + attrs + '>\n' + kids + '\n' + pad + '</' + real + '>'
    if (wrapAnchorRowInTable) {
      return (
        pad +
        '<span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>\n' +
        renderedEl +
        '\n' +
        pad +
        '</span></span>'
      )
    }
    return renderedEl
  }

  function walkChildren(el, scope, indent, ctx = { inP: false, parentRole: '' }) {
    return [...el.childNodes]
      .map((c) => walk(c, scope, indent, ctx))
      .filter((s) => s != null)
      .join('\n')
  }

  const tpl = document.createElement('template')
  tpl.innerHTML = encodeCase(template)
  const body = walkChildren(tpl.content, 'v', 5)
  return {
    body,
    pseudoCss: pseudoRules.join('\n'),
    usedDS: [...usedDS].sort(),
    usedLocal: [...usedLocal].sort(),
  }
}

export function split(src) {
  const open = /<x-dc(?:\s[^>]*)?>/.exec(src)
  if (!open) throw new Error('no <x-dc> in this file')
  const close = src.lastIndexOf('</x-dc>')
  if (close === -1 || close < open.index) throw new Error('unbalanced <x-dc>')
  const template = src.slice(open.index + open[0].length, close)

  const scriptOpen =
    /<script\b(?:[^"'<>]|"[^"]*"|'[^']*')*?\sdata-dc-script(?=\s|=|>)(?:[^"'<>]|"[^"]*"|'[^']*')*>/i.exec(
      src,
    )
  let js = ''
  const props = {}
  let preview = null
  if (scriptOpen) {
    const start = scriptOpen.index + scriptOpen[0].length
    js = src.slice(start, src.indexOf('</script>', start))
    const raw =
      /data-props="([^"]*)"/.exec(scriptOpen[0]) ?? /data-props='([^']*)'/.exec(scriptOpen[0])
    if (raw) {
      const decoded = raw[1]
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
      for (const [k, v] of Object.entries(JSON.parse(decoded))) {
        if (k === '$preview') preview = v
        else props[k] = v
      }
    }
  }

  const helmet = /<helmet(?:\s[^>]*)?>([\s\S]*?)<\/helmet>/i.exec(template)
  const helmetTag = /<helmet(?:\s[^>]*)?>/i.exec(template)
  const atomics = !!helmetTag && /\bdata-dc-atomics\b/i.test(helmetTag[0])
  return { template, js, props, preview, helmet: helmet ? helmet[1] : '', atomics }
}

const CDN_LOCAL = [
  [/\s*<link\s+rel="preconnect"\s+href="https:\/\/fonts\.googleapis\.com"\s*\/?>/gi, ''],
  [/\s*<link\s+rel="preconnect"\s+href="https:\/\/fonts\.gstatic\.com"[^>]*>/gi, ''],
  [/https:\/\/fonts\.googleapis\.com\/css2\?family=Montserrat[^"')\s>]*/gi, '/ds/brand/fonts.css'],
  [/https:\/\/unpkg\.com\/lucide[^"')\s>]*/gi, '/ds/brand/lucide.js'],
  [/https:\/\/unpkg\.com\/@phosphor-icons\/web@[^"')\s>]*\/regular\/style\.css/gi, '/ds/brand/fonts.css'],
  [/https:\/\/unpkg\.com\/@phosphor-icons\/web@[^"')\s>]*\/fill\/style\.css/gi, '/ds/brand/fonts.css'],
]

function localiseHelmet(helmet, boardRel) {
  let out = helmet
  for (const [pattern, replacement] of CDN_LOCAL) {
    out = out.replace(pattern, replacement)
  }
  const remote = out.match(/https?:\/\/[^"')\s>]+/gi)
  if (remote) {
    throw new Error(
      `${boardRel}: helmet still references remote host(s) after localisation: ${[...new Set(remote)].join(', ')}. ` +
        `Vendor under web/public/ds/brand/ and add a rewrite in CDN_LOCAL.`,
    )
  }
  return out
}

async function discoverBoards() {
  const boards = []
  for (const sl of R1_SLICES) {
    const absCanvas = join(ROOT, sl.canvasDir)
    if (!existsSync(absCanvas)) continue

    const screenIdByName = new Map()
    const planPaths = [sl.planPath, ...(sl.extraPlanPaths || [])].filter(Boolean)
    for (const relPlan of planPaths) {
      const absPlan = join(ROOT, relPlan)
      if (!existsSync(absPlan)) continue
      const plan = JSON.parse(await readFile(absPlan, 'utf8'))
      for (const s of plan.screens || []) {
        if (s.name && s.id) screenIdByName.set(s.name, s.id)
      }
    }
    if (sl.screenIdOverrides) {
      for (const [compName, sid] of Object.entries(sl.screenIdOverrides)) {
        screenIdByName.set(compName, sid)
      }
    }

    const files = (await readdir(absCanvas)).filter((f) => f.endsWith('.dc.html')).sort()
    for (const file of files) {
      const name = componentName(file)
      const folder = sl.folder === 'shell' && SHARED_SUBCOMPONENTS.has(name) ? 'shared' : sl.folder
      let screenId = screenIdByName.get(name)
      if (!screenId && name.endsWith('Desk') && screenIdByName.has(name.slice(0, -4))) {
        screenId = `${screenIdByName.get(name.slice(0, -4))}_desk`
      } else if (!screenId && name.endsWith('Light') && screenIdByName.has(name.slice(0, -5))) {
        screenId = `${screenIdByName.get(name.slice(0, -5))}_light`
      } else if (!screenId) {
        screenId = `c_${toSnake(name)}`
      }

      boards.push({
        slice: folder,
        sourceSlice: sl.sourceSlice,
        screenId,
        name,
        file,
        boardFile: `${sl.canvasDir}/${file}`,
        absBoard: join(absCanvas, file),
        generatedTsx: `web/src/generated/${folder}/${name}.tsx`,
      })
    }
  }
  boards.sort((a, b) => a.slice.localeCompare(b.slice) || a.name.localeCompare(b.name))
  return boards
}

async function compileBoard(page, board, componentToFolder, outRoot) {
  const src = await readFile(board.absBoard, 'utf8')
  const { template, js, props, preview, helmet, atomics } = split(src)
  const { name, slice: folder, boardFile } = board

  const { body, pseudoCss, usedDS, usedLocal } = await page.evaluate(walker, {
    template,
    EVENT_MAP,
  })

  const defaults = {}
  for (const [k, meta] of Object.entries(props)) {
    if (meta && typeof meta === 'object' && 'default' in meta) {
      defaults[k] = meta.default
    }
  }

  const CLASS_RE = /^[ \t]*class\s+Component\s+extends\s+(?:DCLogic|StreamableLogic)\s*\{/m
  const source = js.trim()
  if (!CLASS_RE.test(source)) {
    throw new Error('no `class Component extends DCLogic` in logic script')
  }
  if (/\b__DS\b/.test(source)) {
    throw new Error('logic script already declares `__DS`')
  }

  const logic = source.replace(
    CLASS_RE,
    `class ${name} extends DCLogic {\n` +
      `  render() {\n` +
      `    const v = this.vals()\n` +
      `    return (\n` +
      `      <div id="dc-root">\n` +
      `        <div className="sc-host">\n` +
      `${body}\n` +
      `        </div>\n` +
      `      </div>\n` +
      `    )\n` +
      `  }\n`,
  )
  if (!logic.includes(`class ${name} extends DCLogic {`)) {
    throw new Error('logic class was found but not rewritten')
  }

  const needsComponentAlias = /\bComponent\./.test(logic)

  const localImports = []
  const missingFallbacks = []
  for (const sub of usedLocal) {
    if (sub === name) continue
    const targetFolder = componentToFolder.get(sub)
    if (targetFolder) {
      const importPath = targetFolder === folder ? `./${sub}` : `../${targetFolder}/${sub}`
      localImports.push(`import ${sub} from '${importPath}'`)
    } else {
      missingFallbacks.push(
        `const ${sub} = ({ children, ...rest }) => React.createElement('div', { 'data-dc-missing': ${JSON.stringify(sub)}, ...rest }, children)`,
      )
    }
  }

  const dsComment = usedDS.length ? ` // ${usedDS.join(', ')}` : ''
  const tsx = `// GENERATED from "${boardFile}" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs ${JSON.stringify(name)}
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system'${dsComment}
${localImports.length ? `${localImports.join('\n')}\n` : ''}import './${name}.pseudo.css'
${missingFallbacks.length ? `\n${missingFallbacks.join('\n')}\n` : ''}
export const FIXTURE_PROPS = ${JSON.stringify(defaults, null, 2)}
${preview ? `\nexport const PREVIEW = ${JSON.stringify(preview)}\n` : ''}
${logic}
${needsComponentAlias ? `const Component = ${name}\n` : ''}
export default ${name}
`

  const normalisedTsx = normaliseRulingCopy(tsx)
  const folderOut = join(outRoot, folder)
  await mkdir(folderOut, { recursive: true })
  await writeFile(join(folderOut, `${name}.tsx`), normalisedTsx)
  const helmetStyles = [...localiseHelmet(helmet, boardFile).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((m) => m[1].trim())
    .filter((css) => css && css !== 'body{margin:0}' && css !== 'body { margin: 0; }')
    .join('\n')
  const combinedCss = [helmetStyles, pseudoCss].filter(Boolean).join('\n')
  await writeFile(
    join(folderOut, `${name}.pseudo.css`),
    combinedCss
      ? `/* GENERATED from "${boardFile}" — helmet + pseudo-state styles. */\n${combinedCss}\n`
      : '/* no pseudo-state styles in this board */\n',
  )
  const atomicsTag = atomics ? `<style id="__dc-atomics">${await atomicCss()}</style>\n` : ''
  await writeFile(
    join(folderOut, `${name}.helmet.html`),
    `${atomicsTag}${localiseHelmet(helmet, boardFile).trim()}\n`,
  )

  return {
    ...board,
    bytes: tsx.length,
    pseudoRules: pseudoCss ? pseudoCss.split('\n').length : 0,
    usedDS,
    usedLocal,
  }
}

async function writeBarrelIndexes(boards, outRoot) {
  const byFolder = new Map()
  for (const b of boards) {
    if (!byFolder.has(b.slice)) byFolder.set(b.slice, [])
    byFolder.get(b.slice).push(b)
  }

  const folders = [...byFolder.keys()].sort()
  for (const folder of folders) {
    const entries = byFolder.get(folder).sort((a, b) => a.name.localeCompare(b.name))
    const lines = [
      `// GENERATED by ops/dc-to-tsx.mjs — do not edit.`,
      ...entries.flatMap((b) => [
        `export { default as ${b.name}, FIXTURE_PROPS as ${b.name}FixtureProps } from './${b.name}'`,
      ]),
    ]
    await writeFile(join(outRoot, folder, 'index.ts'), `${lines.join('\n')}\n`)
  }

  const rootLines = [
    '// GENERATED by ops/dc-to-tsx.mjs — do not edit.',
    ...folders.map((f) => `export * as ${f} from './${f}'`),
  ]
  await writeFile(join(outRoot, 'index.ts'), `${rootLines.join('\n')}\n`)
}

async function writeManifest(boards, manifestPath) {
  await mkdir(resolve(manifestPath, '..'), { recursive: true })
  const payload = {
    version: 1,
    boards: boards.map((b) => ({
      slice: b.slice,
      source_slice: b.sourceSlice,
      screen_id: b.screenId,
      component: b.name,
      board_file: b.boardFile,
      generated_tsx: b.generatedTsx,
    })),
  }
  await writeFile(manifestPath, `${JSON.stringify(payload, null, 2)}\n`)
}

async function listFilesRecursive(dir, base = dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...(await listFilesRecursive(full, base)))
    } else {
      out.push(relative(base, full))
    }
  }
  return out.sort()
}

async function runCompile({ filter, outRoot, manifestPath, isFullRun }) {
  const chrome = resolveChrome()
  if (!chrome) {
    console.error(
      'no Chromium binary found (checked CHROME_PATH and default Linux/macOS paths). Set CHROME_PATH to run ops/dc-to-tsx.mjs.',
    )
    process.exit(2)
  }

  const allBoards = await discoverBoards()
  const componentToFolder = new Map(allBoards.map((b) => [b.name, b.slice]))
  const targets = filter
    ? allBoards.filter(
        (b) =>
          b.name.toLowerCase().includes(filter.toLowerCase()) ||
          b.slice.toLowerCase() === filter.toLowerCase() ||
          b.boardFile.toLowerCase().includes(filter.toLowerCase()),
      )
    : allBoards

  if (!targets.length) {
    console.error(`no boards matched filter ${JSON.stringify(filter)}`)
    process.exit(2)
  }

  const browser = await chromium.launch({
    executablePath: chrome,
    args: ['--no-sandbox', '--disable-gpu'],
  })
  const page = await browser.newPage()
  let failed = 0
  const compiled = []

  try {
    for (const board of targets) {
      try {
        const res = await compileBoard(page, board, componentToFolder, outRoot)
        compiled.push(res)
      } catch (err) {
        failed++
        console.error(`FAILED ${board.boardFile}: ${err.message}`)
      }
    }
  } finally {
    await browser.close()
  }

  if (failed > 0) {
    console.error(`\n${compiled.length}/${targets.length} compiled (${failed} failed)`)
    return { compiled, failed, total: targets.length }
  }

  if (isFullRun) {
    await writeBarrelIndexes(compiled, outRoot)
    await writeManifest(compiled, manifestPath)
  } else {
    await writeBarrelIndexes(allBoards, outRoot)
  }

  return { compiled, failed, total: targets.length }
}

async function runCheck() {
  const scratch = await mkdtemp(join(tmpdir(), 'tvastar-dc-check-'))
  const scratchOut = join(scratch, 'generated')
  const scratchManifest = join(scratch, 'manifest.json')
  try {
    const { failed, total } = await runCompile({
      filter: null,
      outRoot: scratchOut,
      manifestPath: scratchManifest,
      isFullRun: true,
    })
    if (failed > 0) process.exit(1)

    const expectedFiles = await listFilesRecursive(scratchOut)
    const actualFiles = await listFilesRecursive(DEFAULT_OUT)
    let drifted = 0

    for (const rel of expectedFiles) {
      const exp = await readFile(join(scratchOut, rel), 'utf8')
      const actPath = join(DEFAULT_OUT, rel)
      if (!existsSync(actPath)) {
        console.error(`MISSING web/src/generated/${rel}`)
        drifted++
        continue
      }
      const act = await readFile(actPath, 'utf8')
      if (exp !== act) {
        console.error(`DRIFT web/src/generated/${rel}`)
        drifted++
      }
    }

    const expectedSet = new Set(expectedFiles)
    for (const rel of actualFiles) {
      if (!expectedSet.has(rel)) {
        console.error(`EXTRA web/src/generated/${rel}`)
        drifted++
      }
    }

    if (!existsSync(DEFAULT_MANIFEST)) {
      console.error('MISSING design/boards/manifest.json')
      drifted++
    } else {
      const expMan = await readFile(scratchManifest, 'utf8')
      const actMan = await readFile(DEFAULT_MANIFEST, 'utf8')
      if (expMan !== actMan) {
        console.error('DRIFT design/boards/manifest.json')
        drifted++
      }
    }

    if (drifted > 0) {
      console.error(`\ndc-to-tsx --check FAILED: ${drifted} file(s) out of sync. Run: node ops/dc-to-tsx.mjs`)
      process.exit(1)
    }
    console.log(`dc-to-tsx --check OK (${total}/${total} boards + manifest match cleanly)`)
    process.exit(0)
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
}

async function main() {
  const args = process.argv.slice(2)
  const flag = (name, fallback) => {
    const idx = args.indexOf(name)
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback
  }

  if (args.includes('--check')) {
    await runCheck()
    return
  }

  const outRoot = resolve(flag('--out', DEFAULT_OUT))
  const manifestPath = resolve(flag('--manifest', DEFAULT_MANIFEST))
  const positional = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out' && args[i - 1] !== '--manifest')
  const filter = args.includes('--all') || positional.length === 0 ? null : positional[0]
  const isFullRun = filter === null

  const { compiled, failed, total } = await runCompile({
    filter,
    outRoot,
    manifestPath,
    isFullRun,
  })

  const bySlice = {}
  for (const r of compiled) {
    bySlice[r.slice] = (bySlice[r.slice] || 0) + 1
  }
  const breakdown = Object.entries(bySlice)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join(' ')

  console.log(`${compiled.length}/${total} boards compiled -> ${relative(ROOT, outRoot)} (${breakdown})`)
  if (isFullRun && failed === 0) {
    console.log(`manifest -> ${relative(ROOT, manifestPath)}`)
  }
  process.exit(failed ? 1 : 0)
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  main()
}
