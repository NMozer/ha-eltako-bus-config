// Bus-Konfigurator für Eltako – Home Assistant Seitenpanel (ohne Build-Schritt, reines Web Component)
import { EN, EN_PATTERNS } from "./eltako-bus-config-i18n.js";

const D = "eltako_bus_config";

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const hexToBytes = (h) => (h ? h.match(/../g).map((x) => parseInt(x, 16)) : null);
const bytesToHex = (b) => b.map((x) => x.toString(16).padStart(2, "0")).join("");
const spaced = (h) => (h ? h.match(/../g).join(" ").toUpperCase() : "– – –");
const idStr = (b) => b.slice(0, 4).map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join("-");
const cleanHex = (s) => String(s || "").replace(/[\s\-:]/g, "").toLowerCase();
const isEmptyRow = (h) => !h || /^0+$/.test(h);
const fmtDate = (s) => (s ? new Date(s).toLocaleString(LOCALE) : "–");
const u8ToHex = (u) => Array.from(u, (x) => x.toString(16).padStart(2, "0")).join("");
const hexToU8 = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));
const FAM_BAUD = 57600;

// ------------------------------------------------------------------ i18n
// German is the source language of the panel and the backend. Home Assistant
// set to German shows German; every other language falls back to English.
let LANG = "de";
let LOCALE = "de-DE";
const fill = (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k]) : m)) : s);
const t = (s, p) => fill(LANG === "de" ? s : (EN[s] ?? s), p);
// Backend strings (catalog labels, progress and error messages) arrive in German.
const tb = (s) => {
  if (LANG === "de" || typeof s !== "string" || !s) return s;
  if (EN[s] !== undefined) return EN[s];
  for (const [re, fn] of EN_PATTERNS) {
    const m = s.match(re);
    if (m) return typeof fn === "function" ? fn(m, tb) : s.replace(re, fn);
  }
  return s;
};
const setLang = (h) => {
  const l = String(h?.locale?.language || h?.language || "en");
  const lang = l.toLowerCase().startsWith("de") ? "de" : "en";
  const changed = lang !== LANG;
  LANG = lang; LOCALE = l;
  return changed;
};
const mapValues = (o, fn) => (o ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn(v)])) : o);
// Translate the German labels inside WebSocket results in place (device types, catalog, reasons).
const localize = (o) => {
  if (LANG === "de" || !o || typeof o !== "object") return o;
  if (Array.isArray(o)) { o.forEach(localize); return o; }
  if (o.channel_mode !== undefined && Array.isArray(o.groups)) {
    o.name = tb(o.name); o.description = tb(o.description);
    o.groups.forEach((g) => { g.label = tb(g.label); });
    o.row_notes = mapValues(o.row_notes, tb); o.function_labels = mapValues(o.function_labels, tb);
    return o;
  }
  if (o.key_labels) o.key_labels = mapValues(o.key_labels, tb);
  if (o.key_functions) o.key_functions = mapValues(o.key_functions, tb);
  if (o.sender_types) o.sender_types = mapValues(o.sender_types, (v) => ({ ...v, label: tb(v.label), examples: tb(v.examples) }));
  if (typeof o.default_label === "string") {
    if (o.label === o.default_label) o.label = tb(o.label);
    o.default_label = tb(o.default_label);
  }
  if (typeof o.reason === "string") o.reason = tb(o.reason);
  for (const v of Object.values(o)) if (v && typeof v === "object") localize(v);
  return o;
};

const STYLE = `
:host{display:block;height:100%;background:var(--primary-background-color);color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family, Roboto, sans-serif);}
.toolbar{display:flex;align-items:center;gap:8px;height:56px;padding:0 12px;background:var(--app-header-background-color, var(--primary-color));color:var(--app-header-text-color, #fff);border-bottom:1px solid var(--divider-color);}
.toolbar h1{font-size:20px;font-weight:400;margin:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.toolbar .tabs button{background:none;border:none;color:inherit;opacity:.75;padding:8px 12px;font-size:14px;cursor:pointer;border-bottom:2px solid transparent;height:56px}
.toolbar .tabs button.on{opacity:1;border-bottom-color:currentColor}
main{padding:16px;max-width:1400px;margin:0 auto;box-sizing:border-box}
.card{background:var(--card-background-color);border-radius:var(--ha-card-border-radius,12px);border:1px solid var(--divider-color);padding:16px;margin-bottom:16px}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.grow{flex:1}
button.b{font:inherit;font-size:14px;padding:7px 14px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);cursor:pointer}
button.b:hover{background:var(--secondary-background-color)}
button.b.p{background:var(--primary-color);color:var(--text-primary-color,#fff);border-color:var(--primary-color)}
button.b.d{color:var(--error-color)}
button.b.sm{padding:3px 9px;font-size:13px}
button.b:disabled{opacity:.45;cursor:default}
.muted{color:var(--secondary-text-color);font-size:13px}
.layout{display:grid;grid-template-columns:320px minmax(0,1fr);gap:16px}
@media(max-width:900px){.layout{grid-template-columns:minmax(0,1fr)}}
.dev{padding:10px 12px;border-radius:8px;cursor:pointer;border:1px solid transparent;display:flex;gap:10px;align-items:center}
.dev:hover{background:var(--secondary-background-color)}
.dev.on{border-color:var(--primary-color);background:var(--secondary-background-color)}
.adr{font-family:monospace;font-size:13px;min-width:54px;text-align:center;padding:3px 6px;border-radius:6px;background:var(--secondary-background-color)}
.dev .n{font-weight:500}
.badge{font-size:11px;padding:2px 7px;border-radius:10px;background:var(--secondary-background-color);color:var(--secondary-text-color)}
.badge.w{background:rgba(255,152,0,.15);color:var(--warning-color,#e65100)}
.badge.e{background:rgba(219,68,55,.12);color:var(--error-color)}
.badge.ok{background:rgba(67,160,71,.14);color:var(--success-color,#2e7d32)}
.subtabs{display:flex;gap:4px;border-bottom:1px solid var(--divider-color);margin:12px 0}
.subtabs button{background:none;border:none;padding:8px 12px;cursor:pointer;color:var(--secondary-text-color);font:inherit;font-size:14px;border-bottom:2px solid transparent}
.subtabs button.on{color:var(--primary-color);border-bottom-color:var(--primary-color)}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th{text-align:left;font-weight:500;color:var(--secondary-text-color);font-size:12px;padding:6px 8px;border-bottom:1px solid var(--divider-color)}
td{padding:6px 8px;border-bottom:1px solid var(--divider-color);vertical-align:middle}
tr.pending td{background:rgba(255,152,0,.10)}
tr.empty td{color:var(--disabled-text-color, #999)}
.mono{font-family:ui-monospace,Menlo,Consolas,monospace}
input.hex{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;width:190px;padding:4px 6px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)}
input.hex.bad{border-color:var(--error-color)}
input.hex.chg{border-color:var(--warning-color,#ff9800);background:rgba(255,152,0,.08)}
.group h3{font-size:15px;font-weight:500;margin:18px 0 4px}
.progress{height:4px;background:var(--divider-color);border-radius:2px;overflow:hidden;margin-top:8px}
.progress div{height:100%;background:var(--primary-color);transition:width .3s}
.pendingbar{position:sticky;bottom:12px;display:flex;gap:8px;align-items:center;padding:10px 14px;border-radius:12px;background:var(--card-background-color);border:1px solid var(--warning-color,#ff9800);box-shadow:0 4px 18px rgba(0,0,0,.15);margin-top:12px}
.err{color:var(--error-color);font-size:13px;margin-top:6px}
.note{color:var(--secondary-text-color);font-size:12px}
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:10;padding:16px}
.dialog{background:var(--card-background-color);border-radius:16px;padding:20px;width:min(640px,100%);max-height:90vh;overflow:auto;box-sizing:border-box}
.dialog h2{margin:0 0 12px;font-size:18px;font-weight:500}
.field{display:flex;flex-direction:column;gap:4px;margin-bottom:12px}
.field label{font-size:12px;color:var(--secondary-text-color)}
.field input,.field select{font:inherit;padding:7px 8px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)}
.chk{display:flex;gap:10px;flex-wrap:wrap}
.chk label{display:flex;gap:4px;align-items:center;font-size:14px}
.empty-state{padding:32px;text-align:center;color:var(--secondary-text-color)}
.learn{display:grid;grid-template-columns:380px minmax(0,1fr);gap:16px}
@media(max-width:1000px){.learn{grid-template-columns:minmax(0,1fr)}}
.scard{border:1px solid var(--divider-color);border-radius:10px;padding:8px 10px;margin-bottom:8px;background:var(--card-background-color)}
.scard.hot{border-color:var(--primary-color);box-shadow:0 0 0 2px rgba(3,169,244,.25)}
.scard input.name{font:inherit;font-weight:500;border:1px solid transparent;border-radius:6px;padding:2px 4px;width:100%;box-sizing:border-box;background:transparent;color:var(--primary-text-color)}
.scard input.name:hover,.scard input.name:focus{border-color:var(--divider-color)}
.chip{display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:3px 9px;border-radius:14px;border:1px dashed var(--primary-color);color:var(--primary-color);cursor:grab;user-select:none;margin:4px 4px 0 0;background:var(--card-background-color)}
.chip:active{cursor:grabbing}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;margin-top:8px}
.tile{border:1px dashed var(--divider-color);border-radius:10px;padding:8px;min-height:72px;transition:background .15s,border-color .15s}
.tile.over{border-color:var(--primary-color);background:rgba(3,169,244,.08)}
.tile .t{font-weight:500;font-size:13px;margin-bottom:4px}
.entry{display:flex;gap:6px;align-items:center;font-size:12.5px;padding:4px 2px;border-top:1px solid var(--divider-color)}
.entry .nm{font-weight:500}
.entry.removed .nm,.entry.removed .muted{text-decoration:line-through;opacity:.6}
.entry.pending{background:rgba(255,152,0,.10)}
.entry .x{margin-left:auto;cursor:pointer;color:var(--error-color);border:none;background:none;font-size:14px}
.tile select{width:100%;margin-top:6px;font:inherit;font-size:12.5px;padding:4px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)}
.ctlgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.ctlgrid.one{grid-template-columns:1fr}
.ctl{border:1px solid var(--divider-color);border-radius:8px;padding:5px 6px;min-width:0}
.ctl .chip{margin:0 0 3px 0}
.ctl .as{font-size:11.5px;color:var(--secondary-text-color);line-height:1.35;padding-left:2px}
.ctl .as b{font-weight:500;color:var(--primary-text-color)}
.ctl .whole{font-size:11px;color:var(--secondary-text-color);margin-bottom:4px;padding-bottom:3px;border-bottom:1px dashed var(--divider-color)}
.scn input{width:56px;font:inherit;font-size:13px;padding:3px 5px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);text-align:right}
.scn input.chg{border-color:var(--warning-color,#ff9800);background:rgba(255,152,0,.08)}
.kv{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;font-size:14px}
.sitesel{font:inherit;font-size:14px;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.5);background:transparent;color:inherit;max-width:260px}
.sitesel option{color:#212121}
.bridgebadge{font-size:12px;padding:3px 9px;border-radius:12px;background:rgba(255,255,255,.2);white-space:nowrap}
input.txt{font:inherit;font-size:13.5px;padding:4px 6px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)}
.tgt{display:flex;gap:8px;align-items:center;padding:4px 2px;border-top:1px solid var(--divider-color);font-size:13.5px}
.tgt.off{opacity:.55}
`;

class EltakoPctPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.s = {
      view: "devices", info: null, devices: [], sel: null, sub: "table", showEmpty: false,
      pending: {}, progress: null, busy: false, error: null, backups: [], dialog: null, toast: null,
      senders: [], channels: {}, monitorSecs: 120, monitorLock: false, hideBus: true, flash: {}, monitoring: false,
      sites: [], site: {}, house: {}, bridge: { active: false }, radio: { sender: "" },
    };
    this._hass = null;
    this._unsub = null;
    this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    this.shadowRoot.addEventListener("change", (e) => this._onChange(e));
    this.shadowRoot.addEventListener("input", (e) => this._onInput(e));
    this.shadowRoot.addEventListener("dragstart", (e) => {
      const el = e.target.closest?.("[data-drag]"); if (!el) return;
      e.dataTransfer.setData("text/plain", el.dataset.drag); e.dataTransfer.effectAllowed = "copy";
    });
    this.shadowRoot.addEventListener("dragover", (e) => {
      const t = e.target.closest?.("[data-drop]"); if (!t) return;
      e.preventDefault(); e.dataTransfer.dropEffect = "copy"; t.classList.add("over");
    });
    this.shadowRoot.addEventListener("dragleave", (e) => { e.target.closest?.("[data-drop]")?.classList.remove("over"); });
    this.shadowRoot.addEventListener("drop", (e) => {
      const t = e.target.closest?.("[data-drop]"); if (!t) return;
      e.preventDefault(); t.classList.remove("over");
      const [sid, key] = (e.dataTransfer.getData("text/plain") || "").split("|");
      const [addr, bit] = t.dataset.drop.split("|").map(Number);
      if (sid) this._assign(addr, bit, sid, +key);
    });
  }

  set hass(h) {
    const first = !this._hass;
    const changed = setLang(h);
    this._hass = h;
    if (this._menu) { this._menu.hass = h; }
    if (first) this._init();
    else if (changed) this.render();
  }
  set narrow(n) { this._narrow = n; if (this._menu) this._menu.narrow = n; }
  set panel(_p) {}

  disconnectedCallback() {
    if (this._unsub) { this._unsub.then((u) => u()); this._unsub = null; }
    this._bridgeClose();
  }
  connectedCallback() { if (this._hass && !this._unsub) this._subscribe(); }

  async _init() {
    this._subscribe();
    try {
      const [info, dev, snd, sites] = await Promise.all([this._ws("info"), this._ws("devices"), this._ws("senders/list"), this._ws("sites/list")]);
      this.s.info = info; this.s.devices = dev.devices; this.s.senders = snd.senders; this.s.channels = snd.channels || {};
      this._applySites(sites, true);
      if (!this.s.sel && dev.devices.length) this.s.sel = (dev.devices.find((d) => !d.is_fam) || dev.devices[0]).address;
      if (!sites.sites.length && !dev.devices.length) this.s.view = "sites";
    } catch (e) { this.s.error = this._msg(e); }
    this.render();
  }

  _subscribe() {
    if (!this._hass) return;
    this._unsub = this._hass.connection.subscribeEvents((ev) => {
      const d = ev.data;
      if (d.state === "start") this.s.progress = { progress: 0, message: t("Starte…"), op: d.operation };
      else if (d.state === "done") this.s.progress = null;
      else if (d.state === "telegram") {
        if (this.s.dialog?.listen) {
          const l = this.s.dialog.listen; const i = l.found.findIndex((x) => x.sender === d.telegram.sender);
          if (i >= 0) l.found[i] = d.telegram; else l.found.push(d.telegram);
        }
        if (d.sender) {
          const i = this.s.senders.findIndex((x) => x.id === d.sender.id);
          if (i >= 0) this.s.senders[i] = d.sender; else this.s.senders.unshift(d.sender);
          this.s.flash[d.sender.id] = Date.now();
          clearTimeout(this._flashT); this._flashT = setTimeout(() => this._renderSoon(), 8200);
        }
      } else if (d.progress !== undefined || d.message) {
        this.s.progress = { ...(this.s.progress || {}), progress: d.progress ?? this.s.progress?.progress, message: tb(d.message) || this.s.progress?.message };
      }
      this._renderSoon();
    }, "eltako_bus_config_progress");
  }

  _renderSoon() { if (this._raf) return; this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); }); }
  _ws(cmd, data = {}) { return this._hass.callWS({ type: `${D}/${cmd}`, ...data }).then(localize); }
  _msg(e) { return tb(e?.message || e?.error?.message || String(e)); }
  _toast(text, kind = "ok") { this.s.toast = { text, kind }; clearTimeout(this._tt); this._tt = setTimeout(() => { this.s.toast = null; this.render(); }, 6000); }

  async _run(fn, okText) {
    if (this.s.busy) return;
    this.s.busy = true; this.s.error = null; this.render();
    try { const r = await fn(); if (okText) this._toast(typeof okText === "function" ? okText(r) : okText); return r; }
    catch (e) { this.s.error = this._msg(e); }
    finally { this.s.busy = false; this.s.progress = null; this.render(); }
  }

  get dev() { return this.s.devices.find((d) => d.address === this.s.sel); }
  get st() { return this.s.info?.state || {}; }
  // Is there any way to reach a bus right now (fixed port or laptop bridge)?
  get reachable() { return !!(this.st.bridge || (this.s.info?.port && this.s.info?.gateway !== "bridge")); }
  // May the selected installation be written now? (otherwise changes are only planned)
  get canWrite() {
    const st = this.st;
    if (!this.reachable) return false;
    return !st.connected_site || !st.active_site || st.connected_site === st.active_site;
  }
  siteLabel(x) { return x ? (x.name || (x.id === "OHNE-FAM14" ? t("Bus ohne FAM14") : `FAM14 ${x.base_id || x.id}`)) : ""; }
  tableKnown(d) { return d.type.groups.every((g) => { for (let r = g.start; r < g.end; r++) if (d.memory[r] === null || d.memory[r] === undefined) return false; return true; }); }
  _applySites(r, loadPending = false) {
    if (!r) return;
    const s = this.s;
    s.sites = r.sites || []; s.site = r.site || {}; s.house = r.house || {};
    if (r.state && s.info) s.info.state = r.state;
    if (r.devices) s.devices = r.devices;
    if (r.channels) s.channels = r.channels;
    if (!s.radio.sender && s.house.stick_base_id) s.radio.sender = this._idPlus(s.house.stick_base_id, 1);
    if (loadPending) {
      s.pending = {};
      for (const [a, rows] of Object.entries(s.site.pending || {})) s.pending[+a] = { ...rows };
    }
  }
  _idPlus(id, n) { const v = (parseInt(id.replace(/-/g, ""), 16) + n) >>> 0; return v.toString(16).toUpperCase().padStart(8, "0").match(/../g).join("-"); }
  async _reloadSites(loadPending = false) {
    try { this._applySites(await this._ws("sites/list"), loadPending); } catch (e) { this.s.error = this._msg(e); }
    this.render();
  }
  async _savePending(toast = true) {
    const s = this.s; if (!s.site?.id) return;
    const r = await this._ws("sites/pending", { site: s.site.id, pending: s.pending });
    this._applySites(r);
    if (toast) this._toast(t("Änderungen vorgemerkt – sie werden geschrieben, sobald diese Anlage verbunden ist"));
    this.render();
  }
  get kf() { return this.s.info?.key_functions || {}; }
  pendingFor(a) { return this.s.pending[a] || {}; }
  rowValue(d, r) { const p = this.pendingFor(d.address)[r]; return p !== undefined ? p : d.memory[r]; }
  setPending(a, r, hex) {
    const d = this.s.devices.find((x) => x.address === a);
    const p = { ...(this.s.pending[a] || {}) };
    if (d && d.memory[r] === hex) delete p[r]; else p[r] = hex;
    this.s.pending[a] = p;
    if (!Object.keys(p).length) delete this.s.pending[a];
  }

  // ------------------------------------------------------------------ render
  render() {
    const s = this.s;
    const root = this.shadowRoot;
    const scrollY = root.querySelector("main")?.scrollTop;
    const act = root.activeElement; const keep = act && act.tagName === "INPUT" && act.dataset.a
      ? { a: act.dataset.a, v: act.dataset.v, val: act.value, pos: act.selectionStart } : null;
    root.innerHTML = `<style>${STYLE}</style>
      <div class="toolbar"><span id="menu"></span><h1>${t("Bus-Konfigurator für Eltako")}</h1>
        ${s.sites.length ? `<select class="sitesel" data-a="site-sel" title="${t("Anlage (FAM14) wählen")}">${s.sites.map((x) => `<option value="${esc(x.id)}" ${x.active ? "selected" : ""}>${esc(this.siteLabel(x))}${x.connected ? " ●" : ""}</option>`).join("")}</select>` : ""}
        ${s.bridge.active ? `<span class="bridgebadge" title="${esc(s.bridge.label || "")}">${t("Laptop verbunden")}</span>` : ""}
        <div class="tabs"><button data-a="view" data-v="sites" class="${s.view === "sites" ? "on" : ""}">${t("Anlagen")}</button>
        <button data-a="view" data-v="devices" class="${s.view === "devices" ? "on" : ""}">${t("Geräte")}</button>
        <button data-a="view" data-v="learn" class="${s.view === "learn" ? "on" : ""}">${t("Einlernen")}</button>
        <button data-a="view" data-v="backups" class="${s.view === "backups" ? "on" : ""}">${t("Sicherungen")}</button>
        <button data-a="view" data-v="info" class="${s.view === "info" ? "on" : ""}">${t("Verbindung")}</button></div></div>
      <main>${this._status()}${s.view === "sites" ? this._sitesView() : s.view === "devices" ? this._devicesView() : s.view === "learn" ? this._learnView() : s.view === "backups" ? this._backupsView() : this._infoView()}</main>
      ${s.dialog ? this._dialog() : ""}
      ${s.toast ? `<div class="pendingbar" style="position:fixed;left:50%;transform:translateX(-50%);bottom:16px;border-color:${s.toast.kind === "ok" ? "var(--success-color,#43a047)" : "var(--error-color)"}">${esc(s.toast.text)}</div>` : ""}`;
    if (!this._menu) { this._menu = document.createElement("ha-menu-button"); }
    this._menu.hass = this._hass; this._menu.narrow = this._narrow;
    root.getElementById("menu").appendChild(this._menu);
    if (scrollY) root.querySelector("main").scrollTop = scrollY;
    if (keep) {
      const el = root.querySelector(`input[data-a="${keep.a}"]${keep.v !== undefined ? `[data-v="${keep.v}"]` : ""}`);
      if (el) { el.value = keep.val; el.focus(); try { el.setSelectionRange(keep.pos, keep.pos); } catch (_e) { /* number inputs */ } }
    }
  }

  _status() {
    const s = this.s; let h = "";
    if (s.monitoring || s.progress?.op === "listen") {
      return h + `<div class="card" style="border-color:var(--primary-color)"><div class="row"><b>${t("Lauschen aktiv")}</b><span class="muted grow">${esc(s.progress?.message || t("Warte auf Telegramme…"))}</span>
        <button class="b" data-a="monitor-stop">${t("Stoppen")}</button></div>
        <div class="note" style="margin-top:6px">${t("Der Bus bleibt frei – Aktoren reagieren dabei ganz normal auf die Taster. Erkannte Sender erscheinen unter „Einlernen“.")}</div></div>`
        + (s.error ? `<div class="card" style="border-color:var(--error-color)"><span style="color:var(--error-color)">${esc(s.error)}</span></div>` : "");
    }
    if (s.progress || s.busy) {
      const pct = Math.round((s.progress?.progress || 0) * 100);
      h += `<div class="card"><div class="row"><b>${t("Bus-Zugriff läuft")}</b><span class="muted grow">${esc(s.progress?.message || t("Bitte warten…"))}</span><span class="muted">${pct}%</span></div>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <div class="note" style="margin-top:6px">${t("Während des Zugriffs ist der Bus gesperrt – Aktoren reagieren kurz nicht auf Funktelegramme.")}</div></div>`;
    }
    if (s.error) h += `<div class="card" style="border-color:var(--error-color)"><div class="row"><span class="grow" style="color:var(--error-color)">${esc(s.error)}</span><button class="b sm" data-a="clear-error">${t("Schließen")}</button></div></div>`;
    if (s.view !== "sites" && s.site?.id && !this.canWrite && !s.progress) {
      const st = this.st;
      const why = !this.reachable ? t("Kein Bus erreichbar – Laptop an den FAM14 stecken und unter „Anlagen“ verbinden.")
        : st.connected_site === "OHNE-FAM14" ? t("Am Bus hängt gerade ein Bus ohne FAM14.")
        : t("Am Bus hängt gerade der FAM14 {id}.", { id: esc(st.connected_site) });
      h += `<div class="card" style="border-color:var(--warning-color,#ff9800)"><b>${t("{site} ist nicht verbunden.", { site: esc(this.siteLabel(s.site)) })}</b>
        <div class="muted" style="margin-top:4px">${t("Du siehst den gespeicherten Stand. Änderungen werden vorgemerkt und beim nächsten Anschluss dieser Anlage geschrieben.")} ${why}</div></div>`;
    }
    return h;
  }

  _devicesView() {
    const s = this.s; const st = s.info?.state || {};
    const list = s.devices.map((d) => {
      const last = d.address + Math.max(1, d.size) - 1;
      const adr = d.is_fam ? "FAM" : d.size > 1 ? `${d.address}–${last}` : d.address;
      const unread = d.memory.some((r) => r === null) && !d.is_fam;
      const pend = Object.keys(this.pendingFor(d.address)).length;
      const dname = s.site?.device_names?.[String(d.address)];
      return `<div class="dev ${d.address === s.sel ? "on" : ""}" data-a="sel" data-v="${d.address}">
        <span class="adr">${adr}</span>
        <div class="grow"><div class="n">${esc(d.type.name)}${dname ? ` <span class="muted" style="font-weight:400">· ${esc(dname)}</span>` : ""}</div><div class="muted">${esc(d.type.description)} · V${esc(d.version)}</div></div>
        ${pend ? `<span class="badge w">${t("{n} geändert", { n: pend })}</span>` : d.source === "pct14" && unread ? `<span class="badge">${t("aus PCT14")}</span>` : unread ? `<span class="badge">${t("nicht gelesen")}</span>` : ""}</div>`;
    }).join("");
    const noBus = !this.reachable;
    const left = `<div class="card" style="padding:12px">
      <div class="row" style="margin-bottom:8px"><button class="b p" data-a="scan" ${s.busy || noBus ? "disabled" : ""}>${t("Bus scannen")}</button>
      <button class="b" data-a="scan-list" ${s.busy || noBus ? "disabled" : ""} title="${t("Nur Geräteliste, ohne Speicher")}">${t("Nur Liste")}</button></div>
      <div class="muted" style="margin-bottom:8px">${st.last_scan ? t("Letzter Scan: {date}", { date: fmtDate(st.last_scan) }) : t("Noch kein Scan")}${s.info?.state?.base_id ? ` · ${t("Basis-ID")} ${esc(s.info.state.base_id)}` : ""}</div>
      ${list || `<div class="empty-state">${noBus ? t("Kein Bus erreichbar. Unter „Anlagen“ einen Laptop verbinden oder einen PCT14-Export importieren.") : t("Starte einen Bus-Scan, um die Geräte der Baureihe 14 einzulesen.")}</div>`}</div>`;
    return `<div class="layout">${left}<div>${this.dev ? this._detail(this.dev) : `<div class="card empty-state">${t("Wähle links ein Gerät aus.")}</div>`}</div></div>`;
  }

  _detail(d) {
    const s = this.s; const ty = d.type;
    const unread = d.memory.some((r) => r === null);
    const hasTable = ty.groups.length > 0;
    const tableOk = hasTable && this.tableKnown(d);
    if (!hasTable && s.sub === "table") s.sub = "raw";
    const tabs = [hasTable && ["table", t("ID-Tabelle")], this.isDali(d) && ["scenes", t("Lichtszenen")], ["settings", t("Einstellungen")], ["raw", t("Rohspeicher")]].filter(Boolean);
    const pctEntries = s.site?.pct_entries?.[String(d.address)] || [];
    let body;
    const readBtn = this.canWrite ? `<br><br><button class="b p" data-a="read" ${s.busy ? "disabled" : ""}>${t("Speicher auslesen")}</button>` : "";
    if (unread && !(s.sub === "table" && tableOk)) body = d.source === "pct14"
      ? `<div class="empty-state">${s.sub === "table" ? t("Die ID-Tabelle dieses Gerätetyps kann aus dem PCT14-Export noch nicht sicher übernommen werden.") : t("Dieser Teil des Speichers ist nicht im PCT14-Export enthalten.")}${readBtn}</div>
        ${pctEntries.length && s.sub === "table" ? `<table><thead><tr><th>${t("Nr.")}</th><th>${t("Sender")}</th><th>${t("Taste")}</th><th>${t("Funktion")}</th><th>${t("Kanal")}</th><th>${t("Wert")}</th></tr></thead><tbody>${pctEntries.map((e) => `<tr><td>${e.number}</td><td>${esc(this.senderName(e.id))}<div class="note mono">${esc(e.id)}</div></td><td>${esc(this.keyLabel(e.key))}</td><td>${e.function} – ${esc(this.fnLabel(d, e.function))}</td><td>${e.channel}</td><td>${e.value}</td></tr>`).join("")}</tbody></table><div class="note">${t("Einträge laut PCT14-Export (nur Anzeige).")}</div>` : ""}`
      : `<div class="empty-state">${t("Der Speicher dieses Geräts wurde noch nicht gelesen.")}${readBtn}</div>`;
    else if (s.sub === "table") body = this._tableView(d);
    else if (s.sub === "scenes" && this.isDali(d)) body = this._scenesView(d);
    else if (s.sub === "settings") body = this._rowsView(d, ty.settings_rows[0], ty.settings_rows[1], t("Die Einstellungszeilen sind gerätespezifisch. Bekannte Bedeutungen stehen daneben – alles andere bitte nur mit Vorlage aus einer PCT14-Sicherung ändern."));
    else body = this._rowsView(d, 0, d.memory_size, t("Kompletter Gerätespeicher, 8 Byte je Zeile."));
    const pend = this.pendingFor(d.address); const n = Object.keys(pend).length;
    return `<div class="card">
      <div class="row"><div class="grow"><div style="font-size:20px">${esc(ty.name)} <span class="muted">${t("Adresse")} ${d.address}${d.size > 1 ? `–${d.address + d.size - 1}` : ""}</span></div>
      <div class="muted">${esc(ty.description)} · ${t("Firmware")} ${esc(d.version)} · ${t("Modell")} ${esc(spaced(d.model))} · ${t("{n} Zeilen", { n: d.memory_size })}${d.read_at ? ` · ${t("gelesen {date}", { date: fmtDate(d.read_at) })}` : ""}</div></div>
      ${!d.is_fam && this.canWrite ? `<button class="b" data-a="identify" ${s.busy ? "disabled" : ""}>${t("Blinken")}</button>` : ""}
      ${this.canWrite ? `<button class="b" data-a="read" ${s.busy ? "disabled" : ""}>${t("Neu auslesen")}</button>` : ""}</div>
      ${ty.key === "UNKNOWN" ? `<div class="note" style="margin-top:8px">${t("Dieser Gerätetyp ist noch nicht im Katalog – nur der Rohspeicher ist verfügbar.")}</div>` : ""}
      <div class="subtabs">${tabs.map(([k, l]) => `<button data-a="sub" data-v="${k}" class="${s.sub === k ? "on" : ""}">${l}</button>`).join("")}</div>
      ${body}
      ${n ? `<div class="pendingbar"><b>${n > 1 ? tr("{n} ungespeicherte Änderungen", { n }) : tr("1 ungespeicherte Änderung")}</b><span class="grow"></span>
        <button class="b" data-a="discard">${t("Verwerfen")}</button>${this.canWrite ? `<button class="b p" data-a="confirm-write" ${s.busy ? "disabled" : ""}>${t("Auf Gerät schreiben")}</button>` : `<button class="b p" data-a="plan-save">${t("Vormerken")}</button>`}</div>` : ""}
    </div>`;
  }

  _senderHint(id) {
    const base = this.s.info?.state?.base_id;
    const v = parseInt(id.replace(/-/g, ""), 16);
    if (id.startsWith("00-00-00-")) return t("Bus-Gerät {n}", { n: parseInt(id.slice(9), 16) });
    if (id.startsWith("00-00-B0-")) return t("Bus-Sender (z. B. FGW14-USB / Home Assistant)");
    if (base) {
      const b = parseInt(base.replace(/-/g, ""), 16);
      if (v >= b && v < b + 128) return t("FAM14-Basis-ID + {n}", { n: v - b });
    }
    if (v >= 0xff800000) {
      const gb = (v - (v % 128)) >>> 0;
      return t("Gateway-Sender: Basis {base} + {n}", { base: gb.toString(16).toUpperCase().match(/../g).join("-"), n: v % 128 });
    }
    return "";
  }

  _channels(d, ch) {
    const m = d.type.channel_mode;
    if (m === "value") return t("Geschw. {n}", { n: ch });
    if (m === "dali_group") return ch >= 16 ? t("Alle Gruppen (Broadcast)") : (this.chUserName(d, ch) || t("DALI-Gruppe {n}", { n: ch }));
    if (d.size <= 1) return ch ? (this.chUserName(d, 0) || t("Kanal {n}", { n: 1 })) : "–";
    const on = []; for (let i = 0; i < 8; i++) if (ch & (1 << i)) on.push(this.chUserName(d, i) || t("Kanal {n}", { n: i + 1 }));
    return on.length ? on.join(", ") : t("keiner");
  }

  _tableView(d) {
    const s = this.s; const pend = this.pendingFor(d.address);
    let h = `<div class="row" style="justify-content:flex-end"><label class="muted"><input type="checkbox" data-a="show-empty" ${s.showEmpty ? "checked" : ""}> ${t("Leere Zeilen anzeigen")}</label></div>`;
    for (const g of d.type.groups) {
      const rows = [];
      for (let r = g.start; r < g.end; r++) {
        const hex = this.rowValue(d, r); const empty = isEmptyRow(hex);
        if (empty && !s.showEmpty && pend[r] === undefined) continue;
        const b = hexToBytes(hex);
        const id = idStr(b);
        const fn = b[5]; const fnName = this.fnLabel(d, fn);
        const keyL = this.s.info?.key_labels?.[b[4]] || t("Taste {n}", { n: b[4] });
        rows.push(`<tr class="${pend[r] !== undefined ? "pending" : ""} ${empty ? "empty" : ""}">
          <td class="mono">${r}</td>
          <td class="mono">${empty ? t("leer") : `${id}<div class="note">${esc(this._senderHint(id))}</div>`}</td>
          <td style="white-space:nowrap">${empty ? "" : esc(keyL)}</td>
          <td>${empty ? "" : `${esc(fnName)} <span class="note">(${fn})</span>`}</td>
          <td style="white-space:nowrap">${empty ? "" : esc(this._channels(d, b[6]))}</td>
          <td class="mono">${empty ? "" : b[7]}</td>
          <td style="white-space:nowrap;text-align:right"><button class="b sm" data-a="edit" data-v="${r}">${empty ? t("Belegen") : t("Bearbeiten")}</button>
          ${!empty ? `<button class="b sm d" data-a="clear-row" data-v="${r}" title="${t("Eintrag löschen")}">✕</button>` : ""}</td></tr>`);
      }
      const used = Array.from({ length: g.end - g.start }, (_, i) => this.rowValue(d, g.start + i)).filter((x) => !isEmptyRow(x)).length;
      h += `<div class="group"><div class="row"><h3 class="grow">${esc(g.label)}</h3><span class="muted">${t("{used}/{total} belegt · Zeilen {from}–{to}", { used, total: g.end - g.start, from: g.start, to: g.end - 1 })}</span>
        <button class="b sm" data-a="add" data-v="${g.number}">${t("+ Eintrag")}</button></div>
        ${rows.length ? `<table><thead><tr><th>${t("Zeile")}</th><th>${t("Sender-ID")}</th><th>${t("Taste")}</th><th>${t("Funktion")}</th><th>${t("Kanäle")}</th><th>${t("Wert")}</th><th></th></tr></thead><tbody>${rows.join("")}</tbody></table>` : `<div class="muted" style="padding:6px 0">${t("Keine Einträge.")}</div>`}</div>`;
    }
    return h;
  }

  // DALI light scenes: 4 scenes x 16 groups, rows 2..9 (2 rows per scene, 8 groups per row); 101 = mask
  sceneCell(d, sc, g) { return { row: 2 + (sc - 1) * 2 + (g >= 8 ? 1 : 0), idx: g % 8 }; }
  _scenesView(d) {
    const pend = this.pendingFor(d.address);
    const rows = [...Array(16).keys()].map((g) => {
      const cells = [1, 2, 3, 4].map((sc) => {
        const { row, idx } = this.sceneCell(d, sc, g);
        const b = hexToBytes(this.rowValue(d, row)); const v = b ? b[idx] : 0;
        const changed = pend[row] !== undefined && hexToBytes(d.memory[row])?.[idx] !== v;
        return `<td><input class="${changed ? "chg" : ""}" data-a="scene" data-v="${sc}|${g}" value="${v > 100 ? "" : v}" placeholder="–" inputmode="numeric"></td>`;
      }).join("");
      return `<tr><td class="mono">${g}</td><td>${esc(this.chUserName(d, g) || "")}</td>${cells}</tr>`;
    }).join("");
    return `<div class="note" style="margin-bottom:8px">${t("Dimmwert je DALI-Gruppe in Prozent (0–100) für die vier Lichtszenen. Leer bzw. „–“ = Gruppe bleibt bei dieser Szene unverändert (Maske). Szenen werden über Szenentaster (Funktion 6/7) oder Controller abgerufen. Speicherlayout laut Referenzbibliothek, an echter Hardware noch nicht geprüft.")}</div>
      <table class="scn"><thead><tr><th>${t("Gruppe")}</th><th>${t("Name")}</th>${[1, 2, 3, 4].map((n) => `<th>${t("Szene {n}", { n })}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  _rowsView(d, from, to, hint) {
    const pend = this.pendingFor(d.address); const notes = d.type.row_notes || {};
    const groupStart = Object.fromEntries(d.type.groups.map((g) => [g.start, g.label]));
    let h = `<div class="note" style="margin-bottom:8px">${esc(hint)} ${t("Änderungen werden erst mit „Auf Gerät schreiben“ übertragen.")}</div><table><thead><tr><th style="width:50px">${t("Zeile")}</th><th style="width:210px">${t("Inhalt (hex)")}</th><th>${t("Bedeutung")}</th></tr></thead><tbody>`;
    for (let r = from; r < to; r++) {
      const v = this.rowValue(d, r);
      const note = notes[r] || (groupStart[r] ? t("Beginn: {label}", { label: groupStart[r] }) : "");
      h += `<tr class="${pend[r] !== undefined ? "pending" : ""}"><td class="mono">${r}</td>
        <td><input class="hex ${pend[r] !== undefined ? "chg" : ""}" data-a="hex" data-v="${r}" value="${esc(spaced(v))}" spellcheck="false"></td>
        <td class="note">${esc(note)}</td></tr>`;
    }
    return h + "</tbody></table>";
  }

  // ------------------------------------------------------------ Lernmodus
  kindLabel(k) {
    const l = { rocker: "Wandtaster", window_handle: "Fenstergriff", contact: "Kontakt (1BS)", sensor: "Sensor (4BS)",
      bus_sender: "Bus-Sender / Home Assistant", bus_device: "Bus-Aktor (Rückmeldung)", unknown: "nur im Gerätespeicher", rps: "Funktaster (RPS)" }[k];
    return l ? t(l) : k;
  }
  sender(sid) { return this.s.senders.find((x) => x.id === sid); }
  // Telegrams that are not from a radio switch: status feedback of bus actuators.
  // The FAM14 transmits actuator feedback with its base ID + bus address; IDs 00-00-xx-xx are bus-internal.
  feedbackInfo(x) {
    if (x.kind === "bus_device") return t("Rückmeldung Bus-Aktor {n}", { n: parseInt(x.id.slice(9), 16) });
    const base = this.s.info?.state?.base_id;
    if (base) {
      const b = parseInt(base.replace(/-/g, ""), 16), v = parseInt(x.id.replace(/-/g, ""), 16);
      if (v > b && v < b + 128) return t("Rückmeldung über FAM14 (Bus-Adresse {n})", { n: v - b });
    }
    if (x.id.startsWith("00-00-") && !x.id.startsWith("00-00-B0-")) return t("Bus-interner Sender");
    return null;
  }
  senderName(sid) { const x = this.sender(sid); return x?.name || sid; }
  devLabel(d) { return `${d.type.name} ${t("Adr.")} ${d.address}${d.size > 1 ? `–${d.address + d.size - 1}` : ""}`; }
  isDali(d) { return d?.type?.channel_mode === "dali_group"; }
  chDefault(d, bit) {
    if (this.isDali(d)) return bit >= 16 ? t("Alle Gruppen (Broadcast)") : t("DALI-Gruppe {n} (Adr. {a})", { n: bit, a: d.address + bit });
    return d.type.channel_mode === "bitmask" && d.size > 1 ? t("Kanal {n} (Adr. {a})", { n: bit + 1, a: d.address + bit }) : `${d.type.name} (${t("Adr.")} ${d.address})`;
  }
  chAddr(d, bit) {
    if (this.isDali(d)) return bit >= 0 && bit < 16 ? d.address + bit : null;
    return d.address + (d.type.channel_mode === "bitmask" && d.size > 1 && bit >= 0 ? bit : 0);
  }
  chUserName(d, bit) { const a = this.chAddr(d, bit); return a === null ? "" : this.s.channels?.[String(a)] || ""; }
  // which tiles ("bits") an ID-table entry belongs to
  chansOf(d, e) {
    if (this.isDali(d)) return [e.ch >= 16 ? 16 : e.ch];
    if (d.type.channel_mode === "bitmask" && d.size > 1) return [...Array(Math.min(8, d.size)).keys()].filter((i) => e.ch & (1 << i));
    return [-1];
  }
  targetNames(d, e) { return this.chansOf(d, e).map((b) => this.chUserName(d, b) || `${d.type.name} ${t("Adr.")} ${d.address}${b >= 0 ? (this.isDali(d) ? (b >= 16 ? ` ${t("alle Gruppen")}` : ` ${t("Gr.")} ${b}`) : ` K${b + 1}`) : ""}`); }
  fnShort(d, k) { return this.fnLabel(d, k).replace(/ \(.*\)$/, ""); }
  chName(d, bit) { return this.chUserName(d, bit) || this.chDefault(d, bit); }
  fnLabel(d, k) { return d?.type?.function_labels?.[k] ?? this.kf[k] ?? t("Funktion {n}", { n: k }); }
  keyShort(k) { const l = { 5: "links", 6: "rechts", 1: "LO", 2: "LU", 3: "RO", 4: "RU" }[k]; return l ? t(l) : ""; }
  keyLabel(k) { return t({ 5: "Wippe links", 6: "Wippe rechts", 1: "Taste links oben", 2: "Taste links unten", 3: "Taste rechts oben", 4: "Taste rechts unten" }[k] || "Sender"); }
  typeInfo(t) { return this.s.info?.sender_types?.[t]; }
  typeLabel(x) { return this.typeInfo(x.type)?.label; }
  sourceLabel(src) { const l = { eep: "aus Lerntelegramm", memory: "aus Gerätespeicher", pattern: "aus Telegramm erkannt", manual: "von dir gewählt" }[src]; return l ? t(l) : ""; }
  fnGroupFor(d, fn) {
    const nr = d.type.group_by_function?.[fn];
    const groups = d.type.groups;
    return groups.find((g) => g.number === nr) || groups[groups.length - 1];
  }
  freeRow(d, g, exclude = null) {
    for (let r = g.start; r < g.end; r++) if (r !== exclude && isEmptyRow(this.rowValue(d, r))) return r;
    return null;
  }

  entriesOf(d) {
    const out = [];
    for (const g of d.type.groups) for (let r = g.start; r < g.end; r++) {
      const pend = this.pendingFor(d.address)[r] !== undefined;
      let hex = this.rowValue(d, r); let removed = false;
      if (isEmptyRow(hex)) { if (!pend || isEmptyRow(d.memory[r])) continue; hex = d.memory[r]; removed = true; }
      const b = hexToBytes(hex); out.push({ row: r, id: idStr(b), key: b[4], fn: b[5], ch: b[6], val: b[7], group: g.number,
        pending: pend, removed });
    }
    return out;
  }
  usage(sid) {
    const res = [];
    for (const d of this.s.devices) if (!d.is_fam && d.type.groups.length && this.tableKnown(d))
      for (const e of this.entriesOf(d)) if (e.id === sid && !e.removed) res.push({ d, e });
    return res;
  }
  suggestFn(d, snd, key) {
    const sg = d.type.suggest || {};
    const fb = d.type.functions_by_sender || {};
    let t = snd?.type;
    if (!t && (snd?.id || "").startsWith("00-00-B0-")) t = "controller";
    if (!t && [1, 2, 3, 4, 5, 6].includes(key)) t = "rocker_switch";
    const list = fb[t];
    if (list?.length) {
      if ([1, 2, 3, 4].includes(key)) return list.find((f) => f !== 2 && f !== 3) ?? list[0];
      return list[0];
    }
    if (snd?.kind === "bus_sender" || (snd?.id || "").startsWith("00-00-B0-")) return sg.bus_sender ?? 51;
    if (snd?.eep && this.s.info?.eep_functions?.[snd.eep] !== undefined) return this.s.info.eep_functions[snd.eep];
    if (key === 5 || key === 6 || snd?.kind === "rocker") return sg.rocker ?? 2;
    return sg.rocker ?? 1;
  }

  _assign(addr, bit, sid, key) {
    const d = this.s.devices.find((x) => x.address === addr); if (!d) return;
    if (!this.tableKnown(d)) { this.s.error = t("{dev}: ID-Tabelle unbekannt – Speicher zuerst auslesen.", { dev: this.devLabel(d) }); this.render(); return; }
    const snd = this.sender(sid);
    const useBit = d.type.channel_mode === "bitmask" && d.size > 1 && bit >= 0;
    // same sender + key already present? -> just add the channel to that row (like PCT14)
    const existing = this.entriesOf(d).find((e) => e.id === sid && e.key === key && !e.removed && (!this.isDali(d) || this.chansOf(d, e)[0] === bit));
    if (existing) {
      const ch = useBit ? existing.ch | (1 << bit) : existing.ch;
      this._openEdit(existing.row, addr, { id: sid, key, fn: existing.fn, ch, val: existing.val }, true);
      return;
    }
    const fn = this.suggestFn(d, snd, key);
    const g = this.fnGroupFor(d, fn);
    const row = this.freeRow(d, g);
    if (row === null) { this.s.error = t("{group} von {dev} ist voll.", { group: g.label, dev: this.devLabel(d) }); this.render(); return; }
    const ch = useBit ? 1 << bit : this.isDali(d) ? (bit >= 0 && bit <= 16 ? bit : 16) : 1;
    this._openEdit(row, addr, { id: sid, key, fn, ch, val: 0 }, true);
  }

  _unassign(addr, row, bit) {
    const d = this.s.devices.find((x) => x.address === addr); const b = hexToBytes(this.rowValue(d, row));
    const bits = b[6].toString(2).split("").filter((x) => x === "1").length;
    if (d.type.channel_mode === "bitmask" && d.size > 1 && bit >= 0 && bits > 1) { b[6] &= ~(1 << bit); this.setPending(addr, row, bytesToHex(b)); }
    else this.setPending(addr, row, "0000000000000000");
    this.render();
  }

  _senderOptions(withKeys) {
    const list = this.s.senders.filter((x) => !x.hidden && !this.feedbackInfo(x));
    const opts = [];
    for (const x of list) {
      const tl = this.typeLabel(x);
      const nm = (x.name ? `${x.name} (${x.id})` : x.id) + (tl ? ` · ${tl}` : "");
      if (withKeys && (x.type === "rocker_switch" || x.keys?.length || x.buttons?.length)) {
        const rockers = x.keys?.length ? x.keys : [5, 6];
        const buttons = [...new Set([...rockers.flatMap((k) => (k === 5 ? [1, 2] : [3, 4])), ...(x.buttons || [])])].sort();
        for (const k of [...rockers, ...buttons]) opts.push([`${x.id}|${k}`, `${nm} – ${this.keyLabel(k)}`]);
      } else opts.push([`${x.id}|${withKeys ? 0 : ""}`, nm]);
    }
    return opts;
  }

  _controlsGrid(x, used, isRocker, mode) {
    const chip = (k) => `<span class="chip" draggable="true" data-drag="${esc(x.id)}|${k}" title="${esc(this.keyLabel(k))} – ${t("auf einen Kanal ziehen")}">⠿ ${k ? (k >= 5 ? this.keyLabel(k) : this.keyLabel(k).replace(t("Taste "), "")) : t("Sender")}</span>`;
    const lines = (list, withKey) => list.map(({ d, e }) => `<div class="as">→ <b>${esc(this.targetNames(d, e).join(" + "))}</b> · ${esc(this.fnShort(d, e.fn))}${withKey && this.keyShort(e.key) ? ` (${esc(this.keyShort(e.key))})` : ""}</div>`).join("");
    const pick = (keys) => used.filter(({ e }) => keys.includes(e.key));
    if (!isRocker) return `<div class="ctlgrid one"><div class="ctl">${chip(0)}${lines(used, true) || `<div class="as">${t("noch nicht zugeordnet")}</div>`}</div></div>`;
    const shown = new Set();
    const cols = [[5, 1, 2], [6, 3, 4]].map(([rk, top, bot]) => {
      if (mode === "buttons") {
        const whole = pick([rk]); whole.forEach((u) => shown.add(u));
        const cell = (k) => { const l = pick([k]); l.forEach((u) => shown.add(u)); return `<div style="margin-top:4px">${chip(k)}${lines(l) || `<div class="as">–</div>`}</div>`; };
        return `<div class="ctl">${whole.length ? `<div class="whole">${t("ganze {key}:", { key: esc(this.keyLabel(rk)) })}${lines(whole)}</div>` : ""}${cell(top)}${cell(bot)}</div>`;
      }
      const l = pick([rk, top, bot]); l.forEach((u) => shown.add(u));
      return `<div class="ctl">${chip(rk)}${lines(l, true) || `<div class="as">${t("noch nicht zugeordnet")}</div>`}</div>`;
    });
    const rest = used.filter((u) => !shown.has(u));
    return `<div class="ctlgrid">${cols.join("")}</div>${rest.length ? `<div class="ctl" style="margin-top:6px"><div class="as">${t("Weitere Einträge:")}</div>${lines(rest, true)}</div>` : ""}`;
  }

  _learnView() {
    const s = this.s; const now = Date.now();
    const list = s.senders.filter((x) => !(s.hideBus && this.feedbackInfo(x) && !this.usage(x.id).length))
      .filter((x) => !s.typeFilter || (s.typeFilter === "__none" ? !x.type : x.type === s.typeFilter));
    const hiddenCount = s.senders.length - list.length;
    const cards = list.map((x) => {
      const hot = now - (s.flash[x.id] || 0) < 8000;
      const used = this.usage(x.id);
      const isRocker = x.type === "rocker_switch" || x.keys?.length || x.buttons?.length;
      const mode = (s.cardMode || {})[x.id] || "rocker";
      let keys;
      if (!isRocker) keys = [0];
      else if (mode === "buttons") {
        const rockers = x.keys?.length ? x.keys : [5, 6];
        keys = [...new Set([...rockers.flatMap((k) => (k === 5 ? [1, 2] : [3, 4])), ...(x.buttons || [])])].sort();
      } else keys = x.keys?.length ? x.keys : [5, 6];
      const typeSel = `<select data-a="sender-type" data-v="${esc(x.id)}" style="font:inherit;font-size:12px;padding:2px 4px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);max-width:100%">
        <option value="">${t("Typ:")} ${esc(this.typeLabel(x) || t("unbekannt"))}${x.type_source ? ` (${esc(this.sourceLabel(x.type_source))})` : ""}</option>
        ${Object.entries(s.info?.sender_types || {}).filter(([k]) => k !== "unknown").map(([k, v]) => `<option value="${k}">→ ${esc(v.label)}${v.examples ? ` (${esc(v.examples)})` : ""}</option>`).join("")}
        ${x.type_source === "manual" ? `<option value="__auto">↺ ${t("wieder automatisch erkennen")}</option>` : ""}</select>`;
      const lp = x.last_press && hot ? ` · ${t("gerade: Wippe {side} {dir}", { side: this.keyShort(x.last_press.key), dir: t(x.last_press.direction) })}` : "";
      return `<div class="scard ${hot ? "hot" : ""}">
        <div class="row" style="flex-wrap:nowrap"><input class="name" data-a="sender-name" data-v="${esc(x.id)}" value="${esc(x.name || "")}" placeholder="${t("Namen vergeben…")}">
          <button class="b sm d" data-a="sender-del" data-v="${esc(x.id)}" title="${t("Aus der Liste entfernen")}">✕</button></div>
        <div class="muted"><span class="mono">${esc(x.id)}</span> · ${esc(this.feedbackInfo(x) || this.typeLabel(x) || this.kindLabel(x.kind))}${x.eep ? ` · ${esc(x.eep)}` : ""}${(x.presses ?? x.count) ? ` · ${x.presses ?? x.count}× ${x.kind === "rocker" ? t("gedrückt") : t("empfangen")}` : x.from_memory ? ` · ${t("noch nicht gehört")}` : ""}${lp}</div>
        <div style="margin-top:4px">${typeSel}</div>
        ${this._controlsGrid(x, used, isRocker, mode)}
        ${isRocker ? `<div style="margin-top:4px"><button class="b sm" data-a="card-mode" data-v="${esc(x.id)}">${mode === "buttons" ? t("als Wippen anzeigen") : t("als Einzeltasten anzeigen")}</button></div>` : ""}
      </div>`;
    }).join("");
    const devs = s.devices.filter((d) => !d.is_fam && d.type.groups.length);
    const opts = this._senderOptions(true);
    const tiles = devs.map((d) => {
      const unread = !this.tableKnown(d);
      const entries = unread ? [] : this.entriesOf(d);
      let chans = d.type.channel_mode === "bitmask" && d.size > 1 ? [...Array(Math.min(8, d.size)).keys()] : [-1];
      let daliHidden = 0;
      if (this.isDali(d)) {
        const all = [...Array(16).keys(), 16];
        const showAll = (s.daliAll || {})[d.address];
        chans = all.filter((b) => showAll || b === 16 || this.chUserName(d, b) || entries.some((e) => this.chansOf(d, e).includes(b)));
        daliHidden = all.length - chans.length;
      }
      const tile = (bit) => {
        const mine = entries.filter((e) => this.chansOf(d, e).includes(bit));
        const addr = this.chAddr(d, bit); const uname = this.chUserName(d, bit);
        const sugg = !uname && mine.map((e) => this.sender(e.id)).find((x) => x?.type === "controller" && x.name)?.name;
        return `<div class="tile" data-drop="${d.address}|${bit}"><div class="t">${addr === null ? `<div style="font-weight:500;font-size:13px;padding:2px 4px">${esc(this.chDefault(d, bit))}</div>` : `<input class="name" style="font-weight:500;font-size:13px;width:100%;box-sizing:border-box;border:1px solid transparent;border-radius:6px;padding:2px 4px;background:transparent;color:var(--primary-text-color)" data-a="channel-name" data-v="${addr}" value="${esc(uname)}" placeholder="${esc(this.chDefault(d, bit))} – ${t("Namen vergeben…")}" title="${t("Kanal benennen")}">`}
          ${uname ? `<div class="note" style="padding-left:4px">${esc(this.chDefault(d, bit))}</div>` : sugg ? `<button class="b sm" style="margin:2px 0 0 4px" data-a="channel-sugg" data-v="${addr}|${esc(sugg)}">${t("Name übernehmen:")} ${esc(sugg)}</button>` : ""}</div>
          ${mine.map((e) => `<div class="entry ${e.pending ? "pending" : ""} ${e.removed ? "removed" : ""}" title="${t("Zeile {row}: Funktion {fn}", { row: e.row, fn: e.fn })} – ${esc(this.fnLabel(d, e.fn))}">
            <div><div class="nm">${esc(this.senderName(e.id))}${this.keyShort(e.key) ? ` <span class="muted" style="font-weight:400">· ${esc(this.keyLabel(e.key))}</span>` : ""}</div>
            <div class="muted">${esc(this.fnLabel(d, e.fn))}</div></div>
            ${e.pending ? `<button class="x" style="color:var(--secondary-text-color)" data-a="revert" data-v="${d.address}|${e.row}" title="${t("Änderung zurücknehmen")}">↺</button>`
              : `<button class="x" data-a="unassign" data-v="${d.address}|${e.row}|${bit}" title="${t("Zuordnung entfernen")}">✕</button>`}</div>`).join("")}
          <select data-a="assign" data-v="${d.address}|${bit}"><option value="">${t("+ Sender zuordnen…")}</option>${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select>
        </div>`;
      };
      const n = Object.keys(this.pendingFor(d.address)).length;
      return `<div class="card" style="padding:12px"><div class="row"><b class="grow">${esc(this.devLabel(d))}</b><span class="muted">${esc(d.type.description)}</span>${n ? `<span class="badge w">${t("{n} geändert", { n })}</span>` : ""}</div>
        ${unread ? `<div class="muted" style="margin-top:6px">${t("Speicher noch nicht gelesen – zuerst unter „Geräte“ „Bus scannen“.")}</div>` : `<div class="tiles">${chans.map(tile).join("")}</div>`}
        ${this.isDali(d) && !unread ? `<div style="margin-top:6px"><button class="b sm" data-a="dali-all" data-v="${d.address}">${(s.daliAll || {})[d.address] ? t("Nur belegte und benannte Gruppen zeigen") : t("Alle 16 DALI-Gruppen zeigen ({n} ausgeblendet)", { n: daliHidden })}</button></div>` : ""}</div>`;
    }).join("");
    const pendDevs = Object.keys(s.pending).length;
    const pendRows = Object.values(s.pending).reduce((a, p) => a + Object.keys(p).length, 0);
    return `<div class="card"><div class="row">
        <div class="grow"><b>${t("Sender erkennen")}</b><div class="muted">${t("Lauschen starten, dann nacheinander die Taster betätigen. Erkannte Sender bleiben gespeichert und können benannt werden.")}</div></div>
        <select data-a="monitor-secs" style="font:inherit;padding:6px;border-radius:8px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)">
          ${[[60, "1 Minute"], [120, "2 Minuten"], [300, "5 Minuten"], [900, "15 Minuten"]].map(([v, l]) => `<option value="${v}" ${s.monitorSecs === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select>
        ${s.monitoring ? `<button class="b" data-a="monitor-stop">${t("Stoppen")}</button>` : `<button class="b p" data-a="monitor-start" ${s.busy || !this.canWrite ? "disabled" : ""}>${t("Lauschen starten")}</button>`}</div>
        <div class="row" style="margin-top:8px;gap:16px">
          <label class="muted"><input type="checkbox" data-a="hide-bus" ${s.hideBus ? "checked" : ""}> ${t("Rückmeldungen der Aktoren ausblenden")}${s.hideBus && hiddenCount ? ` (${t("{n} ausgeblendet", { n: hiddenCount })})` : ""}</label>
          <span class="grow"></span><button class="b sm" data-a="senders-clear">${t("Unbenannte entfernen")}</button></div></div>
      <div class="learn"><div>
        <div class="row" style="margin:0 0 6px"><span class="muted grow">${t("{n} Sender · Chips auf einen Kanal ziehen", { n: list.length })}</span>
          <select data-a="type-filter" style="font:inherit;font-size:12.5px;padding:3px 6px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color)">
            <option value="">${t("Alle Typen")}</option>${Object.entries(s.info?.sender_types || {}).filter(([k]) => k !== "unknown").map(([k, v]) => `<option value="${k}" ${s.typeFilter === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
            <option value="__none" ${s.typeFilter === "__none" ? "selected" : ""}>${t("Ohne Typ")}</option></select></div>
        ${cards || `<div class="card empty-state">${t("Noch keine Sender. Starte „Lauschen“ und drücke deine Taster.")}</div>`}</div>
        <div>${tiles || `<div class="card empty-state">${t("Keine Aktoren mit ID-Tabelle bekannt. Zuerst unter „Geräte“ den Bus scannen.")}</div>`}
        ${pendDevs ? `<div class="pendingbar"><b>${t(pendRows > 1 ? "{rows} Änderungen" : "1 Änderung", { rows: pendRows })} ${t(pendDevs > 1 ? "an {devs} Geräten" : "an 1 Gerät", { devs: pendDevs })}</b><span class="grow"></span>
          <button class="b" data-a="discard-all">${t("Alle verwerfen")}</button>${this.canWrite ? `<button class="b p" data-a="confirm-all" ${s.busy ? "disabled" : ""}>${t("Auf Geräte schreiben")}</button>` : `<button class="b p" data-a="plan-save">${t("Vormerken")}</button>`}</div>` : ""}</div></div>`;
  }

  _confirmAllDialog() {
    const parts = Object.entries(this.s.pending).map(([a, p]) => {
      const d = this.s.devices.find((x) => x.address === +a);
      const rows = Object.keys(p).map(Number).sort((x, y) => x - y).map((r) => {
        const nb = hexToBytes(p[r]); const desc = isEmptyRow(p[r]) ? t("Eintrag löschen") : `${esc(this.senderName(idStr(nb)))} · ${esc(this.fnLabel(d, nb[5]))}`;
        return `<tr><td class="mono">${r}</td><td>${desc}</td><td class="mono">${spaced(p[r])}</td></tr>`;
      }).join("");
      return `<h3 style="font-size:15px;margin:12px 0 4px">${esc(this.devLabel(d))}</h3><table><tbody>${rows}</tbody></table>`;
    }).join("");
    return `<div class="overlay"><div class="dialog"><h2>${t("Änderungen auf die Geräte schreiben?")}</h2>
      <p class="muted">${t("Pro Gerät wird der Bus kurz gesperrt, der Speicher gesichert, geschrieben und jede Zeile zurückgelesen.")}</p>${parts}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="b" data-a="close">${t("Abbrechen")}</button><button class="b p" data-a="write-all">${t("Jetzt schreiben")}</button></div></div></div>`;
  }

  _sitesView() {
    const s = this.s; const st = this.st;
    const secure = window.isSecureContext; const serial = !!navigator.serial;
    const srcLabel = { bus: t("vom Bus"), pct14: t("PCT14-Export"), "pct14+bus": t("PCT14 + Bus"), project: t("Projektdatei") };
    const rows = s.sites.map((x) => `<tr>
      <td><input class="txt" style="width:100%;box-sizing:border-box;font-weight:500" data-a="site-name" data-v="${esc(x.id)}" value="${esc(x.name)}" placeholder="${esc(this.siteLabel({ ...x, name: "" }))} – ${t("Namen vergeben…")}">
        <div class="note mono">${esc(x.base_id || t("ohne FAM14"))}</div></td>
      <td><input class="txt" style="width:130px" data-a="site-loc" data-v="${esc(x.id)}" value="${esc(x.location)}" placeholder="${t("Ort, z. B. UV EG")}"></td>
      <td><span class="badge">${esc(srcLabel[x.source] || x.source)}</span></td>
      <td>${x.devices}${x.devices ? `<div class="note">${t("{n} gelesen", { n: x.read })}</div>` : ""}</td>
      <td title="${esc(x.feedback.map((f) => `${t("Adr.")} ${f.address} → ${f.id}`).join("\n"))}">${x.feedback.length || "–"}</td>
      <td>${x.pending ? `<span class="badge w">${t("{n} vorgemerkt", { n: x.pending })}</span>` : ""}</td>
      <td style="white-space:nowrap">${x.connected ? `<span class="badge ok">${t("verbunden")}</span> ` : ""}${x.active ? `<span class="badge">${t("ausgewählt")}</span>` : ""}</td>
      <td style="text-align:right;white-space:nowrap">${x.active ? "" : `<button class="b sm" data-a="site-open" data-v="${esc(x.id)}">${t("Öffnen")}</button>`}
        <button class="b sm d" data-a="site-del" data-v="${esc(x.id)}" title="${t("Anlage aus Home Assistant entfernen")}">✕</button></td></tr>`).join("");
    const fb = (s.site?.feedback || []);
    const bridgeCard = `<div class="card"><div class="row"><div class="grow"><b>${t("Laptop-Brücke")}</b>
        <div class="muted">${t("Laptop per Mini-USB an den FAM14 des Verteilers stecken und hier verbinden. Der Browser reicht die Daten nur an Home Assistant weiter – Sicherungen, Namen und Zuordnungen landen direkt hier.")}</div></div>
        ${s.bridge.active ? `<button class="b" data-a="bridge-detect" ${s.busy ? "disabled" : ""}>${t("Anlage erkennen")}</button><button class="b" data-a="bridge-close">${t("Trennen")}</button>`
          : `<button class="b p" data-a="bridge-open" ${!secure || !serial ? "disabled" : ""}>${t("Laptop verbinden")}</button>`}</div>
      ${s.bridge.active ? `<div class="note" style="margin-top:6px">${t("Verbunden:")} ${esc(s.bridge.label || t("USB-Gerät"))}${st.connected_site ? ` · ${t("am Bus:")} ${esc(st.connected_site)}` : ""}</div>` : ""}
      ${!secure ? `<div class="err">${t("Diese Seite ist nicht über HTTPS geöffnet. Der Browser erlaubt USB-Zugriff (Web Serial) nur auf HTTPS-Seiten – öffne Home Assistant über eine HTTPS-Adresse (eigenes Zertifikat oder Nabu Casa).")}</div>`
        : !serial ? `<div class="err">${t("Dieser Browser unterstützt Web Serial nicht. Nutze Chrome, Edge, Opera oder Firefox ab Version 151 auf einem Computer.")}</div>` : ""}</div>`;
    return `${bridgeCard}
      <div class="card"><div class="row"><div class="grow"><b>${t("Anlagen im Haus")}</b><div class="muted">${t("Eine Anlage je FAM14, erkannt an dessen Basis-ID. Neue Anlagen entstehen beim Scan, beim Verbinden eines Laptops oder per PCT14-Import.")}</div></div>
        <button class="b" data-a="pct-import">${t("PCT14-Export importieren…")}</button><input type="file" accept=".xml,text/xml,application/xml" id="pct-file" style="display:none" data-a="pct-file">
        <button class="b" data-a="prj-export" ${s.sites.length ? "" : "disabled"}>${t("Projekt exportieren")}</button>
        <button class="b" data-a="prj-import">${t("Projekt importieren…")}</button><input type="file" accept=".json,application/json" id="prj-file" style="display:none" data-a="prj-file"></div>
        ${rows ? `<table style="margin-top:10px"><thead><tr><th>${t("Name / Basis-ID")}</th><th>${t("Ort")}</th><th>${t("Quelle")}</th><th>${t("Geräte")}</th><th title="${t("Busadressen, deren Zustand der FAM14 per Funk meldet")}">${t("Funk-Rückm.")}</th><th></th><th></th><th></th></tr></thead><tbody>${rows}</tbody></table>`
          : `<div class="empty-state">${t("Noch keine Anlage. Verbinde einen Laptop mit einem FAM14, scanne den Bus oder importiere einen PCT14-Export.")}</div>`}</div>
      <div class="card"><div class="row"><div class="grow"><b>${t("Home Assistant per Funkstick")}</b>
        <div class="muted">${t("Jeder Kanal im Haus bekommt eine eigene Sender-ID des Funksticks (Basis-ID + 1, 2, 3 …) und wird direkt in die ID-Tabellen eingetragen – ohne Einlernen am Drehschalter. Die Einträge werden vorgemerkt und beim Anschluss der jeweiligen Anlage geschrieben.")}</div></div>
        <button class="b p" data-a="ha-assist" ${s.sites.length ? "" : "disabled"}>${t("HA-Sender eintragen…")}</button></div>
        ${fb.length ? `<div style="margin-top:10px"><div class="muted">${t("Rückmelde-IDs von „{site}“ (für die Steuer-Integration):", { site: esc(this.siteLabel(s.site)) })}</div>
          <div class="row" style="gap:6px;margin-top:4px">${fb.map((f) => `<span class="badge mono" title="${t("Busadresse {n}", { n: f.address })}">${t("Adr.")} ${f.address} → ${esc(f.id)}</span>`).join("")}</div></div>` : ""}</div>`;
  }

  _backupsView() {
    const s = this.s;
    const rows = s.backups.map((b) => `<tr><td>${esc(b.name)}<div class="note mono">${esc(b.id)}</div></td>
      <td>${fmtDate(b.created)}</td><td><span class="badge ${b.kind === "auto" ? "" : "ok"}">${b.kind === "auto" ? t("automatisch") : b.kind === "import" ? t("importiert") : t("manuell")}</span></td>
      <td>${b.devices}</td>
      <td style="text-align:right;white-space:nowrap"><button class="b sm" data-a="bk-download" data-v="${esc(b.id)}">${t("Herunterladen")}</button>
      <button class="b sm" data-a="bk-restore" data-v="${esc(b.id)}" ${s.busy ? "disabled" : ""}>${t("Wiederherstellen…")}</button>
      <button class="b sm d" data-a="bk-delete" data-v="${esc(b.id)}">${t("Löschen")}</button></td></tr>`).join("");
    return `<div class="card"><div class="row"><div class="grow"><b>${t("Sicherungen")}</b><div class="muted">${t("Kompletter Speicher aller Busgeräte. Vor jedem Schreibvorgang wird zusätzlich automatisch der Speicher des betroffenen Geräts gesichert. Ablage:")} <span class="mono">config/eltako_bus_config/backups</span></div></div>
      <input class="hex" style="width:220px;font-family:inherit" placeholder="${t("Name der Sicherung")}" data-a="bk-name">
      <button class="b p" data-a="bk-create" ${s.busy ? "disabled" : ""}>${t("Neue Sicherung")}</button>
      <button class="b" data-a="bk-import">${t("Importieren…")}</button><input type="file" accept=".json,application/json" id="bk-file" style="display:none" data-a="bk-file"></div></div>
      <div class="card">${rows ? `<table><thead><tr><th>${t("Name")}</th><th>${t("Erstellt")}</th><th>${t("Art")}</th><th>${t("Geräte")}</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty-state">${t("Noch keine Sicherungen. Lege vor der ersten Änderung eine an.")}</div>`}</div>`;
  }

  _infoView() {
    const i = this.s.info; const st = this.st;
    const gw = { fam14: t("FAM14 (Mini-USB)"), fgw14usb: t("FGW14-USB (experimentell)"), rs485: t("RS485-Adapter"), bridge: t("nur Laptop-Brücke") }[i?.gateway] || i?.gateway;
    const p = this.s.probe;
    return `<div class="card"><b>${t("Verbindung")}</b><div class="kv" style="margin-top:10px">
      <span class="muted">${t("Schnittstelle")}</span><span class="mono">${esc(i?.port || t("kein fester Anschluss"))}</span>
      <span class="muted">Gateway</span><span>${esc(gw)}</span>
      <span class="muted">${t("Laptop-Brücke")}</span><span>${st.bridge ? `${t("verbunden")}${this.s.bridge.label ? ` (${esc(this.s.bridge.label)})` : ""}` : "–"}</span>
      <span class="muted">${t("Basis-ID (FAM14)")}</span><span class="mono">${esc(st.base_id || "–")}</span>
      <span class="muted">${t("Bussperre bestätigt")}</span><span>${st.fam_ack == null ? "–" : st.fam_ack ? t("ja (FAM14 antwortet)") : t("nein")}</span>
      <span class="muted">${t("Echo auf der Leitung")}</span><span>${st.echo == null ? "–" : st.echo ? t("ja") : t("nein")}</span></div>
      <div class="row" style="margin-top:14px"><button class="b p" data-a="probe" ${this.s.busy || !this.reachable ? "disabled" : ""}>${t("Verbindung testen")}</button>
      <span class="muted">${t("Prüft Bussperre, FAM14 und ob Geräte auf Speicheranfragen antworten.")}</span></div>
      ${p ? `<div class="kv" style="margin-top:12px">
        <span class="muted">${t("FAM14 bestätigt Sperre")}</span><span>${p.fam_lock_ack ? "✔" : "✘"}</span>
        <span class="muted">${t("FAM14 gefunden")}</span><span>${p.fam_found ? "✔" : "✘"}</span>
        <span class="muted">${t("Geräte antworten")}</span><span>${p.devices_answering.length ? `✔ (${t("Adresse")} ${p.devices_answering.join(", ")})` : `✘ (${t("Adressen 1–16 geprüft")})`}</span>
        <span class="muted">${t("Speicher lesbar")}</span><span>${p.memory_read_ok ? `✔ <span class="mono">${esc(p.sample_row)}</span>` : "✘"}</span>
        <span class="muted">${t("Telegramme empfangen")}</span><span>${p.frames_received}</span></div>
        <div class="note" style="margin-top:8px">${p.memory_read_ok ? t("Speicherzugriff funktioniert – alle Funktionen sind nutzbar.") : t("Speicherzugriff funktioniert über dieses Gateway nicht. Verbinde Home Assistant mit der Mini-USB-Buchse des FAM14 und wähle in der Integration „FAM14“.")}</div>` : ""}</div>
      <div class="card"><b>${t("Funktest")}</b>
        <div class="muted" style="margin-top:4px">${t("Legt ein Funktelegramm auf den Bus. Ob der FAM14 es in die Luft sendet, zeigt ein Funkaktor im Lernmodus (z. B. Baureihe 61/62) oder ein Funkstick, der mithört. Der Bus bleibt dabei frei.")}</div>
        <div class="row" style="margin-top:10px"><label class="muted">${t("Sender-ID")}</label>
          <input class="txt mono" style="width:130px" data-a="radio-sender" value="${esc(this.s.radio.sender)}" placeholder="FF-AA-80-01">
          <button class="b" data-a="radio" data-v="teach_in" ${this.s.busy || !this.canWrite ? "disabled" : ""}>${t("Lerntelegramm A5-38-08")}</button>
          <button class="b" data-a="radio" data-v="on" ${this.s.busy || !this.canWrite ? "disabled" : ""}>${t("Ein")}</button>
          <button class="b" data-a="radio" data-v="off" ${this.s.busy || !this.canWrite ? "disabled" : ""}>${t("Aus")}</button></div>
        ${this.s.radio.last ? `<div class="note mono" style="margin-top:6px">${t("Gesendet:")} ${esc(this.s.radio.last)}</div>` : ""}</div>
      <div class="card"><b>${t("Hinweise")}</b><ul class="muted" style="line-height:1.6">
      <li>${t("Vor dem Schreiben sichert die Integration den Speicher des Geräts automatisch und liest jede geschriebene Zeile zur Kontrolle zurück.")}</li>
      <li>${t("PCT14 und diese Integration dürfen nicht gleichzeitig auf den FAM14 zugreifen.")}</li>
      <li>${t("Die Gerätesteuerung (Licht, Rollläden …) übernimmt weiterhin deine Steuer-Integration. Sender-IDs aus Home Assistant trägst du unter „Anlagen → HA-Sender eintragen“ oder in der ID-Tabelle mit der Funktion „… vom Controller (GFVS)“ ein.")}</li></ul></div>`;
  }

  // ---------------------------------------------------------------- dialogs
  _dialog() {
    const g = this.s.dialog;
    if (g.type === "edit") return this._editDialog(g);
    if (g.type === "confirm-write") return this._confirmDialog(g);
    if (g.type === "restore") return this._restoreDialog(g);
    if (g.type === "confirm-all") return this._confirmAllDialog();
    if (g.type === "ha-assist") return this._assistDialog(g);
    if (g.type === "confirm") return `<div class="overlay"><div class="dialog"><h2>${esc(g.title)}</h2><p>${esc(g.text)}</p>
      <div class="row" style="justify-content:flex-end"><button class="b" data-a="close">${t("Abbrechen")}</button><button class="b p ${g.danger ? "d" : ""}" data-a="dlg-ok">${esc(g.ok)}</button></div></div></div>`;
    return "";
  }

  _assistDialog(g) {
    const bySite = {};
    for (const tg of g.targets || []) (bySite[tg.site] = bySite[tg.site] || []).push(tg);
    const key = (tg) => `${tg.site}|${tg.address}|${tg.bit}`;
    const list = Object.entries(bySite).map(([site, ts]) => `<h3 style="font-size:15px;margin:12px 0 4px">${esc(ts[0].site_name)}</h3>${ts.map((tg) => {
      const dis = !tg.known;
      return `<label class="tgt ${dis ? "off" : ""}"><input type="checkbox" data-f="tgt" data-v="${esc(key(tg))}" ${g.sel.includes(key(tg)) ? "checked" : ""} ${dis ? "disabled" : ""}>
        <span class="grow"><b>${esc(tg.label)}</b> <span class="muted">${esc(tg.label !== tg.default_label ? tg.default_label : tg.device)}</span></span>
        ${dis ? `<span class="note">${t("ID-Tabelle unbekannt")}</span>` : tg.existing.length ? `<span class="note mono" title="${t("Bereits eingetragene Controller-IDs")}">${t("schon:")} ${esc(tg.existing.join(", "))}</span>` : ""}</label>`;
    }).join("")}`).join("");
    const res = g.result;
    return `<div class="overlay"><div class="dialog"><h2>${t("Home-Assistant-Sender eintragen")}</h2>
      <p class="muted">${t("Basis-ID des Funksticks eingeben (steht in der Steuer-Integration, z. B. FF-AA-80-00) und die Kanäle wählen. Jeder Kanal bekommt die nächste freie ID; geschrieben wird beim Anschluss der jeweiligen Anlage.")}</p>
      <div class="field"><label>${t("Basis-ID des Funksticks")}</label><div class="row"><input class="grow mono" data-f="stick" value="${esc(g.stick || "")}" placeholder="FF-AA-80-00">
        <button class="b" data-a="assist-load">${t("Kanäle laden")}</button></div><div class="err" id="err-stick">${esc(g.err || "")}</div></div>
      ${res ? `<div class="card" style="padding:10px"><b>${t(res.assigned.length === 1 ? "1 Kanal vorgemerkt" : "{n} Kanäle vorgemerkt", { n: res.assigned.length })}</b>
          ${res.assigned.map((a) => `<div class="tgt"><span class="mono">${esc(a.sender_id)}</span><span class="grow">${esc(a.label)}</span><span class="note">${t("Zeile")} ${a.row}</span></div>`).join("")}
          ${res.skipped.map((a) => `<div class="tgt off"><span class="grow">${t("Adr.")} ${a.address}${a.bit >= 0 ? ` K${a.bit + 1}` : ""}</span><span class="note">${esc(a.reason)}</span></div>`).join("")}
          <div class="note" style="margin-top:6px">${t("In der Steuer-Integration legst du pro Kanal ein Gerät mit genau dieser Sender-ID an.")}</div></div>`
        : g.targets ? (list || `<div class="muted">${t("Keine Aktoren mit ID-Tabelle bekannt.")}</div>`) : ""}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="b" data-a="close">${res ? t("Schließen") : t("Abbrechen")}</button>
        ${res ? "" : `<button class="b p" data-a="assist-ok" ${g.sel.length ? "" : "disabled"}>${g.sel.length ? t(g.sel.length === 1 ? "1 Kanal eintragen" : "{n} Kanäle eintragen", { n: g.sel.length }) : t("Kanäle wählen")}</button>`}</div></div></div>`;
  }

  _editDialog(g) {
    const d = this.s.devices.find((x) => x.address === g.address) || this.dev; const e = g.e; const kf = this.kf;
    const sidNorm = cleanHex(e.id).length === 8 ? idStr(hexToBytes(cleanHex(e.id))) : "";
    const sndType = this.sender(sidNorm)?.type || ([1, 2, 3, 4, 5, 6].includes(e.key) ? "rocker_switch" : null);
    const fitting = (d.type.functions_by_sender || {})[sndType] || [];
    const opt = (k, sel) => `<option value="${k}" ${sel ? "selected" : ""}>${k} – ${esc(this.fnLabel(d, k))}</option>`;
    const qkind = [5, 6].includes(e.key) ? "rocker" : [1, 2, 3, 4].includes(e.key) ? "button" : null;
    const quick = (qkind && d.type.quick_functions?.[qkind]) || [];
    const fnOpts = (fitting.length ? `<optgroup label="${t("Passend für {type}", { type: esc(this.typeInfo(sndType)?.label || "") })}">${fitting.map((k) => opt(k, k === e.fn)).join("")}</optgroup>` : "")
      + `<optgroup label="${t("Alle Funktionen")}">${Object.keys(kf).map(Number).map((k) => opt(k, k === e.fn && !fitting.includes(k))).join("")}</optgroup>`
      + (kf[e.fn] === undefined ? `<option value="${e.fn}" selected>${e.fn} – ${t("unbekannt")}</option>` : "");
    const keyOpts = Object.entries(this.s.info?.key_labels || {}).map(([k, v]) => `<option value="${k}" ${+k === e.key ? "selected" : ""}>${esc(v)}</option>`).join("")
      + (this.s.info?.key_labels?.[e.key] === undefined ? `<option value="${e.key}" selected>${t("Taste {n}", { n: e.key })}</option>` : "");
    let ch;
    if (d.type.channel_mode === "bitmask" && d.size > 1) {
      ch = `<div class="chk">${Array.from({ length: Math.min(8, d.size) }, (_, i) => `<label><input type="checkbox" data-f="chbit" data-v="${i}" ${e.ch & (1 << i) ? "checked" : ""}> ${esc(this.chUserName(d, i) || t("Kanal {n}", { n: i + 1 }))}</label>`).join("")}</div>`;
    } else if (d.type.channel_mode === "dali_group") {
      ch = `<select data-f="ch">${Array.from({ length: 17 }, (_, i) => `<option value="${i}" ${i === e.ch ? "selected" : ""}>${esc(i === 16 ? t("Alle Gruppen (Broadcast)") : (this.chUserName(d, i) ? `${this.chUserName(d, i)} (${t("Gruppe")} ${i})` : t("DALI-Gruppe {n}", { n: i })))}</option>`).join("")}</select>`;
    } else {
      ch = `<input type="number" min="0" max="255" data-f="ch" value="${e.ch}">`;
    }
    const chLabel = t(d.type.channel_mode === "value" ? "Dimmgeschwindigkeit (Kanal-Byte)" : d.type.channel_mode === "dali_group" ? "DALI-Gruppe" : "Kanäle");
    const l = g.listen;
    const listen = l ? `<div class="card" style="margin:0 0 12px;padding:10px"><div class="row"><b class="grow">${l.running ? t("Lausche auf Telegramme… jetzt den Taster/Sensor betätigen") : t("Empfangene Sender")}</b>${l.running ? "" : `<button class="b sm" data-a="listen">${t("Erneut")}</button>`}</div>
      ${l.found.length ? `<table><tbody>${l.found.map((f) => `<tr><td class="mono">${esc(f.sender)}</td><td>${esc(f.kind)}${f.teach_in ? ` · ${t("Lerntelegramm")}` : ""}${f.bus_device ? ` · ${t("Bus-Aktor")}` : ""}</td><td class="muted">${f.count}×</td><td><button class="b sm" data-a="use-sender" data-v="${esc(f.sender)}">${t("Übernehmen")}</button></td></tr>`).join("")}</tbody></table>` : `<div class="muted">${t("Noch nichts empfangen.")}</div>`}</div>` : "";
    return `<div class="overlay"><div class="dialog"><h2>${g.fromLearn ? t("Zuordnen") : `${t("Zeile")} ${g.row}`} – ${esc(d.type.name)} ${t("Adresse")} ${d.address}</h2>${g.fromLearn ? `<div class="note" style="margin:-6px 0 10px">${t("Zeile {row} · Funktion ist ein Vorschlag – bitte prüfen.", { row: g.row })}</div>` : ""}
      ${listen}
      ${this.s.senders.length ? `<div class="field"><label>${t("Bekannter Sender")}</label><select data-f="known"><option value="">– ${t("auswählen")} –</option>${this._senderOptions(true).map(([v, l]) => `<option value="${esc(v)}" ${v.startsWith(cleanHex(e.id).length === 8 ? idStr(hexToBytes(cleanHex(e.id))) + "|" + e.key : "#") ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>` : ""}
      <div class="field"><label>${t("Sender-ID")}</label><div class="row"><input class="grow mono" data-f="id" value="${esc(e.id)}" placeholder="FE-D4-E9-47">
        <button class="b" data-a="listen" ${l?.running ? "disabled" : ""}>${t("Sender erfassen")}</button></div><div class="err" id="err-id"></div></div>
      <div class="field"><label>${t("Taste")}</label><select data-f="key">${keyOpts}</select></div>
      <div class="field"><label>${t("Funktion")}</label>
        ${quick.length ? `<div class="row" style="gap:6px;margin-bottom:6px">${quick.map((k) => `<button class="b sm ${k === e.fn ? "p" : ""}" data-a="quick-fn" data-v="${k}">${esc(this.fnLabel(d, k).replace(/ \((Wippe|Einzeltaste|rocker|single button)\)$/, ""))}</button>`).join("")}</div>` : ""}
        <select data-f="fn">${fnOpts}</select>
        ${sndType && !fitting.length && sndType !== "unknown" ? `<div class="note" style="color:var(--warning-color,#e65100)">${t("Für „{type}“ ist am {dev} keine passende Funktion bekannt – bitte prüfen, ob das Gerät diesen Sendertyp überhaupt unterstützt.", { type: esc(this.typeInfo(sndType)?.label || sndType), dev: esc(d.type.name) })}</div>` : ""}</div>
      <div class="field"><label>${chLabel}</label>${ch}</div>
      <div class="field"><label>${t("Wert (8. Byte, z. B. Prozent oder Zeit)")}</label><input type="number" min="0" max="255" data-f="val" value="${e.val}"></div>
      <div class="note mono" id="preview">${spaced(this._encode(e))}</div>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b" data-a="close">${t("Abbrechen")}</button><button class="b p" data-a="edit-ok">${t("Übernehmen")}</button></div>
      <div class="note" style="margin-top:8px">${t("„Übernehmen“ merkt die Änderung nur vor – geschrieben wird erst mit „Auf Gerät schreiben“.")}</div></div></div>`;
  }

  _encode(e) {
    const id = cleanHex(e.id).padEnd(8, "0").slice(0, 8);
    const b = [...(hexToBytes(id) || [0, 0, 0, 0]), e.key & 255, e.fn & 255, e.ch & 255, e.val & 255];
    return bytesToHex(b);
  }

  _confirmDialog() {
    const d = this.dev; const p = this.pendingFor(d.address);
    const rows = Object.keys(p).map(Number).sort((a, b) => a - b).map((r) => `<tr><td class="mono">${r}</td><td class="mono">${spaced(d.memory[r])}</td><td class="mono"><b>${spaced(p[r])}</b></td></tr>`).join("");
    return `<div class="overlay"><div class="dialog"><h2>${t("Auf {dev} (Adresse {a}) schreiben?", { dev: esc(d.type.name), a: d.address })}</h2>
      <p class="muted">${t("Der Bus wird kurz gesperrt. Vorher wird der Gerätespeicher automatisch gesichert, danach wird jede Zeile zur Kontrolle zurückgelesen.")}</p>
      <table><thead><tr><th>${t("Zeile")}</th><th>${t("Bisher")}</th><th>${t("Neu")}</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="b" data-a="close">${t("Abbrechen")}</button><button class="b p" data-a="write">${t("Jetzt schreiben")}</button></div></div></div>`;
  }

  _restoreDialog(g) {
    const status = { ok: [t("Änderungen"), "w"], identical: [t("identisch"), "ok"], missing: [t("Gerät fehlt"), "e"], type_mismatch: [t("anderer Gerätetyp"), "e"], not_read: [t("nicht gelesen"), "e"] };
    const rows = (g.diff || []).map((x) => {
      const [label, cls] = status[x.status] || [x.status, ""];
      return `<tr><td><input type="checkbox" data-f="rs" data-v="${x.address}" ${x.status === "ok" ? "" : "disabled"} ${g.sel.includes(x.address) ? "checked" : ""}></td>
      <td class="mono">${x.address}</td><td>${esc(x.type)}${x.current_type ? ` → ${t("jetzt")} ${esc(x.current_type)}` : ""}</td><td><span class="badge ${cls}">${label}</span></td><td>${x.rows.length || ""}</td></tr>`;
    }).join("");
    return `<div class="overlay"><div class="dialog"><h2>${t("Sicherung wiederherstellen")}</h2>
      <p class="muted">${t("Verglichen mit dem zuletzt gelesenen Speicher. Vor dem Schreiben wird der Bus noch einmal komplett gelesen; es werden nur abweichende Zeilen geschrieben.")}</p>
      ${g.diff ? `<table><thead><tr><th></th><th>${t("Adr.")}</th><th>${t("Gerät")}</th><th>${t("Status")}</th><th>${t("Zeilen")}</th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="muted">${t("Vergleiche…")}</div>`}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="b" data-a="close">${t("Abbrechen")}</button>
      <button class="b p" data-a="restore" ${g.sel.length ? "" : "disabled"}>${t(g.sel.length === 1 ? "1 Gerät wiederherstellen" : "{n} Geräte wiederherstellen", { n: g.sel.length })}</button></div></div></div>`;
  }

  // ----------------------------------------------------------------- events
  _onInput(ev) {
    const t = ev.target; const g = this.s.dialog;
    if (g?.type === "edit" && t.dataset.f) {
      this._readEditField(t);
      const pv = this.shadowRoot.getElementById("preview"); if (pv) pv.textContent = spaced(this._encode(g.e));
    }
  }

  _readEditField(t) {
    const e = this.s.dialog.e; const f = t.dataset.f;
    if (f === "id") e.id = t.value;
    else if (f === "chbit") { const bit = 1 << +t.dataset.v; e.ch = t.checked ? e.ch | bit : e.ch & ~bit; }
    else if (["key", "fn", "ch", "val"].includes(f)) e[f] = Math.max(0, Math.min(255, parseInt(t.value || "0", 10) || 0));
  }

  _onChange(ev) {
    const t = ev.target; const a = t.dataset.a; const g = this.s.dialog;
    if (g?.type === "ha-assist" && t.dataset.f) {
      if (t.dataset.f === "stick") g.stick = t.value.trim().toUpperCase();
      else if (t.dataset.f === "tgt") { const v = t.dataset.v; g.sel = t.checked ? [...g.sel, v] : g.sel.filter((x) => x !== v); this.render(); }
      return;
    }
    if (a === "site-sel") { this._selectSite(t.value); return; }
    if (a === "site-name" || a === "site-loc") {
      const field = a === "site-name" ? "name" : "location";
      this._ws("sites/update", { site: t.dataset.v, [field]: t.value.trim() }).then((r) => { this._applySites(r); this._renderSoon(); })
        .catch((e) => { this.s.error = this._msg(e); this.render(); });
      return;
    }
    if (a === "radio-sender") { this.s.radio.sender = t.value.trim().toUpperCase(); return; }
    if (a === "pct-file") { this._importPct(t.files[0]); t.value = ""; return; }
    if (a === "prj-file") { this._importProject(t.files[0]); t.value = ""; return; }
    if (g?.type === "edit" && t.dataset.f === "known") {
      if (!t.value) return; const [sid, k] = t.value.split("|"); g.e.id = sid; if (k !== "" && k !== undefined) g.e.key = +k;
      const d = this.s.devices.find((x) => x.address === g.address); if (d && !g.e.idTouched) g.e.fn = this.suggestFn(d, this.sender(sid), g.e.key);
      this.render(); return;
    }
    if (g?.type === "edit" && t.dataset.f) { this._readEditField(t); const pv = this.shadowRoot.getElementById("preview"); if (pv) pv.textContent = spaced(this._encode(g.e)); return; }
    if (g?.type === "restore" && t.dataset.f === "rs") {
      const v = +t.dataset.v; g.sel = t.checked ? [...g.sel, v] : g.sel.filter((x) => x !== v); this.render(); return;
    }
    if (a === "show-empty") { this.s.showEmpty = t.checked; this.render(); }
    else if (a === "hide-bus") { this.s.hideBus = t.checked; this.render(); }
    else if (a === "monitor-lock") { this.s.monitorLock = t.checked; this.render(); }
    else if (a === "monitor-secs") { this.s.monitorSecs = +t.value; }
    else if (a === "type-filter") { this.s.typeFilter = t.value; this.render(); }
    else if (a === "channel-name") { this._renameChannel(+t.dataset.v, t.value); }
    else if (a === "scene") {
      const [sc, g] = t.dataset.v.split("|").map(Number); const d = this.dev;
      const raw = t.value.trim(); let v;
      if (raw === "" || raw === "-" || raw === "–") v = 101;
      else { v = parseInt(raw, 10); if (!(v >= 0 && v <= 100)) { t.classList.add("bad"); return; } }
      const { row, idx } = this.sceneCell(d, sc, g);
      const b = hexToBytes(this.rowValue(d, row)); b[idx] = v; this.setPending(d.address, row, bytesToHex(b)); this.render();
    }
    else if (a === "sender-type") {
      if (!t.value) return;
      const sid = t.dataset.v; const val = t.value === "__auto" ? "" : t.value;
      this._ws("senders/update", { sender_id: sid, sender_type: val }).then(async () => { await this._loadSenders(); })
        .catch((e) => { this.s.error = this._msg(e); this.render(); });
    }
    else if (a === "assign") { if (!t.value) return; const [sid, k] = t.value.split("|"); const [addr, bit] = t.dataset.v.split("|").map(Number); this._assign(addr, bit, sid, +k || 0); }
    else if (a === "sender-name") {
      const sid = t.dataset.v; const name = t.value.trim();
      this._ws("senders/update", { sender_id: sid, name }).then((x) => { const i = this.s.senders.findIndex((y) => y.id === sid); if (i >= 0) this.s.senders[i] = x; this._renderSoon(); })
        .catch((e) => { this.s.error = this._msg(e); this.render(); });
    }
    else if (a === "hex") {
      const h = cleanHex(t.value);
      if (!/^[0-9a-f]{16}$/.test(h)) { t.classList.add("bad"); return; }
      this.setPending(this.dev.address, +t.dataset.v, h); this.render();
    } else if (a === "bk-file") this._import(t.files[0]);
  }

  async _onClick(ev) {
    const el = ev.target.closest("[data-a]"); if (!el || el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "LABEL") return;
    const a = el.dataset.a; const v = el.dataset.v; const s = this.s;
    switch (a) {
      case "view": s.view = v; if (v === "backups") this._loadBackups(); if (v === "learn") this._loadSenders(); if (v === "sites") this._reloadSites(); this.render(); break;
      case "monitor-start": {
        s.monitoring = true; s.error = null; this.render();
        try { await this._ws("listen", { seconds: s.monitorSecs, lock_bus: s.monitorLock }); }
        catch (e) { s.error = this._msg(e); }
        s.monitoring = false; s.progress = null; await this._loadSenders(); break;
      }
      case "monitor-stop": this._ws("listen/stop").catch(() => {}); break;
      case "sender-del": await this._ws("senders/delete", { sender_id: v }); await this._loadSenders(); break;
      case "senders-clear": { const r = await this._ws("senders/clear"); this._toast(t("{n} unbenannte Sender entfernt", { n: r.removed })); await this._loadSenders(); break; }
      case "unassign": { const [addr, row, bit] = v.split("|").map(Number); this._unassign(addr, row, bit); break; }
      case "discard-all": s.pending = {}; if (s.site?.pending && Object.keys(s.site.pending).length) await this._savePending(false); this.render(); break;
      case "plan-save": await this._savePending(); break;
      case "site-open": await this._selectSite(v); break;
      case "site-del": {
        const x = s.sites.find((y) => y.id === v);
        s.dialog = { type: "confirm", title: t("Anlage entfernen?"), text: t("„{site}“ wird mit gespeichertem Stand, Kanalnamen und vorgemerkten Änderungen aus Home Assistant entfernt. Die Geräte selbst bleiben unverändert; Sicherungen bleiben erhalten.", { site: this.siteLabel(x) }), ok: t("Entfernen"), danger: true,
          run: async () => { this._applySites(await this._ws("sites/delete", { site: v }), true); const dv = await this._ws("devices"); s.devices = dv.devices; await this._loadSenders(); } };
        this.render(); break;
      }
      case "pct-import": this.shadowRoot.getElementById("pct-file").click(); break;
      case "prj-import": this.shadowRoot.getElementById("prj-file").click(); break;
      case "prj-export": {
        try {
          const data = await this._ws("project/export");
          const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
          const link = document.createElement("a"); link.href = url; link.download = t("eltako-projekt-{date}.json", { date: new Date().toISOString().slice(0, 10) }); link.click();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { s.error = this._msg(e); this.render(); }
        break;
      }
      case "ha-assist": {
        s.dialog = { type: "ha-assist", stick: s.house.stick_base_id || "", sel: [], targets: null };
        if (s.dialog.stick) await this._assistLoad(); else this.render();
        break;
      }
      case "assist-load": await this._assistLoad(); break;
      case "assist-ok": {
        const g = s.dialog; const sel = g.sel.map((k) => { const [site, address, bit] = k.split("|"); return { site, address: +address, bit: +bit }; });
        try {
          const r = await this._ws("ha_senders/plan", { stick_base_id: g.stick, targets: sel });
          g.result = r.result; this._applySites(r, true); await this._loadSenders();
        } catch (e) { g.err = this._msg(e); }
        this.render(); break;
      }
      case "bridge-open": await this._bridgeOpen(); break;
      case "bridge-close": await this._bridgeClose(); this.render(); break;
      case "bridge-detect": await this._detect(); break;
      case "radio": {
        const sender = (s.radio.sender || "").toUpperCase();
        if (!/^[0-9A-F]{2}(-[0-9A-F]{2}){3}$/.test(sender)) { s.error = t("Sender-ID im Format FF-AA-80-01 eingeben."); this.render(); break; }
        const r = await this._run(() => this._ws("radio/send", { sender_id: sender, action: v }), t({ teach_in: "Lerntelegramm gesendet", on: "Ein-Befehl gesendet", off: "Aus-Befehl gesendet" }[v]));
        if (r) { s.radio.last = r.frame; this.render(); }
        break;
      }
      case "dali-all": { s.daliAll = s.daliAll || {}; s.daliAll[+v] = !s.daliAll[+v]; this.render(); break; }
      case "quick-fn": { s.dialog.e.fn = +v; this.render(); break; }
      case "channel-sugg": { const i = v.indexOf("|"); this._renameChannel(+v.slice(0, i), v.slice(i + 1)); break; }
      case "card-mode": { s.cardMode = s.cardMode || {}; s.cardMode[v] = (s.cardMode[v] || "rocker") === "rocker" ? "buttons" : "rocker"; this.render(); break; }
      case "revert": { const [addr, row] = v.split("|").map(Number); const d = s.devices.find((x) => x.address === addr); this.setPending(addr, row, d.memory[row]); this.render(); break; }
      case "confirm-all": s.dialog = { type: "confirm-all" }; this.render(); break;
      case "write-all": {
        s.dialog = null; const todo = Object.entries(s.pending);
        await this._run(async () => {
          let rows = 0;
          for (const [addr, p] of todo) {
            const r = await this._ws("device/write", { address: +addr, rows: p });
            this._replaceDevice(r.device); delete s.pending[addr]; rows += r.written_rows.length; this.render();
          }
          return rows;
        }, (n) => t("{n} Zeile(n) auf {devs} Gerät(e) geschrieben und geprüft", { n, devs: todo.length }));
        await this._reloadSites();
        break;
      }
      case "sel": s.sel = +v; s.sub = "table"; this.render(); break;
      case "sub": s.sub = v; this.render(); break;
      case "clear-error": s.error = null; this.render(); break;
      case "close": if (s.dialog?.listen?.running) return; s.dialog = null; this.render(); break;
      case "scan": case "scan-list": {
        if (Object.keys(s.pending).length && !confirm(t("Ungespeicherte Änderungen gehen beim Scan verloren. Fortfahren?"))) return;
        const r = await this._run(() => this._ws("scan", { read_memory: a === "scan" }), (x) => t("{n} Geräte gefunden", { n: x.devices.filter((d) => !d.is_fam).length }));
        if (r) {
          s.devices = r.devices; s.info.state = r.state; s.pending = {};
          await this._reloadSites(true); await this._loadSenders();
          if (!s.devices.find((d) => d.address === s.sel)) s.sel = s.devices.find((d) => !d.is_fam)?.address ?? null; this.render();
        }
        break;
      }
      case "read": {
        const r = await this._run(() => this._ws("device/read", { address: s.sel }), t("Speicher gelesen"));
        if (r) { this._replaceDevice(r); delete s.pending[r.address]; this.render(); }
        break;
      }
      case "identify": this._run(() => this._ws("device/identify", { address: s.sel }), t("Gerät blinkt")); break;
      case "discard": delete s.pending[s.sel]; if (s.site?.pending?.[String(s.sel)]) await this._savePending(false); this.render(); break;
      case "confirm-write": s.dialog = { type: "confirm-write" }; this.render(); break;
      case "write": {
        const d = this.dev; const rows = this.pendingFor(d.address); s.dialog = null;
        const r = await this._run(() => this._ws("device/write", { address: d.address, rows }), (x) => t("{n} Zeile(n) geschrieben und geprüft · Sicherung {id}", { n: x.written_rows.length, id: x.backup_id }));
        if (r) { this._replaceDevice(r.device); delete s.pending[d.address]; await this._reloadSites(); }
        break;
      }
      case "edit": this._openEdit(+v); break;
      case "add": {
        const d = this.dev; const g = d.type.groups.find((x) => x.number === +v);
        let row = null; for (let r = g.start; r < g.end; r++) if (isEmptyRow(this.rowValue(d, r))) { row = r; break; }
        if (row === null) { s.error = t("{group} ist voll.", { group: g.label }); this.render(); return; }
        this._openEdit(row);
        break;
      }
      case "clear-row": this.setPending(s.sel, +v, "0000000000000000"); this.render(); break;
      case "edit-ok": {
        const g = s.dialog; const id = cleanHex(g.e.id);
        if (!/^[0-9a-f]{8}$/.test(id)) { this.shadowRoot.getElementById("err-id").textContent = t("Die Sender-ID braucht 8 Hex-Zeichen, z. B. FE-D4-E9-47."); return; }
        const addr = g.address ?? s.sel; const dv = s.devices.find((x) => x.address === addr);
        let row = g.row;
        if (g.fromLearn && dv) {
          const want = this.fnGroupFor(dv, g.e.fn);
          if (row < want.start || row >= want.end) {
            const nr = this.freeRow(dv, want);
            if (nr === null) { s.error = t("{group} von {dev} ist voll.", { group: want.label, dev: this.devLabel(dv) }); s.dialog = null; this.render(); return; }
            row = nr;
          }
        }
        this.setPending(addr, row, this._encode(g.e)); s.dialog = null; this.render();
        break;
      }
      case "listen": {
        const g = s.dialog; g.listen = { running: true, found: g.listen?.found || [] }; this.render();
        try { const r = await this._ws("listen", { seconds: 15, lock_bus: s.monitorLock }); g.listen.found = r.senders; await this._loadSenders(); }
        catch (e) { s.error = this._msg(e); }
        g.listen.running = false; this.render();
        break;
      }
      case "use-sender": s.dialog.e.id = v; s.dialog.listen = null; this.render(); break;
      case "probe": { const r = await this._run(() => this._ws("probe")); if (r) { s.probe = r; const i = await this._ws("info"); s.info = i; this.render(); } break; }
      case "bk-create": {
        // Default name built here (same format as the backend's) so that it is translated.
        const now = new Date(); const p2 = (n) => String(n).padStart(2, "0");
        const name = this.shadowRoot.querySelector("[data-a=bk-name]")?.value
          || t("Sicherung {date}", { date: `${p2(now.getDate())}.${p2(now.getMonth() + 1)}.${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}` });
        const r = await this._run(() => this._ws("backup/create", name ? { name } : {}), (x) => t("Sicherung mit {n} Geräten erstellt", { n: x.devices }));
        if (r) { const dv = await this._ws("devices"); s.devices = dv.devices; s.info.state = dv.state; await this._loadBackups(); }
        break;
      }
      case "bk-import": this.shadowRoot.getElementById("bk-file").click(); break;
      case "bk-download": {
        try {
          const data = await this._ws("backup/get", { backup_id: v });
          const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
          const link = document.createElement("a"); link.href = url; link.download = `eltako-${v}.json`; link.click();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { s.error = this._msg(e); this.render(); }
        break;
      }
      case "bk-delete": s.dialog = { type: "confirm", title: t("Sicherung löschen?"), text: t("„{id}“ wird endgültig gelöscht.", { id: v }), ok: t("Löschen"), danger: true,
        run: async () => { await this._ws("backup/delete", { backup_id: v }); await this._loadBackups(); } }; this.render(); break;
      case "dlg-ok": { const g = s.dialog; s.dialog = null; this.render(); try { await g.run(); } catch (e) { s.error = this._msg(e); } this.render(); break; }
      case "bk-restore": {
        s.dialog = { type: "restore", id: v, diff: null, sel: [] }; this.render();
        try { const r = await this._ws("backup/diff", { backup_id: v }); s.dialog.diff = r.devices; s.dialog.sel = r.devices.filter((x) => x.status === "ok").map((x) => x.address); }
        catch (e) { s.error = this._msg(e); s.dialog = null; }
        this.render(); break;
      }
      case "restore": {
        const g = s.dialog; s.dialog = null;
        const r = await this._run(() => this._ws("backup/restore", { backup_id: g.id, addresses: g.sel }),
          (x) => t("{n} Gerät(e) wiederhergestellt", { n: x.results.filter((y) => y.status === "restored").length }));
        if (r) { const dv = await this._ws("devices"); s.devices = dv.devices; await this._loadBackups(); }
        break;
      }
    }
  }

  async _selectSite(id) {
    const s = this.s;
    if (Object.keys(s.pending).length && !Object.keys(s.site?.pending || {}).length && this.canWrite
      && !confirm(t("Ungespeicherte Änderungen dieser Anlage gehen verloren. Fortfahren?"))) { this.render(); return; }
    try {
      const r = await this._ws("sites/select", { site: id });
      this._applySites(r, true);
      s.sel = s.devices.find((d) => !d.is_fam)?.address ?? null; s.sub = "table";
    } catch (e) { s.error = this._msg(e); }
    this.render();
  }

  async _detect() {
    const r = await this._run(() => this._ws("sites/detect"), (x) => x.result.created ? t("Neue Anlage {site} angelegt", { site: x.result.site }) : t("Anlage {site} erkannt", { site: x.result.site }));
    if (r) { this._applySites(r, true); this.s.sel = this.s.devices.find((d) => !d.is_fam)?.address ?? null; await this._loadSenders(); }
  }

  async _assistLoad() {
    const g = this.s.dialog; g.err = "";
    if (g.stick && !/^[0-9A-F]{2}(-[0-9A-F]{2}){3}$/.test(g.stick)) { g.err = t("Format: FF-AA-80-00"); this.render(); return; }
    try { const r = await this._ws("ha_senders/targets", g.stick ? { stick_base_id: g.stick } : {}); g.targets = r.targets; }
    catch (e) { g.err = this._msg(e); }
    this.render();
  }

  async _importPct(file) {
    if (!file) return;
    try {
      const xml = await file.text();
      const name = file.name.replace(/\.xml$/i, "").replace(/[_]+/g, " ").trim();
      const r = await this._ws("pct14/import", { xml, name });
      const x = r.result;
      this._applySites(r, true); const dv = await this._ws("devices"); this.s.devices = dv.devices; await this._loadSenders();
      this._toast(`${x.created ? t("Anlage angelegt") : t("Anlage aktualisiert")}: ${t("{n} Geräte", { n: x.devices })}${x.unmapped.length ? `, ${t("ID-Tabelle noch nicht übernehmbar bei {list}", { list: x.unmapped.map(tb).join(", ") })}` : ""}${x.kept_bus_data ? ` – ${t("vorhandener Busstand bleibt maßgeblich")}` : ""}`);
    } catch (e) { this.s.error = `${t("PCT14-Import fehlgeschlagen:")} ${this._msg(e)}`; }
    this.render();
  }

  async _importProject(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const r = await this._ws("project/import", { data });
      this._applySites(r, true); const dv = await this._ws("devices"); this.s.devices = dv.devices; await this._loadSenders();
      this._toast(t("Projekt importiert: {created} neue, {updated} aktualisierte Anlage(n)", { created: r.result.created, updated: r.result.updated }));
    } catch (e) { this.s.error = `${t("Projekt-Import fehlgeschlagen:")} ${this._msg(e)}`; }
    this.render();
  }

  // ------------------------------------------------- laptop bridge (Web Serial)
  async _bridgeOpen() {
    const s = this.s;
    if (!navigator.serial) { s.error = t("Dieser Browser unterstützt Web Serial nicht."); this.render(); return; }
    let port;
    try { port = await navigator.serial.requestPort(); }
    catch (e) { if (e?.name !== "NotFoundError") { s.error = this._msg(e); this.render(); } return; }
    try {
      await port.open({ baudRate: FAM_BAUD });
      const info = port.getInfo ? port.getInfo() : {};
      const usb = info.usbVendorId ? `USB ${info.usbVendorId.toString(16).padStart(4, "0")}:${(info.usbProductId || 0).toString(16).padStart(4, "0")}` : t("serielles Gerät");
      const label = `${usb} ${t("an")} ${navigator.userAgentData?.platform || navigator.platform || t("diesem Computer")}`;
      const writer = port.writable.getWriter();
      const b = { port, writer, reader: null, label };
      this._bridge = b;
      b.unsub = await this._hass.connection.subscribeMessage((m) => {
        if (m.tx) writer.write(hexToU8(m.tx)).catch((e) => { s.error = `${t("Senden an den FAM14 fehlgeschlagen:")} ${this._msg(e)}`; this._bridgeClose(); });
        if (m.detached) { s.error = t("Ein anderer Browser hat die Laptop-Brücke übernommen."); this._bridgeClose(false); }
      }, { type: `${D}/bridge/attach`, label });
      b.onDisconnect = () => { s.error = t("USB-Verbindung zum FAM14 getrennt."); this._bridgeClose(); };
      navigator.serial.addEventListener("disconnect", b.onDisconnect);
      this._bridgeRead(b);
      s.bridge = { active: true, label };
      const i = await this._ws("info"); s.info = i;
      this.render();
      await this._detect();
    } catch (e) {
      s.error = `${t("Laptop-Brücke")}: ${this._msg(e)}`;
      await this._bridgeClose();
      this.render();
    }
  }

  async _bridgeRead(b) {
    try {
      b.reader = b.port.readable.getReader();
      for (;;) {
        const { value, done } = await b.reader.read();
        if (done) break;
        if (value?.length) this._hass.connection.sendMessage({ type: `${D}/bridge/rx`, data: u8ToHex(value) });
      }
    } catch (_e) { /* port closed */ }
    finally { try { b.reader?.releaseLock(); } catch (_e) { /* ignore */ } }
  }

  async _bridgeClose(unsubscribe = true) {
    const b = this._bridge; this._bridge = null;
    if (!b) return;
    if (b.onDisconnect) navigator.serial?.removeEventListener("disconnect", b.onDisconnect);
    if (unsubscribe && b.unsub) { try { await b.unsub(); } catch (_e) { /* connection gone */ } }
    try { await b.reader?.cancel(); } catch (_e) { /* ignore */ }
    try { b.writer.releaseLock(); } catch (_e) { /* ignore */ }
    try { await b.port.close(); } catch (_e) { /* ignore */ }
    this.s.bridge = { active: false };
    try { const i = await this._ws("info"); this.s.info = i; } catch (_e) { /* panel closing */ }
    this._renderSoon();
  }

  _openEdit(row, address = this.s.sel, preset = null, fromLearn = false) {
    const d = this.s.devices.find((x) => x.address === address); const b = hexToBytes(this.rowValue(d, row)); const empty = isEmptyRow(bytesToHex(b));
    const def = d.type.channel_mode === "bitmask" ? 1 : d.type.channel_mode === "dali_group" ? 16 : 1;
    const e = preset || (empty ? { id: "", key: 0, fn: d.type.suggest?.rocker ?? 2, ch: def, val: 0 } : { id: idStr(b), key: b[4], fn: b[5], ch: b[6], val: b[7] });
    this.s.dialog = { type: "edit", row, address, fromLearn, e };
    this.render();
  }

  _renameChannel(address, name) {
    this._ws("channels/rename", { address, name: (name || "").trim() })
      .then((r) => { this.s.channels = r.channels; this._renderSoon(); })
      .catch((e) => { this.s.error = this._msg(e); this.render(); });
  }

  async _loadSenders() {
    try { const r = await this._ws("senders/list"); this.s.senders = r.senders; this.s.channels = r.channels || {}; } catch (e) { this.s.error = this._msg(e); }
    this.render();
  }

  _replaceDevice(dev) {
    const i = this.s.devices.findIndex((d) => d.address === dev.address);
    if (i >= 0) this.s.devices[i] = dev; else this.s.devices.push(dev);
  }

  async _loadBackups() {
    try { this.s.backups = (await this._ws("backup/list")).backups; } catch (e) { this.s.error = this._msg(e); }
    this.render();
  }

  async _import(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      await this._ws("backup/import", { data, name: `Import ${file.name}` });
      this._toast(t("Sicherung importiert")); await this._loadBackups();
    } catch (e) { this.s.error = `${t("Import fehlgeschlagen:")} ${this._msg(e)}`; this.render(); }
  }
}

customElements.define("eltako-bus-config-panel", EltakoPctPanel);
