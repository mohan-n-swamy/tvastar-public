/* @ds-bundle: {"format":4,"namespace":"NorthstarOpsDesignSystem_7cbced","components":[{"name":"Badge","sourcePath":"components/core/Badge.jsx"},{"name":"Button","sourcePath":"components/core/Button.jsx"},{"name":"Card","sourcePath":"components/core/Card.jsx"},{"name":"Icon","sourcePath":"components/core/Icon.jsx"},{"name":"IconButton","sourcePath":"components/core/IconButton.jsx"},{"name":"Logo","sourcePath":"components/core/Logo.jsx"},{"name":"Tag","sourcePath":"components/core/Tag.jsx"},{"name":"ThemeToggle","sourcePath":"components/core/ThemeToggle.jsx"},{"name":"BarChart","sourcePath":"components/data/BarChart.jsx"},{"name":"BarRow","sourcePath":"components/data/BarRow.jsx"},{"name":"ChartFrame","sourcePath":"components/data/ChartFrame.jsx"},{"name":"DataTable","sourcePath":"components/data/DataTable.jsx"},{"name":"Legend","sourcePath":"components/data/Legend.jsx"},{"name":"LineChart","sourcePath":"components/data/LineChart.jsx"},{"name":"Meter","sourcePath":"components/data/Meter.jsx"},{"name":"PercentWithCount","sourcePath":"components/data/PercentWithCount.jsx"},{"name":"StatTile","sourcePath":"components/data/StatTile.jsx"},{"name":"Accordion","sourcePath":"components/disclosure/Accordion.jsx"},{"name":"DefinitionsPanel","sourcePath":"components/disclosure/DefinitionsPanel.jsx"},{"name":"ExportMenu","sourcePath":"components/disclosure/ExportMenu.jsx"},{"name":"Alert","sourcePath":"components/feedback/Alert.jsx"},{"name":"EmptyState","sourcePath":"components/feedback/EmptyState.jsx"},{"name":"Checkbox","sourcePath":"components/forms/Checkbox.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"Radio","sourcePath":"components/forms/Radio.jsx"},{"name":"Select","sourcePath":"components/forms/Select.jsx"},{"name":"Switch","sourcePath":"components/forms/Switch.jsx"},{"name":"Breadcrumbs","sourcePath":"components/navigation/Breadcrumbs.jsx"},{"name":"NavRail","sourcePath":"components/navigation/NavRail.jsx"},{"name":"Tabs","sourcePath":"components/navigation/Tabs.jsx"},{"name":"TopBar","sourcePath":"components/navigation/TopBar.jsx"}],"sourceHashes":{"components/core/Badge.jsx":"47acb5d9b563","components/core/Button.jsx":"3b2351a4e712","components/core/Card.jsx":"032062912084","components/core/Icon.jsx":"e810a7e9308e","components/core/IconButton.jsx":"7a8232f2ad32","components/core/Logo.jsx":"7294b87b1695","components/core/Tag.jsx":"0f0d140a4cc3","components/core/ThemeToggle.jsx":"1feaaaab1d3a","components/data/BarChart.jsx":"6b36e848dcd9","components/data/BarRow.jsx":"e2037727dbf6","components/data/ChartFrame.jsx":"5345584f8437","components/data/DataTable.jsx":"007d2ddb87e3","components/data/Legend.jsx":"2f322f1d3756","components/data/LineChart.jsx":"bf8e5146d44c","components/data/Meter.jsx":"3ef5186952d9","components/data/PercentWithCount.jsx":"5539c2cb1839","components/data/StatTile.jsx":"e5128d08e20a","components/disclosure/Accordion.jsx":"ef7dd115215c","components/disclosure/DefinitionsPanel.jsx":"0562b5a75e87","components/disclosure/ExportMenu.jsx":"b0a35db41044","components/feedback/Alert.jsx":"1a707c1c84b9","components/feedback/EmptyState.jsx":"0fd255b03b8f","components/forms/Checkbox.jsx":"0da073835a3c","components/forms/Input.jsx":"b19fc7e55686","components/forms/Radio.jsx":"0b42abff530e","components/forms/Select.jsx":"170bfd932dba","components/forms/Switch.jsx":"9ac8dea49e01","components/navigation/Breadcrumbs.jsx":"9c6bc7a826f7","components/navigation/NavRail.jsx":"7e8116219f3a","components/navigation/Tabs.jsx":"990478461e3b","components/navigation/TopBar.jsx":"68a99d1c95ac","ui_kits/audit-reporting/Agents.jsx":"f9375785df89","ui_kits/audit-reporting/Overview.jsx":"49dda7abf26b","ui_kits/audit-reporting/Queue.jsx":"e74f2636baf7","ui_kits/audit-reporting/Shell.jsx":"4171ad93220e","ui_kits/audit-reporting/data.js":"f40b4a1952cd","ui_kits/itam-login/image-slot.js":"fff26d081c8d","ui_kits/itam-ItOpsLead/Dashboard.jsx":"878486f999b1","ui_kits/itam-ItOpsLead/Reconcile.jsx":"9a7a7a238058","ui_kits/itam-ItOpsLead/data.js":"2c6020d8251e","ui_kits/itam-ItOpsLead/lib.js":"e68b2c3bb0cf"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.NorthstarOpsDesignSystem_7cbced = window.NorthstarOpsDesignSystem_7cbced || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/core/Badge.jsx
try { (() => {
const TONES = {
  certified: "var(--cert-certified)",
  distinction: "var(--cert-distinction)",
  completed: "var(--cert-completed)",
  audited: "var(--cert-audited)",
  assigned: "var(--cert-assigned)",
  success: "var(--trend-good)",
  danger: "var(--trend-bad)",
  info: "var(--ink-person)",
  neutral: "var(--text-muted)"
};

/** Status label. Rule 14: ink and an optional dot, never a fill. Certification tones are fixed by the brand ladder. */
function Badge({
  tone = "neutral",
  dot,
  children,
  style
}) {
  const fg = TONES[tone] || TONES.neutral;
  return /*#__PURE__*/React.createElement("span", {
    className: "ui-badge" + (dot ? " ui-badge--dot" : ""),
    style: {
      color: fg,
      ...style
    }
  }, children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Badge.jsx", error: String((e && e.message) || e) }); }

// components/core/Card.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Section block. Golden rule 14: a hairline above and ladder whitespace, no fill or shadow. */
function Card({
  title,
  subtitle,
  actions,
  footnote,
  tone = "default",
  flush,
  boxed,
  children,
  style,
  ...rest
}) {
  const cls = ["ui-card", tone === "sunken" && "ui-card--sunken", flush && "ui-card--flush", boxed && "ui-card--boxed"].filter(Boolean).join(" ");
  return /*#__PURE__*/React.createElement("section", _extends({
    className: cls,
    style: style
  }, rest), title || actions ? /*#__PURE__*/React.createElement("header", {
    className: "ui-card__head"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, title ? /*#__PURE__*/React.createElement("h3", {
    className: "ui-card__title"
  }, title) : null, subtitle ? /*#__PURE__*/React.createElement("p", {
    className: "ui-card__sub"
  }, subtitle) : null), actions ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--space-sm)",
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, actions) : null) : null, children, footnote ? /*#__PURE__*/React.createElement("p", {
    className: "ui-card__foot"
  }, footnote) : null);
}
Object.assign(__ds_scope, { Card });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Card.jsx", error: String((e && e.message) || e) }); }

// components/core/Icon.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* Golden rule 11: glyphs are Lucide, always. Stroke 1.5px, currentColor, no fills.
   Lucide's icon data loads once from CDN; ALIAS maps the legacy Material Symbols
   names used across this project onto their Lucide equivalents, so call sites that
   pass either name keep working. */
const SRC = "/ds/brand/lucide.js";
const ALIAS = {
  add: "Plus",
  expand_more: "ChevronDown",
  chevron_right: "ChevronRight",
  chevron_left: "ChevronLeft",
  close: "X",
  more_horiz: "MoreHorizontal",
  refresh: "RefreshCw",
  search: "Search",
  search_off: "SearchX",
  filter_alt: "Filter",
  download: "Download",
  image: "Image",
  table_view: "Table",
  calendar_month: "Calendar",
  verified: "BadgeCheck",
  error: "CircleAlert",
  warning: "TriangleAlert",
  info: "Info",
  check_circle: "CircleCheck",
  task_alt: "CircleCheckBig",
  done_all: "CheckCheck",
  trending_up: "TrendingUp",
  trending_down: "TrendingDown",
  inbox: "Inbox",
  dashboard: "LayoutDashboard",
  group: "Users",
  group_add: "UserPlus",
  fact_check: "ClipboardCheck",
  science: "FlaskConical",
  biotech: "Microscope",
  build_circle: "Wrench",
  school: "GraduationCap",
  draw: "PenLine",
  light_mode: "Sun",
  dark_mode: "Moon",
  shield: "Shield",
  lock_open_right: "LockOpen",
  inventory_2: "Package",
  star: "Star",
  arrow_upward: "ArrowUp",
  arrow_downward: "ArrowDown",
  settings: "Settings",
  logout: "LogOut",
  person: "User",
  description: "FileText",
  link: "Link"
};
const pascal = n => String(n).split(/[-_\s]+/).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join("");
let loading = null;
function loadLucide() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.lucide && window.lucide.icons) return Promise.resolve(window.lucide);
  if (!loading) {
    loading = new Promise(resolve => {
      const s = document.createElement("script");
      s.src = SRC;
      s.onload = () => resolve(window.lucide || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
  }
  return loading;
}

/** A single Lucide glyph, 1.5px stroke, inheriting the surrounding ink. */
function Icon({
  name,
  size = 20,
  stroke = 1.5,
  style,
  ...rest
}) {
  const [lib, setLib] = React.useState(() => typeof window !== "undefined" && window.lucide || null);
  React.useEffect(() => {
    if (!lib) loadLucide().then(l => l && setLib(l));
  }, [lib]);
  const box = {
    width: size + "px",
    height: size + "px",
    display: "inline-block",
    flex: "0 0 auto",
    ...style
  };
  const key = ALIAS[name] || pascal(name);
  const node = lib && lib.icons && (lib.icons[key] || lib.icons[pascal(name)]);
  if (!node) return /*#__PURE__*/React.createElement("span", _extends({
    "aria-hidden": "true",
    style: box
  }, rest));
  const [, attrs, children] = node;
  return /*#__PURE__*/React.createElement("svg", _extends({
    "aria-hidden": "true",
    focusable: "false",
    viewBox: attrs.viewBox || "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: stroke,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: box
  }, rest), (children || []).map(([tag, a], i) => React.createElement(tag, {
    key: i,
    ...a
  })));
}
Object.assign(__ds_scope, { Icon });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Icon.jsx", error: String((e && e.message) || e) }); }

// components/core/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Primary action control. Orange is reserved for the single primary action in a view. */
function Button({
  variant = "primary",
  size = "md",
  icon,
  iconAfter,
  block,
  disabled,
  children,
  onClick,
  type = "button",
  style,
  ...rest
}) {
  const cls = ["ui-btn", "ui-btn--" + variant, size !== "md" && "ui-btn--" + size, block && "ui-btn--block"].filter(Boolean).join(" ");
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    className: cls,
    disabled: disabled,
    onClick: onClick,
    style: style
  }, rest), icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: size === "lg" ? 20 : 16
  }) : null, children, iconAfter ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: iconAfter,
    size: size === "lg" ? 20 : 16
  }) : null);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Button.jsx", error: String((e && e.message) || e) }); }

// components/core/IconButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Square icon-only control. Always give it an accessible label. */
function IconButton({
  icon,
  label,
  size = "md",
  outline,
  onClick,
  disabled,
  style,
  ...rest
}) {
  const cls = ["ui-iconbtn", size === "sm" && "ui-iconbtn--sm", outline && "ui-iconbtn--outline"].filter(Boolean).join(" ");
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    className: cls,
    "aria-label": label,
    title: label,
    onClick: onClick,
    disabled: disabled,
    style: style
  }, rest), /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: size === "sm" ? 16 : 20
  }));
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/core/Logo.jsx
try { (() => {
const SRC = {
  horizontal: {
    colour: "logo-horizontal-colour.png",
    white: "logo-horizontal-white.png",
    ratio: 3300 / 554
  },
  stacked: {
    colour: "logo-stacked-colour.png",
    white: "logo-stacked-white.png",
    ratio: 1777 / 862
  },
  emblem: {
    colour: "emblem-brand.png",
    white: "emblem-brand.png",
    ratio: 1
  }
};

/** Official Northstar Operations lockups. Never redraw or recolour the mark. */
function Logo({
  variant = "horizontal",
  tone = "colour",
  height = 32,
  assetPath = "assets",
  alt = "Northstar Operations",
  style
}) {
  const spec = SRC[variant] || SRC.horizontal;
  const file = tone === "white" ? spec.white : spec.colour;
  return /*#__PURE__*/React.createElement("img", {
    src: assetPath.replace(/\/$/, "") + "/" + file,
    alt: alt,
    style: {
      height: height + "px",
      width: Math.round(height * spec.ratio) + "px",
      display: "block",
      objectFit: "contain",
      ...style
    }
  });
}
Object.assign(__ds_scope, { Logo });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Logo.jsx", error: String((e && e.message) || e) }); }

// components/core/Tag.jsx
try { (() => {
/** Neutral, removable descriptor for filters and metadata. */
function Tag({
  children,
  onRemove,
  icon,
  style
}) {
  return /*#__PURE__*/React.createElement("span", {
    className: "ui-tag",
    style: style
  }, icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 14
  }) : null, children, onRemove ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    "aria-label": "Remove",
    onClick: onRemove
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "close",
    size: 14
  })) : null);
}
Object.assign(__ds_scope, { Tag });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/Tag.jsx", error: String((e && e.message) || e) }); }

// components/core/ThemeToggle.jsx
try { (() => {
const KEY = "ui-theme";

/** Light and dark switch. Persists the choice, so every design ships both themes. */
function ThemeToggle({
  storageKey = KEY,
  target,
  compact
}) {
  const [theme, setTheme] = React.useState("light");
  React.useEffect(() => {
    let saved = null;
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch (e) {}
    const initial = saved || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
  }, [storageKey]);
  React.useEffect(() => {
    const el = target || document.documentElement;
    el.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch (e) {}
  }, [theme, target, storageKey]);
  const next = theme === "dark" ? "light" : "dark";
  return /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-btn ui-btn--secondary" + (compact ? " ui-btn--sm" : ""),
    onClick: () => setTheme(next),
    "aria-label": "Switch to " + next + " mode"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: theme === "dark" ? "light_mode" : "dark_mode",
    size: 16
  }), compact ? null : theme === "dark" ? "Light" : "Dark");
}
Object.assign(__ds_scope, { ThemeToggle });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/core/ThemeToggle.jsx", error: String((e && e.message) || e) }); }

// components/data/BarChart.jsx
try { (() => {
/** Vertical bar chart with value labels on every bar. */
function BarChart({
  data = [],
  max,
  height = 180,
  tone = "var(--chart-1)",
  format = v => v,
  showLabels = true,
  style
}) {
  const top = max || Math.max(1, ...data.map(d => d.value));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-end",
      gap: "var(--space-md)",
      minWidth: 0,
      ...style
    }
  }, data.map((d, i) => {
    const h = Math.round(d.value / top * height);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        flex: "1 1 0",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "var(--space-3xs)"
      }
    }, showLabels ? /*#__PURE__*/React.createElement("span", {
      style: {
        font: "var(--font-weight-semibold) var(--text-2xs)/1.3 var(--font-brand)",
        color: "var(--text-heading)"
      }
    }, format(d.value)) : null, /*#__PURE__*/React.createElement("div", {
      style: {
        width: "100%",
        maxWidth: 44,
        height: h + "px",
        background: d.colour || tone,
        borderRadius: "var(--radius-xs) var(--radius-xs) 0 0",
        transition: "height var(--duration-base) var(--ease-standard)"
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        font: "var(--type-caption)",
        color: "var(--text-muted)",
        textAlign: "center",
        overflowWrap: "anywhere"
      }
    }, d.label));
  }));
}
Object.assign(__ds_scope, { BarChart });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/BarChart.jsx", error: String((e && e.message) || e) }); }

// components/data/BarRow.jsx
try { (() => {
/** Labelled horizontal bar, 10px. The value label is mandatory. */
function BarRow({
  label,
  value,
  max = 100,
  display,
  share,
  tone = "var(--chart-1)",
  style
}) {
  const pct = Math.max(0, Math.min(100, value / max * 100));
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-barrow",
    style: style
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-barrow__label"
  }, label), /*#__PURE__*/React.createElement("span", {
    className: "ui-barrow__track"
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-barrow__fill",
    style: {
      width: pct + "%",
      background: tone
    }
  })), /*#__PURE__*/React.createElement("span", {
    className: "ui-barrow__value"
  }, display != null ? display : value, share ? /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text-muted)",
      fontWeight: 400
    }
  }, " (", share, ")") : null));
}
Object.assign(__ds_scope, { BarRow });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/BarRow.jsx", error: String((e && e.message) || e) }); }

// components/data/DataTable.jsx
try { (() => {
/** Dense table with real column headers, units, and pixel floors per column. */
function DataTable({
  columns = [],
  rows = [],
  zebra,
  minWidth,
  caption,
  style
}) {
  const template = columns.map(col => "minmax(" + (col.min || 120) + "px, " + (col.flex || 1) + "fr)").join(" ");
  const floors = columns.reduce((s, col) => s + (col.min || 120) + 13, 0);
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-table__scroll",
    style: style
  }, caption ? /*#__PURE__*/React.createElement("p", {
    style: {
      font: "var(--type-caption)",
      color: "var(--text-muted)",
      margin: 0,
      padding: "var(--space-sm) var(--space-md) 0"
    }
  }, caption) : null, /*#__PURE__*/React.createElement("div", {
    className: "ui-table",
    style: {
      minWidth: (minWidth || floors) + "px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "ui-table__row ui-table__row--head",
    style: {
      gridTemplateColumns: template
    }
  }, columns.map(col => /*#__PURE__*/React.createElement("span", {
    key: col.key,
    className: "ui-table__cell ui-table__cell--head",
    style: {
      textAlign: col.align || "left"
    }
  }, col.label, col.unit ? /*#__PURE__*/React.createElement("span", {
    style: {
      textTransform: "none",
      letterSpacing: 0,
      fontWeight: 400
    }
  }, " (", col.unit, ")") : null))), rows.map((row, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    className: "ui-table__row" + (zebra ? " ui-table__row--zebra" : ""),
    style: {
      gridTemplateColumns: template
    }
  }, columns.map(col => /*#__PURE__*/React.createElement("span", {
    key: col.key,
    className: "ui-table__cell",
    style: {
      textAlign: col.align || "left"
    }
  }, col.render ? col.render(row[col.key], row) : row[col.key]))))));
}
Object.assign(__ds_scope, { DataTable });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/DataTable.jsx", error: String((e && e.message) || e) }); }

// components/data/Legend.jsx
try { (() => {
/** Series key. Mandatory on every chart. */
function Legend({
  items = [],
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-legend",
    style: style
  }, items.map((it, i) => /*#__PURE__*/React.createElement("span", {
    className: "ui-legend__item",
    key: i
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-legend__swatch",
    style: {
      background: it.colour
    }
  }), it.label)));
}
Object.assign(__ds_scope, { Legend });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/Legend.jsx", error: String((e && e.message) || e) }); }

// components/data/ChartFrame.jsx
try { (() => {
/** Wrapper that guarantees a chart has a title, a legend and a source note. */
function ChartFrame({
  title,
  subtitle,
  series = [],
  actions,
  source,
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-chart",
    style: style
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "var(--space-md)",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("h4", {
    className: "ui-chart__title"
  }, title), subtitle ? /*#__PURE__*/React.createElement("p", {
    className: "ui-chart__sub"
  }, subtitle) : null), actions ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "var(--space-sm)",
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, actions) : null), series.length ? /*#__PURE__*/React.createElement(__ds_scope.Legend, {
    items: series
  }) : null, children, source ? /*#__PURE__*/React.createElement("p", {
    className: "ui-card__foot"
  }, source) : null);
}
Object.assign(__ds_scope, { ChartFrame });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/ChartFrame.jsx", error: String((e && e.message) || e) }); }

// components/data/LineChart.jsx
try { (() => {
/** Sparse trend line with a labelled point per period and a benchmark rule. */
function LineChart({
  data = [],
  min,
  max,
  height = 180,
  tone = "var(--chart-1)",
  benchmark,
  benchmarkLabel,
  format = v => v,
  style
}) {
  const vals = data.map(d => d.value);
  const lo = min != null ? min : Math.min(...vals, benchmark != null ? benchmark : Infinity);
  const hi = max != null ? max : Math.max(...vals, benchmark != null ? benchmark : -Infinity);
  const pad = (hi - lo) * 0.15 || 1;
  const y0 = lo - pad,
    y1 = hi + pad;
  const x = i => data.length <= 1 ? 50 : i / (data.length - 1) * 100;
  const y = v => 100 - (v - y0) / (y1 - y0) * 100;
  const pts = data.map((d, i) => x(i) + "," + y(d.value)).join(" ");
  return /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0,
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "relative",
      height: height + "px"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    style: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%"
    }
  }, [0, 25, 50, 75, 100].map(g => /*#__PURE__*/React.createElement("line", {
    key: g,
    x1: "0",
    y1: g,
    x2: "100",
    y2: g,
    stroke: "var(--chart-grid)",
    strokeWidth: "0.4",
    vectorEffect: "non-scaling-stroke"
  })), benchmark != null ? /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: y(benchmark),
    x2: "100",
    y2: y(benchmark),
    stroke: "var(--chart-axis)",
    strokeWidth: "1",
    strokeDasharray: "4 3",
    vectorEffect: "non-scaling-stroke"
  }) : null, /*#__PURE__*/React.createElement("polyline", {
    points: pts,
    fill: "none",
    stroke: tone,
    strokeWidth: "2",
    strokeLinejoin: "round",
    strokeLinecap: "round",
    vectorEffect: "non-scaling-stroke"
  })), data.map((d, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      position: "absolute",
      left: x(i) + "%",
      top: y(d.value) + "%",
      transform: "translate(-50%,-50%)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--font-weight-semibold) var(--text-2xs)/1.2 var(--font-brand)",
      color: "var(--text-heading)",
      background: "var(--surface-card)",
      padding: "0 3px",
      borderRadius: 3,
      whiteSpace: "nowrap"
    }
  }, format(d.value)), /*#__PURE__*/React.createElement("span", {
    style: {
      width: 7,
      height: 7,
      borderRadius: "50%",
      background: tone,
      border: "2px solid var(--surface-card)"
    }
  }))), benchmark != null && benchmarkLabel ? /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      right: 0,
      top: y(benchmark) + "%",
      transform: "translateY(-130%)",
      font: "var(--type-caption)",
      color: "var(--text-muted)",
      background: "var(--surface-card)",
      padding: "0 3px"
    }
  }, benchmarkLabel) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      gap: "var(--space-sm)",
      marginTop: "var(--space-2xs)"
    }
  }, data.map((d, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    style: {
      font: "var(--type-caption)",
      color: "var(--text-muted)",
      flex: "1 1 0",
      textAlign: "center",
      overflowWrap: "anywhere"
    }
  }, d.label))));
}
Object.assign(__ds_scope, { LineChart });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/LineChart.jsx", error: String((e && e.message) || e) }); }

// components/data/Meter.jsx
try { (() => {
/** 4px progress meter. Never thicker: chunky bars are off brand. */
function Meter({
  value,
  max = 100,
  tone = "accent",
  label,
  showValue,
  absolute,
  style
}) {
  const pct = Math.max(0, Math.min(100, value / max * 100));
  const colour = tone === "accent" ? "var(--accent)" : tone === "success" ? "var(--green-500)" : tone === "danger" ? "var(--red-500)" : tone === "info" ? "var(--blue-500)" : tone;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "var(--space-3xs)",
      minWidth: 0,
      ...style
    }
  }, label || showValue ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      gap: "var(--space-sm)",
      font: "var(--type-caption)",
      color: "var(--text-muted)",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", null, label), showValue ? /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text-heading)",
      fontWeight: 600
    }
  }, pct.toFixed(1), "%", absolute ? " (" + absolute + ")" : "") : null) : null, /*#__PURE__*/React.createElement("div", {
    className: "ui-meter",
    role: "progressbar",
    "aria-valuenow": value,
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-label": typeof label === "string" ? label : undefined
  }, /*#__PURE__*/React.createElement("div", {
    className: "ui-meter__fill",
    style: {
      width: pct + "%",
      background: colour
    }
  })));
}
Object.assign(__ds_scope, { Meter });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/Meter.jsx", error: String((e && e.message) || e) }); }

// components/data/PercentWithCount.jsx
try { (() => {
/** Renders a percent and its absolute together, in that order, never one alone. */
function PercentWithCount({
  count,
  total,
  decimals = 1,
  lead = "percent",
  style
}) {
  const pct = total ? count / total * 100 : 0;
  const p = pct.toFixed(decimals) + "%";
  const a = count.toLocaleString() + " of " + total.toLocaleString();
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "baseline",
      gap: "var(--space-3xs)",
      flexWrap: "wrap",
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      color: "var(--text-heading)"
    }
  }, lead === "percent" ? p : count.toLocaleString()), /*#__PURE__*/React.createElement("span", {
    style: {
      font: "var(--type-caption)",
      color: "var(--text-muted)"
    }
  }, lead === "percent" ? "(" + a + ")" : "(" + p + " of " + total.toLocaleString() + ")"));
}
Object.assign(__ds_scope, { PercentWithCount });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/PercentWithCount.jsx", error: String((e && e.message) || e) }); }

// components/data/StatTile.jsx
try { (() => {
/** Headline metric with unit, comparison and optional 4px meter. */
function StatTile({
  label,
  value,
  unit,
  sub,
  delta,
  deltaTone,
  meter,
  style
}) {
  const tone = deltaTone || (delta && String(delta).trim().startsWith("-") ? "danger" : "success");
  const colour = tone === "danger" ? "var(--text-danger)" : tone === "neutral" ? "var(--text-muted)" : "var(--text-success)";
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-stat",
    style: style
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-stat__label"
  }, label), /*#__PURE__*/React.createElement("span", {
    className: "ui-stat__value"
  }, value, unit ? /*#__PURE__*/React.createElement("span", {
    className: "ui-stat__unit"
  }, unit) : null, delta ? /*#__PURE__*/React.createElement("span", {
    className: "ui-delta",
    style: {
      color: colour
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: String(delta).trim().startsWith("-") ? "trending_down" : "trending_up",
    size: 14
  }), delta) : null), meter ? /*#__PURE__*/React.createElement(__ds_scope.Meter, {
    value: meter.value,
    max: meter.max,
    tone: meter.tone
  }) : null, sub ? /*#__PURE__*/React.createElement("span", {
    className: "ui-stat__sub"
  }, sub) : null);
}
Object.assign(__ds_scope, { StatTile });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/StatTile.jsx", error: String((e && e.message) || e) }); }

// components/disclosure/Accordion.jsx
try { (() => {
/** One collapsible section. Collapsed by default. */
function Accordion({
  title,
  subtitle,
  defaultOpen = false,
  children,
  style
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-disc",
    "data-open": String(open),
    style: style
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-disc__head",
    "aria-expanded": open,
    onClick: () => setOpen(o => !o)
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      minWidth: 0
    }
  }, title, subtitle ? /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "var(--text-muted)",
      fontWeight: 400
    }
  }, subtitle) : null), /*#__PURE__*/React.createElement("span", {
    className: "ui-disc__chev"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "expand_more",
    size: 20
  }))), open ? /*#__PURE__*/React.createElement("div", {
    className: "ui-disc__body"
  }, children) : null);
}
Object.assign(__ds_scope, { Accordion });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/disclosure/Accordion.jsx", error: String((e && e.message) || e) }); }

// components/disclosure/DefinitionsPanel.jsx
try { (() => {
/** The closing section every deliverable carries: formulas, notes and sources. */
function DefinitionsPanel({
  title = "Definitions, formulas and sources",
  items = [],
  notes,
  sources,
  style
}) {
  return /*#__PURE__*/React.createElement(__ds_scope.Accordion, {
    title: title,
    subtitle: items.length + " terms defined",
    style: style
  }, /*#__PURE__*/React.createElement("dl", {
    className: "ui-defs"
  }, items.map((it, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("dt", null, it.term), /*#__PURE__*/React.createElement("dd", null, it.definition, it.formula ? /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      fontFamily: "var(--font-mono)",
      color: "var(--text-muted)",
      marginTop: 2
    }
  }, it.formula) : null)))), notes ? /*#__PURE__*/React.createElement("p", {
    style: {
      font: "var(--type-caption)",
      color: "var(--text-muted)",
      margin: "var(--space-md) 0 0"
    }
  }, notes) : null, sources ? /*#__PURE__*/React.createElement("p", {
    style: {
      font: "var(--type-caption)",
      color: "var(--text-faint)",
      margin: "var(--space-3xs) 0 0"
    }
  }, "Sources: ", sources) : null);
}
Object.assign(__ds_scope, { DefinitionsPanel });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/disclosure/DefinitionsPanel.jsx", error: String((e && e.message) || e) }); }

// components/disclosure/ExportMenu.jsx
try { (() => {
/** Export control. PNG and CSV are always both offered, never one. */
function ExportMenu({
  onExport,
  label = "Export",
  size = "sm",
  align = "right",
  style
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const away = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);
  const pick = fmt => {
    setOpen(false);
    onExport && onExport(fmt);
  };
  return /*#__PURE__*/React.createElement("span", {
    className: "ui-menu",
    ref: ref,
    style: style
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-btn ui-btn--secondary" + (size === "sm" ? " ui-btn--sm" : ""),
    "aria-haspopup": "menu",
    "aria-expanded": open,
    onClick: () => setOpen(o => !o)
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "download",
    size: 16
  }), label, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "expand_more",
    size: 16
  })), open ? /*#__PURE__*/React.createElement("span", {
    className: "ui-menu__pop",
    role: "menu",
    style: align === "left" ? {
      left: 0,
      right: "auto"
    } : undefined
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-menu__item",
    role: "menuitem",
    onClick: () => pick("png")
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "image",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, "PNG image", /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "var(--text-faint)"
    }
  }, "Current theme, full background"))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-menu__item",
    role: "menuitem",
    onClick: () => pick("csv")
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "table_view",
    size: 18
  }), /*#__PURE__*/React.createElement("span", null, "CSV data", /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      font: "var(--type-caption)",
      color: "var(--text-faint)"
    }
  }, "Raw rows behind this view")))) : null);
}
Object.assign(__ds_scope, { ExportMenu });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/disclosure/ExportMenu.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Alert.jsx
try { (() => {
const TONES = {
  info: {
    fg: "var(--blue-500)",
    bg: "var(--surface-info-soft)",
    icon: "info"
  },
  success: {
    fg: "var(--text-success)",
    bg: "var(--surface-success-soft)",
    icon: "check_circle"
  },
  warning: {
    fg: "var(--text-accent)",
    bg: "var(--surface-accent-soft)",
    icon: "warning"
  },
  danger: {
    fg: "var(--text-danger)",
    bg: "var(--surface-danger-soft)",
    icon: "error"
  }
};

/** Inline message tied to the content it concerns. */
function Alert({
  tone = "info",
  title,
  children,
  action,
  style
}) {
  const t = TONES[tone] || TONES.info;
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-alert",
    style: {
      background: t.bg,
      borderColor: "transparent",
      ...style
    },
    role: tone === "danger" ? "alert" : "status"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: t.fg,
      display: "flex",
      flex: "0 0 auto",
      marginTop: 1
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: t.icon,
    size: 20,
    fill: 1
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0,
      flex: 1
    }
  }, title ? /*#__PURE__*/React.createElement("p", {
    className: "ui-alert__title",
    style: {
      color: "var(--text-heading)"
    }
  }, title) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      color: "var(--text-body)"
    }
  }, children)), action ? /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "0 0 auto"
    }
  }, action) : null);
}
Object.assign(__ds_scope, { Alert });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Alert.jsx", error: String((e && e.message) || e) }); }

// components/feedback/EmptyState.jsx
try { (() => {
/** What a panel shows when it has no rows. Explains why, then offers the next step. */
function EmptyState({
  icon = "inbox",
  title,
  children,
  action,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-empty",
    style: style
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text-faint)",
      display: "flex"
    }
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 34
  })), title ? /*#__PURE__*/React.createElement("p", {
    className: "ui-empty__title"
  }, title) : null, children ? /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      maxWidth: "46ch",
      font: "var(--type-body-sm)"
    }
  }, children) : null, action);
}
Object.assign(__ds_scope, { EmptyState });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/EmptyState.jsx", error: String((e && e.message) || e) }); }

// components/forms/Checkbox.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Multi-select control. The label wraps, never truncates. */
function Checkbox({
  label,
  hint,
  disabled,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: "ui-check" + (disabled ? " ui-check--disabled" : ""),
    style: style
  }, /*#__PURE__*/React.createElement("input", _extends({
    type: "checkbox",
    disabled: disabled
  }, rest)), /*#__PURE__*/React.createElement("span", null, label, hint ? /*#__PURE__*/React.createElement("span", {
    className: "ui-field__hint",
    style: {
      display: "block"
    }
  }, hint) : null));
}
Object.assign(__ds_scope, { Checkbox });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Checkbox.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Text field with label, hint and error, all wrapping. */
function Input({
  label,
  hint,
  error,
  icon,
  multiline,
  rows = 3,
  id,
  style,
  ...rest
}) {
  const uid = React.useId();
  const fid = id || uid;
  const Field = multiline ? "textarea" : "input";
  const field = /*#__PURE__*/React.createElement(Field, _extends({
    id: fid,
    className: "ui-input",
    "aria-invalid": error ? "true" : undefined,
    rows: multiline ? rows : undefined
  }, rest));
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-field",
    style: style
  }, label ? /*#__PURE__*/React.createElement("label", {
    className: "ui-field__label",
    htmlFor: fid
  }, label) : null, icon && !multiline ? /*#__PURE__*/React.createElement("span", {
    className: "ui-inputwrap"
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-inputicon"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: icon,
    size: 18
  })), field) : field, hint && !error ? /*#__PURE__*/React.createElement("span", {
    className: "ui-field__hint"
  }, hint) : null, error ? /*#__PURE__*/React.createElement("span", {
    className: "ui-field__error"
  }, error) : null);
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/Radio.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Single-choice control. Use for 2 or 3 short options. */
function Radio({
  label,
  hint,
  name,
  disabled,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", {
    className: "ui-check" + (disabled ? " ui-check--disabled" : ""),
    style: style
  }, /*#__PURE__*/React.createElement("input", _extends({
    type: "radio",
    name: name,
    disabled: disabled
  }, rest)), /*#__PURE__*/React.createElement("span", null, label, hint ? /*#__PURE__*/React.createElement("span", {
    className: "ui-field__hint",
    style: {
      display: "block"
    }
  }, hint) : null));
}
Object.assign(__ds_scope, { Radio });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Radio.jsx", error: String((e && e.message) || e) }); }

// components/forms/Select.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/** Native select styled to the brand. Use for 4 or more mutually exclusive options. */
function Select({
  label,
  hint,
  error,
  options = [],
  id,
  style,
  ...rest
}) {
  const uid = React.useId();
  const fid = id || uid;
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-field",
    style: style
  }, label ? /*#__PURE__*/React.createElement("label", {
    className: "ui-field__label",
    htmlFor: fid
  }, label) : null, /*#__PURE__*/React.createElement("span", {
    className: "ui-selectwrap"
  }, /*#__PURE__*/React.createElement("select", _extends({
    id: fid,
    className: "ui-input ui-select",
    "aria-invalid": error ? "true" : undefined
  }, rest), options.map(o => {
    const v = typeof o === "string" ? o : o.value;
    const l = typeof o === "string" ? o : o.label;
    return /*#__PURE__*/React.createElement("option", {
      key: v,
      value: v
    }, l);
  })), /*#__PURE__*/React.createElement("span", {
    className: "ui-selecticon"
  }, /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "expand_more",
    size: 18
  }))), hint && !error ? /*#__PURE__*/React.createElement("span", {
    className: "ui-field__hint"
  }, hint) : null, error ? /*#__PURE__*/React.createElement("span", {
    className: "ui-field__error"
  }, error) : null);
}
Object.assign(__ds_scope, { Select });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Select.jsx", error: String((e && e.message) || e) }); }

// components/forms/Switch.jsx
try { (() => {
/** Immediate on and off toggle for a view setting. */
function Switch({
  label,
  checked,
  onChange,
  disabled,
  style
}) {
  const [on, setOn] = React.useState(!!checked);
  const isOn = checked === undefined ? on : checked;
  return /*#__PURE__*/React.createElement("label", {
    className: "ui-switch",
    "data-on": String(!!isOn),
    style: {
      opacity: disabled ? 0.5 : 1,
      ...style
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-switch__track"
  }, /*#__PURE__*/React.createElement("span", {
    className: "ui-switch__knob"
  })), /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: !!isOn,
    disabled: disabled,
    onChange: e => {
      if (checked === undefined) setOn(e.target.checked);
      onChange && onChange(e);
    },
    style: {
      position: "absolute",
      opacity: 0,
      width: 1,
      height: 1
    }
  }), label ? /*#__PURE__*/React.createElement("span", null, label) : null);
}
Object.assign(__ds_scope, { Switch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Switch.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Breadcrumbs.jsx
try { (() => {
/** Where this view sits. Wraps rather than truncates. */
function Breadcrumbs({
  items = [],
  style
}) {
  return /*#__PURE__*/React.createElement("nav", {
    className: "ui-crumbs",
    "aria-label": "Breadcrumb",
    style: style
  }, items.map((it, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, i > 0 ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: "chevron_right",
    size: 14
  }) : null, it.href ? /*#__PURE__*/React.createElement("a", {
    href: it.href
  }, it.label) : /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text-body)"
    }
  }, it.label))));
}
Object.assign(__ds_scope, { Breadcrumbs });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Breadcrumbs.jsx", error: String((e && e.message) || e) }); }

// components/navigation/NavRail.jsx
try { (() => {
/** Persistent left rail. Holds its width; it never reflows to phone width. */
function NavRail({
  groups = [],
  active,
  onSelect,
  footer,
  header,
  style
}) {
  return /*#__PURE__*/React.createElement("nav", {
    className: "ui-rail",
    style: style,
    "aria-label": "Primary"
  }, header, groups.map((g, gi) => /*#__PURE__*/React.createElement("div", {
    key: gi,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2
    }
  }, g.label ? /*#__PURE__*/React.createElement("span", {
    className: "ui-rail__group"
  }, g.label) : null, g.items.map(it => /*#__PURE__*/React.createElement("button", {
    key: it.id,
    type: "button",
    className: "ui-rail__item",
    "aria-current": active === it.id ? "page" : undefined,
    onClick: () => onSelect && onSelect(it.id)
  }, it.icon ? /*#__PURE__*/React.createElement(__ds_scope.Icon, {
    name: it.icon,
    size: 18
  }) : null, /*#__PURE__*/React.createElement("span", {
    style: {
      minWidth: 0,
      overflowWrap: "anywhere"
    }
  }, it.label), it.badge != null ? /*#__PURE__*/React.createElement("span", {
    className: "ui-rail__badge"
  }, it.badge) : null)))), footer ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: "auto"
    }
  }, footer) : null);
}
Object.assign(__ds_scope, { NavRail });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/NavRail.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Tabs.jsx
try { (() => {
/** In-view switch between sibling datasets. */
function Tabs({
  tabs = [],
  active,
  onSelect,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-tabs",
    role: "tablist",
    style: style
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t.id,
    type: "button",
    role: "tab",
    className: "ui-tabs__tab",
    "aria-selected": active === t.id,
    onClick: () => onSelect && onSelect(t.id)
  }, t.label, t.count != null ? /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--text-faint)",
      fontWeight: 400
    }
  }, " (", t.count, ")") : null)));
}
Object.assign(__ds_scope, { Tabs });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Tabs.jsx", error: String((e && e.message) || e) }); }

// components/navigation/TopBar.jsx
try { (() => {
/** View header: what this screen is, plus its controls. */
function TopBar({
  title,
  subtitle,
  breadcrumbs,
  actions,
  style
}) {
  return /*#__PURE__*/React.createElement("header", {
    className: "ui-topbar",
    style: style
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, breadcrumbs, /*#__PURE__*/React.createElement("h2", {
    className: "ui-topbar__title"
  }, title), subtitle ? /*#__PURE__*/React.createElement("span", {
    className: "ui-topbar__sub"
  }, subtitle) : null), actions ? /*#__PURE__*/React.createElement("div", {
    className: "ui-topbar__actions"
  }, actions) : null);
}
Object.assign(__ds_scope, { TopBar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/TopBar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/audit-reporting/Agents.jsx
try { (() => {
(function () {
  const {
    Card,
    DataTable,
    Badge,
    Input,
    Select,
    Tag,
    Meter,
    StatTile,
    Tabs,
    DefinitionsPanel,
    Button
  } = window.NorthstarOpsDesignSystem_7cbced;
  function Agents() {
    const d = window.KIT_DATA;
    const [tab, setTab] = React.useState("chat");
    const [q, setQ] = React.useState("");
    const rows = d.agents.filter(a => a.agent.toLowerCase().includes(q.toLowerCase()));
    return /*#__PURE__*/React.createElement("div", {
      "data-screen-label": "Agent scorecards",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-xl)",
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(Tabs, {
      active: tab,
      onSelect: setTab,
      tabs: [{
        id: "chat",
        label: "IS Chat",
        count: 412
      }, {
        id: "call",
        label: "IS Calling",
        count: 389
      }, {
        id: "field",
        label: "Field",
        count: 64
      }]
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: "var(--space-lg)",
        flexWrap: "wrap",
        alignItems: "flex-end"
      }
    }, /*#__PURE__*/React.createElement(Input, {
      label: "Find an agent",
      icon: "search",
      placeholder: "Search 412 agents",
      value: q,
      onChange: e => setQ(e.target.value),
      style: {
        flex: "1 1 240px",
        minWidth: 0,
        maxWidth: 320
      }
    }), /*#__PURE__*/React.createElement(Select, {
      label: "Certification state",
      options: ["All states", "Certified", "Distinction", "Completed", "Audited", "Assigned"],
      style: {
        flex: "1 1 200px",
        minWidth: 0,
        maxWidth: 260
      }
    }), /*#__PURE__*/React.createElement(Select, {
      label: "Minimum audits",
      options: ["Any", "5 or more", "10 or more"],
      style: {
        flex: "1 1 180px",
        minWidth: 0,
        maxWidth: 220
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: "var(--space-sm)",
        alignItems: "center",
        flexWrap: "wrap",
        paddingBottom: 4
      }
    }, /*#__PURE__*/React.createElement(Tag, {
      icon: "calendar_month"
    }, "Week 34"), /*#__PURE__*/React.createElement(Tag, {
      icon: "filter_alt",
      onRemove: () => setQ("")
    }, "IS Chat"))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
        gap: "var(--space-xl)"
      }
    }, /*#__PURE__*/React.createElement(Card, {
      style: {
        height: "100%"
      }
    }, /*#__PURE__*/React.createElement(StatTile, {
      label: "Roster audited",
      value: "412",
      unit: "of 423",
      sub: "97.4 percent coverage",
      meter: {
        value: 412,
        max: 423,
        tone: "success"
      }
    })), /*#__PURE__*/React.createElement(Card, {
      style: {
        height: "100%"
      }
    }, /*#__PURE__*/React.createElement(StatTile, {
      label: "At or above benchmark",
      value: "291",
      unit: "agents",
      sub: "70.6 percent of 412 audited",
      meter: {
        value: 291,
        max: 412,
        tone: "accent"
      }
    })), /*#__PURE__*/React.createElement(Card, {
      style: {
        height: "100%"
      }
    }, /*#__PURE__*/React.createElement(StatTile, {
      label: "Below benchmark",
      value: "121",
      unit: "agents",
      delta: "-14",
      sub: "29.4 percent of 412 audited",
      meter: {
        value: 121,
        max: 412,
        tone: "danger"
      }
    }))), /*#__PURE__*/React.createElement(Card, {
      title: "Agent scorecards",
      subtitle: rows.length + " of " + d.agents.length + " rows shown",
      flush: true,
      actions: /*#__PURE__*/React.createElement(Button, {
        variant: "secondary",
        size: "sm",
        icon: "group_add"
      }, "Assign audits")
    }, /*#__PURE__*/React.createElement(DataTable, {
      zebra: true,
      caption: "One row per agent, week 34. Coverage is audits completed against audits assigned.",
      columns: [{
        key: "agent",
        label: "Agent",
        min: 170,
        flex: 2
      }, {
        key: "audits",
        label: "Audits",
        unit: "count",
        min: 100,
        align: "right"
      }, {
        key: "score",
        label: "Quality score",
        unit: "%",
        min: 150,
        render: v => /*#__PURE__*/React.createElement(Meter, {
          value: v,
          showValue: true,
          absolute: null,
          tone: v >= 90 ? "success" : "danger",
          label: v.toFixed(1) + "%"
        })
      }, {
        key: "defects",
        label: "Defects",
        unit: "count",
        min: 110,
        align: "right"
      }, {
        key: "movement",
        label: "Movement",
        unit: "pts",
        min: 120,
        align: "right",
        render: v => /*#__PURE__*/React.createElement("span", {
          style: {
            color: v.startsWith("-") ? "var(--text-danger)" : "var(--text-success)",
            fontWeight: 600
          }
        }, v)
      }, {
        key: "state",
        label: "Certification",
        min: 150,
        render: v => /*#__PURE__*/React.createElement(Badge, {
          tone: v.tone
        }, v.label)
      }],
      rows: rows
    })), /*#__PURE__*/React.createElement(DefinitionsPanel, {
      items: d.definitions,
      sources: "Weekly audit export, week 34."
    }));
  }
  Object.assign(window, {
    Agents
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/audit-reporting/Agents.jsx", error: String((e && e.message) || e) }); }

// ui_kits/audit-reporting/Overview.jsx
try { (() => {
(function () {
  const {
    Card,
    StatTile,
    ChartFrame,
    LineChart,
    BarChart,
    BarRow,
    DataTable,
    Badge,
    Alert,
    DefinitionsPanel,
    Switch,
    PercentWithCount
  } = window.NorthstarOpsDesignSystem_7cbced;
  function Overview({
    onExport
  }) {
    const d = window.KIT_DATA;
    const [labels, setLabels] = React.useState(true);
    const totalAudits = 412;
    const maxDefect = Math.max(...d.defects.map(x => x.defects));
    return /*#__PURE__*/React.createElement("div", {
      "data-screen-label": "Weekly overview",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-xl)",
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(Alert, {
      tone: "warning",
      title: "11 audits pending review, 2.7 percent of week 34"
    }, "Pending audits stay out of the quality score until a manager accepts them."), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
        gap: "var(--space-xl)"
      }
    }, d.kpis.map(k => /*#__PURE__*/React.createElement(Card, {
      key: k.label,
      style: {
        height: "100%"
      }
    }, /*#__PURE__*/React.createElement(StatTile, k)))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(340px,1fr))",
        gap: "var(--space-xl)"
      }
    }, /*#__PURE__*/React.createElement(Card, {
      style: {
        height: "100%"
      }
    }, /*#__PURE__*/React.createElement(ChartFrame, {
      title: "Quality score by week",
      subtitle: "IS Chat, weeks 30 to 34, against the 90 percent benchmark",
      series: [{
        label: "Quality score",
        colour: "var(--chart-1)"
      }, {
        label: "Benchmark 90%",
        colour: "var(--chart-axis)"
      }],
      source: "n = 412 audits in week 34. Score = passed weight / total weight x 100.",
      actions: /*#__PURE__*/React.createElement(Switch, {
        label: "Data labels",
        checked: labels,
        onChange: e => setLabels(e.target.checked)
      })
    }, /*#__PURE__*/React.createElement(LineChart, {
      data: d.trend,
      height: 150,
      benchmark: 90,
      benchmarkLabel: "Benchmark 90%",
      format: v => labels ? v.toFixed(1) + "%" : ""
    }))), /*#__PURE__*/React.createElement(Card, {
      style: {
        height: "100%"
      }
    }, /*#__PURE__*/React.createElement(ChartFrame, {
      title: "Certification ladder",
      subtitle: "Where the 412 audited agents sit this week",
      series: d.ladder.map(l => ({
        label: l.label,
        colour: l.colour
      })),
      source: "One agent counted once, at their highest achieved state."
    }, /*#__PURE__*/React.createElement(BarChart, {
      data: d.ladder,
      height: 140,
      format: v => v + " (" + (v / totalAudits * 100).toFixed(1) + "%)"
    })))), /*#__PURE__*/React.createElement(Card, {
      title: "Parameter level defects",
      subtitle: "Week 34, ranked by defect count",
      footnote: /*#__PURE__*/React.createElement(React.Fragment, null, "Total defects 176 across 412 audits. Highest single source: resolution accuracy, ", /*#__PURE__*/React.createElement(PercentWithCount, {
        count: 54,
        total: 412
      }), ".")
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-md)"
      }
    }, d.defects.map(p => /*#__PURE__*/React.createElement(BarRow, {
      key: p.parameter,
      label: p.parameter + " (weight " + p.weight + ")",
      value: p.defects,
      max: maxDefect,
      display: p.defects + " defects",
      share: p.share.toFixed(1) + "%",
      tone: p.share >= 10 ? "var(--red-500)" : p.share >= 5 ? "var(--chart-1)" : "var(--green-500)"
    })))), /*#__PURE__*/React.createElement(Card, {
      title: "Biggest movers",
      subtitle: "Week 34 against week 33, agents with 10 or more audits",
      flush: true
    }, /*#__PURE__*/React.createElement(DataTable, {
      zebra: true,
      caption: "One row per agent. Movement is the change in quality score, in percentage points.",
      columns: [{
        key: "agent",
        label: "Agent",
        min: 170,
        flex: 2
      }, {
        key: "audits",
        label: "Audits",
        unit: "count",
        min: 100,
        align: "right"
      }, {
        key: "score",
        label: "Quality score",
        unit: "%",
        min: 140,
        align: "right",
        render: v => v.toFixed(1)
      }, {
        key: "defects",
        label: "Defects",
        unit: "count",
        min: 110,
        align: "right"
      }, {
        key: "movement",
        label: "Movement",
        unit: "pts",
        min: 120,
        align: "right",
        render: v => /*#__PURE__*/React.createElement("span", {
          style: {
            color: v.startsWith("-") ? "var(--text-danger)" : "var(--text-success)",
            fontWeight: 600
          }
        }, v)
      }, {
        key: "state",
        label: "Certification",
        min: 150,
        render: v => /*#__PURE__*/React.createElement(Badge, {
          tone: v.tone
        }, v.label)
      }],
      rows: d.agents
    })), /*#__PURE__*/React.createElement(DefinitionsPanel, {
      items: d.definitions,
      notes: "Pending audits are excluded from the score until accepted. Agents with fewer than 10 audits are shown but excluded from the movers list.",
      sources: "Weekly audit export, week 34 (18 to 24 August 2026)."
    }));
  }
  Object.assign(window, {
    Overview
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/audit-reporting/Overview.jsx", error: String((e && e.message) || e) }); }

// ui_kits/audit-reporting/Queue.jsx
try { (() => {
(function () {
  const {
    Card,
    DataTable,
    Button,
    IconButton,
    EmptyState,
    Alert,
    Checkbox,
    Accordion,
    Badge,
    DefinitionsPanel
  } = window.NorthstarOpsDesignSystem_7cbced;
  function Queue() {
    const d = window.KIT_DATA;
    const [rows, setRows] = React.useState(d.queue);
    return /*#__PURE__*/React.createElement("div", {
      "data-screen-label": "Review queue",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-xl)",
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(Alert, {
      tone: "info",
      title: rows.length + " of 412 audits await manager acceptance"
    }, "Accepted audits enter the week 34 score immediately. Rejected audits return to the auditor with a reason."), /*#__PURE__*/React.createElement(Card, {
      title: "Pending audits",
      subtitle: "Oldest first",
      flush: true,
      actions: /*#__PURE__*/React.createElement(Button, {
        variant: "secondary",
        size: "sm",
        icon: "done_all",
        onClick: () => setRows([])
      }, "Accept all")
    }, rows.length ? /*#__PURE__*/React.createElement(DataTable, {
      caption: "One row per pending audit. Raised is the date the auditor submitted it.",
      columns: [{
        key: "id",
        label: "Audit ID",
        min: 110
      }, {
        key: "agent",
        label: "Agent",
        min: 160,
        flex: 2
      }, {
        key: "parameter",
        label: "Failed parameter",
        min: 200,
        flex: 2
      }, {
        key: "raised",
        label: "Raised",
        min: 110
      }, {
        key: "auditor",
        label: "Auditor",
        min: 120
      }, {
        key: "actions",
        label: "Action",
        min: 150,
        render: (_, row) => /*#__PURE__*/React.createElement("span", {
          style: {
            display: "flex",
            gap: "var(--space-2xs)",
            flexWrap: "wrap"
          }
        }, /*#__PURE__*/React.createElement(Button, {
          variant: "success",
          size: "sm",
          onClick: () => setRows(r => r.filter(x => x.id !== row.id))
        }, "Accept"), /*#__PURE__*/React.createElement(IconButton, {
          icon: "close",
          label: "Reject " + row.id,
          size: "sm",
          outline: true,
          onClick: () => setRows(r => r.filter(x => x.id !== row.id))
        }))
      }],
      rows: rows
    }) : /*#__PURE__*/React.createElement("div", {
      style: {
        padding: "var(--space-xl)"
      }
    }, /*#__PURE__*/React.createElement(EmptyState, {
      icon: "task_alt",
      title: "Queue clear",
      action: /*#__PURE__*/React.createElement(Button, {
        variant: "secondary",
        size: "sm",
        onClick: () => setRows(d.queue)
      }, "Restore sample rows")
    }, "All 412 week 34 audits have been accepted. The quality score now includes every completed audit."))), /*#__PURE__*/React.createElement(Accordion, {
      title: "Rejection reasons",
      subtitle: "Required when an audit is sent back"
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-sm)"
      }
    }, /*#__PURE__*/React.createElement(Checkbox, {
      label: "Evidence does not support the failed parameter"
    }), /*#__PURE__*/React.createElement(Checkbox, {
      label: "Wrong agent tagged on the interaction"
    }), /*#__PURE__*/React.createElement(Checkbox, {
      label: "Interaction falls outside the audit window"
    }))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: "var(--space-md)",
        flexWrap: "wrap",
        alignItems: "center"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        font: "var(--type-caption)",
        color: "var(--text-muted)"
      }
    }, "Certification states used in this queue:"), /*#__PURE__*/React.createElement(Badge, {
      tone: "audited",
      dot: true
    }, "Audited"), /*#__PURE__*/React.createElement(Badge, {
      tone: "assigned",
      dot: true
    }, "Assigned")), /*#__PURE__*/React.createElement(DefinitionsPanel, {
      items: d.definitions,
      sources: "Weekly audit export, week 34."
    }));
  }
  Object.assign(window, {
    Queue
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/audit-reporting/Queue.jsx", error: String((e && e.message) || e) }); }

// ui_kits/audit-reporting/Shell.jsx
try { (() => {
(function () {
  const {
    NavRail,
    TopBar,
    Logo,
    ExportMenu,
    ThemeToggle,
    Breadcrumbs
  } = window.NorthstarOpsDesignSystem_7cbced;

  /* Desktop chrome per golden rule 4a: the shell scrolls, the rail holds its width. */
  function Shell({
    view,
    onSelect,
    title,
    subtitle,
    crumbs,
    children,
    onExport
  }) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        background: "var(--surface-sunken)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "var(--radius-card)",
        overflowX: "auto",
        overflowY: "hidden",
        boxShadow: "var(--shadow-sm)"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        minWidth: 1280,
        alignItems: "stretch"
      }
    }, /*#__PURE__*/React.createElement(NavRail, {
      active: view,
      onSelect: onSelect,
      header: /*#__PURE__*/React.createElement("div", {
        style: {
          padding: "var(--space-2xs) var(--space-sm) var(--space-md)"
        }
      }, /*#__PURE__*/React.createElement(Logo, {
        variant: "horizontal",
        height: 20,
        assetPath: "../../assets"
      })),
      footer: /*#__PURE__*/React.createElement("div", {
        style: {
          borderTop: "1px solid var(--border-subtle)",
          paddingTop: "var(--space-md)",
          display: "flex",
          alignItems: "center",
          gap: "var(--space-sm)"
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          width: 28,
          height: 28,
          borderRadius: "50%",
          background: "var(--surface-accent-soft)",
          color: "var(--text-accent)",
          display: "grid",
          placeItems: "center",
          font: "var(--font-weight-bold) var(--text-2xs)/1 var(--font-brand)"
        }
      }, "MK"), /*#__PURE__*/React.createElement("span", {
        style: {
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          display: "block",
          font: "var(--type-label)",
          color: "var(--text-heading)"
        }
      }, "Quality team"), /*#__PURE__*/React.createElement("span", {
        style: {
          display: "block",
          font: "var(--type-caption)",
          color: "var(--text-muted)"
        }
      }, "Inside Sales"))),
      groups: [{
        label: "Audit",
        items: [{
          id: "overview",
          label: "Weekly overview",
          icon: "dashboard"
        }, {
          id: "agents",
          label: "Agent scorecards",
          icon: "group",
          badge: 412
        }, {
          id: "queue",
          label: "Review queue",
          icon: "fact_check",
          badge: 11
        }]
      }, {
        label: "Programme",
        items: [{
          id: "capa",
          label: "CAPA register",
          icon: "build_circle"
        }, {
          id: "TrainingAcademy",
          label: "TrainingAcademy",
          icon: "school"
        }]
      }]
    }), /*#__PURE__*/React.createElement("main", {
      style: {
        flex: "1 1 auto",
        minWidth: 780,
        display: "flex",
        flexDirection: "column",
        background: "var(--surface-sunken)"
      }
    }, /*#__PURE__*/React.createElement(TopBar, {
      title: title,
      subtitle: subtitle,
      breadcrumbs: /*#__PURE__*/React.createElement(Breadcrumbs, {
        items: crumbs
      }),
      actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(ExportMenu, {
        onExport: onExport
      }), /*#__PURE__*/React.createElement(ThemeToggle, {
        compact: true
      })),
      style: {
        height: "auto",
        paddingTop: "var(--space-md)",
        paddingBottom: "var(--space-md)"
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        padding: "var(--space-xl)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-xl)",
        minWidth: 0
      }
    }, children))));
  }
  Object.assign(window, {
    Shell
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/audit-reporting/Shell.jsx", error: String((e && e.message) || e) }); }

// ui_kits/audit-reporting/data.js
try { (() => {
window.KIT_DATA = {
  kpis: [{
    label: "Quality score",
    value: "92.4",
    unit: "%",
    delta: "+2.4 pts",
    sub: "381 of 412 audits passed",
    meter: {
      value: 92.4,
      tone: "success"
    }
  }, {
    label: "Audits completed",
    value: "412",
    unit: "audits",
    delta: "+11",
    sub: "97.4 percent of the 423 assigned",
    meter: {
      value: 412,
      max: 423,
      tone: "accent"
    }
  }, {
    label: "Certified agents",
    value: "38",
    unit: "of 412",
    delta: "-3",
    sub: "9.2 percent of the roster",
    meter: {
      value: 38,
      max: 412,
      tone: "info"
    }
  }, {
    label: "Pending review",
    value: "11",
    unit: "audits",
    delta: "+4",
    deltaTone: "danger",
    sub: "2.7 percent of week 34"
  }],
  trend: [{
    label: "W30",
    value: 87.1
  }, {
    label: "W31",
    value: 88.2
  }, {
    label: "W32",
    value: 90.1
  }, {
    label: "W33",
    value: 90.0
  }, {
    label: "W34",
    value: 92.4
  }],
  ladder: [{
    label: "Certified",
    value: 38,
    colour: "var(--cert-certified)"
  }, {
    label: "Distinction",
    value: 61,
    colour: "var(--cert-distinction)"
  }, {
    label: "Completed",
    value: 174,
    colour: "var(--cert-completed)"
  }, {
    label: "Audited",
    value: 96,
    colour: "var(--cert-audited)"
  }, {
    label: "Assigned",
    value: 43,
    colour: "var(--cert-assigned)"
  }],
  defects: [{
    parameter: "Resolution accuracy",
    weight: 25,
    defects: 54,
    share: 13.1
  }, {
    parameter: "Turnaround commitment",
    weight: 20,
    defects: 41,
    share: 10.0
  }, {
    parameter: "Greeting and identification",
    weight: 10,
    defects: 38,
    share: 9.2
  }, {
    parameter: "Compliance script",
    weight: 20,
    defects: 22,
    share: 5.3
  }, {
    parameter: "Closure and next step",
    weight: 15,
    defects: 12,
    share: 2.9
  }, {
    parameter: "Empathy",
    weight: 10,
    defects: 9,
    share: 2.2
  }],
  agents: [{
    agent: "Priya Nair",
    audits: 14,
    score: 96.1,
    defects: 4,
    movement: "+3.2",
    state: {
      tone: "certified",
      label: "Certified"
    }
  }, {
    agent: "Rahul Sharma",
    audits: 12,
    score: 91.2,
    defects: 9,
    movement: "+1.1",
    state: {
      tone: "completed",
      label: "Completed"
    }
  }, {
    agent: "Aisha Khan",
    audits: 15,
    score: 84.7,
    defects: 17,
    movement: "-4.6",
    state: {
      tone: "assigned",
      label: "Assigned"
    }
  }, {
    agent: "Vikram Rao",
    audits: 11,
    score: 93.8,
    defects: 6,
    movement: "+0.4",
    state: {
      tone: "distinction",
      label: "Distinction"
    }
  }, {
    agent: "Sneha Iyer",
    audits: 13,
    score: 88.9,
    defects: 11,
    movement: "-1.8",
    state: {
      tone: "audited",
      label: "Audited"
    }
  }],
  queue: [{
    id: "A-4821",
    agent: "Aisha Khan",
    parameter: "Resolution accuracy",
    raised: "22 Aug",
    auditor: "Danny"
  }, {
    id: "A-4834",
    agent: "Rahul Sharma",
    parameter: "Turnaround commitment",
    raised: "23 Aug",
    auditor: "Danny"
  }, {
    id: "A-4839",
    agent: "Sneha Iyer",
    parameter: "Compliance script",
    raised: "24 Aug",
    auditor: "Meera"
  }],
  definitions: [{
    term: "Quality score",
    definition: "Share of weighted audit parameters passed across all completed audits in the period.",
    formula: "passed weight / total weight x 100"
  }, {
    term: "Defect",
    definition: "A single parameter marked fail inside a completed audit. One audit can carry several defects."
  }, {
    term: "Certified",
    definition: "Three consecutive weeks at or above the 90 percent benchmark with no compliance defect."
  }, {
    term: "Pending review",
    definition: "Audit submitted by the auditor but not yet accepted by the agent's manager. Excluded from the score."
  }]
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/audit-reporting/data.js", error: String((e && e.message) || e) }); }

// ui_kits/itam-login/image-slot.js
try { (() => {
// @ds-adherence-ignore -- omelette starter scaffold (raw elements/hex/px by design)
// Copied omelette starter. Re-running copy_starter_component with this kind overwrites this file with the latest version (page content is unaffected).
/* BEGIN USAGE */
/**
 * <image-slot> — user-fillable image placeholder.
 *
 * Drop this into a deck, mockup, or page wherever a design needs an image.
 * You control the slot's shape; it sizes to its container by default. When the search_stock_photos tool
 * is available, prefill the slot by default — write the photo's URL into
 * src (with credit/credit-href); the user can still fill or replace it
 * by dragging an image file onto it (or clicking to browse). The dropped
 * image persists across reloads via a .image-slots.state.json sidecar —
 * same read-via-fetch / write-via-window.omelette pattern as
 * design_canvas.jsx, so the filled slot shows on share links, downloaded
 * zips, and PPTX export. Outside the omelette runtime the slot is read-only.
 *
 * The sidecar is a SIBLING of the HTML file that uses this component: the
 * read is a document-relative fetch, and the host resolves the bridge's
 * sidecar writes into the previewed file's directory to match (same
 * contract as design_canvas.jsx). Pages in the same directory share one
 * sidecar; keep slot ids distinct across them.
 *
 * Attributes:
 *   id           Persistence key. REQUIRED for the drop to survive reload —
 *                every slot on the page needs a distinct id.
 *   shape        'rect' | 'rounded' | 'circle' | 'pill'   (default 'rounded')
 *                'circle' applies 50% border-radius; on a non-square slot
 *                that's an ellipse — set equal width and height for a true
 *                circle.
 *   radius       Corner radius in px for 'rounded'.       (default 12)
 *   mask         Any CSS clip-path value. Overrides `shape` — use this for
 *                hexagons, blobs, arbitrary polygons.
 *   fit          Initial framing baseline: cover | contain.   (default 'cover')
 *                cover starts the image filling the frame (overflow cropped);
 *                contain starts it fully visible (letterboxed). Either way the
 *                user can always pan/scale from there — double-click, or the
 *                Edit control, enters reframe mode (drag to move, scroll or
 *                corner-handles to scale; Escape / click-out commits). The
 *                crop persists alongside the image in the sidecar.
 *   placeholder  Empty-state caption.                      (default 'Drop an image')
 *   src          Optional initial/fallback image URL. Prefill it with a real
 *                photo via search_stock_photos when that tool is available
 *                (set credit/credit-href from the result). A user drop
 *                overrides it; clearing the drop reveals src again.
 *   credit       Attribution text shown as a small overlay at the
 *                bottom-left of the filled slot. REQUIRED whenever src
 *                points at any Unsplash host (images.unsplash.com,
 *                plus.unsplash.com, …): an Unsplash src with no credit
 *                renders an error tile INSTEAD of the photo (Unsplash
 *                terms forbid showing their photos unattributed). Use the
 *                exact form 'Photo by {photographer name} on Unsplash' —
 *                the overlay then links the name to credit-href and
 *                'Unsplash' to the Unsplash homepage, and links back to
 *                unsplash.com automatically get the required utm referral
 *                params appended at render time. The credit belongs to
 *                the src image, so it only shows while src is what's
 *                displayed — a user-dropped image hides it.
 *   credit-href  Link for the photographer's name in the credit overlay
 *                (their Unsplash profile URL from the stock-photo search
 *                results). http(s) URLs only — anything else renders the
 *                name as plain text.
 *
 * Sizing: the slot fills its container by default (width/height 100%).
 * Put it in a sized wrapper — absolutely positioned, a grid cell, a fixed
 * frame — and it takes exactly that box. When the parent's height is
 * indefinite (ordinary flow), it falls back to full width at a 3:2 aspect
 * ratio instead of collapsing. In a shrink-to-fit parent (a float,
 * width:max-content, an unsized absolute wrapper), percentages have
 * nothing to resolve against — size the slot or its wrapper explicitly
 * there. For a fixed-size slot, set
 * width/height on the element itself (inline style), which overrides the
 * default. When
 * layering content above a slot (full-bleed layouts), make the overlay
 * click-through — pointer-events: none on scrims/text plates, re-enabled
 * on interactive children — so the slot's hover controls stay reachable.
 * Keep the slot's bottom-left corner visually clear as well: the credit
 * overlay renders there, and a dark fade or text plate covering it hides
 * the attribution Unsplash's terms require — end the fade above that
 * corner, or keep it nearly transparent where the credit sits.
 *
 * Usage:
 *   <div style="position:relative;width:100%;height:100%">      <!-- full-bleed: -->
 *     <image-slot id="bg" shape="rect"></image-slot>            <!-- fills the wrapper -->
 *   </div>
 *   <image-slot id="hero"   style="width:800px;height:450px" shape="rounded" radius="20"
 *               placeholder="Drop a hero image"></image-slot>
 *   <image-slot id="avatar" style="width:120px;height:120px" shape="circle"></image-slot>
 *   <image-slot id="kite"   style="width:300px;height:300px"
 *               mask="polygon(50% 0, 100% 50%, 50% 100%, 0 50%)"></image-slot>
 */
/* END USAGE */

(() => {
  const STATE_FILE = '.image-slots.state.json';

  // Unsplash terms require visible attribution wherever their photos
  // display, and every link back to unsplash.com must carry utm referral
  // params. Two render-time rules enforce that here:
  //  - an Unsplash-src slot with NO credit attribute renders an error
  //    tile INSTEAD of the photo (an uncredited Unsplash photo on screen
  //    is itself the terms violation, so it never renders bare);
  //  - rendered credit links pointing at unsplash.com get the referral
  //    params appended when absent (credit-href values live in page
  //    content that can't be edited after the fact).
  // Keep the utm_source value in sync with UTM_SOURCE in
  // platform/web-agent/unsplash.ts — this file is a project-local
  // artifact and cannot import it (equality is pinned by tests).
  const UNSPLASH_HOMEPAGE_HREF = 'https://unsplash.com/?utm_source=claude_design&utm_medium=referral';
  // Host rule mirrors the hotlink validator that admits Unsplash srcs into
  // pages in the first place (cdn$ in unsplash.ts: apex or any subdomain)
  // — Unsplash+ results serve from plus.unsplash.com, not just images.*,
  // and an admitted-but-uncredited photo must error whatever unsplash
  // host it rides on.
  // Trailing-dot FQDNs (images.unsplash.com.) are the same host to the
  // browser but would miss the regex — strip one dot so the check fails
  // CLOSED (unrecognized-but-real Unsplash srcs must error, not render).
  const isUnsplashHost = u => {
    try {
      return /(^|\.)unsplash\.com$/.test(new URL(u, document.baseURI).hostname.replace(/\.$/, ''));
    } catch {
      return false;
    }
  };
  // Render-time referral normalization for links back to Unsplash:
  // appends utm_source/utm_medium when absent, preserves every existing
  // query param, never overwrites an existing utm_source, and passes
  // non-Unsplash URLs through untouched. Input is an ABSOLUTE validated
  // http(s) URL (the credit render funnel resolves + validates first).
  const withReferral = href => {
    try {
      const u = new URL(href);
      if (!/(^|\.)unsplash\.com$/.test(u.hostname.replace(/\.$/, ''))) {
        return href;
      }
      if (!u.searchParams.has('utm_source')) {
        u.searchParams.set('utm_source', 'claude_design');
      }
      if (!u.searchParams.has('utm_medium')) {
        u.searchParams.set('utm_medium', 'referral');
      }
      return u.toString();
    } catch (e) {
      return href;
    }
  };
  // 2× a ~600px slot in a 1920-wide deck — retina-sharp without making the
  // sidecar enormous. A 1200px WebP at q=0.85 is ~150-300KB.
  const MAX_DIM = 1200;
  // Raster formats only. SVG is excluded (can carry script; createImageBitmap
  // on SVG blobs is inconsistent). GIF is excluded because the canvas
  // re-encode keeps only the first frame, so an animated GIF would silently
  // go still — better to reject than surprise.
  const ACCEPT = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];

  // ── Shared sidecar store ────────────────────────────────────────────────
  // One fetch + immediate write-on-change for every <image-slot> on the
  // page. Reads via fetch() so viewing works anywhere the HTML and sidecar
  // are served together; writes go through window.omelette.writeFile, which
  // the host allowlists to *.state.json basenames only.
  const subs = new Set();
  let slots = {};
  // ids explicitly cleared before the sidecar fetch resolved — otherwise
  // the merge below can't tell "never set" from "just deleted" and would
  // resurrect the sidecar's stale value.
  const tombstones = new Set();
  let loaded = false;
  let loadP = null;
  function load() {
    if (loadP) return loadP;
    loadP = fetch(STATE_FILE).then(r => r.ok ? r.json() : null).then(j => {
      // Merge: sidecar loses to any in-memory change that raced ahead of
      // the fetch (drop or clear) so neither is clobbered by hydration.
      if (j && typeof j === 'object') {
        const merged = Object.assign({}, j, slots);
        // A framing-only write that raced ahead of hydration must not
        // drop a user image that's only on disk — inherit u from the
        // sidecar for any in-memory entry that lacks one.
        for (const k in slots) {
          if (merged[k] && !merged[k].u && j[k]) {
            merged[k].u = typeof j[k] === 'string' ? j[k] : j[k].u;
          }
        }
        for (const id of tombstones) delete merged[id];
        slots = merged;
      }
      tombstones.clear();
    }).catch(() => {}).then(() => {
      loaded = true;
      subs.forEach(fn => fn());
    });
    return loadP;
  }

  // Serialize writes so two near-simultaneous drops on different slots
  // can't reorder at the backend and leave the sidecar with only the
  // first. A save requested mid-flight just marks dirty and re-fires on
  // completion with the then-current slots.
  let saving = false;
  let saveDirty = false;
  // Unload-time flush: save()'s serialization defers a mid-RTT re-fire to a
  // .then that never runs in an unloading document, silently dropping a
  // pagehide commit. Post the current slots immediately instead — content
  // is a superset snapshot of any in-flight save's, the write is a
  // whole-file last-writer-wins replace, and postMessage FIFO delivers it
  // to the host after the in-flight one, so a backend-side reorder at
  // worst reproduces the dropped-commit outcome this flush improves on.
  // Guarded on the initial sidecar read: pre-hydration slots can miss
  // other slots' persisted entries, and flushing it would clobber them —
  // that narrow case stays best-effort (the in-memory merge in load()
  // cannot happen in an unloading document anyway).
  function flushNow() {
    if (!loaded) return;
    const w = window.omelette && window.omelette.writeFile;
    if (!w) return;
    try {
      Promise.resolve(w(STATE_FILE, JSON.stringify(slots))).catch(() => {});
    } catch (e) {}
  }
  function save() {
    if (saving) {
      saveDirty = true;
      return;
    }
    const w = window.omelette && window.omelette.writeFile;
    if (!w) return;
    saving = true;
    Promise.resolve(w(STATE_FILE, JSON.stringify(slots))).catch(() => {}).then(() => {
      saving = false;
      if (saveDirty) {
        saveDirty = false;
        save();
      }
    });
  }
  const S_MAX = 5;
  const clampS = s => Math.max(1, Math.min(S_MAX, s));

  // Normalize a stored slot value. Pre-reframe sidecars stored a bare
  // data-URL string; newer ones store {u, s, x, y}. Either shape is valid.
  function getSlot(id) {
    const v = slots[id];
    if (!v) return null;
    return typeof v === 'string' ? {
      u: v,
      s: 1,
      x: 0,
      y: 0
    } : v;
  }
  function setSlot(id, val) {
    if (!id) return;
    if (val) {
      slots[id] = val;
      tombstones.delete(id);
    } else {
      delete slots[id];
      if (!loaded) tombstones.add(id);
    }
    subs.forEach(fn => fn());
    // A drop is rare + high-value — write immediately so nav-away can't lose
    // it. Gate on the initial read so we don't overwrite a sidecar we haven't
    // merged yet; the merge in load() keeps this change once the read lands.
    if (loaded) save();else load().then(save);
  }

  // ── Image downscale ─────────────────────────────────────────────────────
  // Encode through a canvas so the sidecar carries resized bytes, not the
  // raw upload. Longest side is capped at 2× the slot's rendered width
  // (retina) and at MAX_DIM. WebP keeps alpha and is ~10× smaller than PNG
  // for photos, so there's no need for per-image format picking.
  async function toDataUrl(file, targetW) {
    const bitmap = await createImageBitmap(file);
    try {
      const cap = Math.min(MAX_DIM, Math.max(1, Math.round(targetW * 2)) || MAX_DIM);
      const scale = Math.min(1, cap / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
      return canvas.toDataURL('image/webp', 0.85);
    } finally {
      bitmap.close && bitmap.close();
    }
  }

  // ── Custom element ──────────────────────────────────────────────────────
  const stylesheet =
  // Fill the container by default: slots are usually placed inside a
  // sized wrapper (a hero frame, a grid cell, an inset:0 layer) and are
  // expected to take that box — a fixed intrinsic size would render as
  // a small tile in the corner of a full-bleed wrapper instead.
  // aspect-ratio is the companion fallback that keeps a bare slot
  // visible when the parent's height is indefinite: height:100%
  // resolves to auto there, and the ratio then derives height from
  // width instead of letting the slot collapse to zero height.
  // Explicit width/height on the element override all of this.
  // color:inherit (not a fixed near-black): the placeholder chrome —
  // empty-state icon/caption (currentColor) and the dashed ring — must
  // read on dark decks too, and the slide's own text color is the one
  // color guaranteed to contrast with the slide background. The soft
  // look comes from opacity on those parts, not from a baked-in alpha.
  ':host{display:block;position:relative;' + '  font:13px/1.3 system-ui,-apple-system,sans-serif;' + '  width:100%;height:100%;aspect-ratio:3/2}' + '.empty .cap,.empty .sub{opacity:.75}' + '.frame{position:absolute;inset:0;overflow:hidden;background:rgba(127,127,127,.08)}' +
  // .frame img (clipped) and .spill (unclipped ghost + handles) share the
  // same left/top/width/height in frame-%, computed by _applyView(), so the
  // inside-mask crop and the outside-mask spill stay pixel-aligned.
  '.frame img{position:absolute;max-width:none;transform:translate(-50%,-50%);' + '  -webkit-user-drag:none;user-select:none;touch-action:none}' +
  // Reframe mode (double-click): the full image spills past the mask. The
  // spill layer is sized to the IMAGE bounds so its corners are where the
  // resize handles belong. The ghost <img> inside is translucent; the real
  // clipped <img> underneath shows the opaque in-mask crop.
  // popover=manual promotes the spill to the top layer on reframe, so it is
  // not clipped by any overflow:hidden / clip-path / scroll-container
  // ancestor (a plain z-index can't escape overflow clipping). UA popover
  // defaults (inset:0;margin:auto) are reset; _applyView sets viewport px.
  '.spill{position:fixed;margin:0;inset:auto;border:0;padding:0;background:transparent;' + '  overflow:visible;transform:translate(-50%,-50%);z-index:1;cursor:grab;touch-action:none}' + ':host([data-panning]) .spill{cursor:grabbing}' + '.spill .ghost{position:absolute;inset:0;width:100%;height:100%;opacity:.35;' + '  pointer-events:none;-webkit-user-drag:none;user-select:none;' + '  box-shadow:0 0 0 1px rgba(0,0,0,.2),0 12px 32px rgba(0,0,0,.2)}' + '.spill .handle{position:absolute;width:12px;height:12px;border-radius:50%;' + '  background:#fff;box-shadow:0 0 0 1.5px #c96442,0 1px 3px rgba(0,0,0,.3);' + '  transform:translate(-50%,-50%)}' + '.spill .handle[data-c=nw]{left:0;top:0;cursor:nwse-resize}' + '.spill .handle[data-c=ne]{left:100%;top:0;cursor:nesw-resize}' + '.spill .handle[data-c=sw]{left:0;top:100%;cursor:nesw-resize}' + '.spill .handle[data-c=se]{left:100%;top:100%;cursor:nwse-resize}' + ':host([data-reframe]){z-index:10}' + ':host([data-reframe]) .frame{box-shadow:0 0 0 2px #c96442}' + '.empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;' + '  justify-content:center;gap:6px;text-align:center;padding:12px;box-sizing:border-box;' + '  cursor:pointer;user-select:none}' + '.empty svg{opacity:.45}' + '.empty .cap{max-width:90%;font-weight:500;letter-spacing:.01em}' + '.empty .sub{font-size:11px}' + '.empty .sub u{text-underline-offset:2px}' + '.empty:hover .sub{opacity:1}' + ':host([data-over]) .frame{outline:2px solid #c96442;outline-offset:-2px;' + '  background:rgba(201,100,66,.10)}' + '.ring{position:absolute;inset:0;pointer-events:none;border:1.5px dashed currentColor;' + '  opacity:.35;transition:border-color .12s,opacity .12s}' + ':host([data-over]) .ring{border-color:#c96442;opacity:1}' + ':host([data-filled]) .ring{display:none}' +
  // Controls overlay INSIDE the frame, pinned to the top-right corner, so
  // a full-bleed slot in an overflow:hidden container still shows them
  // (the old below-mask placement got clipped). Credit sits bottom-left,
  // so top-right avoids collision. The blurred pill background keeps them
  // legible over the image.
  // The UA [popover] base rule styles the element in EVERY state (only
  // display:none is gated on :not(:popover-open), and the display:flex
  // below overrides that) — so the UA resets live HERE, like .spill's,
  // or the ordinary hover-state strip renders as a bordered Canvas box
  // centered by margin:auto. inset:auto precedes top/right (shorthand).
  '.ctl{position:absolute;inset:auto;top:8px;right:8px;margin:0;border:0;padding:0;' + '  background:transparent;overflow:visible;' + '  display:flex;gap:6px;opacity:0;pointer-events:none;transition:opacity .12s;z-index:2;' + '  white-space:nowrap}' +
  // While reframing, the spill owns the top layer and would swallow every
  // click on the in-frame controls. Promoting .ctl into the top layer
  // ABOVE the spill (shown after it — later popovers stack higher) keeps
  // Edit-as-toggle and Replace clickable mid-reframe. _applyView pins it
  // to the frame's top-right in viewport px (translateX(-100%)
  // right-aligns against the computed left edge); inset:auto clears the
  // base rule's top/right so the inline left/top position it alone.
  '.ctl:popover-open{position:fixed;inset:auto;transform:translateX(-100%)}' + ':host([data-filled][data-editable]:hover) .ctl,:host([data-reframe]) .ctl' + '  {opacity:1;pointer-events:auto}' + '.ctl button{appearance:none;border:0;border-radius:6px;padding:5px 10px;cursor:pointer;' + '  background:rgba(0,0,0,.65);color:#fff;font:11px/1 system-ui,-apple-system,sans-serif;' + '  backdrop-filter:blur(6px)}' + '.ctl button:hover{background:rgba(0,0,0,.8)}' + '.err{position:absolute;left:8px;bottom:8px;right:8px;color:#b3261e;font-size:11px;' + '  background:rgba(255,255,255,.85);padding:4px 6px;border-radius:5px;pointer-events:none}' +
  // Replacement in flight: after a src swap the browser keeps painting
  // the PREVIOUS image until the new one decodes, so a Replace would
  // flash the old photo and then pop. Hide the stale frame (visibility,
  // not display — _applyView geometry still applies) and spin until the
  // new image reports in (load/error clears data-swapping).
  ':host([data-swapping]) .frame img{visibility:hidden}' + '.loading{position:absolute;inset:0;display:none;align-items:center;' + '  justify-content:center;pointer-events:none}' + ':host([data-swapping]) .loading{display:flex}' + '.loading::after{content:"";width:22px;height:22px;border-radius:50%;' + '  border:2px solid rgba(127,127,127,.25);border-top-color:currentColor;' + '  animation:om-slot-spin .7s linear infinite}' + '@keyframes om-slot-spin{to{transform:rotate(360deg)}}' +
  // Reduced motion: the static two-tone ring still reads as "working".
  '@media (prefers-reduced-motion:reduce){.loading::after{animation:none}}' + '.credit{position:absolute;left:6px;bottom:6px;max-width:calc(100% - 12px);display:none;' + '  padding:3px 7px;border-radius:5px;background:rgba(0,0,0,.55);color:#fff;' + '  font:10px/1.2 system-ui,-apple-system,sans-serif;text-decoration:none;' + '  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;backdrop-filter:blur(6px)}' +
  // The credit is a SPAN holding one or two <a>s (Unsplash's prescribed
  // form links the photographer AND Unsplash) — anchors style inline so
  // the overlay reads as one line of text.
  '.credit a{color:inherit;text-decoration:none}' + '.credit a:hover,.credit a:focus-visible{text-decoration:underline}' + ':host([data-filled][data-credit]) .credit{display:block}' +
  // Exports must ship JUST the image — no hover controls, no credit chip
  // (the host marks <html data-om-exporting> for the capture window; the
  // page-level hide script can't reach shadow DOM, this rule can).
  ':host-context([data-om-exporting]) .ctl,' + ':host-context([data-om-exporting]) .credit{display:none !important}' +
  // Print must ship just the image too: the hover-gated controls can be
  // mid-hover when print() fires, and the credit chip is screen chrome —
  // the same rule the capture window gets, keyed on print media instead
  // of the host's data-om-exporting mark (the print path sets no mark).
  '@media print{.ctl,.credit{display:none !important}}' +
  // No export-window mask rules here on purpose: the export capture
  // releases the replacement mask by REMOVING data-swapping (the
  // shadow-root pass in pages/export/shared.ts HIDE_EXPORT_CHROME_SCRIPT)
  // — attribute removal works in every engine (:host-context is
  // Chromium-only), is scoped by construction to slots actually
  // mid-swap, and hides the spinner through the same gate. A masked img
  // would otherwise be silently dropped from PPTX decks (the capture
  // walk skips visibility:hidden imgs).
  // Attribution error tile: REPLACES the photo when an Unsplash src has
  // no credit attribute — rendering the photo uncredited is the terms
  // violation, so the photo must not appear at all.
  // Calm and neutral on purpose (review feedback): the tile informs the
  // user; the fix instructions are machine-facing (usage docblock, tool
  // description, and the turn-end scan's bounce copy name the attributes
  // for the agent).
  '.attr-error{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;' + '  justify-content:center;gap:6px;text-align:center;padding:12px;box-sizing:border-box;' + '  background:#f2f1ef;color:#6e6c66;user-select:none;' + '  font:13px/1.45 system-ui,-apple-system,sans-serif}' + '.attr-error svg{opacity:.55}' + '.attr-error .cap{max-width:92%;font-weight:500;letter-spacing:.01em}' + ':host([data-attribution-error]) .attr-error{display:flex}' + ':host([data-attribution-error]) .ring{display:none}';
  const icon = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' + 'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>' + '<path d="m21 15-5-5L5 21"/></svg>';
  const warnIcon = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' + 'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + '<path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/>' + '<path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
  class ImageSlot extends HTMLElement {
    static get observedAttributes() {
      return ['shape', 'radius', 'mask', 'fit', 'placeholder', 'src', 'id', 'credit', 'credit-href'];
    }

    /** Duplicate-slide hook (called by deck-stage, see its
     *  _remintDuplicateIds): copy this id's stored image, if any, under a
     *  freshly minted key and return that key — so a duplicated slide's
     *  slot keeps its dropped photo instead of reverting to the
     *  placeholder. 'isFree' is the caller's uniqueness check (document
     *  ids); candidates must ALSO be unused in the sidecar, which can
     *  hold keys from other pages sharing the project root. (An EMPTY
     *  slot on another page leaves no sidecar entry, so its id is not
     *  detectable here — a minted key can collide with it and that slot
     *  would show this photo. Same blast radius as two pages reusing an
     *  id by hand, which the shared sidecar already permits.) Returns null
     *  when no id could be minted (caller strips the id, today's
     *  behavior). */
    static cloneSlot(fromId, isFree) {
      if (typeof fromId !== 'string' || !fromId) return null;
      // Pre-hydration the store can't veto candidates or source the copy
      // — degrade to the strip (today's behavior) rather than mint
      // against keys we can't see yet. Any rendered (= droppable) slot
      // means load() has already settled.
      if (!loaded) return null;
      const stem = fromId.replace(/-\d+$/, '') || fromId;
      for (let n = 2; n < 100; n++) {
        const toId = stem + '-' + n;
        if (toId === fromId) continue;
        if (slots[toId] !== undefined) {
          // Reuse a key holding this exact value (bytes AND crop) if no
          // live element here owns it — a duplicate op the host refused
          // after minting leaves such a key behind, and reusing keeps
          // refused retries from accumulating one orphaned copy per
          // attempt. Full equality (not just bytes) so a byte-identical
          // key another PAGE owns with its own crop is stepped past, not
          // adopted or rewritten. (Entries without .u never match.)
          const prev = getSlot(toId);
          const cur = getSlot(fromId);
          if (!(prev && cur && prev.u && prev.u === cur.u && prev.s === cur.s && prev.x === cur.x && prev.y === cur.y && (typeof isFree !== 'function' || isFree(toId)))) continue;
          return toId;
        }
        if (typeof isFree === 'function' && !isFree(toId)) continue;
        const v = getSlot(fromId);
        if (v) setSlot(toId, Object.assign({}, v));
        return toId;
      }
      return null;
    }
    constructor() {
      super();
      // clonable: rail thumbnails deep-clone slides and carry this shadow
      // along; reuse an already-cloned root so upgrade-after-clone works.
      // (Deliberately NOT serializable — a getHTML consumer would embed
      // multi-MB sidecar data-URLs into serialized page HTML.)
      const root = this.shadowRoot || this.attachShadow({
        mode: 'open',
        clonable: true
      });
      // .spill and .ctl sit OUTSIDE .frame so overflow:hidden + border-radius
      // on the frame (circle, pill, rounded) can't clip them.
      const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      root.innerHTML = '<style>' + stylesheet + '</style>' + '<div class="frame" part="frame">' + '  <img part="image" alt="" draggable="false" style="display:none">' + '  <div class="empty" part="empty">' + icon + '    <div class="cap"></div>' + '    <div class="sub">or <u>browse files</u></div></div>' + '  <div class="attr-error" part="attribution-error">' + warnIcon + '    <div class="cap">This photo needs attribution</div></div>' + '  <div class="loading" part="loading"></div>' + '  <div class="ring" part="ring"></div>' + '</div>' + '<span class="credit" part="credit"></span>' + '<div class="spill" popover="manual" data-dc-edit-transparent>' + '  <img class="ghost" alt="" draggable="false">' + '  <div class="handle" data-c="nw"></div><div class="handle" data-c="ne"></div>' + '  <div class="handle" data-c="sw"></div><div class="handle" data-c="se"></div>' + '</div>' + '<div class="ctl" popover="manual" data-dc-edit-transparent><button data-act="replace" title="Replace image">Replace</button>' + '  <button data-act="edit" title="Reframe image">Edit</button></div>' + '<input type="file" accept="' + escapeHtml(ACCEPT.join(',')) + '" hidden>';
      this._frame = root.querySelector('.frame');
      this._ring = root.querySelector('.ring');
      this._img = root.querySelector('.frame img');
      this._empty = root.querySelector('.empty');
      this._cap = root.querySelector('.cap');
      this._sub = root.querySelector('.sub');
      this._spill = root.querySelector('.spill');
      this._ctl = root.querySelector('.ctl');
      this._credit = root.querySelector('.credit');
      this._attrError = root.querySelector('.attr-error');
      // Credit clicks open the link, not browse/reframe.
      this._credit.addEventListener('click', e => e.stopPropagation());
      this._credit.addEventListener('dblclick', e => e.stopPropagation());
      this._ghost = root.querySelector('.ghost');
      this._err = null;
      this._input = root.querySelector('input');
      this._depth = 0;
      this._gen = 0;
      // Encode-in-flight marker (the owning _ingest generation): while set,
      // the same-src "nothing in flight" clear in _render must not fire —
      // the stored value still points at the OLD image until the encode
      // lands, so that clear would unmask the stale image mid-replace.
      this._swapGen = 0;
      // Render-owned swap in flight: set when _render assigns a new src,
      // cleared only by the img's own load/error (or the empty branch).
      // img.complete CANNOT stand in for this — setting src only QUEUES
      // the current-request swap (a microtask), so synchronously after an
      // assignment, complete still reports the OLD settled request. The
      // pick path does exactly that: the host sets src, credit, and
      // credit-href back-to-back in one task, and renders #2/#3 would
      // read the stale complete === true and drop the mask one render
      // after it was set.
      this._loadPending = false;
      // See _render's empty branch: a transient attribution-error wipe of a
      // showing image must make the follow-up render a replacement (spinner),
      // not a first fill (blank frame).
      this._hidShowing = false;
      this._view = {
        s: 1,
        x: 0,
        y: 0
      };
      this._subFn = () => this._render();
      // Shadow-DOM listeners live with the shadow DOM — bound once here so
      // disconnect/reconnect (e.g. React remount) doesn't stack handlers.
      this._empty.addEventListener('click', () => this._input.click());
      root.addEventListener('click', e => {
        const act = e.target && e.target.getAttribute && e.target.getAttribute('data-act');
        if (!act) return;
        // The hidden controls are opacity-0 but still tabbable — without
        // this gate a keyboard user could drive them on a read-only share
        // link (mirrors the dblclick handler's editable gate).
        if (!this.hasAttribute('data-editable')) return;
        if (act === 'replace') {
          this._exitReframe(true);
          // Host-owned picker (Unsplash modal; it also offers local import).
          this.dispatchEvent(new CustomEvent('image-slot:pick', {
            bubbles: true,
            composed: true,
            detail: {
              id: this.id || null
            }
          }));
        }
        if (act === 'edit') {
          if (!this._reframes()) return;
          if (this.hasAttribute('data-reframe')) this._exitReframe(true);else this._enterReframe();
        }
      });
      this._input.addEventListener('change', () => {
        const f = this._input.files && this._input.files[0];
        if (f) this._ingest(f);
        this._input.value = '';
      });
      // naturalWidth/Height aren't known until load — re-apply so the cover
      // baseline is computed from real dimensions, not the 100%×100% fallback.
      // load/error also release the replacement-in-flight mask (via the
      // single discipline in _releaseMask): the swap is only revealed once
      // the new image can actually paint (on error the frame shows its
      // background, same as a fresh slot with a broken src).
      this._img.addEventListener('load', () => {
        this._loadPending = false;
        this._releaseMask(true);
        this._applyView();
      });
      this._img.addEventListener('error', () => {
        this._loadPending = false;
        this._releaseMask(true);
      });
      // Gated only on editable — any filled slot can be repositioned/scaled,
      // regardless of fit. Share links (no writeFile) stay static.
      this.addEventListener('dblclick', e => {
        if (!this.hasAttribute('data-editable') || !this._reframes()) return;
        e.preventDefault();
        if (this.hasAttribute('data-reframe')) this._exitReframe(true);else this._enterReframe();
      });
      // Pan + resize both originate on the spill layer. A handle pointerdown
      // drives an aspect-locked resize anchored at the opposite corner; any
      // other pointerdown on the spill pans. Offsets are frame-% so a
      // reframed slot survives responsive resize / PPTX export.
      this._spill.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !this.hasAttribute('data-reframe')) return;
        e.preventDefault();
        e.stopPropagation();
        this._spill.setPointerCapture(e.pointerId);
        const rect = this.getBoundingClientRect();
        const fw = rect.width || 1,
          fh = rect.height || 1;
        const corner = e.target.getAttribute && e.target.getAttribute('data-c');
        let move;
        if (corner) {
          // Resize about the OPPOSITE corner. Viewport-px throughout (rect
          // fw/fh, not clientWidth) so the math survives a transform:scale()
          // ancestor — deck_stage renders slides scaled-to-fit.
          const iw = this._img.naturalWidth || 1,
            ih = this._img.naturalHeight || 1;
          const contain = (this.getAttribute('fit') || 'cover').toLowerCase() === 'contain';
          const base = contain ? Math.min(fw / iw, fh / ih) : Math.max(fw / iw, fh / ih);
          const sx = corner.includes('e') ? 1 : -1;
          const sy = corner.includes('s') ? 1 : -1;
          const s0 = this._view.s;
          const w0 = iw * base * s0,
            h0 = ih * base * s0;
          const cx0 = (50 + this._view.x) / 100 * fw;
          const cy0 = (50 + this._view.y) / 100 * fh;
          const ox = cx0 - sx * w0 / 2,
            oy = cy0 - sy * h0 / 2;
          const diag0 = Math.hypot(w0, h0);
          const ux = sx * w0 / diag0,
            uy = sy * h0 / diag0;
          move = ev => {
            const proj = (ev.clientX - rect.left - ox) * ux + (ev.clientY - rect.top - oy) * uy;
            const s = clampS(s0 * proj / diag0);
            const d = diag0 * s / s0;
            this._view.s = s;
            this._view.x = (ox + ux * d / 2) / fw * 100 - 50;
            this._view.y = (oy + uy * d / 2) / fh * 100 - 50;
            this._clampView();
            this._applyView();
          };
        } else {
          this.setAttribute('data-panning', '');
          const start = {
            px: e.clientX,
            py: e.clientY,
            x: this._view.x,
            y: this._view.y
          };
          move = ev => {
            this._view.x = start.x + (ev.clientX - start.px) / fw * 100;
            this._view.y = start.y + (ev.clientY - start.py) / fh * 100;
            this._clampView();
            this._applyView();
          };
        }
        const up = () => {
          try {
            this._spill.releasePointerCapture(e.pointerId);
          } catch {}
          this._spill.removeEventListener('pointermove', move);
          this._spill.removeEventListener('pointerup', up);
          this._spill.removeEventListener('pointercancel', up);
          this.removeAttribute('data-panning');
          this._dragUp = null;
        };
        // Stashed so _exitReframe (Escape / outside-click mid-drag) can
        // tear the capture + listeners down synchronously.
        this._dragUp = up;
        this._spill.addEventListener('pointermove', move);
        this._spill.addEventListener('pointerup', up);
        this._spill.addEventListener('pointercancel', up);
      });
      // Wheel zoom stays available inside reframe mode as a trackpad nicety —
      // zooms toward the cursor (offset' = cursor·(1-k) + offset·k).
      this.addEventListener('wheel', e => {
        if (!this.hasAttribute('data-reframe')) return;
        e.preventDefault();
        const r = this.getBoundingClientRect();
        const cx = (e.clientX - r.left) / r.width * 100 - 50;
        const cy = (e.clientY - r.top) / r.height * 100 - 50;
        const prev = this._view.s;
        const next = clampS(prev * Math.pow(1.0015, -e.deltaY));
        if (next === prev) return;
        const k = next / prev;
        this._view.s = next;
        this._view.x = cx * (1 - k) + this._view.x * k;
        this._view.y = cy * (1 - k) + this._view.y * k;
        this._clampView();
        this._applyView();
      }, {
        passive: false
      });
    }
    connectedCallback() {
      // Warn once per page — an id-less slot works for the session but
      // cannot persist, and two id-less slots would share nothing.
      if (!this.id && !ImageSlot._warned) {
        ImageSlot._warned = true;
        console.warn('<image-slot> without an id will not persist its dropped image.');
      }
      this.addEventListener('dragenter', this);
      this.addEventListener('dragover', this);
      this.addEventListener('dragleave', this);
      this.addEventListener('drop', this);
      subs.add(this._subFn);
      // The host may inject window.omelette.writeFile AFTER the first render;
      // re-render on hover so the editable-gated controls reliably appear.
      this.addEventListener('pointerenter', this._subFn);
      // width%/height% in _applyView encode the frame aspect at call time —
      // a host resize (responsive grid, pane divider) would stretch the
      // image until the next _render. Re-render on size change: _render()
      // re-seeds _view from stored before clamp/apply, so a shrink→grow
      // cycle round-trips instead of ratcheting x/y toward the narrower
      // frame's clamp range.
      this._ro = new ResizeObserver(() => this._render());
      this._ro.observe(this);
      load();
      this._render();
    }
    disconnectedCallback() {
      subs.delete(this._subFn);
      this.removeEventListener('pointerenter', this._subFn);
      this.removeEventListener('dragenter', this);
      this.removeEventListener('dragover', this);
      this.removeEventListener('dragleave', this);
      this.removeEventListener('drop', this);
      if (this._ro) {
        this._ro.disconnect();
        this._ro = null;
      }
      // commit=false: a disconnect is not a user intent — committing here
      // would persist whatever half-finished drag a React remount or DOM
      // splice happened to interrupt. Deliberate exits commit on their own
      // paths (Escape/click-out/toggle), and unloads commit via pagehide.
      this._exitReframe(false);
    }
    _enterReframe() {
      if (this.hasAttribute('data-reframe')) return;
      this.setAttribute('data-reframe', '');
      this._signalReframe(true);
      // Best-effort commit when the document unloads mid-reframe (a host
      // navigation racing the enter signal, a manual reload, tab close):
      // the sidecar write rides the host bridge, which outlives this
      // document, so the crop survives even though the mode dies with the
      // DOM. Held on the instance so _exitReframe detaches exactly what
      // was attached.
      this._pagehide = () => {
        this._exitReframe(true);
        flushNow();
      };
      window.addEventListener('pagehide', this._pagehide);
      // Promote spill to the top layer, then keep it pinned over the frame:
      // scroll/resize cover the common cases, and a per-frame rect check
      // catches layout shifts that fire neither (an image above finishing
      // load, streamed DOM pushing the slot down, an ancestor transform
      // change) so the overlay can't detach from the frame.
      try {
        this._spill.showPopover();
      } catch {}
      // After the spill, so the controls stack above it in the top layer.
      try {
        this._ctl.showPopover();
      } catch {}
      this._reposition = () => {
        if (this.hasAttribute('data-reframe')) this._applyView();
      };
      window.addEventListener('scroll', this._reposition, true);
      window.addEventListener('resize', this._reposition);
      this._lastRect = '';
      this._watch = () => {
        if (!this.hasAttribute('data-reframe')) return;
        const r = this.getBoundingClientRect();
        const key = r.left + ',' + r.top + ',' + r.width + ',' + r.height;
        if (key !== this._lastRect) {
          this._lastRect = key;
          this._applyView();
        }
        this._watchId = requestAnimationFrame(this._watch);
      };
      this._watchId = requestAnimationFrame(this._watch);
      this._applyView();
      // Close on click outside (the spill handler stopPropagation()s so
      // in-image drags don't reach this) and on Escape. Listeners are held
      // on the instance so _exitReframe / disconnectedCallback can detach
      // exactly what was attached.
      this._outside = e => {
        if (e.composedPath && e.composedPath().includes(this)) return;
        this._exitReframe(true);
      };
      this._esc = e => {
        if (e.key === 'Escape') this._exitReframe(true);
      };
      document.addEventListener('pointerdown', this._outside, true);
      document.addEventListener('keydown', this._esc, true);
    }
    _exitReframe(commit) {
      if (!this.hasAttribute('data-reframe')) return;
      if (this._dragUp) this._dragUp();
      this.removeAttribute('data-reframe');
      this.removeAttribute('data-panning');
      if (this._outside) document.removeEventListener('pointerdown', this._outside, true);
      if (this._esc) document.removeEventListener('keydown', this._esc, true);
      this._outside = this._esc = null;
      if (this._reposition) {
        window.removeEventListener('scroll', this._reposition, true);
        window.removeEventListener('resize', this._reposition);
        this._reposition = null;
      }
      if (this._watchId) {
        cancelAnimationFrame(this._watchId);
        this._watchId = 0;
      }
      if (this._pagehide) {
        window.removeEventListener('pagehide', this._pagehide);
        this._pagehide = null;
      }
      try {
        this._spill.hidePopover();
      } catch {}
      try {
        this._ctl.hidePopover();
      } catch {}
      this._ctl.style.left = '';
      this._ctl.style.top = '';
      if (commit) this._commitView();
      this._signalReframe(false);
    }

    // Reframe state lives only in this DOM until commit, invisible to the
    // host's dirty signals — announce enter/exit so the host can hold
    // auto-reloads for exactly the gesture (the guest bundle forwards
    // image-slot:reframe to the host as imageSlotReframe). Dispatched on
    // the element (composed, so it escapes shadow roots) while connected;
    // a disconnected exit (disconnectedCallback) falls back to document so
    // the host still hears it.
    _signalReframe(active) {
      const target = this.isConnected ? this : document;
      target.dispatchEvent(new CustomEvent('image-slot:reframe', {
        bubbles: true,
        composed: true,
        detail: {
          active: active,
          id: this.id || null
        }
      }));
    }

    // Public: host's "Import from computer" calls this to run local browse.
    openFilePicker() {
      this._exitReframe(true);
      this._input.click();
    }

    // A src write is a newer intent for this slot's content — the host
    // pick path (setImageSlotImage) or an agent edit — so it must win
    // over any encode still in flight from an earlier drop: left live,
    // that encode lands later, passes _ingest's gen guard, and its
    // setSlot silently overwrites the pick (the stored value shadows
    // src in _render). Bumping _gen kills the encode before its own
    // _swapGen clear runs, so clear the dead claim here too — otherwise
    // _releaseMask (gated on !_swapGen) never fires and the pick's
    // spinner is stranded. src ONLY: the pick sets credit/credit-href
    // in the same task, and clearing _swapGen on those would let the
    // same-src branch unmask the old image mid-encode.
    attributeChangedCallback(name, oldVal, newVal) {
      if (name === 'src' && oldVal !== newVal) {
        this._gen++;
        this._swapGen = 0;
      }
      if (this.shadowRoot) this._render();
    }

    // handleEvent — one listener object for all four drag events keeps the
    // add/remove symmetric and the depth counter correct.
    handleEvent(e) {
      if (e.type === 'dragenter' || e.type === 'dragover') {
        // Without preventDefault the browser never fires 'drop'.
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        if (e.type === 'dragenter') this._depth++;
        this.setAttribute('data-over', '');
      } else if (e.type === 'dragleave') {
        // dragenter/leave fire for every descendant crossing — count depth
        // so hovering the icon inside the empty state doesn't flicker.
        if (--this._depth <= 0) {
          this._depth = 0;
          this.removeAttribute('data-over');
        }
      } else if (e.type === 'drop') {
        e.preventDefault();
        e.stopPropagation();
        this._depth = 0;
        this.removeAttribute('data-over');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) this._ingest(f);
      }
    }
    async _ingest(file) {
      this._setError(null);
      if (!file || ACCEPT.indexOf(file.type) < 0) {
        this._setError('Drop a PNG, JPEG, WebP, or AVIF image.');
        return;
      }
      // toDataUrl can take hundreds of ms on a large photo. A Clear or a
      // newer drop during that window would be clobbered when this await
      // resumes — bump + capture a generation so stale encodes bail.
      const gen = ++this._gen;
      // Replacing a shown image: surface the swap through the encode too,
      // not just the decode — otherwise the old photo sits there with no
      // feedback while the canvas re-encode runs. An empty slot keeps its
      // placeholder (no spinner) until the encode lands, as before.
      // _swapGen guards the mask against re-renders DURING the encode
      // (pointerenter, ResizeObserver, another slot's store write): the
      // stored value still resolves to the old image there, so _render's
      // same-src clear would otherwise unmask it mid-replace.
      if (this.hasAttribute('data-filled')) {
        this.setAttribute('data-swapping', '');
        this._swapGen = gen;
      }
      try {
        const w = this.clientWidth || this.offsetWidth || MAX_DIM;
        const url = await toDataUrl(file, w);
        if (gen !== this._gen) return;
        // Only exit reframe once the new image is in hand — a rejected type
        // or decode failure leaves the in-progress crop untouched.
        this._exitReframe(false);
        // Clear BEFORE setSlot: its synchronous re-render must see no
        // pending encode, so a byte-identical re-upload (same data URL, no
        // load event coming) still clears the mask via the complete branch.
        this._swapGen = 0;
        const val = {
          u: url,
          s: 1,
          x: 0,
          y: 0
        };
        setSlot(this.id || '', val);
        // Keep a session-local copy for id-less slots so the drop still
        // shows, even though it cannot persist.
        if (!this.id) {
          this._local = val;
          this._render();
        }
      } catch (err) {
        if (gen !== this._gen) return;
        this._swapGen = 0;
        // Reveal the kept old image — unless another replacement (a
        // remote pick's src swap) is still in flight, in which case the
        // mask stays until THAT image settles (its load/error releases).
        this._releaseMask();
        this._setError('Could not read that image.');
        console.warn('<image-slot> ingest failed:', err);
      }
    }
    _setError(msg) {
      if (this._err) {
        this._err.remove();
        this._err = null;
      }
      if (!msg) return;
      const d = document.createElement('div');
      d.className = 'err';
      d.textContent = msg;
      this.shadowRoot.appendChild(d);
      this._err = d;
      setTimeout(() => {
        if (this._err === d) {
          d.remove();
          this._err = null;
        }
      }, 3000);
    }

    // Reframing (pan/resize) is available on any filled slot — the user can
    // always reposition/scale. `fit` only sets the initial baseline (see
    // _geom): contain starts fully-visible, cover starts frame-filling.
    _reframes() {
      return this.hasAttribute('data-filled');
    }

    // The single release discipline for the replacement-in-flight mask
    // (data-swapping). The mask comes off only when BOTH hold:
    //  - no encode is pending (_swapGen) — mid-encode the stored value
    //    still resolves to the old image, so any reveal paints it;
    //  - the frame img has settled on its current src — an unsettled src
    //    means some replacement is still in flight (e.g. a remote pick),
    //    whoever started it, and revealing would paint the previous
    //    frame. The load/error listeners pass settled=true (the event IS
    //    the settlement signal, per spec complete is true by then);
    //    other callers rely on the complete flag (covers loaded AND
    //    failed).
    // Every release path funnels through here EXCEPT _render's empty
    // branch (the img is being cleared — nothing will ever settle).
    _releaseMask(settled) {
      if (!this._swapGen && !this._loadPending && (settled || this._img.complete)) {
        this.removeAttribute('data-swapping');
      }
    }

    // Baseline geometry, shared by clamp/apply/resize. `base` is the scale at
    // view-scale s=1: cover = fill the frame (overflow on the looser axis),
    // contain = fit fully inside (letterboxed). Zooming a contain image past
    // s where it overflows naturally becomes a crop. Null until the img has
    // loaded (naturalWidth is 0 before that) or when the slot has no layout
    // box — ResizeObserver fires with a 0×0 rect under display:none, and
    // clamping against a degenerate 1×1 frame would silently pull the stored
    // pan toward zero.
    _geom() {
      const iw = this._img.naturalWidth,
        ih = this._img.naturalHeight;
      const fw = this.clientWidth,
        fh = this.clientHeight;
      if (!iw || !ih || !fw || !fh) return null;
      const contain = (this.getAttribute('fit') || 'cover').toLowerCase() === 'contain';
      const base = contain ? Math.min(fw / iw, fh / ih) : Math.max(fw / iw, fh / ih);
      return {
        iw,
        ih,
        fw,
        fh,
        base
      };
    }
    _clampView() {
      // Pan range on each axis is half the overflow past the frame edge.
      const g = this._geom();
      if (!g) return;
      const mx = Math.max(0, (g.iw * g.base * this._view.s / g.fw - 1) * 50);
      const my = Math.max(0, (g.ih * g.base * this._view.s / g.fh - 1) * 50);
      this._view.x = Math.max(-mx, Math.min(mx, this._view.x));
      this._view.y = Math.max(-my, Math.min(my, this._view.y));
    }
    _applyView() {
      const g = this._geom();
      // Top-layer controls: pin to the frame's top-right in viewport px
      // (the same 8px inset as the in-frame layout; unscaled — top-layer UI
      // reads as chrome, not page content). BEFORE the geometry branch:
      // placement needs only the frame rect, and a not-yet-loaded or broken
      // src must not leave the promoted strip floating unpositioned. Gated
      // on the popover actually being open: without the Popover API,
      // showPopover() threw (swallowed in _enterReframe), .ctl stays in
      // its in-frame absolute layout, and viewport-px coordinates would
      // shove it off-frame — and matches(':popover-open') itself throws
      // there (unknown pseudo-class), hence the try/catch.
      if (this.hasAttribute('data-reframe')) {
        let onTop = false;
        try {
          onTop = this._ctl.matches(':popover-open');
        } catch {}
        if (onTop) {
          const r = this.getBoundingClientRect();
          this._ctl.style.left = r.right - 8 + 'px';
          this._ctl.style.top = r.top + 8 + 'px';
        }
      }
      if (!g) {
        // Dimensions not known yet (before img load) — centered fit so there
        // is no flash of an unpositioned image before the geometry lands.
        const contain = (this.getAttribute('fit') || 'cover').toLowerCase() === 'contain';
        this._img.style.width = '100%';
        this._img.style.height = '100%';
        this._img.style.left = '50%';
        this._img.style.top = '50%';
        this._img.style.objectFit = contain ? 'contain' : 'cover';
        return;
      }
      // Baseline (cover-fill or contain-fit) × view scale. Width/height and
      // left/top are all frame-% — depends only on the frame aspect ratio, so
      // a responsive resize keeps the same crop. The spill layer mirrors the
      // same box so its corners = image corners.
      const k = g.base * this._view.s;
      const w = g.iw * k / g.fw * 100 + '%';
      const h = g.ih * k / g.fh * 100 + '%';
      const l = 50 + this._view.x + '%';
      const t = 50 + this._view.y + '%';
      this._img.style.width = w;
      this._img.style.height = h;
      this._img.style.left = l;
      this._img.style.top = t;
      this._img.style.objectFit = '';
      if (this.hasAttribute('data-reframe')) {
        // Top-layer spill: position in viewport px over the frame. The top
        // layer escapes ancestor transforms entirely, so EVERY term must be
        // in viewport units: getBoundingClientRect gives the frame's scaled
        // origin AND size, and the rect/layout ratio rescales the ghost —
        // sizing from layout px alone renders it 1/scale too large under a
        // scaled deck slide. Inner ghost + handles stay box-relative.
        const r = this.getBoundingClientRect();
        const sx = g.fw ? r.width / g.fw : 1;
        const sy = g.fh ? r.height / g.fh : 1;
        this._spill.style.width = g.iw * k * sx + 'px';
        this._spill.style.height = g.ih * k * sy + 'px';
        this._spill.style.left = r.left + (50 + this._view.x) / 100 * r.width + 'px';
        this._spill.style.top = r.top + (50 + this._view.y) / 100 * r.height + 'px';
      }
    }
    _commitView() {
      const v = {
        s: this._view.s,
        x: this._view.x,
        y: this._view.y
      };
      if (this._userUrl) v.u = this._userUrl;
      // Framing-only (no u) persists too so an author-src slot remembers its
      // crop; clearing the sidecar still falls through to src=.
      if (this.id) setSlot(this.id, v);else {
        this._local = v;
      }
    }
    _render() {
      // Shape / mask. Presets use border-radius so the dashed ring can
      // follow the rounded outline; clip-path is only applied for an
      // explicit `mask` (the ring is hidden there since a rectangle
      // dashed border chopped by an arbitrary polygon looks broken).
      const mask = this.getAttribute('mask');
      const shape = (this.getAttribute('shape') || 'rounded').toLowerCase();
      let radius = '';
      if (shape === 'circle') radius = '50%';else if (shape === 'pill') radius = '9999px';else if (shape === 'rounded') {
        const n = parseFloat(this.getAttribute('radius'));
        radius = (Number.isFinite(n) ? n : 12) + 'px';
      }
      this._frame.style.borderRadius = mask ? '' : radius;
      this._frame.style.clipPath = mask || '';
      this._ring.style.borderRadius = mask ? '' : radius;
      this._ring.style.display = mask ? 'none' : '';

      // Controls and reframe entry gate on this so share links stay read-only.
      const editable = !!(window.omelette && window.omelette.writeFile);
      this.toggleAttribute('data-editable', editable);
      this._sub.style.display = editable ? '' : 'none';

      // Content. The sidecar is also writable by the agent's write_file
      // tool, so its value isn't guaranteed canvas-originated — only accept
      // data:image/ URLs from it. The `src` attribute is author-controlled
      // (Claude wrote it into the HTML) so it passes through unchanged.
      let stored = this.id ? getSlot(this.id) : this._local;
      if (stored && stored.u && !/^data:image\//i.test(stored.u)) stored = null;
      const srcAttr = this.getAttribute('src') || '';
      this._userUrl = stored && stored.u || null;
      const url = this._userUrl || srcAttr;
      // Don't clobber an in-flight reframe with a store-triggered re-render.
      if (!this.hasAttribute('data-reframe')) {
        this._view = {
          s: stored && Number.isFinite(stored.s) ? clampS(stored.s) : 1,
          x: stored && Number.isFinite(stored.x) ? stored.x : 0,
          y: stored && Number.isFinite(stored.y) ? stored.y : 0
        };
      }
      this._cap.textContent = this.getAttribute('placeholder') || 'Drop an image';
      // Toggle via style.display — the [hidden] attribute alone loses to
      // the display:flex / display:block rules in the stylesheet above.
      // An Unsplash src with no credit attribute must NOT render — showing
      // the photo uncredited is the Unsplash-terms violation itself. The
      // error tile replaces the photo until the credit is written. A
      // user-dropped image is the user's own content and always renders.
      // Trimmed: credit is agent/user-editable content, and a whitespace-
      // only value must count as missing — otherwise it would suppress the
      // error tile AND render an empty credit box (no text, no links),
      // exactly the unattributed state this gate exists to prevent.
      const credit = (this.getAttribute('credit') || '').trim();
      const attrError = !!(!credit && !this._userUrl && srcAttr && isUnsplashHost(srcAttr));
      this.toggleAttribute('data-attribution-error', attrError);
      if (url && !attrError) {
        const prev = this._img.getAttribute('src');
        if (prev !== url) {
          // Replacing an already-shown image: mark the swap BEFORE setting
          // src so the stale frame is never revealed (see the data-swapping
          // stylesheet rules). First fill (prev empty) keeps the existing
          // placeholder-until-load behavior — no spinner. _hidShowing
          // covers the pick path's transient attribution-error wipe: prev
          // is gone, but an image WAS showing, so this is a replacement.
          if (prev || this._hidShowing) this.setAttribute('data-swapping', '');
          // Mark the swap BEFORE assigning src: complete keeps reporting
          // the old settled request until the browser's
          // update-the-image-data microtask runs, so same-task re-renders
          // (the pick path's credit/credit-href setAttributes) need this
          // flag, not complete, to know a load is in flight.
          this._loadPending = true;
          this._img.src = url;
          this._ghost.src = url;
        } else {
          // Same-src re-render — release if settled, so an ingest-set
          // spinner can't stick after a byte-identical re-upload (same
          // data URL, no further load event ever fires).
          this._releaseMask();
        }
        this._hidShowing = false;
        this._img.style.display = 'block';
        this._empty.style.display = 'none';
        this.setAttribute('data-filled', '');
        this._clampView();
        this._applyView();
      } else {
        this.removeAttribute('data-swapping');
        // The src is being removed — no load/error will ever fire for it.
        this._loadPending = false;
        // A transient attribution-error wipe of a showing image happens on
        // the pick path: the host sets src one setAttribute before credit,
        // so render N hides the old image (attrError) and render N+1
        // restores a URL. Remember the wipe so that restore renders as a
        // replacement (spinner), not a first fill (blank frame).
        this._hidShowing = attrError && !!this._img.getAttribute('src');
        this._img.style.display = 'none';
        this._img.removeAttribute('src');
        this._ghost.removeAttribute('src');
        // The error tile owns the blocked-photo state; .empty stays for
        // the genuinely-empty slot.
        this._empty.style.display = attrError ? 'none' : 'flex';
        this.removeAttribute('data-filled');
      }

      // Credit belongs to the author src, so a user drop hides it.
      // textContent + the http(s)-only funnel keep external strings inert.
      const showCredit = !!(url && credit && !this._userUrl && !attrError);
      this._credit.textContent = '';
      if (showCredit) {
        // Validate once (resolved against the document, http(s) only),
        // then append the terms-required utm referral params to links
        // that point back at unsplash.com.
        let href = '';
        const rawHref = this.getAttribute('credit-href') || '';
        if (rawHref) {
          try {
            const u = new URL(rawHref, document.baseURI);
            if (u.protocol === 'http:' || u.protocol === 'https:') {
              href = withReferral(u.href);
            }
          } catch {}
        }
        const mkLink = (text, linkHref) => {
          const a = document.createElement('a');
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
          a.setAttribute('href', linkHref);
          a.textContent = text;
          return a;
        };
        // Unsplash's prescribed credit is TWO links — the photographer's
        // name to their profile (credit-href) and 'Unsplash' to the
        // homepage. Render that split whenever the text has the canonical
        // shape; other text keeps the legacy single-link rendering.
        const m = /^Photo by (.+) on Unsplash$/.exec(credit);
        if (m) {
          this._credit.appendChild(document.createTextNode('Photo by '));
          this._credit.appendChild(href ? mkLink(m[1], href) : document.createTextNode(m[1]));
          this._credit.appendChild(document.createTextNode(' on '));
          this._credit.appendChild(mkLink('Unsplash', UNSPLASH_HOMEPAGE_HREF));
        } else if (href) {
          this._credit.appendChild(mkLink(credit, href));
        } else {
          this._credit.textContent = credit;
        }
      }
      this.toggleAttribute('data-credit', showCredit);
    }
  }
  if (!customElements.get('image-slot')) {
    customElements.define('image-slot', ImageSlot);
  }
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/itam-login/image-slot.js", error: String((e && e.message) || e) }); }

// ui_kits/itam-ItOpsLead/Dashboard.jsx
try { (() => {
(function () {
  const {
    Badge,
    Icon,
    BarRow,
    EmptyState,
    Button
  } = window.NorthstarOpsDesignSystem_7cbced;
  const L = window.ITAM_LIB;
  function Unknown() {
    return /*#__PURE__*/React.createElement("span", {
      className: "unk",
      title: "Blank in the source workbook"
    }, "unknown");
  }
  function Section({
    label,
    children,
    id
  }) {
    return /*#__PURE__*/React.createElement("section", {
      className: "sec",
      id: id
    }, /*#__PURE__*/React.createElement("div", {
      className: "lab"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-tick"
    }), /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, label)), /*#__PURE__*/React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, children));
  }
  function Dashboard({
    rows,
    confs,
    state,
    onGoReconcile
  }) {
    const V = rows.map(r => L.verified(r, confs));
    const total = V.length;
    const active = V.filter(v => v.status === "active");
    const awaiting = V.filter(v => !(confs[v.id] || []).length);
    const laptops = V.filter(v => v.category === "laptop");
    const configs = {};
    laptops.forEach(v => {
      const k = L.config(v);
      configs[k] = (configs[k] || 0) + 1;
    });
    const configRows = Object.keys(configs).map(k => ({
      k,
      n: configs[k]
    })).sort((a, b) => b.n - a.n || a.k.localeCompare(b.k));
    const buckets = ["person", "office", "lab", "pool", "store", "unassigned"];
    const bucketLabel = {
      person: "Assigned to a person",
      office: "Office",
      lab: "Lab",
      pool: "Loaner pool",
      store: "IT store",
      unassigned: "Unassigned, no location"
    };
    const custody = {};
    buckets.forEach(b => custody[b] = 0);
    V.forEach(v => custody[L.custody(v)]++);
    const custodyMax = Math.max(1, ...buckets.map(b => custody[b]));
    const statuses = {};
    V.forEach(v => {
      statuses[v.status] = (statuses[v.status] || 0) + 1;
    });
    const statusRows = Object.keys(statuses).map(k => ({
      k,
      n: statuses[k]
    })).sort((a, b) => b.n - a.n);
    const allowed = window.ITAM.statuses;
    if (state === "loading") return /*#__PURE__*/React.createElement("div", {
      className: "stateblock",
      role: "status",
      "aria-live": "polite"
    }, /*#__PURE__*/React.createElement("span", {
      className: "spin"
    }), "Reading ", window.ITAM.workbook);
    if (state === "error") return /*#__PURE__*/React.createElement("div", {
      className: "stateblock err",
      role: "alert"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "circle-alert",
      size: 16
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Import failed."), " ", window.ITAM.workbook, " could not be parsed at sheet \"Laptops\", row 9. The last good import from 08 Sep is still shown in Reconciliation. Retry the import or open the workbook and fix row 9."), /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "sm",
      icon: "refresh-cw"
    }, "Retry import"));
    if (state === "empty" || total === 0) return /*#__PURE__*/React.createElement(EmptyState, {
      icon: "inbox",
      title: "No rows imported yet",
      action: /*#__PURE__*/React.createElement(Button, {
        variant: "primary",
        size: "sm",
        icon: "upload"
      }, "Import workbook")
    }, "Upload the ITAM master workbook. Every figure on this page is computed from its rows.");
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
      className: "gr-answer"
    }, /*#__PURE__*/React.createElement("strong", null, active.length, " of ", total), " registered assets are active (", L.pct(active.length, total), "); ", /*#__PURE__*/React.createElement("strong", null, awaiting.length), " source rows (", L.pct(awaiting.length, total), ") still await your confirmation."), /*#__PURE__*/React.createElement("p", {
      className: "meta"
    }, "Computed from ", window.ITAM.workbook, ", imported ", L.fmtTs(window.ITAM.imported), ". ", rows.length, " rows across ", [...new Set(rows.map(r => r.sheet_tab))].length, " sheets. Figures use verified values where a confirmation exists, source values otherwise."), /*#__PURE__*/React.createElement(Section, {
      label: "Portfolio",
      id: "portfolio"
    }, /*#__PURE__*/React.createElement("div", {
      className: "kpis"
    }, /*#__PURE__*/React.createElement("div", {
      className: "kpi"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, "Active registered assets"), /*#__PURE__*/React.createElement("span", {
      className: "fig"
    }, active.length), /*#__PURE__*/React.createElement("span", {
      className: "sub"
    }, L.pct(active.length, total), " of ", total, " rows")), /*#__PURE__*/React.createElement("div", {
      className: "kpi"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, "Laptops"), /*#__PURE__*/React.createElement("span", {
      className: "fig"
    }, laptops.length), /*#__PURE__*/React.createElement("span", {
      className: "sub"
    }, L.pct(laptops.length, total), " of ", total, " rows")), /*#__PURE__*/React.createElement("div", {
      className: "kpi"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, "Awaiting confirmation"), /*#__PURE__*/React.createElement("span", {
      className: "fig"
    }, awaiting.length), /*#__PURE__*/React.createElement("span", {
      className: "sub"
    }, L.pct(awaiting.length, total), " of ", total, " rows \xB7 ", /*#__PURE__*/React.createElement("a", {
      href: "#reconcile",
      onClick: e => {
        e.preventDefault();
        onGoReconcile();
      }
    }, "open queue"))), /*#__PURE__*/React.createElement("div", {
      className: "kpi"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, "Rows with issues"), /*#__PURE__*/React.createElement("span", {
      className: "fig"
    }, V.filter(v => v.issues.length).length), /*#__PURE__*/React.createElement("span", {
      className: "sub"
    }, L.pct(V.filter(v => v.issues.length).length, total), " of ", total, " rows"))), /*#__PURE__*/React.createElement("div", {
      className: "list",
      style: {
        marginTop: "var(--sp-5)"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "lr head"
    }, /*#__PURE__*/React.createElement("span", null, "Status, ordered by count"), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, "Assets (count)"), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, "Share of ", total)), statusRows.map(s => /*#__PURE__*/React.createElement("div", {
      className: "lr",
      key: s.k
    }, /*#__PURE__*/React.createElement("span", null, allowed.indexOf(s.k) >= 0 ? /*#__PURE__*/React.createElement(Badge, {
      tone: s.k === "active" ? "success" : "neutral",
      dot: true
    }, s.k.replace("_", " ")) : /*#__PURE__*/React.createElement("span", {
      className: "unk",
      title: "Not in the allowed status list"
    }, "\u201C", s.k, "\u201D (unmapped)")), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, s.n), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, L.pct(s.n, total)))))), /*#__PURE__*/React.createElement(Section, {
      label: "Laptops by configuration",
      id: "config"
    }, /*#__PURE__*/React.createElement("p", {
      className: "meta"
    }, "CPU \xB7 RAM \xB7 disk \xB7 OS, taken as written in the sheet. Ordered by count, then name. Blank cells read as unknown and are never guessed."), /*#__PURE__*/React.createElement("div", {
      className: "list"
    }, /*#__PURE__*/React.createElement("div", {
      className: "lr head"
    }, /*#__PURE__*/React.createElement("span", null, "Configuration"), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, "Laptops (count)"), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, "Share of ", laptops.length)), configRows.map(c => /*#__PURE__*/React.createElement("div", {
      className: "lr",
      key: c.k
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        minWidth: 0,
        overflowWrap: "anywhere"
      }
    }, c.k.split(" · ").map((p, i) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: i
    }, i ? " · " : "", p === "unknown" ? /*#__PURE__*/React.createElement(Unknown, null) : p))), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, c.n), /*#__PURE__*/React.createElement("span", {
      className: "num"
    }, L.pct(c.n, laptops.length)))))), /*#__PURE__*/React.createElement(Section, {
      label: "Custody",
      id: "custody"
    }, /*#__PURE__*/React.createElement("p", {
      className: "meta"
    }, "One bucket per asset. A row with an employee ID is a person; otherwise its location kind; otherwise unassigned. Ordered by what you act on: people first, unassigned last."), /*#__PURE__*/React.createElement("div", {
      className: "bars"
    }, buckets.map(b => /*#__PURE__*/React.createElement(BarRow, {
      key: b,
      label: bucketLabel[b],
      value: custody[b],
      max: custodyMax,
      display: custody[b],
      share: L.pct(custody[b], total),
      tone: b === "unassigned" ? "var(--trend-na)" : b === "person" ? "var(--accent)" : "var(--text-faint)"
    }))), /*#__PURE__*/React.createElement("p", {
      className: "meta",
      style: {
        marginTop: "var(--sp-4)"
      }
    }, "Bars are count of ", total, ". Orange marks the bucket ItOpsLead acts on first; grey marks the rest. Unassigned is not a fault state, so it takes no trend ink.")));
  }
  Object.assign(window, {
    Dashboard,
    Section
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/itam-ItOpsLead/Dashboard.jsx", error: String((e && e.message) || e) }); }

// ui_kits/itam-ItOpsLead/Reconcile.jsx
try { (() => {
(function () {
  const {
    Badge,
    Icon,
    Button,
    IconButton,
    Input,
    Select,
    Switch,
    EmptyState
  } = window.NorthstarOpsDesignSystem_7cbced;
  const L = window.ITAM_LIB;
  const D = window.ITAM;
  const FIELDS = [["asset_tag", "Asset tag"], ["serial", "Serial"], ["vendor", "Vendor"], ["assigned_employee", "Assigned employee"], ["location", "Location"], ["status", "Status"]];
  function U({
    v
  }) {
    return v == null || v === "" ? /*#__PURE__*/React.createElement("span", {
      className: "unk",
      title: "Blank in the source workbook"
    }, "unknown") : /*#__PURE__*/React.createElement(React.Fragment, null, v);
  }
  function Editor({
    row,
    confs,
    onSave,
    onClose
  }) {
    const v = L.verified(row, confs);
    const [draft, setDraft] = React.useState(() => {
      const d = {};
      FIELDS.forEach(([k]) => d[k] = v[k] == null ? "" : String(v[k]));
      return d;
    });
    const [note, setNote] = React.useState("");
    const changes = FIELDS.filter(([k]) => (draft[k] || "") !== (v[k] == null ? "" : String(v[k]))).map(([k]) => ({
      field: k,
      from: v[k],
      to: draft[k] === "" ? null : draft[k]
    }));
    const badStatus = draft.status && D.statuses.indexOf(draft.status) < 0;
    const firstRef = React.useRef(null);
    React.useEffect(() => {
      firstRef.current && firstRef.current.focus();
    }, []);
    return /*#__PURE__*/React.createElement("div", {
      className: "editor",
      role: "dialog",
      "aria-label": "Review " + row.sheet_tab + " row " + row.row_no
    }, /*#__PURE__*/React.createElement("div", {
      className: "editor__head"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, "Review \xB7 ", row.sheet_tab, " row ", row.row_no), /*#__PURE__*/React.createElement("span", {
      className: "meta",
      style: {
        margin: 0
      }
    }, "Edit the verified value. The source value stays underneath and is never changed. Esc closes."), /*#__PURE__*/React.createElement(IconButton, {
      icon: "x",
      label: "Close without saving",
      size: "sm",
      onClick: onClose
    })), /*#__PURE__*/React.createElement("div", {
      className: "editor__grid"
    }, FIELDS.map(([k, label], i) => /*#__PURE__*/React.createElement("div", {
      key: k,
      className: "ui-field"
    }, k === "status" ? /*#__PURE__*/React.createElement(Select, {
      label: label,
      value: draft.status,
      onChange: e => setDraft({
        ...draft,
        status: e.target.value
      }),
      options: [...new Set([...D.statuses, draft.status].filter(Boolean))].map(s => ({
        value: s,
        label: D.statuses.indexOf(s) < 0 ? s + " (unmapped)" : s
      })),
      error: badStatus ? "Not in the allowed list: " + D.statuses.join(", ") : null
    }) : /*#__PURE__*/React.createElement(Input, {
      ref: i === 0 ? firstRef : undefined,
      label: label,
      value: draft[k],
      placeholder: "blank",
      onChange: e => setDraft({
        ...draft,
        [k]: e.target.value
      })
    }), /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: row[k]
    }))))), row.issues.length ? /*#__PURE__*/React.createElement("p", {
      className: "meta",
      style: {
        margin: "var(--sp-4) 0 0"
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "circle-alert",
      size: 12
    }), " Source issues: ", row.issues.join("; ")) : null, /*#__PURE__*/React.createElement("div", {
      className: "editor__foot"
    }, /*#__PURE__*/React.createElement(Input, {
      label: "Note for the log (optional)",
      value: note,
      onChange: e => setNote(e.target.value),
      placeholder: "e.g. serial read from the chassis label",
      style: {
        flex: "1 1 240px",
        minWidth: 0,
        maxWidth: 420
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "meta",
      style: {
        margin: 0
      }
    }, changes.length, " field", changes.length === 1 ? "" : "s", " changed. Saving appends one confirmation by ItOpsLead with the current timestamp."), /*#__PURE__*/React.createElement(Button, {
      variant: "primary",
      icon: "check",
      disabled: badStatus,
      onClick: () => onSave(row, changes, note)
    }, changes.length ? "Save changes and confirm row" : "Confirm row as is")));
  }
  function Reconcile({
    rows,
    confs,
    state,
    onAppend
  }) {
    const [tab, setTab] = React.useState("all");
    const [status, setStatus] = React.useState("all");
    const [q, setQ] = React.useState("");
    const [onlyOpen, setOnlyOpen] = React.useState(false);
    const [onlyIssues, setOnlyIssues] = React.useState(false);
    const [open, setOpen] = React.useState(null);
    React.useEffect(() => {
      const k = e => {
        if (e.key === "Escape") setOpen(null);
      };
      document.addEventListener("keydown", k);
      return () => document.removeEventListener("keydown", k);
    }, []);
    const tabs = [...new Set(rows.map(r => r.sheet_tab))];
    const ordered = rows.slice().sort((a, b) => tabs.indexOf(a.sheet_tab) - tabs.indexOf(b.sheet_tab) || a.row_no - b.row_no);
    const V = ordered.map(r => ({
      r,
      v: L.verified(r, confs),
      done: (confs[r.id] || []).length > 0
    }));
    const shown = V.filter(({
      r,
      v,
      done
    }) => (tab === "all" || r.sheet_tab === tab) && (status === "all" || v.status === status) && (!onlyOpen || !done) && (!onlyIssues || r.issues.length) && (!q || [v.asset_tag, v.serial, v.vendor, v.model, v.assigned_employee, v.location].some(x => String(x || "").toLowerCase().includes(q.toLowerCase()))));
    const statusOpts = ["all", ...new Set(V.map(x => x.v.status))];
    const log = D.confirmations.slice().sort((a, b) => b.ts.localeCompare(a.ts));
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
      className: "gr-answer"
    }, /*#__PURE__*/React.createElement("strong", null, V.filter(x => !x.done).length, " of ", V.length), " source rows await confirmation (", L.pct(V.filter(x => !x.done).length, V.length), "). Rows keep their workbook order: sheet tab, then row number."), /*#__PURE__*/React.createElement("p", {
      className: "meta"
    }, "Verified values are shown; the source value sits beneath any field that was changed. Blank source cells read as ", /*#__PURE__*/React.createElement("span", {
      className: "unk"
    }, "unknown"), ". Filters apply instantly and never alter order."), /*#__PURE__*/React.createElement("div", {
      className: "filters",
      role: "search"
    }, /*#__PURE__*/React.createElement(Input, {
      label: "Find",
      icon: "search",
      placeholder: "Tag, serial, vendor, employee, location",
      value: q,
      onChange: e => setQ(e.target.value),
      style: {
        flex: "1 1 220px",
        minWidth: 0,
        maxWidth: 320
      }
    }), /*#__PURE__*/React.createElement(Select, {
      label: "Sheet tab",
      value: tab,
      onChange: e => setTab(e.target.value),
      options: [{
        value: "all",
        label: "All sheets"
      }, ...tabs.map(t => ({
        value: t,
        label: t
      }))],
      style: {
        flex: "1 1 160px",
        minWidth: 0,
        maxWidth: 220
      }
    }), /*#__PURE__*/React.createElement(Select, {
      label: "Status",
      value: status,
      onChange: e => setStatus(e.target.value),
      options: statusOpts.map(s => ({
        value: s,
        label: s === "all" ? "All statuses" : s
      })),
      style: {
        flex: "1 1 140px",
        minWidth: 0,
        maxWidth: 200
      }
    }), /*#__PURE__*/React.createElement("div", {
      className: "switches"
    }, /*#__PURE__*/React.createElement(Switch, {
      label: "Only unconfirmed",
      checked: onlyOpen,
      onChange: e => setOnlyOpen(e.target.checked)
    }), /*#__PURE__*/React.createElement(Switch, {
      label: "Only rows with issues",
      checked: onlyIssues,
      onChange: e => setOnlyIssues(e.target.checked)
    }))), /*#__PURE__*/React.createElement("p", {
      className: "meta",
      "aria-live": "polite"
    }, shown.length, " of ", V.length, " rows shown (", L.pct(shown.length, V.length), ")."), state === "loading" ? /*#__PURE__*/React.createElement("div", {
      className: "stateblock",
      role: "status"
    }, /*#__PURE__*/React.createElement("span", {
      className: "spin"
    }), "Reading ", D.workbook) : state === "error" ? /*#__PURE__*/React.createElement("div", {
      className: "stateblock err",
      role: "alert"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "circle-alert",
      size: 16
    }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("strong", null, "Could not save confirmation."), " The append to the confirmation log failed for Laptops row 8 at ", L.fmtTs(new Date().toISOString()), ". Your edits are still in the form. Nothing was written, so nothing needs undoing. Try again."), /*#__PURE__*/React.createElement(Button, {
      variant: "secondary",
      size: "sm",
      icon: "refresh-cw"
    }, "Retry save")) : state === "empty" || !shown.length ? /*#__PURE__*/React.createElement(EmptyState, {
      icon: "search-x",
      title: V.length ? "No rows match these filters" : "No rows imported",
      action: V.length ? /*#__PURE__*/React.createElement(Button, {
        variant: "secondary",
        size: "sm",
        onClick: () => {
          setTab("all");
          setStatus("all");
          setQ("");
          setOnlyOpen(false);
          setOnlyIssues(false);
        }
      }, "Clear filters") : null
    }, V.length ? V.length + " rows are in the workbook. Widen the sheet or status filter." : "Import the workbook first.") : /*#__PURE__*/React.createElement("div", {
      className: "tbl",
      role: "table",
      "aria-label": "Source rows in workbook order"
    }, /*#__PURE__*/React.createElement("div", {
      className: "tbl__in"
    }, /*#__PURE__*/React.createElement("div", {
      className: "tr th",
      role: "row"
    }, /*#__PURE__*/React.createElement("span", null, "Sheet \xB7 row"), /*#__PURE__*/React.createElement("span", null, "Asset tag"), /*#__PURE__*/React.createElement("span", null, "Serial"), /*#__PURE__*/React.createElement("span", null, "Vendor"), /*#__PURE__*/React.createElement("span", null, "Assigned employee"), /*#__PURE__*/React.createElement("span", null, "Location"), /*#__PURE__*/React.createElement("span", null, "Status"), /*#__PURE__*/React.createElement("span", null, "Issues (count)"), /*#__PURE__*/React.createElement("span", null, "Confirmation")), shown.map(({
      r,
      v,
      done
    }) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: r.id
    }, /*#__PURE__*/React.createElement("div", {
      className: "tr" + (open === r.id ? " tr--open" : ""),
      role: "row",
      "aria-expanded": open === r.id
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Sheet \xB7 row"), /*#__PURE__*/React.createElement("span", {
      className: "mono"
    }, r.sheet_tab, " \xB7 ", r.row_no)), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Asset tag"), /*#__PURE__*/React.createElement("span", {
      className: "mono"
    }, /*#__PURE__*/React.createElement(U, {
      v: v.asset_tag
    })), v.asset_tag !== r.asset_tag ? /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: r.asset_tag
    })) : null), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Serial"), /*#__PURE__*/React.createElement("span", {
      className: "mono"
    }, /*#__PURE__*/React.createElement(U, {
      v: v.serial
    })), v.serial !== r.serial ? /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: r.serial
    })) : null), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Vendor"), /*#__PURE__*/React.createElement(U, {
      v: v.vendor
    }), v.vendor !== r.vendor ? /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: r.vendor
    })) : null), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Assigned employee"), /*#__PURE__*/React.createElement("span", {
      className: "mono"
    }, /*#__PURE__*/React.createElement(U, {
      v: v.assigned_employee
    })), v.assigned_employee !== r.assigned_employee ? /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: r.assigned_employee
    })) : null), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Location"), /*#__PURE__*/React.createElement(U, {
      v: v.location
    }), v.location !== r.location ? /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: r.location
    })) : null), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Status"), D.statuses.indexOf(v.status) >= 0 ? /*#__PURE__*/React.createElement(Badge, {
      tone: v.status === "active" ? "success" : "neutral",
      dot: true
    }, v.status.replace("_", " ")) : /*#__PURE__*/React.createElement("span", {
      className: "unk"
    }, "\u201C", v.status, "\u201D unmapped"), v.status !== r.status ? /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "source: ", /*#__PURE__*/React.createElement(U, {
      v: r.status
    })) : null), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Issues"), r.issues.length ? /*#__PURE__*/React.createElement("span", {
      className: "issues"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "circle-alert",
      size: 12
    }), r.issues.length, /*#__PURE__*/React.createElement("span", {
      className: "src",
      style: {
        display: "block"
      }
    }, r.issues.join("; "))) : /*#__PURE__*/React.createElement("span", {
      className: "src"
    }, "0")), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      className: "cl"
    }, "Confirmation"), done ? /*#__PURE__*/React.createElement("span", {
      className: "ok"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "badge-check",
      size: 14
    }), "Confirmed", /*#__PURE__*/React.createElement("span", {
      className: "src",
      style: {
        display: "block"
      }
    }, confs[r.id][confs[r.id].length - 1].actor, " \xB7 ", L.fmtTs(confs[r.id][confs[r.id].length - 1].ts))) : /*#__PURE__*/React.createElement(Button, {
      variant: open === r.id ? "ghost" : "secondary",
      size: "sm",
      onClick: () => setOpen(open === r.id ? null : r.id),
      "aria-controls": "ed-" + r.id
    }, open === r.id ? "Close" : "Review"))), open === r.id ? /*#__PURE__*/React.createElement("div", {
      id: "ed-" + r.id,
      className: "tr tr--editor"
    }, /*#__PURE__*/React.createElement(Editor, {
      row: r,
      confs: confs,
      onClose: () => setOpen(null),
      onSave: (row, changes, note) => {
        onAppend(row, changes, note);
        setOpen(null);
      }
    })) : null)))), /*#__PURE__*/React.createElement("section", {
      className: "sec",
      style: {
        marginTop: "var(--sp-6)"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "lab"
    }, /*#__PURE__*/React.createElement("span", {
      className: "gr-tick"
    }), /*#__PURE__*/React.createElement("span", {
      className: "gr-section-label"
    }, "Confirmation log")), /*#__PURE__*/React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      className: "meta"
    }, "Append-only, newest first. ", log.length, " entries. Each entry names the actor, the timestamp, and every field it changed from source. A wrong confirmation is corrected by a new entry, never by editing this one."), /*#__PURE__*/React.createElement("div", {
      className: "list"
    }, /*#__PURE__*/React.createElement("div", {
      className: "lr head log"
    }, /*#__PURE__*/React.createElement("span", null, "When"), /*#__PURE__*/React.createElement("span", null, "Actor"), /*#__PURE__*/React.createElement("span", null, "Sheet \xB7 row"), /*#__PURE__*/React.createElement("span", null, "Changes")), log.map(c => {
      const r = rows.find(x => x.id === c.row_id);
      return /*#__PURE__*/React.createElement("div", {
        className: "lr log",
        key: c.id
      }, /*#__PURE__*/React.createElement("span", {
        className: "mono"
      }, L.fmtTs(c.ts)), /*#__PURE__*/React.createElement("span", null, c.actor), /*#__PURE__*/React.createElement("span", {
        className: "mono"
      }, r ? r.sheet_tab + " · " + r.row_no : c.row_id), /*#__PURE__*/React.createElement("span", {
        style: {
          minWidth: 0,
          overflowWrap: "anywhere"
        }
      }, c.changes.length ? c.changes.map((ch, i) => /*#__PURE__*/React.createElement("span", {
        key: i,
        style: {
          display: "block"
        }
      }, ch.field, ": ", /*#__PURE__*/React.createElement(U, {
        v: ch.from
      }), " \u2192 ", /*#__PURE__*/React.createElement(U, {
        v: ch.to
      }))) : /*#__PURE__*/React.createElement("span", {
        className: "src"
      }, "confirmed as is"), c.note ? /*#__PURE__*/React.createElement("span", {
        className: "src",
        style: {
          display: "block"
        }
      }, "note: ", c.note) : null));
    })))));
  }
  Object.assign(window, {
    Reconcile
  });
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/itam-ItOpsLead/Reconcile.jsx", error: String((e && e.message) || e) }); }

// ui_kits/itam-ItOpsLead/data.js
try { (() => {
/* Sample workbook import. Every dashboard figure is computed from these rows at
   render time; nothing is typed in by hand. Employees are IDs, not names. */
window.ITAM = {
  workbook: "ITAM_master_2026-09.xlsx",
  imported: "2026-09-08T09:14:00+05:30",
  rows: [{
    id: "L2",
    sheet_tab: "Laptops",
    row_no: 2,
    category: "laptop",
    asset_tag: "ORG-LT-0101",
    serial: "5CD1234ABC",
    vendor: "HP",
    model: "EliteBook 840 G8",
    cpu: "i5-1135G7",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 11",
    assigned_employee: "EMP-0231",
    location: "Bengaluru HQ",
    location_kind: "office",
    status: "active",
    issues: []
  }, {
    id: "L3",
    sheet_tab: "Laptops",
    row_no: 3,
    category: "laptop",
    asset_tag: "ORG-LT-0102",
    serial: "5CD1234ABD",
    vendor: "HP",
    model: "EliteBook 840 G8",
    cpu: "i5-1135G7",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 11",
    assigned_employee: "EMP-0187",
    location: "Bengaluru HQ",
    location_kind: "office",
    status: "active",
    issues: []
  }, {
    id: "L4",
    sheet_tab: "Laptops",
    row_no: 4,
    category: "laptop",
    asset_tag: "ORG-LT-0103",
    serial: null,
    vendor: "HP",
    model: "EliteBook 840 G8",
    cpu: "i5-1135G7",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 11",
    assigned_employee: "EMP-0402",
    location: "Hyderabad lab",
    location_kind: "lab",
    status: "active",
    issues: ["serial blank in source"]
  }, {
    id: "L5",
    sheet_tab: "Laptops",
    row_no: 5,
    category: "laptop",
    asset_tag: "ORG-LT-0104",
    serial: "C0000000000",
    vendor: "Apple",
    model: "MacBook Air M1",
    cpu: "Apple M1",
    ram_gb: 8,
    disk_gb: 256,
    os: "macOS 14",
    assigned_employee: "EMP-0090",
    location: "Bengaluru HQ",
    location_kind: "office",
    status: "active",
    issues: []
  }, {
    id: "L6",
    sheet_tab: "Laptops",
    row_no: 6,
    category: "laptop",
    asset_tag: "ORG-LT-0105",
    serial: "C0000000000",
    vendor: "Apple",
    model: "MacBook Air M1",
    cpu: "Apple M1",
    ram_gb: 8,
    disk_gb: 256,
    os: "macOS 14",
    assigned_employee: null,
    location: "IT store",
    location_kind: "store",
    status: "in_stock",
    issues: []
  }, {
    id: "L7",
    sheet_tab: "Laptops",
    row_no: 7,
    category: "laptop",
    asset_tag: "ORG-LT-0106",
    serial: "PF2K3L4M",
    vendor: "Lenovo",
    model: "ThinkPad T14",
    cpu: "i7-1165G7",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 11",
    assigned_employee: "EMP-0311",
    location: "Mumbai lab",
    location_kind: "lab",
    status: "active",
    issues: []
  }, {
    id: "L8",
    sheet_tab: "Laptops",
    row_no: 8,
    category: "laptop",
    asset_tag: "ORG-LT-0106",
    serial: "PF2K3L4N",
    vendor: "Lenovo",
    model: "ThinkPad T14",
    cpu: "i7-1165G7",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 11",
    assigned_employee: "EMP-0312",
    location: "Mumbai lab",
    location_kind: "lab",
    status: "active",
    issues: ["duplicate asset tag ORG-LT-0106 (also row 7)"]
  }, {
    id: "L9",
    sheet_tab: "Laptops",
    row_no: 9,
    category: "laptop",
    asset_tag: null,
    serial: "PF2K3L4P",
    vendor: "Lenovo",
    model: "ThinkPad T14",
    cpu: "i7-1165G7",
    ram_gb: null,
    disk_gb: 512,
    os: "Windows 10",
    assigned_employee: null,
    location: "Loaner pool",
    location_kind: "pool",
    status: "active",
    issues: ["asset tag blank", "RAM blank"]
  }, {
    id: "L10",
    sheet_tab: "Laptops",
    row_no: 10,
    category: "laptop",
    asset_tag: "ORG-LT-0108",
    serial: "5CD5678XYZ",
    vendor: "HP",
    model: "ProBook 440",
    cpu: "i5-1235U",
    ram_gb: 8,
    disk_gb: 256,
    os: "Windows 11",
    assigned_employee: "EMP-0455",
    location: "Bengaluru HQ",
    location_kind: "office",
    status: "with vendor",
    issues: ["status text not in the allowed list"]
  }, {
    id: "L11",
    sheet_tab: "Laptops",
    row_no: 11,
    category: "laptop",
    asset_tag: "ORG-LT-0109",
    serial: "5CD5678XYA",
    vendor: "HP",
    model: "ProBook 440",
    cpu: "i5-1235U",
    ram_gb: 8,
    disk_gb: 256,
    os: "Windows 11",
    assigned_employee: null,
    location: null,
    location_kind: null,
    status: "retired",
    issues: ["location blank"]
  }, {
    id: "D2",
    sheet_tab: "Desktops and pool",
    row_no: 2,
    category: "desktop",
    asset_tag: "ORG-DT-0201",
    serial: "MXL9A1B2",
    vendor: "HP",
    model: "ProDesk 400",
    cpu: "i5-10500",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 10",
    assigned_employee: null,
    location: "Hyderabad lab",
    location_kind: "lab",
    status: "active",
    issues: []
  }, {
    id: "D3",
    sheet_tab: "Desktops and pool",
    row_no: 3,
    category: "desktop",
    asset_tag: "ORG-DT-0202",
    serial: "MXL9A1B3",
    vendor: "HP",
    model: "ProDesk 400",
    cpu: "i5-10500",
    ram_gb: 16,
    disk_gb: 512,
    os: "Windows 10",
    assigned_employee: null,
    location: "Hyderabad lab",
    location_kind: "lab",
    status: "active",
    issues: []
  }, {
    id: "D4",
    sheet_tab: "Desktops and pool",
    row_no: 4,
    category: "monitor",
    asset_tag: "ORG-MN-0301",
    serial: "CN0ABC123",
    vendor: "Dell",
    model: "P2422H",
    cpu: null,
    ram_gb: null,
    disk_gb: null,
    os: null,
    assigned_employee: "EMP-0231",
    location: "Bengaluru HQ",
    location_kind: "office",
    status: "active",
    issues: []
  }, {
    id: "D5",
    sheet_tab: "Desktops and pool",
    row_no: 5,
    category: "laptop",
    asset_tag: "ORG-LT-0110",
    serial: null,
    vendor: "Dell",
    model: "Latitude 5420",
    cpu: "i5-1145G7",
    ram_gb: 16,
    disk_gb: 256,
    os: "Windows 11",
    assigned_employee: "EMP-0517",
    location: "Bengaluru HQ",
    location_kind: "office",
    status: "active",
    issues: ["serial blank in source", "laptop listed on the desktops sheet"]
  }],
  /* Append-only. Nothing here is ever edited or deleted; a correction is a new entry. */
  confirmations: [{
    id: "c1",
    row_id: "L2",
    actor: "ItOpsLead",
    ts: "2026-09-09T10:02:11+05:30",
    changes: []
  }, {
    id: "c2",
    row_id: "L10",
    actor: "ItOpsLead",
    ts: "2026-09-09T10:07:48+05:30",
    changes: [{
      field: "status",
      from: "with vendor",
      to: "repair"
    }]
  }],
  statuses: ["active", "in_stock", "repair", "retired"],
  editable: ["asset_tag", "serial", "vendor", "assigned_employee", "location", "status"]
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/itam-ItOpsLead/data.js", error: String((e && e.message) || e) }); }

// ui_kits/itam-ItOpsLead/lib.js
try { (() => {
/* Shared helpers: verified view of a row, aggregates, CSV. */
(function () {
  const D = window.ITAM;
  const byRow = () => {
    const m = {};
    D.confirmations.forEach(c => {
      (m[c.row_id] = m[c.row_id] || []).push(c);
    });
    return m;
  };
  /* verified = raw overlaid by every confirmed change, in append order */
  function verified(row, confs) {
    const v = Object.assign({}, row);
    (confs[row.id] || []).forEach(c => c.changes.forEach(ch => {
      v[ch.field] = ch.to;
    }));
    return v;
  }
  function custody(v) {
    if (v.assigned_employee) return "person";
    if (["pool", "store", "lab", "office"].indexOf(v.location_kind) >= 0) return v.location_kind;
    return "unassigned";
  }
  function config(v) {
    const u = x => x == null || x === "" ? "unknown" : x;
    return u(v.cpu) + " · " + (v.ram_gb == null ? "unknown" : v.ram_gb + " GB") + " · " + (v.disk_gb == null ? "unknown" : v.disk_gb + " GB") + " · " + u(v.os);
  }
  function pct(n, d) {
    return d ? (n / d * 100).toFixed(1) + "%" : "0.0%";
  }
  function csv(rows) {
    const cols = ["sheet_tab", "row_no", "asset_tag", "serial", "vendor", "model", "cpu", "ram_gb", "disk_gb", "os", "assigned_employee", "location", "location_kind", "status", "issues", "confirmed", "confirmed_by", "confirmed_at"];
    const esc = x => {
      const s = x == null ? "" : Array.isArray(x) ? x.join("; ") : String(x);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return [cols.join(",")].concat(rows.map(r => cols.map(c => esc(r[c])).join(","))).join("\n");
  }
  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], {
      type
    }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function fmtTs(iso) {
    const d = new Date(iso);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  }
  window.ITAM_LIB = {
    byRow,
    verified,
    custody,
    config,
    pct,
    csv,
    download,
    fmtTs
  };
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/itam-ItOpsLead/lib.js", error: String((e && e.message) || e) }); }

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Card = __ds_scope.Card;

__ds_ns.Icon = __ds_scope.Icon;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.Logo = __ds_scope.Logo;

__ds_ns.Tag = __ds_scope.Tag;

__ds_ns.ThemeToggle = __ds_scope.ThemeToggle;

__ds_ns.BarChart = __ds_scope.BarChart;

__ds_ns.BarRow = __ds_scope.BarRow;

__ds_ns.ChartFrame = __ds_scope.ChartFrame;

__ds_ns.DataTable = __ds_scope.DataTable;

__ds_ns.Legend = __ds_scope.Legend;

__ds_ns.LineChart = __ds_scope.LineChart;

__ds_ns.Meter = __ds_scope.Meter;

__ds_ns.PercentWithCount = __ds_scope.PercentWithCount;

__ds_ns.StatTile = __ds_scope.StatTile;

__ds_ns.Accordion = __ds_scope.Accordion;

__ds_ns.DefinitionsPanel = __ds_scope.DefinitionsPanel;

__ds_ns.ExportMenu = __ds_scope.ExportMenu;

__ds_ns.Alert = __ds_scope.Alert;

__ds_ns.EmptyState = __ds_scope.EmptyState;

__ds_ns.Checkbox = __ds_scope.Checkbox;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.Radio = __ds_scope.Radio;

__ds_ns.Select = __ds_scope.Select;

__ds_ns.Switch = __ds_scope.Switch;

__ds_ns.Breadcrumbs = __ds_scope.Breadcrumbs;

__ds_ns.NavRail = __ds_scope.NavRail;

__ds_ns.Tabs = __ds_scope.Tabs;

__ds_ns.TopBar = __ds_scope.TopBar;

})();
