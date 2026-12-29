(function(){
"use strict";
const $ = (id) => document.getElementById(id);
/* ---------- language: Korean source text, English shown by translating what reaches the screen ----------
   LANG comes from the saved choice (practice-coach-ui-lang) or the device language. In Korean nothing below runs. */
const LANGS = [['ko','한국어'],['en','English'],['ja','日本語'],['zh-CN','简体中文'],['zh-TW','繁體中文'],['es','Español'],['pt','Português'],['fr','Français'],['de','Deutsch'],['it','Italiano'],['ru','Русский'],['id','Bahasa Indonesia'],['vi','Tiếng Việt'],['th','ไทย']];
function pickLang(n){ n = String(n || '').toLowerCase();
  if (/^zh[-_](tw|hk|mo|hant)/.test(n)) return 'zh-TW'; if (/^zh/.test(n)) return 'zh-CN';
  if (n === 'in' || /^in[-_]/.test(n)) return 'id';
  const b = n.split(/[-_]/)[0]; return LANGS.some(l => l[0] === b) ? b : null; }
const LANG = (() => { let v = ''; try { v = localStorage.getItem('practice-coach-ui-lang') || ''; } catch(e) {}
  if (LANGS.some(l => l[0] === v)) return v;
  for (const n of (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language])) { const l = pickLang(n); if (l) return l; }
  return 'en'; })();
const LOC = { ko:'ko-KR', en:'en-US', pt:'pt-BR' }[LANG] || LANG;
const HANGUL = /[\uAC00-\uD7A3]/;
const I18N = (() => {
  if (LANG === 'ko') return null;
  let D = {}; try { D = JSON.parse(document.getElementById('i18nData').textContent); } catch(e) {}
  // keys are the Korean texts; each language has its translations in the same order (empty = use English)
  const V = (D.v && D.v[LANG]) || [], VE = (D.v && D.v.en) || [], PV = (D.pv && D.pv[LANG]) || [], PVE = (D.pv && D.pv.en) || [];
  const T = {}; (D.k || []).forEach((k, i) => { const x = V[i] || VE[i]; if (x != null && x !== '') T[k] = x; });
  const cache = new Map();
  const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const P = (D.pk || []).map((ko, i) => { const en = PV[i] || PVE[i] || ko; const lit = ko.replace(/\{\d\}/g, '').length; const order = [];
    const re = new RegExp('^' + ko.split(/(\{\d\})/).map(part => { const m = part.match(/^\{(\d)\}$/); if (m) { order.push(+m[1]); return '(.*?)'; } return reEsc(part); }).join('') + '$', 's');
    return { re, en, order, lit }; }).sort((a, b) => b.lit - a.lit);
  const ctxKeys = (el) => { const out = []; for (let i = 0; el && i < 4; i++, el = el.parentElement) { if (el.id) out.push(el.id); if (el.classList) for (const c of el.classList) out.push(c); } return out; };
  function tr(s, el, depth){
    if (!s || !HANGUL.test(s)) return s;
    depth = depth || 0; if (depth > 5) return s;
    const lead = s.match(/^\s*/)[0], trail = s.slice(lead.length).match(/\s*$/)[0], core = s.slice(lead.length, s.length - trail.length);
    if (el) for (const k of ctxKeys(el)) { const v = T[core + '@' + k]; if (v != null) return lead + v + trail; }
    const ck = core; if (cache.has(ck)) return lead + cache.get(ck) + trail;
    let out = T[core], loose = null;
    // a pattern whose filled-in result still has Korean is kept only as a last resort
    if (out == null) for (const p of P) { const m = core.match(p.re); if (!m) continue;
      const c = p.en.replace(/\{(\d)\}/g, (_, i) => { const at = p.order.indexOf(+i); return at < 0 ? '' : tr(m[at + 1], el, depth + 1); });
      if (!HANGUL.test(c)) { out = c; break; } if (loose == null) loose = c; }
    if (out == null) for (const sep of [' · ', ', ', ' / ']) { if (core.includes(sep)) { const parts = core.split(sep), t2 = parts.map(x => tr(x, el, depth + 1)); if (t2.some((x, i) => x !== parts[i])) { const c = t2.join(sep); if (!HANGUL.test(c) || loose == null) { out = c; break; } } } }
    if (out == null) out = loose != null ? loose : core;
    if (cache.size > 4000) cache.clear(); cache.set(ck, out);
    return lead + out + trail;
  }
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  function doText(n){ const p = n.parentElement; if (!p || SKIP[p.nodeName] || p.closest('[data-no-i18n]')) return; const v = n.data; if (!HANGUL.test(v)) return; const t = tr(v, p); if (t !== v) n.data = t; }
  function doAttrs(el){ for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && HANGUL.test(v)) { const t = tr(v, el); if (t !== v) el.setAttribute(a, t); } } }
  function walk(root){
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeType === 1 && SKIP[n.nodeName] ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function start(){
    document.documentElement.lang = LANG; document.title = 'Finetune';
    // short labels in the wide-screen header come from CSS; give them the translated words
    const rs = document.documentElement.style, q = (k) => JSON.stringify(T[k] || k);
    rs.setProperty('--lbl-bars', q('마디 (머리줄)')); rs.setProperty('--lbl-tempo', q('템포 ♩')); rs.setProperty('--lbl-metro', q('메트로놈'));
    walk(document.body);
    new MutationObserver((ms) => { for (const m of ms) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  const unx = (t) => t.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const enx = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* text inside a built-in MusicXML (titles, key names, composer lines) */
  const xml = (x) => typeof x === 'string' ? x.replace(/>([^<>]*[\uAC00-\uD7A3][^<>]*)</g, (_, t) => '>' + enx(tr(unx(t))) + '<') : x;
  return { tr, start, xml };
})();
const tr = (s) => I18N ? I18N.tr(s) : s;
const trXml = (x) => I18N ? I18N.xml(x) : x;
if (I18N) I18N.start();

// Keep the screen on while the app is open and visible (like the old Android app's KEEP_SCREEN_ON).
const ScreenAwake = (() => {
  let lock = null;
  async function grab(){
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || lock) return;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', grab);
  ['pointerdown','keydown'].forEach(t => document.addEventListener(t, grab, { passive: true }));
  grab();
  return { get on(){ return !!lock; } };
})();
/* language picker in Settings: saved separately from other settings; the page reloads in the new language */
function savedLang(){ try { return localStorage.getItem('practice-coach-ui-lang') || ''; } catch(e) { return ''; } }
function setLang(v){ if (v === savedLang()) return; try { if (v) localStorage.setItem('practice-coach-ui-lang', v); else localStorage.removeItem('practice-coach-ui-lang'); } catch(e) {} location.reload(); }
const AUTO = { ko:'자동 (기기 언어)', en:'Auto (device language)', ja:'自動 (端末の言語)', 'zh-CN':'自动 (设备语言)', 'zh-TW':'自動 (裝置語言)', es:'Automático (idioma del dispositivo)', pt:'Automático (idioma do aparelho)', fr:'Automatique (langue de l\'appareil)', de:'Automatisch (Gerätesprache)', it:'Automatico (lingua del dispositivo)', ru:'Авто (язык устройства)', id:'Otomatis (bahasa perangkat)', vi:'Tự động (ngôn ngữ máy)', th:'อัตโนมัติ (ภาษาของเครื่อง)' };
function langOptions(){ return `<option value="">${AUTO[LANG] || AUTO.en}</option>` + LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join(''); }
(() => { const sel = document.getElementById('langSel'); if (!sel) return;
  sel.innerHTML = langOptions(); sel.value = savedLang();
  sel.addEventListener('change', () => setLang(sel.value)); })();
const NAMES = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const SOLFA = ['도','도♯','레','미♭','미','파','파♯','솔','라♭','라','시♭','시'];
const midiName = (m) => { const r = Math.round(m); return NAMES[((r%12)+12)%12] + (Math.floor(r/12)-1); };
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const median = (a) => { if(!a.length) return NaN; const s=[...a].sort((x,y)=>x-y); const h=s.length>>1; return s.length%2?s[h]:(s[h-1]+s[h])/2; };
const mean = (a) => a.length ? a.reduce((x,y)=>x+y,0)/a.length : NaN;
const fmtSigned = (v, d=0) => (v>0?'+':v<0?'−':'±') + Math.abs(v).toFixed(d);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------------- settings ---------------- */
const LS_SET = 'practice-coach-settings-v1', LS_HIST = 'practice-coach-history-v1';
const S = { bpm:80, countIn:1, vol:1, a4:440, transpose:0, octFree:true, tolC:20, tolMs:60, gate:0.008, clickFilter:true, latency:0, freeMeter:'4/4', freeGrid:2, theme:'', toneVol:0.6, guide:false, toneInst:'piano', subdiv:1, refNote:69, clickSound:'wood', accent:'acc', demoCountIn:0, nsAnalyze:false, glideFilter:true, stringMode:'auto', zoom:1, nearOnly:false, roomGate:0 };
try { Object.assign(S, JSON.parse(localStorage.getItem(LS_SET) || '{}')); } catch(e) {}
const saveSettings = () => { try { localStorage.setItem(LS_SET, JSON.stringify(S)); } catch(e) {} };

/* "filter the room": listen 2 s while the player is silent, then only hear sound clearly louder than that */
function updateRoomMsg(txt){
  const m = $('roomMsg'); if (!m) return;
  if (txt) { m.textContent = txt; return; }
  m.textContent = !S.nearOnly ? '꺼져 있어요.' : S.roomGate ? '켜져 있어요 · 잰 주변 소리보다 큰 소리만 들어요.' : '켜져 있어요.';
}
let roomBusy = false;
async function measureRoom(){
  if (roomBusy) return;
  if (session) { updateRoomMsg('연습을 멈춘 뒤에 다시 눌러 주세요.'); flash('연습을 멈춘 뒤에 다시 눌러 주세요.'); return; }
  roomBusy = true; updateRoomMsg('주변 소리를 재는 중… 2초만 연주를 멈춰 주세요.'); flash('주변 소리를 재는 중… 2초만 연주를 멈춰 주세요.');
  try {
    if (!(await ensureMic()) || !analyser) { updateRoomMsg('마이크를 쓸 수 없어서 기본값으로 걸러요.'); return; }
    const vals = [], b = new Float32Array(analyser.fftSize), t0 = performance.now();
    await new Promise(res => { const step = () => { analyser.getFloatTimeDomainData(b); vals.push(rmsOf(b)); if (performance.now() - t0 > 2000) return res(); requestAnimationFrame(step); }; step(); });
    vals.sort((x, y) => x - y);
    const room = vals[Math.floor(vals.length*0.8)] || 0;
    S.roomGate = Math.min(ROOM_MAX, Math.max(ROOM_DEFAULT*0.8, room*2.5)); saveSettings(); updateRoomMsg(); flash('주변 소리를 쟀어요. 이제 휴대폰 가까이에 있는 내 악기 소리만 들어요.');
  } catch (e) { updateRoomMsg('다시 눌러 주세요.'); }
  finally { roomBusy = false; }
}
function bindSettings(){
  const map = { a4:'a4', transpose:'transpose', tolC:'tolC', tolMs:'tolMs', gate:'gate', latency:'latency', countIn:'countIn', vol:'vol', accent:'accent', freeMeter:'freeMeter', freeGrid:'freeGrid', theme:'theme' };
  for (const [id,key] of Object.entries(map)) {
    const el = $(id); el.value = S[key];
    // number boxes take effect while typing (phones may never fire "change" without a done key)
    if (el.type === 'number') el.addEventListener('input', () => { const v = parseFloat(el.value); if (isFinite(v) && v >= +el.min && v <= +el.max) { S[key] = v; saveSettings(); if (key==='a4') refRetune(); if (key==='tolC') drawGaugeTol(); if (key==='latency') updateLatChip(); } });
    el.addEventListener('change', () => {
      if (el.type === 'number') { const v = parseFloat(el.value); if (!isFinite(v)) el.value = S[key]; else el.value = Math.min(+el.max, Math.max(+el.min, v)); }
      const v = el.value; S[key] = (key==='freeMeter'||key==='theme'||key==='accent') ? v : parseFloat(v);
      if (key==='accent' && ctx && !session && !metro.on) { const t = ctx.currentTime + 0.05, b = 60/Math.max(60, S.bpm); for (let i = 0; i < 4; i++) playClick(t + i*b, i === 0 ? 'acc' : 'norm'); }   // let them hear it
      if (key==='a4') refRetune();
      if (key==='theme') applyTheme();
      if (key==='latency') updateLatChip();
      if (key==='tolC') drawGaugeTol();
      saveSettings();
      if ((key==='tolC'||key==='tolMs'||key==='a4'||key==='transpose') && lastSession) { analyzeAndReport(lastSession, false); }
      if (key==='freeMeter') { buildBeatDots(); updateNoScoreInfo(); metroRestartIfOn(); }
    });
  }
  $('vol').addEventListener('input', () => { S.vol = parseFloat($('vol').value); saveSettings(); syncVol(); });
  { const sel = $('toneInst'); const D = instData(); sel.innerHTML = Object.entries(D).map(([k,v]) => `<option value="${k}">${v.label}</option>`).join('') + '<option value="synth">기본 전자음</option>';
    if (!(S.toneInst in D) && S.toneInst !== 'synth') S.toneInst = 'piano'; sel.value = S.toneInst;
    sel.addEventListener('change', async () => { await ensureAudio(); setInstrument(sel.value, true); }); }
  { const cs = $('clickSound'); cs.innerHTML = Object.entries(CLICK_SOUNDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); cs.value = S.clickSound; cs.addEventListener('change', async () => { await ensureAudio(); setClickSound(cs.value, true); }); }
  setTimeout(updateStringBadge, 0);
  if ($('stringMode')) { $('stringMode').value = S.stringMode; $('stringMode').addEventListener('change', () => { S.stringMode = $('stringMode').value; saveSettings(); updateStringBadge(); if (lastSession) analyzeAndReport(lastSession, false); }); }
  $('demoCountIn').value = S.demoCountIn; $('demoCountIn').addEventListener('change', () => { S.demoCountIn = +$('demoCountIn').value; saveSettings(); });
  $('toneVol').value = S.toneVol; $('toneVol').addEventListener('input', () => { S.toneVol = parseFloat($('toneVol').value); saveSettings(); });
  $('nearOnly').checked = !!S.nearOnly; updateRoomMsg();
  $('nearOnly').addEventListener('change', () => { S.nearOnly = $('nearOnly').checked; saveSettings(); syncModeSheet(); updateRoomMsg(); if (S.nearOnly && !S.roomGate) measureRoom(); });
  $('roomBtn').addEventListener('click', () => measureRoom());
  for (const id of ['octFree','clickFilter','guide','glideFilter']) { const el=$(id); el.checked = !!S[id]; el.addEventListener('change', () => { S[id]=el.checked; saveSettings(); if(lastSession && id==='octFree') analyzeAndReport(lastSession,false); }); }
  setBpm(S.bpm);
  $('bpm').addEventListener('change', () => setBpm(parseFloat($('bpm').value)));
  $('bpmRange').addEventListener('input', () => setBpm(parseFloat($('bpmRange').value)));
  { const GH = { 1: '1·2·3·4박 자리에서 시작한 음만 맞게 쳐요. 온음표·2분음표·4분음표 연습에 알맞아요.', 2: "박과 박 사이 '앤' 자리(8분음표)까지 맞게 쳐요. 8분음표가 섞인 연습에 알맞아요.", 3: '한 박을 셋으로 나눈 자리(셋잇단음표)까지 맞게 쳐요. 셋잇단 연습에 알맞아요.', 4: '한 박을 넷으로 나눈 자리(16분음표)까지 맞게 쳐요. 빠르고 잘게 나뉜 리듬 연습에 알맞아요.' };
    const gridHelp = () => { const t = GH[$('freeGrid').value] || GH[2]; $('gridHelp').innerHTML = `<b>박자 채점 기준</b> — ${t} 연습하는 가장 짧은 음표에 맞추세요. 메트로놈 소리는 바뀌지 않아요.`; $('freeGrid').title = '박자 채점 기준: ' + t; };
    $('freeGrid').addEventListener('change', gridHelp); gridHelp(); setTimeout(gridHelp, 0); }
  $('bpmDown').onclick = () => setBpm(S.bpm-1); $('bpmUp').onclick = () => setBpm(S.bpm+1);
  applyTheme(); updateLatChip();
}
function setBpm(v){ setTimeout(rememberSongSoon, 0); setTimeout(metroRestartIfOn, 0); setTimeout(updateNoScoreInfo, 0); if(!isFinite(v)) v=80; S.bpm = clamp(Math.round(v),20,300); $('bpm').value=S.bpm; $('bpmRange').value=clamp(S.bpm,30,240); saveSettings(); }
function applyTheme(){ if (S.theme) document.documentElement.setAttribute('data-theme', S.theme); else document.documentElement.removeAttribute('data-theme'); }
function updateLatChip(){ $('latText').textContent = '지연 보정 ' + Math.round(S.latency) + 'ms'; $('latency').value = Math.round(S.latency); }

/* ---------------- audio engine ---------------- */
let ctx = null, analyser = null, micStream = null, buf = null, sr = 48000;
let clickBufs = null, clickBufsLoud = null, loopOn = false, master = null;
async function ensureAudio(){
  if (!ctx) { ctx = new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}); sr = ctx.sampleRate; master = ctx.createGain(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.2; master.connect(lim).connect(ctx.destination); makeClicks(); }
  if (ctx.state === 'suspended') await ctx.resume();
}
/* metronome sounds — each set has accent / middle (compound) / normal / subdivision */
const CLICK_SOUNDS = { wood: '우드블록', beep: '전자음 (삐)', click: '딸깍', stick: '스틱', cowbell: '카우벨', hihat: '하이햇', drum: '드럼 (킥+하이햇)', low: '낮은 톡' };
function makeClicks(){
  let seed = 12345; const rnd = () => { seed = (seed*1103515245 + 12345) & 0x7fffffff; return seed/0x7fffffff*2 - 1; };
  const buf = (len, fn) => { const n = Math.round(sr*len), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let st = {}; for (let i=0;i<n;i++) d[i] = fn(i/sr, i, st); return b; };
  const env = (t, a, dec) => Math.min(1, t/a) * Math.exp(-t/dec);
  const sine = (f) => (t) => Math.sin(2*Math.PI*f*t);
  const noiseHP = (k) => (t, i, st) => { const w = rnd(); const y = w - (st.p || 0)*k; st.p = w; return y; };
  const S_ = {
    wood:  (amp, bright, len) => buf(len, (t, i, st) => noiseHP(bright)(t, i, st) * amp * Math.exp(-t/0.006)),
    beep:  (amp, f, len) => buf(len, (t) => sine(f)(t) * amp * env(t, 0.002, 0.018)),
    click: (amp, f, len) => buf(len, (t) => Math.sign(Math.sin(2*Math.PI*f*t)) * amp * env(t, 0.0005, 0.0025)),
    stick: (amp, f, len) => buf(len, (t, i, st) => (0.6*Math.sin(2*Math.PI*f*t) + 0.5*noiseHP(0.9)(t, i, st)) * amp * env(t, 0.0008, 0.008)),
    cowbell: (amp, f, len) => buf(len, (t) => (Math.sign(Math.sin(2*Math.PI*f*t)) + Math.sign(Math.sin(2*Math.PI*f*1.48*t))) * 0.35 * amp * env(t, 0.001, 0.06)),
    hihat: (amp, dec, len) => buf(len, (t, i, st) => noiseHP(0.98)(t, i, st) * amp * env(t, 0.0008, dec)),
    kick:  (amp, len) => buf(len, (t) => { const f = 50 + 110*Math.exp(-t/0.03); return Math.sin(2*Math.PI*f*t) * amp * env(t, 0.001, 0.09); }),
    low:   (amp, f, len) => buf(len, (t) => (Math.sin(2*Math.PI*f*t) + 0.3*Math.sin(4*Math.PI*f*t)) * amp * env(t, 0.001, 0.02)),
  };
  const k = S.clickSound in CLICK_SOUNDS ? S.clickSound : 'wood';
  const sets = {
    wood:    () => ({ acc: S_.wood(0.9, 0.95, 0.03), mid: S_.wood(0.55, 0.85, 0.03), norm: S_.wood(0.45, 0.7, 0.025), sub: S_.wood(0.2, 0.6, 0.018) }),
    beep:    () => ({ acc: S_.beep(0.5, 1760, 0.08), mid: S_.beep(0.38, 1480, 0.07), norm: S_.beep(0.32, 1175, 0.07), sub: S_.beep(0.14, 880, 0.05) }),
    click:   () => ({ acc: S_.click(0.55, 3200, 0.02), mid: S_.click(0.4, 2600, 0.02), norm: S_.click(0.35, 2200, 0.02), sub: S_.click(0.15, 1800, 0.015) }),
    stick:   () => ({ acc: S_.stick(0.9, 2400, 0.04), mid: S_.stick(0.6, 2100, 0.035), norm: S_.stick(0.5, 1900, 0.035), sub: S_.stick(0.22, 1700, 0.025) }),
    cowbell: () => ({ acc: S_.cowbell(0.7, 800, 0.25), mid: S_.cowbell(0.5, 700, 0.2), norm: S_.cowbell(0.42, 587, 0.2), sub: S_.cowbell(0.18, 587, 0.12) }),
    hihat:   () => ({ acc: S_.hihat(0.8, 0.09, 0.2), mid: S_.hihat(0.55, 0.035, 0.08), norm: S_.hihat(0.5, 0.03, 0.07), sub: S_.hihat(0.22, 0.02, 0.05) }),
    drum:    () => ({ acc: S_.kick(1.0, 0.3), mid: S_.kick(0.7, 0.25), norm: S_.hihat(0.5, 0.03, 0.07), sub: S_.hihat(0.2, 0.02, 0.05) }),
    low:     () => ({ acc: S_.low(0.8, 660, 0.1), mid: S_.low(0.55, 523, 0.09), norm: S_.low(0.5, 440, 0.09), sub: S_.low(0.2, 392, 0.06) }),
  };
  clickBufs = sets[k]();
  // "extra loud" set for the volume range above 200%: same sound, but the ring dies away more slowly so each click carries more sound
  clickBufsLoud = {};
  for (const [name, b0] of Object.entries(clickBufs)) {
    const b1 = ctx.createBuffer(b0.numberOfChannels, b0.length, b0.sampleRate);
    for (let ch = 0; ch < b0.numberOfChannels; ch++) { const s = b0.getChannelData(ch), d = b1.getChannelData(ch); for (let i = 0; i < s.length; i++) d[i] = s[i] * Math.min(6, Math.exp(40 * i / b0.sampleRate)); }
    clickBufsLoud[name] = b1;
  }
}
function setClickSound(k, preview){
  S.clickSound = k; saveSettings();
  document.querySelectorAll('.clickSoundSel').forEach(el => el.value = k);
  if (ctx) { makeClicks(); if (preview && !session) { const t = ctx.currentTime + 0.05, b = 60/Math.max(60, S.bpm); playClick(t, 'acc'); playClick(t + b*0.5, 'norm'); playClick(t + b, 'norm'); } }
}
let clickBus = null;
function getClickBus(){
  if (clickBus) return clickBus;
  const pre = ctx.createGain(); pre.gain.value = 1;
  const sat = ctx.createWaveShaper(); const n = 2048, curve = new Float32Array(n);
  for (let i=0;i<n;i++){ const x = i/(n-1)*2 - 1; curve[i] = Math.tanh(1.6*x)/Math.tanh(1.6); }   // loud but no harsh clipping
  sat.curve = curve; sat.oversample = '2x';
  pre.connect(sat).connect(ctx.destination); clickBus = pre; return pre;
}
function playClick(t, kind, raw){
  if (S.vol <= 0) return;
  // downbeat style (sound only; beat timing and analysis are unchanged): 'acc' = first beat louder, 'none' = all beats the same, 'mute' = first beat silent
  if (!raw && (kind === 'acc' || kind === 'mid')) { if (S.accent === 'none') kind = 'norm'; else if (S.accent === 'mute' && kind === 'acc') return; }
  const set = S.vol > 2 && clickBufsLoud ? clickBufsLoud : clickBufs;   // above 200%: longer-ringing clicks (about 1.6x the sound power)
  const s = ctx.createBufferSource(); s.buffer = set[kind] || set.norm;
  const g = ctx.createGain(); g.gain.value = S.vol * 2.7;            // volume slider goes up to 300% (2.7 = 1.5x louder than the first version)
  s.connect(g).connect(getClickBus()); s.start(Math.max(t, ctx.currentTime));
}
async function ensureMic(){
  await ensureAudio();
  if (micStream) return true;
  const inViewer = !!window.claude || !window.isSecureContext;
  const inApp = location.host === 'appassets.androidplatform.net';   // the Android app (WebView)
  const noMicMsg = () => { setMic('err','마이크 사용 불가'); if (inViewer) document.body.classList.add('nomic');
    flash(inViewer ? '이 화면(Claude 앱·claude.ai 페이지)에서는 마이크를 쓸 수 없어서 튜너와 분석이 꺼져 있어요. 음은 튜너 아래 음 버튼으로 귀로 맞춰 보세요. 튜너를 쓰려면 설치한 파인튠 앱이나 웹 주소에서 여세요.'
      : inApp ? '마이크를 켤 수 없어요. 휴대폰 [설정] → [애플리케이션] → [파인튠] → [권한] → [마이크]를 "앱 사용 중에만 허용"으로 바꾼 뒤 앱을 다시 열어 주세요.'
      : '마이크를 켤 수 없어요. 주소창 옆 자물쇠(또는 ⋮ → 사이트 설정)에서 마이크를 허용한 뒤 새로고침해 주세요.', true); };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { noMicMsg(); return false; }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation:false, noiseSuppression:false, autoGainControl:false } });
  } catch(e) {
    noMicMsg(); return false;
  }
  const src = ctx.createMediaStreamSource(micStream);
  analyser = ctx.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0;
  src.connect(analyser); buf = new Float32Array(analyser.fftSize);
  setMic('on','마이크 켜짐');
  startLoop();
  return true;
}
function setMic(state, text){ const c=$('micChip'); c.classList.remove('on','err'); if(state) c.classList.add(state); $('micText').textContent=text; }

/* ---------------- pitch detection (YIN) ---------------- */
let yinD = null;
function yin(x, rate, thr){
  const N = x.length, W = N>>1, maxTau = Math.min(W-1, Math.floor(rate/45)), minTau = Math.max(2, Math.floor(rate/4200));
  if (!yinD || yinD.length !== W) yinD = new Float32Array(W);
  const d = yinD;
  for (let tau=1; tau<=maxTau; tau++){ let s=0; for (let i=0;i<W;i++){ const v=x[i]-x[i+tau]; s+=v*v; } d[tau]=s; }
  d[0]=1; let run=0;
  for (let tau=1; tau<=maxTau; tau++){ run+=d[tau]; d[tau] = run>0 ? d[tau]*tau/run : 1; }
  let tau=-1;
  for (let t=minTau; t<=maxTau; t++){ if (d[t] < thr){ while (t+1<=maxTau && d[t+1] < d[t]) t++; tau=t; break; } }
  if (tau < 0) return null;
  let bt = tau;
  if (tau>1 && tau<maxTau){ const a=d[tau-1], b=d[tau], c=d[tau+1]; const den = a+c-2*b; if (den !== 0) bt = tau + (a-c)/(2*den); }
  return { f: rate/bt, conf: 1 - d[tau] };
}
const rmsOf = (x, a=0, b=x.length) => { let s=0; for(let i=a;i<b;i++) s+=x[i]*x[i]; return Math.sqrt(s/Math.max(1,b-a)); };

/* Frame processor shared by live mic and tests. Returns frame record. */
function makeProcessor(){
  const st = { lastTEnd: null, hist: [], lastOnset: -1, lastVoiced: false, onsetLevel: 0, minSince: Infinity };
  return function process(x, tEnd, rate, gate, out){
    const N = x.length;
    const rms = rmsOf(x);
    let p = null; if (rms > gate) p = yin(x, rate, 0.15);
    const voiced = !!(p && p.conf >= ((S.nearOnly || S.gate >= 0.04) ? 0.88 : 0.8) && p.f > 40 && p.f < 4500);
    const tc = tEnd - N/(2*rate);
    const fr = { t: tc, f: voiced ? p.f : 0, c: p ? p.conf : 0, r: rms };
    // energy onset in the newest hop
    let hop = st.lastTEnd == null ? 800 : Math.round((tEnd - st.lastTEnd)*rate);
    hop = clamp(hop, 256, N); st.lastTEnd = tEnd;
    const start = N - hop, rNew = rmsOf(x, start, N);
    const ref = st.hist.length ? Math.min(...st.hist.slice(-8)) : 0;
    st.minSince = Math.min(st.minSince ?? Infinity, rNew);
    const gap = tEnd - st.lastOnset;
    const sameAttack = gap < 0.15 && !(st.minSince < 0.6*st.onsetLevel);   // still rising from the previous attack, no dip
    if (rNew > gate*1.3 && rNew > Math.max(ref, gate*0.35)*2.0 && gap > 0.07 && !sameAttack){
      let peak=0; const B=64, blocks=[];
      for (let i=start;i<N;i+=B){ const r=rmsOf(x,i,Math.min(N,i+B)); blocks.push([i,r]); if(r>peak) peak=r; }
      let at = start; for (const [i,r] of blocks){ if (r > 0.45*peak){ at=i; break; } }
      const t = tEnd - (N-at)/rate;
      out && out.onsets.push({ t, prevVoiced: st.lastVoiced, strength: rNew/Math.max(ref,1e-6) });
      st.lastOnset = tEnd; st.onsetLevel = rNew; st.minSince = rNew;
    }
    st.hist.push(rNew); if (st.hist.length>12) st.hist.shift();
    st.lastVoiced = voiced;
    out && out.frames.push(fr);
    return fr;
  };
}
let liveProc = makeProcessor();

/* ---------------- score state ---------------- */
let osmd = null, mode = 'score', score = null, scoreTitle = '샘플 에튀드', cursorTimes = [], cursorIdx = 0;
let pdfObjects = [];

function initOSMD(){
  osmd = new opensheetmusicdisplay.OpenSheetMusicDisplay($('osmd'), {
    autoResize:false, backend:'svg', drawTitle:true, drawComposer:true, drawPartNames:false, autoBeam:true,
    followCursor:false, drawingParameters:'default',
    cursorsOptions:[{ type:0, color:'#2b59c3', alpha:0.35, follow:false }]
  });
}
let partIdx = 0, rawXML = null, loadName = '', viewAll = false;
async function loadMusicXML(content, name){
  if (metro.on) toggleMetro(false);
  barsShowButton(false); mode = 'score'; $('pdfView').hidden = true; $('osmd').hidden = false; $('pdfView').innerHTML='';
  try { await osmd.load(content); }
  catch(e) { console.error(e); flash('악보를 읽지 못했어요. MusicXML 파일인지 확인해 주세요.', true); return; }
  rawXML = (typeof content === 'string' && content.trimStart().startsWith('<')) ? content : null; loadName = name;
  const ins = osmd.Sheet.Instruments;
  const sel = $('partSel');
  sel.innerHTML = ins.map((x, i) => `<option value="${i}">${i+1}. ${esc((x.Name || '파트 '+(i+1)).trim())}</option>`).join('');
  $('partGroup').hidden = ins.length < 2;
  // prefer the part whose name matches the instrument chosen before
  partIdx = 0;
  if (ins.length > 1 && S.toneInst && S.toneInst !== 'piano') { const k = ins.findIndex(x => { for (const [key, re] of INST_KEYWORDS) if (key === S.toneInst && re.test(x.Name || '')) return true; return false; }); if (k >= 0) partIdx = k; }
  sel.value = partIdx;
  scoreTitle = (osmd.Sheet.TitleString || name || 'MusicXML 악보').trim();
  await applyPart(partIdx, true);
  const t = osmd.Sheet.DefaultStartTempoInBpm; if (t && t>0 && name !== '__keep') setBpm(t);
  if (ins.length > 1) flash(`이 악보에는 파트가 ${ins.length}개 있어요. 위쪽 [파트]에서 연주할 파트를 고르세요. 지금은 '${(ins[partIdx].Name||'').trim()}' 파트예요.`);
}
let zoomBase = 1;
// wide tablet/PC with the score taking the whole width: draw it bigger instead of squeezing more bars into a line (100% = fits ~1000px)
function fitZoom(){ const box = $('scoreScroll'); const w = box ? box.clientWidth : 0;
  if (window.innerWidth >= 1200) return document.body.classList.contains('score-wide') && w > 1050 ? Math.min(1.7, w / 1000) : 1;
  return window.innerWidth > 700 && w > 700 ? Math.min(1.4, w / 680) : 1; }   // tablet held upright: a little bigger too
async function applyPart(i, first){
  const ins = osmd.Sheet.Instruments; partIdx = i;
  if (ins.length > 1) ins.forEach((x, k) => { x.Visible = viewAll || (k === i); });
  try { osmd.EngravingRules.RenderPartNames = viewAll && ins.length > 1; } catch(e) {}
  const narrow = window.innerWidth < 700;
  zoomBase = viewAll && ins.length > 1 ? (narrow ? 0.45 : 0.6) : (narrow ? 0.72 : 1);
  osmd.zoom = zoomBase * fitZoom() * (S.zoom || 1);
  try { osmd.render(); } catch(e) { console.error(e); flash('악보를 그리지 못했어요.', true); return; }
  // transposition of this part (sounding = written + transpose)
  let tr = null;
  if (rawXML) { try { const doc = new DOMParser().parseFromString(rawXML, 'application/xml'); const part = doc.querySelectorAll('part')[i]; const t = part && part.querySelector('transpose'); tr = t ? parseInt(t.querySelector('chromatic')?.textContent||'0') + 12*parseInt(t.querySelector('octave-change')?.textContent||'0') : 0; } catch(e) {} }
  else if (typeof ins[i].PlaybackTranspose === 'number') tr = ins[i].PlaybackTranspose;
  else if (ins.length > 1) tr = 0;
  if (tr !== null && !(first && loadName === '샘플 에튀드')) {
    S.transpose = tr; const sel = $('transpose');
    if (![...sel.options].some(o=>+o.value===S.transpose)) { const o=document.createElement('option'); o.value=S.transpose; o.textContent=`${S.transpose>0?'+':''}${S.transpose} 반음 (악보 정보)`; sel.appendChild(o); }
    sel.value = S.transpose; saveSettings();
  }
  const gi = guessInstrument(); if (gi && loadName !== '샘플 에튀드') { setInstrument(gi, false); if (!first || ins.length < 2) flash(`'${(ins[i].Name||'').trim()}' 파트로 바꿨어요. 예시 악기도 '${instData()[gi].label}'(으)로 맞췄어요.`); }
  score = extractScore();
  $('rangeFrom').value = score.measures[0].num; $('rangeTo').value = ''; $('rangeTo').placeholder = '끝 '+score.measures[score.measures.length-1].num;
  osmd.cursor.show(); buildCursorTimes(); attachNoteHandlers(); addPracticeHotspots();
  setModeUI(); buildBeatDots();
  $('fileName').textContent = scoreTitle;
  const nNotes = score.notes.filter(n=>!n.rest).length;
  $('scoreInfo').textContent = `${ins.length>1 ? (ins[i].Name||'').trim()+' · ' : ''}${score.measures.length}마디 · 음표 ${nNotes}개 · ${score.measures[0].num===0?'못갖춘마디 · ':''}${score.measures[0].tsN}/${score.measures[0].tsD}`;
  $('noteLegend').hidden = true; lastSession = null; $('report').hidden = true;
  if (!nNotes) flash('이 파트에는 음 높이가 있는 음표가 없어요. 다른 파트를 골라 주세요.', true);
}
function extractScore(){
  const sheet = osmd.Sheet; const measures = []; const notes = [];
  // main voice = smallest voice id on first staff
  let voiceId = Infinity;
  const staff = sheet.Instruments[partIdx] ? sheet.Instruments[partIdx].Staves[0] : null;
  const pick = (c) => staff ? c.StaffEntries.find(e => e && e.ParentStaff === staff) : c.StaffEntries[0];
  for (const sm of sheet.SourceMeasures) for (const c of sm.VerticalSourceStaffEntryContainers) { const se=pick(c); if(!se) continue; for (const ve of se.VoiceEntries) voiceId = Math.min(voiceId, ve.ParentVoice.VoiceId); }
  const tieStart = new Map();
  sheet.SourceMeasures.forEach((sm, mi) => {
    const mq = sm.AbsoluteTimestamp.RealValue*4, lenQ = sm.Duration.RealValue*4;
    const ts = sm.ActiveTimeSignature; const tsN = ts ? ts.Numerator : 4, tsD = ts ? ts.Denominator : 4;
    measures.push({ idx: mi, num: sm.MeasureNumber, q: mq, lenQ, tsN, tsD, barQ: tsN*4/tsD });
    for (const c of sm.VerticalSourceStaffEntryContainers) {
      const se = pick(c); if (!se) continue;
      const q = mq + c.Timestamp.RealValue*4;
      for (const ve of se.VoiceEntries) {
        if (ve.ParentVoice.VoiceId !== voiceId || ve.IsGrace) continue;
        let top = null;
        for (const n of ve.Notes) { if (!top || (!n.isRest() && (top.isRest() || n.halfTone > top.halfTone))) top = n; }
        if (!top) continue;
        const durQ = top.Length.RealValue*4;
        if (top.isRest()) { notes.push({ q, durQ, rest:true, m: mi, src: ve.Notes }); continue; }
        if (top.NoteTie && top.NoteTie.StartNote && top.NoteTie.StartNote !== top) {
          const st = tieStart.get(top.NoteTie.StartNote) || tieStart.get(top.NoteTie);
          if (st) { st.durQ = Math.max(st.durQ, q + durQ - st.q); st.src.push(...ve.Notes); st.tied = true; continue; }
        }
        const written = top.halfTone + 12;   // OSMD halfTone: C4 (middle C) = 48
        const e = { q, durQ, rest:false, m: mi, written, src: [...ve.Notes], tuplet: !!top.NoteTuplet, baseDur: durQ, gliss: !!(top.NoteGlissando && top.NoteGlissando.EndNote === top) };
        notes.push(e);
        if (top.NoteTie) { tieStart.set(top, e); tieStart.set(top.NoteTie, e); }
      }
    }
  });
  notes.sort((a,b)=>a.q-b.q);
  notes.forEach((n,i)=>n.i=i);
  return { measures, notes };
}

function buildCursorTimes(){
  cursorTimes = [];
  const c = osmd.cursor; c.reset();
  let guard = 0;
  while (!c.Iterator.EndReached && guard++ < 20000) { cursorTimes.push(c.Iterator.currentTimeStamp.RealValue*4); c.next(); }
  c.reset(); cursorIdx = 0;
}
function cursorTo(q){
  if (!cursorTimes.length) return;
  let target = 0; while (target+1 < cursorTimes.length && cursorTimes[target+1] <= q + 1e-6) target++;
  if (target < cursorIdx) { osmd.cursor.reset(); cursorIdx = 0; }
  let moved = false;
  while (cursorIdx < target) { osmd.cursor.next(); cursorIdx++; moved = true; }
  if (moved || q < 0) scrollToCursor();
}
function scrollToCursor(){
  const el = osmd.cursor.cursorElement; const box = $('scoreScroll'); if (!el) return;
  const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  const y = r.top - b.top + box.scrollTop;
  if (r.top < b.top + b.height*0.12 || r.bottom > b.top + b.height*0.8) box.scrollTo({ top: Math.max(0, y - b.height*0.25), behavior: 'smooth' });
}

async function loadPdf(arrBuf, name){
  noScore = false; document.body.classList.remove('ns-mode'); padMark();
  mode = 'free'; setModeUI();
  barsShowButton(false);
  const view = $('pdfView'); view.innerHTML = ''; view.hidden = false; $('osmd').hidden = true; if (osmd) { try { osmd.cursor.hide(); } catch(e){} }
  try {
    const pdf = await pdfjsLib.getDocument({ data: arrBuf, isEvalSupported: false }).promise;
    for (let p=1; p<=pdf.numPages; p++){
      const page = await pdf.getPage(p);
      const w = Math.min(1600, view.clientWidth*(window.devicePixelRatio||1)*1.2 || 1200);
      const v1 = page.getViewport({ scale:1 }); const vp = page.getViewport({ scale: w/v1.width });
      const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
      const pg = document.createElement('div'); pg.className = 'pg'; pg.appendChild(cv); view.appendChild(pg);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }
    $('scoreInfo').textContent = `PDF ${pdf.numPages}쪽`; barsShowButton(true);
  } catch(e) { console.error(e); flash('PDF를 열지 못했어요.', true); }
  $('fileName').textContent = scoreTitle = name;
}
function loadImage(url, name){
  barsShowButton(false);
  noScore = false; document.body.classList.remove('ns-mode'); padMark();
  mode = 'free'; setModeUI();
  const view = $('pdfView'); view.innerHTML = ''; view.hidden = false; $('osmd').hidden = true; if (osmd) { try { osmd.cursor.hide(); } catch(e){} }
  const img = new Image(); img.src = url; img.alt = name; const pg = document.createElement('div'); pg.className = 'pg'; pg.appendChild(img); view.appendChild(pg); barsShowButton(true);
  $('scoreInfo').textContent = '이미지 악보'; $('fileName').textContent = scoreTitle = name;
}
/* ---------- bar numbers on PDF / photo scores: found automatically, fixed by hand ---------- */
// Finds staves (5 long horizontal lines) and bar lines (thin vertical lines across a whole staff) in a page picture.
function findBarsOnPage(src){
  const W0 = src.naturalWidth || src.width, H0 = src.naturalHeight || src.height; if (!W0 || !H0) return { sys: [], marks: [] };
  const k = Math.min(1, 1400 / W0), W = Math.round(W0*k), H = Math.round(H0*k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(src, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data, D = new Uint8Array(W*H);
  for (let i = 0, j = 0; i < D.length; i++, j += 4) D[i] = (px[j]*0.3 + px[j+1]*0.59 + px[j+2]*0.11) < 150 ? 1 : 0;
  const dark = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[y*W + x] === 1;
  // 1. rows holding a long dark run (staff lines), allowing tiny gaps
  const rows = [];
  for (let y = 0; y < H; y++){
    let best = 0, bs = 0, run = 0, rs = 0, gap = 0; const o = y*W;
    for (let x = 0; x < W; x++){
      if (D[o+x]) { if (run === 0) rs = x; run += gap + 1; gap = 0; if (run > best) { best = run; bs = rs; } }
      else if (run > 0 && ++gap > 2) { run = 0; gap = 0; }
    }
    if (best >= W*0.18) rows.push({ y, x0: bs, x1: bs + best });
  }
  const lines = [];
  for (const r of rows){ const l = lines[lines.length-1]; if (l && r.y - l.yb <= 1) { l.yb = r.y; l.x0 = Math.min(l.x0, r.x0); l.x1 = Math.max(l.x1, r.x1); } else lines.push({ ya: r.y, yb: r.y, x0: r.x0, x1: r.x1 }); }
  lines.forEach(l => l.y = (l.ya + l.yb)/2);
  // 2. five evenly spaced lines make a staff
  const staves = [];
  for (let i = 0; i + 4 < lines.length; ){
    const L = lines.slice(i, i+5), gaps = [1,2,3,4].map(j => L[j].y - L[j-1].y), sp = gaps.reduce((a,b)=>a+b)/4;
    if (sp >= 3 && sp <= H/12 && gaps.every(d => Math.abs(d - sp) <= Math.max(1.5, sp*0.25))) {
      const x0 = Math.max(...L.map(l => l.x0)), x1 = Math.min(...L.map(l => l.x1));
      if (x1 - x0 > W*0.15) { staves.push({ top: L[0].y, bot: L[4].y, sp, x0, x1, ya: L.map(l => l.ya), yb: L.map(l => l.yb) }); i += 5; continue; }
    }
    i++;
  }
  // 3. bar lines: a thin column dark from the top line to the bottom line, clean above, no note head beside it (that would be a stem)
  const colFull = (x, a, b) => { let n = 0, t = 0; for (let y = Math.round(a); y <= Math.round(b); y++, t++) if (dark(x, y)) n++; return t ? n/t : 0; };
  const onLine = (st, y) => st.ya.some((a, i) => y >= a - 1 && y <= st.yb[i] + 1);
  const found = staves.map(st => {
    const xs = []; let seg = null;
    for (let x = Math.round(st.x0) - 2; x <= Math.round(st.x1) + 2; x++){
      const ok = colFull(x, st.top, st.bot) >= 0.9;
      if (ok) { if (seg && x - seg.b <= 1) seg.b = x; else { seg = { a: x, b: x }; xs.push(seg); } }
    }
    const bars = [];
    for (const s of xs){
      const w = s.b - s.a + 1, xm = (s.a + s.b)/2; if (w > st.sp*0.75) continue;
      const up = Math.round(st.top - st.sp*0.7), dn = Math.round(st.bot + st.sp*0.7);
      const cleanUp = ![s.a - 1, s.a, s.b, s.b + 1].some(x => dark(x, up) && dark(x, up + 1));
      const cleanDn = ![s.a - 1, s.a, s.b, s.b + 1].some(x => dark(x, dn) && dark(x, dn - 1));
      const side = [s.a - 2, s.a - 1, s.b + 1, s.b + 2].filter(x => colFull(x, st.top, st.bot) < 0.85);
      let touch = 0; for (let y = Math.round(st.top - st.sp); y <= Math.round(st.bot + st.sp); y++) { if (onLine(st, y)) continue; for (const x of side) if (dark(x, y)) touch++; }
      bars.push({ x: xm, cleanUp, cleanDn, touch });
    }
    return { st, bars };
  });
  // 4. staves joined by bar lines (piano, choir) form one system; number only its top staff
  const sys = [];
  for (let i = 0; i < found.length; i++){
    const f = found[i], prev = sys[sys.length-1];
    if (prev && prev.last === i - 1) {
      const a = found[i-1].st, gapOk = (x) => colFull(Math.round(x), a.bot, f.st.top) >= 0.9;
      const joined = [a.x0, a.x0 + 1, a.x0 + 2].some(gapOk) || found[i-1].bars.filter(b => gapOk(b.x)).length >= 2;
      if (joined) { prev.last = i; continue; }
    }
    sys.push({ f, last: i });
  }
  const marks = [], out = [];
  for (const s of sys){
    const { st, bars } = s.f, multi = s.last > found.indexOf(s.f);
    let xs = bars.filter(b => b.cleanUp && (b.cleanDn || multi) && b.touch <= Math.max(2, st.sp*0.3)).map(b => b.x);
    const merged = []; for (const x of xs) { if (merged.length && x - merged[merged.length-1] < st.sp*1.3) merged[merged.length-1] = x; else merged.push(x); }
    const starts = [st.x0, ...merged.filter(x => x > st.x0 + st.sp*2 && x < st.x1 - st.sp*2)];
    out.push({ y: st.top / H, sp: st.sp / H });
    for (const x of starts) marks.push({ x: (x === st.x0 ? x : x + st.sp*0.15) / W, y: st.top / H, sp: st.sp / H });
  }
  return { sys: out, marks, ar: H0 / W0 };
}

// state: data = { start, size, hidden, pages:[{ sys:[{y,sp}], ar }], marks:[{ p, x, y, sp }] } (fractions of the page) — saved with the song
const BARS = { data: null, edit: false, saveT: 0 };
const barPages = () => [...$('pdfView').querySelectorAll(':scope > .pg')];
function barsSetEdit(on){ BARS.edit = !!on; document.body.classList.toggle('bar-edit', BARS.edit); }
function barsReset(){ BARS.data = null; barsSetEdit(false); barPages().forEach(pg => { const o = pg.querySelector('.bar-ov'); if (o) o.innerHTML = ''; }); barsUi(); }
function barsShowButton(on){ $('barBtn').hidden = !on; if (!on) barsReset(); }
function barsOrdered(){
  const d = BARS.data; if (!d) return [];
  return d.marks.map((m, i) => ({ m, i })).sort((a, b) => a.m.p - b.m.p || (Math.abs(a.m.y - b.m.y) > Math.max(a.m.sp, b.m.sp)*2 ? a.m.y - b.m.y : 0) || a.m.x - b.m.x);
}
function barsUi(){
  const d = BARS.data, on = !!(d && !d.hidden);
  $('barBtn').classList.toggle('on', on); $('barBtn').setAttribute('aria-pressed', on);
  $('barTools').hidden = !on;
  $('barEdit').classList.toggle('on', BARS.edit); $('barEdit').setAttribute('aria-pressed', BARS.edit);
  $('barEdit').textContent = BARS.edit ? '✓ 고치기 끝' : '✎ 고치기';
  if (d) $('barStart').value = String(d.start);
  $('barHint').textContent = !d ? '' : BARS.edit ? '빈 곳을 누르면 그 자리에 번호를 넣고, 번호를 누르면 지워요.' : `마디 ${d.marks.length}개`;
}
function barsRender(){
  const d = BARS.data, pages = barPages(), show = !!(d && !d.hidden);
  pages.forEach(pg => {
    let ov = pg.querySelector('.bar-ov');
    if (!ov) { ov = document.createElement('div'); ov.className = 'bar-ov'; pg.appendChild(ov); }
    ov.innerHTML = ''; ov.hidden = !show;
  });
  if (show) barsOrdered().forEach(({ m, i }, k) => {
    const pg = pages[m.p]; if (!pg) return; const ov = pg.querySelector('.bar-ov'); const ar = (d.pages[m.p] && d.pages[m.p].ar) || 1.414;
    const s = document.createElement('span'); s.className = 'barno'; s.dataset.i = i; s.setAttribute('data-no-i18n', ''); s.textContent = d.start + k;
    s.style.left = (m.x*100) + '%'; s.style.top = ((m.y - m.sp*0.35)*100) + '%';
    s.style.fontSize = (m.sp*ar*100*1.7*(d.size || 1)).toFixed(3) + 'cqw';
    ov.appendChild(s);
  });
  barsUi();
}
function barsSave(){
  clearTimeout(BARS.saveT);
  BARS.saveT = setTimeout(() => { if (!curSongId || !songStore || !BARS.data) return; const r = songs.find(x => x.id === curSongId); if (r) r.bars = BARS.data; songStore.update(curSongId, { bars: BARS.data }).catch(() => {}); }, 400);
}
async function barsFind(){
  const pages = barPages(); if (!pages.length) return;
  flash('마디를 찾는 중…');
  await new Promise(r => setTimeout(r, 30));
  const old = BARS.data, d = { start: old ? old.start : 1, size: old ? old.size : 1, hidden: false, pages: [], marks: [] };
  for (let p = 0; p < pages.length; p++){
    const src = pages[p].querySelector('canvas, img'); let r = { sys: [], marks: [], ar: 1.414 };
    try { if (src.tagName === 'IMG' && !src.complete) await src.decode(); r = findBarsOnPage(src); } catch(e) { console.warn('bar find', e); }
    d.pages.push({ sys: r.sys, ar: r.ar }); r.marks.forEach(m => d.marks.push({ p, ...m }));
    await new Promise(res => setTimeout(res, 0));
  }
  BARS.data = d; barsSetEdit(false); barsRender(); barsSave();
  if (d.marks.length) flash(`마디 ${d.marks.length}개를 찾았어요. 틀린 곳은 [고치기]로 고칠 수 있어요.`);
  else { barsSetEdit(true); barsUi(); flash('마디줄을 찾지 못했어요. 마디가 시작하는 곳을 차례로 눌러 직접 넣어 주세요.', true); }
}
function barsLoad(saved){
  if (!saved || !saved.marks || !barPages().length) return;
  BARS.data = JSON.parse(JSON.stringify(saved)); barsSetEdit(false); barsRender();
}
function barsTap(ev){
  if (!BARS.edit || !BARS.data) return;
  const pg = ev.target.closest('#pdfView > .pg'); if (!pg) return;
  ev.preventDefault(); ev.stopPropagation();
  const d = BARS.data, no = ev.target.closest('.barno');
  if (no) { d.marks.splice(+no.dataset.i, 1); barsRender(); barsSave(); return; }
  const p = barPages().indexOf(pg), rc = pg.getBoundingClientRect(), x = (ev.clientX - rc.left)/rc.width, y = (ev.clientY - rc.top)/rc.height;
  const sys = (d.pages[p] && d.pages[p].sys) || [];
  let best = null; for (const s of sys) { const dy = y - s.y; if (dy > -s.sp*4 && dy < s.sp*7) { const dist = Math.abs(dy - s.sp*2); if (!best || dist < best.dist) best = { s, dist }; } }
  const sp = best ? best.s.sp : (sys[0] ? sys[0].sp : 0.008);
  d.marks.push({ p, x, y: best ? best.s.y : y + sp*1.2, sp });
  barsRender(); barsSave();
}
function bindBars(){
  $('barBtn').onclick = () => { if (!BARS.data) { barsFind(); return; } BARS.data.hidden = !BARS.data.hidden; if (BARS.data.hidden) barsSetEdit(false); barsRender(); barsSave(); };
  $('barEdit').onclick = () => { barsSetEdit(!BARS.edit); barsUi(); };
  $('barAuto').onclick = () => barsFind();
  $('barStart').onchange = () => { if (!BARS.data) return; BARS.data.start = +$('barStart').value; barsRender(); barsSave(); };
  const size = (k) => { if (!BARS.data) return; BARS.data.size = Math.min(2, Math.max(0.6, +(((BARS.data.size || 1) + k).toFixed(2)))); barsRender(); barsSave(); };
  $('barSmall').onclick = () => size(-0.15); $('barBig').onclick = () => size(0.15);
  $('pdfView').addEventListener('click', barsTap, true);
}

let noScore = false;
function loadNoScore(){
  barsShowButton(false); stopAll(false); mode = 'free'; noScore = true; document.body.classList.add('ns-mode'); padMark(); lastSession = null; $('report').hidden = true;
  const view = $('pdfView'); view.hidden = false; $('osmd').hidden = true; if (osmd) { try { osmd.cursor.hide(); } catch(e){} }
  view.innerHTML = `<div class="noscore">
    <div class="ns-live" id="nsLive"><span>감지한 음 <b class="num" id="nsLiveN">0</b></span><span>음정 정확도 <b class="num" id="nsLiveP">–</b></span><span>박자 정확도 <b class="num" id="nsLiveR">–</b></span></div>
    <div class="ns-notes" id="nsNotes"></div>
    <p class="ns-help">위쪽 [연습 시작]을 누르면 튜너가 켜지고 음정을 세요. 연습 중에 메트로놈을 켜면 박자도 함께 세요. [연습 끝]을 누르면 결과가 나와요.</p>
    <div class="ns-ref">
      <span class="ns-rl">기준음</span>
      <select id="refStep" aria-label="기준음 이름"></select>
      <select id="refOct" aria-label="기준음 옥타브"><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select>
      <button class="ns-b wide" id="refBtn" type="button">▶ 켜기</button>
      <small>마이크가 없는 태블릿·휴대폰에서도 귀로 음을 맞출 수 있어요 (A4 = <span id="refA4">${S.a4}</span>Hz 기준)</small>
    </div>
    <div class="ns-time"><span>이번 연습 <b class="num" id="nsElapsed">0:00</b></span><span>오늘 누적 <b class="num" id="nsToday">0분</b></span></div>
  </div>`;
  renderSongs();
  renderLiveNotes(null);
  updateMetroUI();
  $('refStep').innerHTML = SOLFA.map((n, k) => `<option value="${k}">${n} (${NAMES[k]})</option>`).join('');
  $('refStep').value = ((S.refNote % 12) + 12) % 12; $('refOct').value = Math.floor(S.refNote/12) - 1;
  const refSet = () => { S.refNote = (+$('refOct').value + 1)*12 + +$('refStep').value; saveSettings(); if (refOsc) { stopRef(); startRef(); } };
  $('refStep').onchange = refSet; $('refOct').onchange = refSet;
  $('refBtn').onclick = async () => { if (refOsc) stopRef(); else { await ensureAudio(); startRef(); } };
  updatePracticeClock();
  scoreTitle = '개인 연습'; $('fileName').textContent = scoreTitle; $('scoreInfo').textContent = '';
  setModeUI(); buildBeatDots(); updateNoScoreInfo();
}
function updateNoScoreInfo(){ if (!noScore || !$('nsBpm')) return; $('nsBpm').textContent = S.bpm; $('nsMeter').textContent = S.freeMeter; if ($('nsMeterSel')) $('nsMeterSel').value = S.freeMeter; }
/* reference pitch (drone) for tuning by ear */
let refOsc = null;
function startRef(){
  const f = S.a4*Math.pow(2, (S.refNote - 69)/12);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.25*Math.max(0.3, S.toneVol), ctx.currentTime + 0.08);
  const g2 = ctx.createGain(); g2.gain.value = 0.35;
  o.connect(g); o2.connect(g2).connect(g); g.connect(master); o.start(); o2.start();
  refOsc = { o, o2, g };
  if ($('refBtn')) { $('refBtn').textContent = '■ 끄기'; $('refBtn').classList.add('on'); }
}
function stopRef(){
  if (padNote != null) { padNote = null; padMark(); }
  if (!refOsc) return; const { o, o2, g } = refOsc; refOsc = null;
  try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); o.stop(ctx.currentTime + 0.2); o2.stop(ctx.currentTime + 0.2); } catch(e) {}
  if ($('refBtn')) { $('refBtn').textContent = '▶ 켜기'; $('refBtn').classList.remove('on'); }
}
/* note pad under the tuner: tap a note to hear it (written pitch for the chosen instrument) */
let padNote = null, padOct = 4;
function padMark(){
  document.querySelectorAll('#tPadKeys button').forEach(b => b.classList.toggle('on', padNote != null && +b.dataset.pc === ((padNote%12)+12)%12));
  if (padNote != null) { const pc = ((padNote%12)+12)%12, o = Math.floor(padNote/12) - 1, ENH = { 1:'C♯ = D♭', 3:'D♯ = E♭', 6:'F♯ = G♭', 8:'G♯ = A♭', 10:'A♯ = B♭' }, KO = { 1:'도♯ = 레♭', 3:'레♯ = 미♭', 6:'파♯ = 솔♭', 8:'솔♯ = 라♭', 10:'라♯ = 시♭' };
    $('tTarget').innerHTML = ENH[pc] ? `기준음: <b>${ENH[pc]} (${o}옥타브)</b> <span style="color:var(--ink-3)">(${KO[pc]}) 울리는 중</span>` : `기준음: <b>${midiName(padNote)}</b> <span style="color:var(--ink-3)">(${SOLFA[pc]}) 울리는 중</span>`; }
  else if (!session) $('tTarget').innerHTML = noScore ? '아래 음을 누르면 그 소리가 나요' : '악보 음: <b>–</b>';
}
async function padPlay(written){
  if (refOsc && padNote === written) { stopRef(); return; }   // tap the same note again to stop
  await ensureAudio(); stopRef();
  S.refNote = written + S.transpose; saveSettings();
  if ($('refStep')) { $('refStep').value = ((S.refNote%12)+12)%12; $('refOct').value = Math.floor(S.refNote/12) - 1; }
  startRef(); padNote = written; padMark();
}
function initNotePad(){
  // piano layout: 7 white keys on the bottom row, 5 sharp/flat keys on the top row between them
  const whites = [0,2,4,5,7,9,11];   // C D E F G A B
  const blacks = [[1,'C♯','D♭'],[3,'D♯','E♭'],[6,'F♯','G♭'],[8,'G♯','A♭'],[10,'A♯','B♭']];
  const col = { 1: 2, 3: 4, 6: 8, 8: 10, 10: 12 };
  $('tPadKeys').innerHTML = blacks.map(([k, sh, fl]) => `<button type="button" class="tkey blk" data-pc="${k}" style="grid-row:1;grid-column:${col[k]} / span 2" aria-label="${sh} 또는 ${fl}"><b>${sh}</b><b>${fl}</b></button>`).join('')
    + whites.map((k, i) => `<button type="button" class="tkey" data-pc="${k}" style="grid-row:2;grid-column:${2*i+1} / span 2"><b>${NAMES[k]}</b><small>${SOLFA[k]}</small></button>`).join('');
  $('tPadKeys').onclick = (ev) => { const b = ev.target.closest('button'); if (b) padPlay((padOct+1)*12 + +b.dataset.pc); };
  const setOct = (d) => { padOct = clamp(padOct + d, 1, 7); $('tPadOct').textContent = padOct; if (padNote != null && refOsc) { const pc = ((padNote%12)+12)%12; stopRef(); padPlay((padOct+1)*12 + pc); } };
  $('tPadDown').onclick = () => setOct(-1); $('tPadUp').onclick = () => setOct(1);
}
/* practice clock: this session and today's total (kept in this browser) */
const todayKey = () => 'practice-coach-time-' + new Date().toISOString().slice(0, 10);
function todaySec(){ try { return +localStorage.getItem(todayKey()) || 0; } catch(e) { return 0; } }
function addTodaySec(x){ try { localStorage.setItem(todayKey(), String(todaySec() + x)); } catch(e) {} }
let clockStart = null;
const fmtMS = (sec) => `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`;
function updatePracticeClock(){
  if (!$('nsElapsed')) return;
  const run = clockStart ? (performance.now() - clockStart)/1000 : 0;
  $('nsElapsed').textContent = fmtMS(run); $('nsToday').textContent = Math.floor((todaySec() + run)/60) + '분';
}
setInterval(updatePracticeClock, 1000);
function setModeUI(){
  document.body.classList.remove('pick-mode'); setTimeout(markTabs, 0);
  const free = mode === 'free';
  if (!free) { noScore = false; document.body.classList.remove('ns-mode'); padMark(); }
  $('modeLabel').textContent = !free ? '분석 모드 · MusicXML' : noScore ? '개인 연습 · 악보 없이' : '자유 연습 모드 · 보기 전용 악보';
  $('rangeGroup').hidden = free; if (free) $('partGroup').hidden = true;
  $('metroBtn').hidden = !free; $('freeGroup').hidden = !free;
  $('demoBtn').disabled = free; $('demoBtn').title = free ? '사진·PDF 악보는 악보 인식기로 MusicXML로 바꾼 뒤 예시를 들을 수 있어요' : '';
  $('noteHint').hidden = free;
  $('omrLink').hidden = !free || noScore;
  if (free && !noScore && !pickingNow) flash('PDF·사진 악보는 보기 전용이에요. 악보 위의 [악보 인식기로 변환]을 누르면 MusicXML로 바꿔 예시 듣기와 분석을 쓸 수 있어요.');
  $('noteLegend').hidden = true;
  $('tTarget').style.visibility = free && !noScore ? 'hidden' : 'visible';
}

/* ---------------- file loading ---------------- */
$('fileIn').addEventListener('change', async (ev) => { fromDrawer = null;
  const f = ev.target.files[0]; if (!f) return; ev.target.value = '';
  closeDrawer(); await openFileAsSong(f);
});

/* ---------------- my songs (library of scores to practise) ---------------- */
let songStore = null, songs = [], curSongId = null, songSaveT = null, applyingSong = false;
const kindOf = (ext) => ext === 'pdf' ? 'pdf' : (/^(png|jpe?g|webp|gif)$/.test(ext) ? 'img' : 'xml');
const KIND_KO = { xml: 'MusicXML', pdf: 'PDF', img: '사진' };
async function unzipMxl(buf){
  const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
  let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const files = {};
  for (let i = 0; i < n; i++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    files[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { method, csize, lho }; p += 46 + nl + xl + cl;
  }
  const read = async (f) => { const nl = dv.getUint16(f.lho + 26, true), xl = dv.getUint16(f.lho + 28, true), st = f.lho + 30 + nl + xl; const data = u8.subarray(st, st + f.csize);
    if (f.method === 0) return dec.decode(data);
    return dec.decode(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };
  let root = null;
  if (files['META-INF/container.xml']) { const c = new DOMParser().parseFromString(await read(files['META-INF/container.xml']), 'application/xml'); const rf = c.querySelector('rootfile'); if (rf) root = rf.getAttribute('full-path'); }
  if (!root || !files[root]) root = Object.keys(files).find(k => !k.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(k));
  return read(files[root]);
}
function cloudSongs(db, assets, uid){
  const col = db.collection(`data/users/${uid}`);
  return { kind: 'cloud',
    async list(){ const q = await col.orderBy('lastAt', 'desc').limit(300).get(); return q.docs.map(d => ({ id: d.id, ...d.data() })); },
    async add(rec, blob){ const up = await assets.upload(blob); const data = { ...rec, assetId: up.id, url: up.url }; const ref = await col.add(data); return { id: ref.id, ...data }; },
    async data(rec){ const r = await fetch(rec.url); if (!r.ok) throw new Error('fetch'); return rec.kind === 'xml' ? r.text() : r.blob(); },
    async update(id, patch){ await col.doc(id).update(patch); },
    async remove(rec){ await col.doc(rec.id).delete(); try { await assets.delete(rec.assetId); } catch(e) {} } };
}
function localSongs(){
  const open = () => new Promise((res, rej) => { const r = indexedDB.open('practice-songs', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const st = async (mode) => (await open()).transaction('songs', mode).objectStore('songs');
  const rq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return { kind: 'local',
    async list(){ try { const all = await rq((await st('readonly')).getAll()); return all.map(({ blob, ...m }) => m).sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || '')); } catch(e) { return []; } },
    async add(rec, blob){ const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await rq((await st('readwrite')).put({ id, ...rec, blob })); return { id, ...rec }; },
    async data(rec){ const r = await rq((await st('readonly')).get(rec.id)); return rec.kind === 'xml' ? r.blob.text() : r.blob; },
    async update(id, patch){ const s0 = await st('readwrite'); const r = await rq(s0.get(id)); if (r) await rq(s0.put({ ...r, ...patch })); },
    async remove(rec){ await rq((await st('readwrite')).delete(rec.id)); } };
}
async function initSongs(){
  try { if (window.claude && claude.use) { const [db, user, assets] = await Promise.all(['db', 'user', 'assets'].map(n => claude.use(n))); if (db && user && assets) { const uid = await user.id(); if (uid) songStore = cloudSongs(db, assets, uid); } } } catch(e) {}
  if (!songStore) songStore = localSongs();
  await refreshSongs();
}
async function refreshSongs(){ if (!songStore) return; try { songs = await songStore.list(); } catch(e) { songs = []; } renderSongs(); }
const nowIso = () => new Date().toISOString();
async function openFileAsSong(f){
  curBuiltin = null;
  const name = f.name.replace(/\.[^.]+$/, ''); const ext = (f.name.split('.').pop() || '').toLowerCase(); const kind = kindOf(ext);
  stopAll(false); $('report').hidden = true; lastSession = null; curSongId = null;
  let blob = f;
  if (kind === 'xml') {
    let text = null;
    if (ext === 'mxl') { try { text = await unzipMxl(await f.arrayBuffer()); } catch(e) { text = null; } }
    else text = await f.text();
    if (text) { await loadMusicXML(text, name); blob = new Blob([text], { type: 'text/plain' }); }
    else { await loadMusicXML(await readAs(f, 'binary'), name); blob = null; }   // very old browser: open without saving
  } else if (kind === 'pdf') await loadPdf(await f.arrayBuffer(), name);
  else loadImage(URL.createObjectURL(f), name);
  if (!blob || !songStore) return;
  const same = songs.find(x => x.title === name && x.kind === kind && x.size === blob.size);
  try {
    if (same) { curSongId = same.id; barsLoad(same.bars); await songStore.update(same.id, { lastAt: nowIso() }); }
    else { const rec = await songStore.add({ title: scoreTitle || name, kind, size: blob.size, addedAt: nowIso(), lastAt: nowIso(), count: 0, settings: null }, blob); curSongId = rec.id; flash(`'${rec.title}'을(를) 내 곡에 넣었어요. 다음부터는 [내 곡]에서 바로 꺼낼 수 있어요.`); }
  } catch(e) { console.warn('song save failed', e); }
  refreshSongs(); rememberSongSoon();
}
async function openSong(id){
  curBuiltin = null;
  const rec = songs.find(x => x.id === id); if (!rec) return;
  closeDrawer(); stopAll(false); $('report').hidden = true; lastSession = null;
  flash(`'${rec.title}' 여는 중…`);
  try {
    const d = await songStore.data(rec);
    applyingSong = true;
    if (rec.kind === 'xml') await loadMusicXML(d, rec.title);
    else if (rec.kind === 'pdf') await loadPdf(await d.arrayBuffer(), rec.title);
    else loadImage(URL.createObjectURL(d), rec.title);
    curSongId = rec.id; barsLoad(rec.bars);
    await applySongSettings(rec.settings);
    applyingSong = false;
    flash(`'${rec.title}'을(를) 열었어요${rec.settings ? '. 지난번 템포·파트·구간 그대로예요' : ''}.`);
    songStore.update(rec.id, { lastAt: nowIso() }).then(refreshSongs).catch(() => {});
    $('scoreScroll').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch(e) { applyingSong = false; console.error(e); flash('곡을 열지 못했어요. 다시 눌러 주세요.', true); }
}
async function applySongSettings(st){
  if (!st) return;
  if (mode === 'score' && osmd.Sheet) {
    if (typeof st.view === 'boolean') { viewAll = st.view; $('viewSel').value = viewAll ? 'all' : 'part'; }
    if (osmd.Sheet.Instruments.length > 1 && st.part != null && st.part < osmd.Sheet.Instruments.length) { $('partSel').value = st.part; await applyPart(+st.part, false); }
    else if (typeof st.view === 'boolean' && osmd.Sheet.Instruments.length > 1) await applyPart(partIdx, false);
    if (st.from != null) $('rangeFrom').value = st.from; if (st.to) $('rangeTo').value = st.to;
  } else if (st.meter) { S.freeMeter = st.meter; $('freeMeter').value = st.meter; buildBeatDots(); }
  if (st.inst && st.inst !== S.toneInst && instData()[st.inst]) setInstrument(st.inst, false);
  if (st.bpm) setBpm(st.bpm);
}
/* ---------------- built-in exercises (original studies + public-domain melodies) ---------------- */
let BUILTIN = null, curBuiltin = null, drawerTab = 'mine', builtinInst = 'all';
function builtins(){ if (!BUILTIN) { try { BUILTIN = JSON.parse($('builtinData').textContent); } catch(e) { BUILTIN = []; } } return BUILTIN; }
const LS_BI = 'practice-coach-builtin-v1';
function biSettings(){ try { return JSON.parse(localStorage.getItem(LS_BI) || '{}'); } catch(e) { return {}; } }
async function openBuiltin(id){
  const p = builtins().find(x => x.id === id); if (!p) return;
  closeDrawer(); stopAll(false); $('report').hidden = true; lastSession = null;
  applyingSong = true; curSongId = null;
  await loadMusicXML(trXml(p.xml), p.title);
  curBuiltin = id;
  const st = biSettings()[id]; await applySongSettings(st);
  applyingSong = false;
  flash(`'${p.title}'을(를) 열었어요. ${p.desc}`);
  renderSongs(); $('scoreScroll').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
const BI_INST = { trumpet:'트럼펫', trombone:'트롬본', violin:'바이올린', viola:'비올라', cello:'첼로' };
function builtinCard(p){
  const st = biSettings()[p.id] || {};
  return `<div class="song ${p.id === curBuiltin ? 'cur' : ''}"><span class="kind k-${p.inst}">${BI_INST[p.inst] || p.inst}</span>
    <span class="smeta"><b>${esc(p.title)}</b><small>${esc(p.cat)} · ${esc(p.level)}${st.bpm ? ` · ♩=${st.bpm}` : ''}</small></span>
    <button class="btn sm" data-open-bi="${esc(p.id)}">열기</button></div>`;
}
function rememberSongSoon(){
  if (curBuiltin && !applyingSong) { clearTimeout(songSaveT); songSaveT = setTimeout(() => { const all = biSettings(); all[curBuiltin] = { bpm: S.bpm, from: $('rangeFrom').value || null, to: $('rangeTo').value || null, inst: S.toneInst }; try { localStorage.setItem(LS_BI, JSON.stringify(all)); } catch(e) {} }, 1200); return; }
  if (!curSongId || applyingSong || !songStore) return;
  clearTimeout(songSaveT);
  songSaveT = setTimeout(() => {
    const settings = { bpm: S.bpm, part: partIdx, view: viewAll, from: $('rangeFrom').value || null, to: $('rangeTo').value || null, inst: S.toneInst, meter: S.freeMeter };
    songStore.update(curSongId, { settings }).then(() => { const r = songs.find(x => x.id === curSongId); if (r) r.settings = settings; renderSongs(); }).catch(() => {});
  }, 1200);
}
function songCard(r, withDelete){
  const d = r.lastAt ? new Date(r.lastAt) : null; const st = r.settings || {};
  return `<div class="song ${r.id === curSongId ? 'cur' : ''}" data-song="${esc(r.id)}">
    <span class="kind k-${esc(r.kind)}">${KIND_KO[r.kind] || ''}</span>
    <span class="smeta"><b>${esc(r.title)}</b><small>${d ? d.toLocaleDateString(LOC, { month: 'numeric', day: 'numeric' }) + ' 연습' : ''}${st.bpm ? ` · ♩=${st.bpm}` : ''}${r.count ? ` · ${r.count}회` : ''}</small></span>
    <button class="btn sm" data-open-song="${esc(r.id)}">열기</button>${withDelete ? `<button class="btn sm danger" data-del-song="${esc(r.id)}">삭제</button>` : ''}</div>`;
}
function renderSongs(){
  const tabMine = drawerTab === 'mine';
  if ($('tabMine')) { $('tabMine').classList.toggle('on', tabMine); $('tabBuiltin').classList.toggle('on', !tabMine); $('mineBox').hidden = !tabMine; $('builtinBox').hidden = tabMine; }
  if ($('builtinList')) {
    const q0 = ($('songSearch') && $('songSearch').value.trim().toLowerCase()) || '';
    const cats = ['개방현','활 쓰기','줄 넘기기','롱톤','립 슬러','텅잉','아티큘레이션','리듬','스케일','아르페지오','음정','반음계','쉬운 곡','캐럴','클래식 주제','오케스트라 주제'];
    const list = builtins().filter(p => (builtinInst === 'all' || p.inst === builtinInst) && (!q0 || (p.title + p.cat + (I18N ? tr(p.title) + tr(p.cat) : '')).toLowerCase().includes(q0)));
    $('builtinList').innerHTML = cats.map(c => { const xs = list.filter(p => p.cat === c); return xs.length ? `<div class="bi-cat">${c}</div>` + xs.map(builtinCard).join('') : ''; }).join('') || '<p class="msg">찾는 연습곡이 없어요.</p>';
    document.querySelectorAll('[data-bi-inst]').forEach(b => b.classList.toggle('on', b.dataset.biInst === builtinInst));
  }
  const q = ($('songSearch') && $('songSearch').value.trim().toLowerCase()) || '';
  const list = songs.filter(r => !q || r.title.toLowerCase().includes(q));
  if ($('songList')) $('songList').innerHTML = list.length ? list.map(r => songCard(r, true)).join('') : `<p class="msg">${songs.length ? '찾는 곡이 없어요.' : '아직 넣은 곡이 없어요. [+ 곡 추가]로 MusicXML·PDF·사진 악보를 넣어 보세요.'}</p>`;
  if ($('songSub')) $('songSub').textContent = songStore && songStore.kind === 'cloud' ? '내 Claude 계정에 저장돼요. 태블릿·PC 어디서 열어도 같은 목록이에요.' : '이 브라우저에 저장돼요.';
  if ($('shelfList')) $('shelfList').innerHTML = songs.length ? songs.slice(0, 6).map(r => songCard(r, false)).join('') : '<p class="msg" style="margin:0">곡을 넣어 두면 여기서 바로 꺼내 연습할 수 있어요.</p>';
  if ($('songCount')) $('songCount').textContent = songs.length ? String(songs.length) : '';
}
function openDrawer(tab, inst){ if (tab) drawerTab = tab; if (inst) builtinInst = inst; return openDrawer0(); }
function openDrawer0(){ $('songDrawer').hidden = false; renderSongs(); setTimeout(() => $('songSearch').focus(), 50); }
function closeDrawer(){ if ($('songDrawer')) $('songDrawer').hidden = true; }
let fromDrawer = null;   // the song list a score was opened from, so [악보 닫기] can show it again
function noteDrawer(el){
  const inDrawer = el.closest('#songDrawer'); const box = inDrawer && inDrawer.querySelector('.drawer-box');
  fromDrawer = inDrawer ? { tab: drawerTab, inst: builtinInst, scroll: box ? box.scrollTop : 0 } : null;
}
function reopenDrawer(){
  const f = fromDrawer; if (!f) return;
  drawerTab = f.tab; builtinInst = f.inst; $('songDrawer').hidden = false; renderSongs();
  const box = $('songDrawer').querySelector('.drawer-box'); requestAnimationFrame(() => { if (box) box.scrollTop = f.scroll; });
}
document.addEventListener('click', async (ev) => {
  const o = ev.target.closest('[data-open-song]'); if (o) { noteDrawer(o); openSong(o.dataset.openSong); return; }
  const bi = ev.target.closest('[data-open-bi]'); if (bi) { noteDrawer(bi); openBuiltin(bi.dataset.openBi); return; }
  const bt = ev.target.closest('[data-bi-inst]'); if (bt) { builtinInst = bt.dataset.biInst; renderSongs(); return; }
  const sb = ev.target.closest('[data-shelf-bi]'); if (sb) { openDrawer('builtin', sb.dataset.shelfBi); return; }
  if (ev.target.closest('[data-shelf-all]')) { $('songsBtn').click(); return; }
  const d = ev.target.closest('[data-del-song]');
  if (d) { if (d.dataset.armed !== '1') { d.dataset.armed = '1'; d.textContent = '한 번 더'; setTimeout(() => { d.dataset.armed = ''; d.textContent = '삭제'; }, 3000); return; }
    const r = songs.find(x => x.id === d.dataset.delSong); if (r) { try { await songStore.remove(r); } catch(e) {} if (curSongId === r.id) curSongId = null; refreshSongs(); } }
});

function readAs(file, kind){ return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; if (kind==='binary') r.readAsBinaryString(file); else r.readAsText(file); }); }
$('viewSel').addEventListener('change', async () => { viewAll = $('viewSel').value === 'all'; setTimeout(rememberSongSoon, 0); if (session) stopAll(false); clearNoteColors(); await applyPart(partIdx, false); flash(viewAll ? `전체 스코어를 보여 줘요. 커서·분석·예시는 '${(osmd.Sheet.Instruments[partIdx].Name||'').trim()}' 파트 기준이에요.` : '고른 파트만 보여 줘요.'); });
$('partSel').addEventListener('change', async () => { if (session) stopAll(false); clearNoteColors(); await applyPart(+$('partSel').value, false); rememberSongSoon(); });
$('moreBtn').onclick = () => { const r = $('moreBtn').closest('.rail'); r.classList.toggle('open'); $('moreBtn').textContent = r.classList.contains('open') ? '설정 접기 ▴' : '구간·메트로놈·설정 ▾'; };
$('noScoreBtn').onclick = () => goTuner();
/* two screens: [튜너·박자기] (practice without a score) and [악보 연습] (score + compact tuner) */
let lastScore = null, pickingNow = false, screenNow = 'tuner', screenBefore = 'pick', reopening = false;
const picking = () => document.body.classList.contains('pick-mode');
function markTabs(){
  const t1 = noScore;
  $('tabTuner').classList.toggle('on', t1); $('tabTuner').setAttribute('aria-selected', t1);
  $('tabScore').classList.toggle('on', !t1); $('tabScore').setAttribute('aria-selected', !t1);
  $('closeScore').hidden = t1 || picking();
  // remember which screen a score was opened from, so [악보 닫기] can go back there
  const now = t1 ? 'tuner' : picking() ? 'pick' : 'score';
  if (now === 'score' && screenNow !== 'score') screenBefore = (screenNow === 'tuner' && !reopening) ? 'tuner' : 'pick';
  if (now === 'score') reopening = false;
  screenNow = now;
  backMark(now);
}
/* phone back button: leaving the tuner screen adds one step to the history, so [뒤로] returns to the tuner instead of closing the app */
let backPushed = false, backIgnore = false, backPopping = false;
function backMark(now){
  try {
    if (now !== 'tuner' && !backPushed) { history.pushState({ ft:'away' }, ''); backPushed = true; }
    else if (now === 'tuner' && backPushed && !backPopping) { backPushed = false; backIgnore = true; history.back(); }
  } catch(e) {}
}
window.addEventListener('popstate', () => {
  if (trIgnore) { trIgnore = false; return; }
  if (trPushed) { trPushed = false; closeTunerResult(true); return; }
  if (backIgnore) { backIgnore = false; return; }
  if (!backPushed) return;
  backPushed = false;
  const dr = $('songDrawer');
  if (dr && !dr.hidden) { closeDrawer(); try { history.pushState({ ft:'away' }, ''); backPushed = true; } catch(e) {} return; }
  if (!noScore) { backPopping = true; try { closeDrawer(); goTuner(); } finally { backPopping = false; } }
});
function rememberScore(){
  if (noScore || picking()) return;
  lastScore = curSongId ? { song: curSongId } : curBuiltin ? { bi: curBuiltin } : scoreTitle === '샘플 에튀드' ? { sample: true } : null;
}
function goTuner(){ rememberScore(); curSongId = null; curBuiltin = null; loadNoScore(); renderSongs(); }
async function goScore(){
  if (!noScore && !picking()) return;
  const L = lastScore; reopening = !!L;
  if (L && L.song && songs.some(x => x.id === L.song)) await openSong(L.song);
  else if (L && L.bi && builtins().some(x => x.id === L.bi)) await openBuiltin(L.bi);
  else if (L && L.sample) $('sampleBtn').click();
  else showPicker();
}
function showPicker(){
  stopAll(false); $('report').hidden = true; lastSession = null; curSongId = null; curBuiltin = null;
  noScore = false; mode = 'free'; document.body.classList.remove('ns-mode'); padMark();
  const view = $('pdfView'); view.hidden = false; $('osmd').hidden = true; if (osmd) { try { osmd.cursor.hide(); } catch(e){} }
  view.innerHTML = `<div class="noscore pick">
    <h2 class="pick-h">연습할 악보를 골라 주세요</h2>
    <p class="ns-help">악보를 열면 튜너를 함께 보면서 연습할 수 있어요. 다 하면 [✕ 악보 닫기]를 누르세요.</p>
    <div class="pick-btns"><label class="btn" for="fileIn">악보 파일 열기</label><button class="btn" type="button" id="pickSample">샘플 악보</button></div>
    <div class="ns-shelf">
      <div class="ns-bi"><b>기본 연습곡</b>${Object.entries(BI_INST).map(([k, l]) => `<button class="btn sm" type="button" data-shelf-bi="${k}">${l} ${builtins().filter(p => p.inst === k).length}곡</button>`).join('')}<span class="msg">롱톤 · 립 슬러 · 리듬 · 활 쓰기 · 줄 넘기기 · 스케일 · 음정 · 쉬운 곡 · 캐럴 · 클래식 · 오케스트라 주제</span></div>
      <div class="ns-sh"><b>내 곡에서 꺼내 연습하기</b><span style="flex:1"></span><label class="btn sm" for="fileIn">+ 곡 추가</label><button class="btn sm" type="button" data-shelf-all="1">모두 보기</button></div>
      <div class="shelf" id="shelfList"></div>
    </div>
  </div>`;
  $('pickSample').onclick = () => $('sampleBtn').click();
  pickingNow = true; setModeUI(); pickingNow = false; document.body.classList.add('pick-mode'); $('omrLink').hidden = true; markTabs();
  scoreTitle = ''; $('fileName').textContent = '악보 고르기'; $('scoreInfo').textContent = ''; $('modeLabel').textContent = '악보 연습';
  renderSongs();
}
$('tabTuner').onclick = () => { if (!noScore) goTuner(); };
$('tabScore').onclick = () => goScore();
$('closeScore').onclick = () => {
  lastScore = null;
  if (screenBefore === 'tuner') { curSongId = null; curBuiltin = null; loadNoScore(); renderSongs(); }
  else { showPicker(); window.scrollTo({ top: 0 }); }
  if (fromDrawer) reopenDrawer(); else if (screenBefore === 'tuner') flash('악보를 닫았어요.');
};
$('songsBtn').onclick = () => openDrawer();
$('tabMine').onclick = () => { drawerTab = 'mine'; renderSongs(); }; $('tabBuiltin').onclick = () => { drawerTab = 'builtin'; renderSongs(); }; $('songClose').onclick = closeDrawer; $('songSearch').addEventListener('input', renderSongs);
$('songDrawer').addEventListener('click', (ev) => { if (ev.target === $('songDrawer')) closeDrawer(); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeDrawer(); });
$('sampleBtn').onclick = async () => { fromDrawer = null; curSongId = null; curBuiltin = null; stopAll(false); $('report').hidden = true; lastSession=null; S.transpose = 0; $('transpose').value = 0; saveSettings(); await loadMusicXML(trXml(SAMPLE_XML), '샘플 에튀드'); };

/* ---------------- tuner UI ---------------- */
const G = { cx:130, cy:130, r:92 };
// 270° dial: −50 cents at lower left, 0 at the top, +50 at lower right
function gaugePoint(c, r){ const a = (225 - (clamp(c,-50,50)+50)*2.7) * Math.PI/180; return [G.cx + r*Math.cos(a), G.cy - r*Math.sin(a)]; }
function drawGaugeTicks(){
  let s=''; for (let c=-50;c<=50;c+=2){ const major = c%10===0; const [x1,y1]=gaugePoint(c,103), [x2,y2]=gaugePoint(c, major?91:97); s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${major?'var(--ink-2)':'var(--ink-3)'}" stroke-width="${major?1.6:.8}" stroke-linecap="round" opacity="${major?1:.7}"/>`;
    if (major) { const [tx,ty]=gaugePoint(c,77); s+=`<text class="g-lab" x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle" font-size="${c===0?11:10}" fill="var(--ink-2)">${c>0?'+'+c:c}</text>`; } }
  $('gTicks').innerHTML = s;
  const [ax,ay]=gaugePoint(-50,110), [bx,by]=gaugePoint(50,110); $('gArc').setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)} A110 110 0 1 1 ${bx.toFixed(1)} ${by.toFixed(1)}`);
  drawGaugeTol();
}
/* three steps: ±5c 정확(진한 초록) · 허용 범위 안 거의 맞음(연두) · 밖이면 높음 주황 / 낮음 파랑 */
const EXACT_C = 5;
const exactC = () => Math.min(EXACT_C, S.tolC);
function pitchKey(c){ const a = Math.abs(c); return a <= exactC() ? 'ok' : a <= S.tolC ? 'near' : c > 0 ? 'sharp' : 'flat'; }
const PITCH_COL = { ok:'var(--good)', near:'var(--near)', sharp:'var(--sharp)', flat:'var(--flat)' };
const pitchCol = (c) => PITCH_COL[pitchKey(c)];
function drawGaugeTol(){ document.documentElement.style.setProperty('--tol', (2*S.tolC) + '%'); document.documentElement.style.setProperty('--tol5', (2*exactC()) + '%'); { const g5 = $('gTol5'); if (g5) { const [a1,b1]=gaugePoint(-exactC(),97), [a2,b2]=gaugePoint(exactC(),97); g5.setAttribute('d', `M${a1} ${b1} A97 97 0 0 1 ${a2} ${b2}`); } } const [x1,y1]=gaugePoint(-S.tolC,97), [x2,y2]=gaugePoint(S.tolC,97); $('gTol').setAttribute('d', `M${x1} ${y1} A97 97 0 0 1 ${x2} ${y2}`); }
let needleC = 0, lastTunerVoice = 0;
// per-note record while the plain tuner is on (tuner screen); same counting as free practice
let tunerLog = null;
const newTunerLog = () => ({ liveSeg: { count:0, judged:0, inTol:0 }, a4: S.a4, free: true });
const TUNER_GATE = 0.0025;
// Input level a sound must pass. The plain tuner normally listens to quieter sound (phone mics read low),
// but follows the "low" sensitivity choice; "filter the room" raises it above the measured room level.
const ROOM_DEFAULT = 0.015, ROOM_MAX = 0.06;
function gateFor(practice){
  let g = (practice || S.gate >= 0.018) ? S.gate : Math.min(S.gate, TUNER_GATE);
  if (S.nearOnly) g = Math.max(g, S.roomGate || ROOM_DEFAULT);
  return g;
}
const TUNER_STATUS = { ok: '정확해요 ✓', near: '거의 맞아요 — 가운데로 조금만 더', sharp: '높아요 ▼ 조금 내리세요', flat: '낮아요 ▲ 조금 올리세요', wait: '소리를 기다리는 중…', quiet: '소리가 작아요 — 휴대폰을 악기 가까이 두거나 [설정] → 마이크 감도 "높음"', off: '[튜너 켜기]를 누르면 소리를 들어요', demo: '예시 음', '': '' };
function setTunerStatus(k){ const el = $('tStatus'); if (!el || el.dataset.k === k) return; el.dataset.k = k; el.textContent = TUNER_STATUS[k]; }
function updateTuner(fr, target){
  const now = performance.now();
  if (fr.f > 0) {
    const mf = 69 + 12*Math.log2(fr.f/S.a4);
    let ref = Math.round(mf);
    let cents = (mf - ref)*100;
    if (target != null) { // compare against score note (in sounding pitch)
      let d = mf - target; if (S.octFree) d -= 12*Math.round(d/12);
      if (Math.abs(d) < 0.6) { cents = d*100; ref = Math.round(mf - d); }
    }
    needleC = needleC*0.6 + cents*0.4; lastTunerVoice = now;
    const shown = ref - S.transpose; // show written name
    $('tNote').textContent = NAMES[((shown%12)+12)%12]; $('tOct').textContent = (Math.floor(shown/12)-1);
    $('tHz').textContent = fr.f.toFixed(1) + ' Hz';
    $('tCents').textContent = fmtSigned(Math.round(needleC)) + ' c';
    const pk = pitchKey(needleC), col = PITCH_COL[pk];
    $('gNeedle').setAttribute('stroke', col); $('tCents').style.color = col;
    setTunerStatus(pk); $('gauge').dataset.k = pk;
  } else if (now - lastTunerVoice > 400) {
    $('tNote').textContent = '–'; $('tOct').textContent=''; $('tHz').textContent='– Hz'; $('tCents').textContent='±0 c'; $('tCents').style.color=''; $('gNeedle').setAttribute('stroke','var(--ink-3)'); $('gauge').dataset.k = '';
    { const listening = tunerOnly || (session && !session.demo); const g = gateFor(!!(session && !session.demo)); setTunerStatus(!listening ? 'off' : (fr.r < g && fr.r > g/3) ? 'quiet' : 'wait'); } needleC *= 0.85;
  }
  { const mm = $('mmNeedle'); if (mm) { mm.style.left = (50 + clamp(needleC, -50, 50)) + '%'; mm.style.background = $('gNeedle').getAttribute('stroke'); } }
  const [x,y] = gaugePoint(needleC, 92); $('gNeedle').setAttribute('x2', x.toFixed(1)); $('gNeedle').setAttribute('y2', y.toFixed(1));
  const db = 20*Math.log10(Math.max(fr.r, 1e-5));
  $('tLevel').textContent = (fr.f > 0 || fr.r > gateFor(!!(session && !session.demo))) ? `입력 ${db.toFixed(0)} dB` : '입력 작음';
  if (target != null) { const w = target - S.transpose; $('tTarget').innerHTML = `악보 음: <b>${midiName(w)}</b> <span style="color:var(--ink-3)">(${SOLFA[((w%12)+12)%12]})</span>`; }
  else if (mode==='score') $('tTarget').innerHTML = '악보 음: <b>–</b>';
  updateMiniTuner(fr.f > 0 || now - lastTunerVoice <= 400, target);
}

/* ---------------- beat dots ---------------- */
function currentMeter(){
  if (mode === 'free') { const [n,d] = S.freeMeter.split('/').map(Number); return { tsN:n, tsD:d }; }
  if (score) { const m = score.measures[rangeIdx().a] || score.measures[0]; return { tsN:m.tsN, tsD:m.tsD }; }
  return { tsN:4, tsD:4 };
}
function buildBigBeats(n){ const big = $('bigBeats'); if (big) big.innerHTML = Array.from({length:Math.min(n,12)},(_, k)=>`<i>${k+1}</i>`).join(''); }
function buildBeatDots(n){ if (!n) { const cm = currentMeter(); n = (mode==='score' && score) ? beatsIn(cm) : cm.tsN; } $('beats').innerHTML = Array.from({length:Math.min(n,12)},()=>'<i></i>').join(''); buildBigBeats(n); }
function lightBeat(i, acc){ const big = $('bigBeats'); if (big) for (let k=0;k<big.children.length;k++){ big.children[k].classList.toggle('on', k===i); big.children[k].classList.toggle('acc', k===i && acc); }
  const dots = $('beats').children; for (let k=0;k<dots.length;k++){ dots[k].classList.toggle('on', k===i); dots[k].classList.toggle('acc', k===i && acc); } }

/* ---------------- practice session ---------------- */
let session = null, lastSession = null, schedTimer = null, tunerOnly = false;

function rangeIdx(){
  const ms = score.measures; const from = parseInt($('rangeFrom').value), to = parseInt($('rangeTo').value);
  let a = ms.findIndex(m => m.num >= (isFinite(from)?from:ms[0].num)); if (a<0) a=0;
  let b = isFinite(to) ? ms.length-1 - [...ms].reverse().findIndex(m => m.num <= to) : ms.length-1; if (b<a || b>=ms.length) b = ms.length-1;
  return { a, b };
}
/* compound meters (6/8, 9/8, 12/8) are felt and clicked in dotted quarters */
const isCompound = (m) => m.tsD === 8 && m.tsN % 3 === 0 && m.tsN > 3;
const beatOf = (m) => isCompound(m) ? 12/m.tsD : 4/m.tsD;          // quarter-note length of one felt beat
const beatsIn = (m) => isCompound(m) ? m.tsN/3 : m.tsN;
function buildClicks(sess){
  const clicks = [];
  const spq = 60/S.bpm;
  if (sess.mode === 'score') {
    const { a, b } = sess.range; const ms = score.measures;
    const first = ms[a]; const beatQ = beatOf(first), nB = beatsIn(first);
    const pickupOffset = (a===0 && first.lenQ < first.barQ - 1e-6) ? first.barQ - first.lenQ : 0;
    const ciStartQ = first.q - sess.countIn*first.barQ - pickupOffset;
    if (sess.countIn > 0) for (let q = ciStartQ; q < first.q - 1e-6; q += beatQ) {
      const k = Math.round(((q - ciStartQ) % first.barQ)/beatQ) % nB; clicks.push({ q, k, n:nB, kind: k===0 ? 'acc' : 'norm', ci:true });
    }
    for (let i=a; i<=b; i++){
      const m = ms[i]; const bq = beatOf(m), n = beatsIn(m); const off = (i===a ? pickupOffset : (i===0 && m.lenQ < m.barQ-1e-6 ? m.barQ-m.lenQ : 0));
      const startX = off > 0 ? (Math.ceil(off/bq - 1e-6)*bq - off) : 0;   // first felt beat inside a pickup bar
      for (let x=startX; x < m.lenQ - 1e-6; x += bq) { const k = Math.round((off + x)/bq) % n; clicks.push({ q: m.q + x, k, n, kind: k===0 ? 'acc' : 'norm' }); }
    }
    clicks.forEach(c => c.t = sess.t0 + (c.q - sess.startQ)*spq);
  }
  return clicks;
}
function addPracticeHotspots(){ addMeasureHotspots($('osmd'), demoFromMeasure, n => `세 번 누르면 ${n}마디부터 예시 듣기 · 재생 중 한 번 누르면 정지`, hotStop); }
function hotStop(){ if (session && session.demo) { stopAll(false); flash('예시를 멈췄어요.'); return true; } return false; }
async function demoFromMeasure(num){
  if (session && !session.demo) { flash('연습 중에는 마디를 눌러도 멈추지 않아요. 먼저 [정지]를 눌러 주세요.'); return; }
  $('rangeFrom').value = num;
  const to = parseInt($('rangeTo').value, 10); if (isFinite(to) && to < num) $('rangeTo').value = '';
  if (session && session.demo) stopAll(false);
  await startDemo({ noCountIn: true });
  flash(`${num}마디부터 예시를 들려줘요. 연습 구간도 ${num}마디부터로 바뀌었어요.`);
}

/* ---------------- tone synth (example playback / guide / note preview) ---------------- */
let toneNodes = [];
function synthTone(t, dur, midi, vol){
  if (vol <= 0) return;
  const f = S.a4*Math.pow(2, (midi-69)/12);
  const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f*2;
  const g2 = ctx.createGain(); g2.gain.value = 0.18;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f*7); lp.Q.value = 0.5;
  const g = ctx.createGain(); const peak = 0.55*vol, t0 = Math.max(t, ctx.currentTime), rel = Math.min(0.08, dur*0.3);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.018);
  g.gain.exponentialRampToValueAtTime(peak*0.62, t0 + Math.min(0.25, dur*0.6));
  g.gain.setValueAtTime(peak*0.62, t0 + Math.max(0.02, dur - rel));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.02);
  o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(master);
  o1.start(t0); o2.start(t0); o1.stop(t0 + dur + 0.05); o2.stop(t0 + dur + 0.05);
  toneNodes.push(o1, o2); o1.onended = () => { toneNodes = toneNodes.filter(n => n !== o1 && n !== o2); };
}
function silenceTones(){ for (const n of toneNodes) { try { n.stop(); } catch(e){} } toneNodes = []; }
async function previewNote(written, dur){ await ensureAudio(); startLoop(); await loadInstrument(S.toneInst); playTone(ctx.currentTime + 0.03, dur || 0.9, written + S.transpose, Math.max(0.25, S.toneVol)); }

/* ---------------- sampled instruments ---------------- */
let INST_DATA = null; const instCache = {}; const instLoading = {};
function instData(){ if (!INST_DATA) { try { INST_DATA = JSON.parse($('instData').textContent); } catch(e) { INST_DATA = {}; } } return INST_DATA; }
function b64ToBuf(b64){ const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) u[i] = bin.charCodeAt(i); return u.buffer; }
async function loadInstrument(key){
  if (key === 'synth' || instCache[key]) return instCache[key] || null;
  const def = instData()[key]; if (!def) return null;
  if (!instLoading[key]) instLoading[key] = (async () => {
    await ensureAudio();
    const list = [];
    for (const [m, b64] of Object.entries(def.samples)) {
      try {
        const buf = await ctx.decodeAudioData(b64ToBuf(b64));
        // skip any decoder padding so the attack lands on the beat
        const d = buf.getChannelData(0); let peak = 0; for (let i=0;i<d.length;i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
        let i0 = 0; while (i0 < d.length && Math.abs(d[i0]) < peak*0.03) i0++;
        const off0 = Math.max(0, i0/buf.sampleRate - 0.003); const lp = def.sustain ? makeLoop(buf, off0) : null;
        list.push({ m: +m, buf: lp ? lp.buf : buf, off: off0, loop: lp, tune: (def.tune && def.tune[m]) || 0 });
      } catch(e) { console.warn('sample decode failed', key, m, e); }
    }
    list.sort((a,b)=>a.m-b.m);
    instCache[key] = { sustain: def.sustain, list };
    return instCache[key];
  })();
  return instLoading[key];
}
// seamless loop for long notes: flatten the sample's swell inside the loop region and crossfade the seam once, offline
function makeLoop(buf, off){
  try {
    const sr0 = buf.sampleRate, n = buf.length, dur = n/sr0, nc = buf.numberOfChannels;
    const ls = Math.max(off + 0.4, dur*0.36), le = dur - 0.36;
    if (le - ls < 0.6) return null;
    const s0 = Math.round(ls*sr0), e0 = Math.round(le*sr0), xn = Math.round(Math.min(0.3, (le-ls)*0.35)*sr0);
    const win = Math.round(0.08*sr0), hop = Math.round(0.01*sr0);
    const mix = new Float32Array(n); for (let c=0;c<nc;c++){ const d = buf.getChannelData(c); for (let i=0;i<n;i++) mix[i] += d[i]/nc; }
    const nh = Math.ceil(n/hop), env = new Float32Array(nh);
    for (let h=0;h<nh;h++){ const a = Math.max(0, h*hop - win), b = Math.min(n, h*hop + win); let s=0; for (let i=a;i<b;i++) s += mix[i]*mix[i]; env[h] = Math.sqrt(s/Math.max(1,b-a)) + 1e-6; }
    let tgt = 0, cnt = 0; for (let h=Math.floor((s0-xn)/hop); h<Math.floor(e0/hop); h++){ tgt += env[h]; cnt++; } tgt /= Math.max(1,cnt);
    const fadeIn = Math.round(0.15*sr0), fz = s0 - xn - fadeIn;
    const gainAt = (i) => { const h = Math.min(nh-1, Math.max(0, i/hop)); const h0 = Math.floor(h), f = h - h0; const e = env[h0]*(1-f) + env[Math.min(nh-1,h0+1)]*f;
      const g = Math.min(2.5, Math.max(0.4, tgt/e)); const w = i < fz ? 0 : i < fz + fadeIn ? (i - fz)/fadeIn : 1; return 1 + (g-1)*w; };
    const pad = Math.round(0.05*sr0), out = ctx.createBuffer(nc, e0 + pad, sr0);
    for (let c=0;c<nc;c++){
      const d = buf.getChannelData(c), o = out.getChannelData(c);
      const flat = (i) => d[i]*gainAt(i);
      for (let i=0;i<e0-xn;i++) o[i] = i < fz ? d[i] : flat(i);
      for (let k=0;k<xn;k++){ const a = k/xn; o[e0-xn+k] = flat(e0-xn+k)*Math.cos(a*Math.PI/2) + flat(s0-xn+k)*Math.sin(a*Math.PI/2); }
      for (let k=0;k<pad;k++) o[e0+k] = flat(s0+k);
    }
    return { buf: out, ls: s0/sr0, le: e0/sr0 };
  } catch(e) { console.warn('loop prep failed', e); return null; }
}
function playTone(t, dur, midi, vol){
  const I = instCache[S.toneInst];
  if (S.toneInst === 'synth' || !I || !I.list.length) { if (S.toneInst !== 'synth') loadInstrument(S.toneInst); return synthTone(t, dur, midi, vol); }
  let best = I.list[0]; for (const x of I.list) if (Math.abs(x.m - midi) < Math.abs(best.m - midi)) best = x;
  const rate = Math.pow(2, (midi - best.m - best.tune/100)/12) * (S.a4/440);   // tune = measured offset of the recording
  const XF = 0.18, REL = I.sustain ? 0.09 : 0.18, LOOP_OFF = 0.45;
  const peak = 0.9*vol;
  const bufOut = (best.buf.duration - best.off)/rate;               // playable output seconds of one pass
  let endT = t + dur; if (!I.sustain) endT = Math.min(endT, t + bufOut);
  if (I.sustain && best.loop) {   // one looping voice per note: no stacked segments, no level bumps
    const t0 = Math.max(t, ctx.currentTime), stopAt = Math.max(t0 + 0.01, endT);
    const src = ctx.createBufferSource(); src.buffer = best.buf; src.playbackRate.value = rate;
    src.loop = true; src.loopStart = best.loop.ls; src.loopEnd = best.loop.le;
    const g = ctx.createGain(); src.connect(g).connect(master);
    g.gain.setValueAtTime(peak, t0); g.gain.setValueAtTime(peak, stopAt); g.gain.exponentialRampToValueAtTime(0.0001, stopAt + REL);
    src.start(t0, best.off); src.stop(stopAt + REL + 0.03);
    toneNodes.push(src); src.onended = () => { toneNodes = toneNodes.filter(n => n !== src); };
    return;
  }
  let segStart = Math.max(t, ctx.currentTime), offset = best.off, first = true, guard = 0;
  while (guard++ < 40) {
    const avail = (best.buf.duration - offset)/rate - 0.32;           // leave room for the sample's own tail fade
    const segEnd = segStart + avail;
    const last = !I.sustain || segEnd >= endT;
    const src = ctx.createBufferSource(); src.buffer = best.buf; src.playbackRate.value = rate;
    const g = ctx.createGain(); src.connect(g).connect(master);
    if (first) g.gain.setValueAtTime(peak, segStart);
    else { g.gain.setValueAtTime(0.0001, segStart); g.gain.linearRampToValueAtTime(peak, segStart + XF); }
    src.start(segStart, offset);
    toneNodes.push(src); src.onended = () => { toneNodes = toneNodes.filter(n => n !== src); };
    if (last) {
      const stopAt = Math.max(segStart + (first ? 0.01 : XF), Math.min(endT, I.sustain ? segEnd : endT));
      g.gain.setValueAtTime(peak, stopAt); g.gain.exponentialRampToValueAtTime(0.0001, stopAt + REL);
      src.stop(stopAt + REL + 0.03);
      break;
    }
    g.gain.setValueAtTime(peak, segEnd - XF); g.gain.linearRampToValueAtTime(0.0001, segEnd);
    src.stop(segEnd + 0.02);
    segStart = segEnd - XF; offset = best.off + LOOP_OFF; first = false;
  }
}
const INST_KEYWORDS = [
  ['viola',/viola|비올라|vla\b/i], ['violin',/violin|바이올린|vln/i], ['cello',/cello|violoncell|첼로|vc\b/i], ['contrabass',/contrabass|double bass|kontrabass|콘트라베이스|더블베이스/i],
  ['flute',/flute|piccolo|플루트|플룻|피콜로/i], ['clarinet',/clarinet|클라리넷/i], ['saxophone',/sax|색소폰/i], ['trumpet',/trumpet|cornet|flugel|트럼펫|코넷/i],
  ['french-horn',/horn|호른/i], ['trombone',/trombone|euphonium|트롬본|유포니움/i], ['tuba',/tuba|튜바/i], ['bassoon',/bassoon|fagott|바순/i],
  ['guitar-nylon',/guitar|기타/i], ['xylophone',/xylophone|marimba|glock|vibraphone|실로폰|마림바|글로켄/i], ['piano',/piano|피아노|keyboard/i]
];
function guessInstrument(){
  try { const ins = osmd.Sheet.Instruments[partIdx] || osmd.Sheet.Instruments[0]; const name = [ins.Name, ins.PartAbbreviation, ins.NameLabel && ins.NameLabel.text].filter(Boolean).join(' ');
    for (const [k, re] of INST_KEYWORDS) if (re.test(name)) return k; } catch(e) {}
  return null;
}
function setInstrument(key, preview){
  S.toneInst = key; $('toneInst').value = key; saveSettings(); updateStringBadge();
  loadInstrument(key).then(() => { if (preview) previewNote(69 - S.transpose + (key==='tuba'||key==='contrabass'||key==='bassoon'||key==='trombone'||key==='cello'? -24 : key==='french-horn'||key==='viola'?-12 : key==='xylophone'||key==='flute'? 12 : 0), 0.9); });
}
function startLoop(){ if (!loopOn) { loopOn = true; requestAnimationFrame(loop); } }

/* ---------------- session (practice or example playback) ---------------- */
async function startPractice(){ return startSession(false); }
async function startDemo(opts){ return startSession(true, opts); }
async function startSession(demo, opts){
  if (mode === 'score' && metro.on) await toggleMetro(false);   // the score session plays its own clicks
  opts = opts || {};
  if (session) { const wasDemo = session.demo, wasFollow = session.follow; stopAll(!wasDemo); if (wasDemo === demo || wasFollow) return; }
  if (demo) { if (mode !== 'score' || !score) return; await ensureAudio(); startLoop(); }
  else if (!(await ensureMic())) {
    // no microphone (phone browser, claude.ai page, or permission refused): follow the score with metronome only
    if (mode === 'free') { flash(window.claude ? 'Claude 앱 안에서는 마이크를 쓸 수 없어서 연습을 들을 수 없어요. 메트로놈은 [메트로놈 켜기], 음은 튜너 아래 음 버튼으로 맞춰 보세요. 튜너로 소리를 들으려면 설치한 파인튠 앱이나 웹 주소에서 여세요.' : '마이크를 쓸 수 없어서 연습을 들을 수 없어요. 마이크 사용을 허용했는지 확인해 주세요. 메트로놈은 [메트로놈 켜기]로 따로 켤 수 있어요.'); return; }
    if (mode === 'score' && !score) return;
    await ensureAudio(); startLoop(); demo = true; opts.follow = true;
  }
  if ((demo && !opts.follow) || S.guide) { flash('악기 소리를 준비하고 있어요…'); await loadInstrument(S.toneInst); }
  if (!demo) setTuner(mode === 'free');   // practice turns the tuner on; score practice shows it in the analysis view
  if (!demo) { $('report').hidden = true; clearNoteColors(); }
  const spq = 60/S.bpm; const lead = 0.25;
  const sess = { mode, demo, follow: !!opts.follow, metro: !!opts.metro, bpm:S.bpm, a4:S.a4, transpose:S.transpose, latency:S.latency/1000, gate:gateFor(true), clickFilter:S.clickFilter,
    frames:[], onsets:[], title: scoreTitle, startedAt: Date.now(), running:true, clicks:[], tones:[] };
  if (mode === 'score') {
    if (!score) return;
    sess.range = rangeIdx();
    const first = score.measures[sess.range.a], last = score.measures[sess.range.b];
    sess.startQ = first.q; sess.endQ = last.q + last.lenQ;
    const pickupOffset = (sess.range.a===0 && first.lenQ < first.barQ-1e-6) ? first.barQ-first.lenQ : 0;
    // example playback has its own count-in setting (default: none); practice keeps the metronome setting
    sess.countIn = opts.noCountIn ? 0 : (demo && !opts.follow) ? (+S.demoCountIn || 0) : S.countIn;
    sess.t0 = ctx.currentTime + lead + (sess.countIn ? sess.countIn*first.barQ + pickupOffset : 0)*spq;
    sess.tEnd = sess.t0 + (sess.endQ - sess.startQ)*spq;
    sess.notes = score.notes.filter(n => n.m >= sess.range.a && n.m <= sess.range.b);
    sess.measures = score.measures.slice(sess.range.a, sess.range.b+1);
    sess.clicks = buildClicks(sess);
    if ((demo && !sess.follow) || S.guide) sess.tones = sess.notes.filter(n => !n.rest).map(n => ({ t: sess.t0 + (n.q - sess.startQ)*spq, dur: Math.max(0.06, n.durQ*spq*0.94 - 0.01), midi: n.written + sess.transpose }));
    buildBeatDots(beatsIn(first));
    osmd.cursor.show(); osmd.cursor.reset(); cursorIdx = 0; cursorTo(sess.startQ);
  } else if (!demo) {
    // personal / PDF practice: count pitch from the first note; rhythm is measured only while the metronome is on
    sess.t0 = ctx.currentTime; sess.metroSegs = metro.on && metro.cur ? [metro.cur] : []; sess.free = true;
  } else {
    const [n,d] = S.freeMeter.split('/').map(Number);
    sess.meter = { n, d }; sess.beatSec = spq*4/d; sess.grid = S.freeGrid;
    sess.countIn = noScore ? 0 : S.countIn;            // metronome only: start on the first beat
    sess.t0 = ctx.currentTime + (noScore ? 0.08 : lead) + sess.countIn*n*sess.beatSec;
    sess.clickStart = noScore ? sess.t0 : ctx.currentTime + lead; sess.nextClick = 0;
    buildBeatDots(n);
  }
  session = sess; liveProc = makeProcessor();
  if (!demo && curSongId && songStore) { const r = songs.find(x => x.id === curSongId); if (r) { r.count = (r.count || 0) + 1; songStore.update(r.id, { count: r.count, lastAt: nowIso() }).catch(() => {}); } rememberSongSoon(); }
  if (noScore && clockStart == null) clockStart = performance.now();
  // scheduler
  let ci = 0, ti = 0;
  const toneVol = demo ? S.toneVol : S.toneVol*0.6;
  schedTimer = setInterval(() => {
    const horizon = ctx.currentTime + 0.15;
    if (sess.mode === 'score') {
      while (ci < sess.clicks.length && sess.clicks[ci].t < horizon) { playClick(sess.clicks[ci].t, sess.clicks[ci].kind); ci++; }
      while (ti < sess.tones.length && sess.tones[ti].t < horizon) { const x = sess.tones[ti]; playTone(x.t, x.dur, x.midi, toneVol); ti++; }
    } else if (sess.demo) {
      while (true) {
        const k = sess.nextClick, t = sess.clickStart + k*sess.beatSec; if (t >= horizon) break;
        const b = k % sess.meter.n; const kind = b===0 ? 'acc' : (sess.meter.d===8 && b%3===0 ? 'mid':'norm');
        playClick(t, kind); sess.clicks.push({ t, k:b, n:sess.meter.n, kind, ci: t < sess.t0 - 1e-6 }); sess.nextClick++;
        for (const f of rhythmOffsets()) playClick(t + f*sess.beatSec, 'sub');
      }
    }
  }, 25);
  if (sess.free) { $('playBtn').textContent = '연습 끝 · 결과 보기'; $('playBtn').classList.add('stop'); $('demoBtn').disabled = true; if ($('nsPractice')) { $('nsPractice').textContent = '■ 연습 끝 · 결과 보기'; $('nsPractice').classList.add('on'); }
    flash(metro.on ? '연습을 기록하고 있어요. 음정과 박자를 함께 세요.' : '연습을 기록하고 있어요. 지금은 음정만 세고, [메트로놈]을 켜면 박자도 함께 세요.'); }
  else if (sess.metro) { $('playBtn').textContent = '메트로놈 정지'; $('playBtn').classList.add('stop'); $('demoBtn').disabled = true; flash(tunerOnly ? '메트로놈과 튜너를 함께 쓰고 있어요.' : '메트로놈이 켜졌어요. 튜너도 같이 쓰려면 [튜너]를 누르세요.'); }
  else if (sess.follow) { $('playBtn').textContent = '정지'; $('playBtn').classList.add('stop'); $('demoBtn').disabled = true; flash(noScore ? '메트로놈이 돌아가요. 이 화면에서는 마이크를 쓸 수 없어서 튜너·분석 없이 진행해요. 음은 [기준음]으로 맞춰 보세요.' : '마이크를 쓸 수 없어서 메트로놈과 커서만 따라가요. 튜너와 음정·박자 분석은 PC의 크롬·엣지에서 파인튠 파일을 열면 쓸 수 있어요.'); }
  else if (demo) { $('demoBtn').textContent = '■ 예시 정지'; $('demoBtn').classList.add('active'); $('playBtn').disabled = true; flash('예시 연주 중이에요. 커서와 튜너 창의 음 이름을 함께 보며 들어 보세요.'); }
  else { $('playBtn').textContent = '정지'; $('playBtn').classList.add('stop'); $('demoBtn').disabled = true;
    if (S.guide) flash('가이드 음이 함께 나와요. 스피커로 들으면 가이드 음까지 분석되니 이어폰을 쓰세요.'); }
  $('liveNotes').textContent = '0'; $('liveIn').textContent = '–'; if ($('liveRh')) $('liveRh').textContent = '–'; setLiveNs('0', '–', '–');
  sess.liveSeg = { cur:null, count:0, inTol:0, judged:0, rJudged:0, rIn:0, pend:[], seen:0, byNote:new Map() };
  renderLiveNotes(null);
}
function stopAll(analyze){
  if (schedTimer) { clearInterval(schedTimer); schedTimer = null; }
  silenceTones();
  $('countdown').hidden = true;
  $('playBtn').textContent = '연습 시작'; $('playBtn').classList.remove('stop'); $('playBtn').disabled = false;
  if ($('nsPractice')) { $('nsPractice').textContent = '● 연습 시작'; $('nsPractice').classList.remove('on'); }
  updateMetroUI();
  $('demoBtn').textContent = '▶ 예시 듣기'; $('demoBtn').classList.remove('active'); $('demoBtn').disabled = mode !== 'score';
  lightBeat(-1);
  if (clockStart && !metro.on) { addTodaySec((performance.now() - clockStart)/1000); clockStart = null; updatePracticeClock(); }
  if (session && session.free && ctx) session.metroSegs.forEach(g => { if (g.end === Infinity) g.endAtStop = ctx.currentTime; });
  if (session) {
    const s = session; session = null; s.running = false; s.stoppedAt = ctx ? ctx.currentTime : 0;
    $('posText').textContent = '대기 중';
    if (s.demo) { resetDemoTuner(); if (s.follow) { if (s.finished) flash('끝까지 따라왔어요. 템포를 바꿔 다시 해 보세요.'); return; } if (s.finished) flash('예시를 다 들었어요. 이제 [연습 시작]을 눌러 같은 템포로 따라 해 보세요. 어려우면 템포를 낮춰 다시 들어도 좋아요.'); return; }
    if (analyze) {
      const voicedFrames = s.frames.filter(f=>f.f>0).length;
      if (voicedFrames < 8) { flash('연주 소리가 거의 감지되지 않았어요. 마이크 감도를 높이거나 악기를 마이크 가까이에서 연주해 보세요.', true); return; }
      lastSession = s; analyzeAndReport(s, true);
    }
  }
}
$('playBtn').onclick = startPractice;
$('demoBtn').onclick = startDemo;
$('againBtn').onclick = () => { $('scoreScroll').scrollIntoView({behavior:'smooth', block:'start'}); startPractice(); };
function setTuner(on){
  tunerOnly = on;
  $('tunerBtn').textContent = on ? '튜너 끄기' : '튜너 켜기'; $('tunerBtn').classList.toggle('on', on);
  if ($('nsTuner')) { $('nsTuner').textContent = on ? '■ 튜너 끄기' : '♪ 튜너 켜기'; $('nsTuner').classList.toggle('on', on); }
  if (!on && !(session && !session.demo)) { needleC = 0; updateTuner({ f: 0, r: 0 }, null); }
}
async function toggleTuner(){
  if (session && !session.demo) { flash('연습 분석 중에는 튜너가 이미 켜져 있어요.'); return; }
  if (tunerOnly) { setTuner(false); showTunerResult(); return; }
  if (await ensureMic()) { setTuner(true); tunerSess = tunerSnap(); flash(session && session.metro ? '메트로놈과 튜너를 함께 쓰고 있어요.' : '튜너가 켜졌어요. 메트로놈도 같이 쓰려면 [메트로놈]을 누르세요.'); }
}
$('tunerBtn').onclick = toggleTuner;
/* tuner-only result: when the plain tuner is turned off, sum up what was played while it was on */
let tunerSess = null, trPushed = false, trIgnore = false;
function tunerSnap(){
  const L = tunerLog && tunerLog.liveSeg;
  return { t0: performance.now(), judged: L ? L.judged : 0, inTol: L ? L.inTol : 0, by: new Map(L && L.byNote ? [...L.byNote].map(([k, v]) => [k, { ...v }]) : []) };
}
function fmtDur(sec){ sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), r = sec % 60; return m ? `${m}분${r ? ' ' + r + '초' : ''}` : `${r}초`; }
function showTunerResult(){
  const snap = tunerSess; tunerSess = null; if (!snap) return;
  const L = tunerLog && tunerLog.liveSeg, secs = (performance.now() - snap.t0) / 1000;
  const judged = L ? L.judged - snap.judged : 0, inTol = L ? L.inTol - snap.inTol : 0;
  if (judged < 3) { if (secs > 5) flash('튜너 결과는 음이 3개 이상 감지되면 보여 줘요. 악기를 휴대폰 가까이에서 길게 불어 보세요.'); return; }
  const rows = [];
  for (const [k, v] of (L.byNote || new Map())) {
    const p = snap.by.get(k) || { n: 0, sum: 0, ok: 0 };
    const n = v.n - p.n; if (n > 0) rows.push({ k, n, avg: (v.sum - p.sum) / n, pct: Math.round(100 * (v.ok - p.ok) / n) });
  }
  const acc = Math.round(100 * inTol / judged);
  saveHistory({ at: Date.now(), title: '튜너 연습', mode: 'tuner', bpm: null, pitch: acc, rhythm: null, n: judged, range: '', sec: Math.round(secs) });
  const tot = rows.reduce((a, r) => a + r.n, 0), avg = tot ? rows.reduce((a, r) => a + r.avg * r.n, 0) / tot : 0;
  const col = acc >= 85 ? 'var(--good)' : acc >= 65 ? 'var(--warn)' : 'var(--bad)';
  const word = acc >= 90 ? '아주 좋아요' : acc >= 75 ? '좋아요' : acc >= 55 ? '조금 더 연습해요' : '천천히 다시 해 봐요';
  const trend = Math.abs(avg) <= exactC() ? '대체로 가운데에 잘 맞아요' : avg > 0 ? `전체적으로 조금 높아요 (평균 ${fmtSigned(Math.round(avg))}c)` : `전체적으로 조금 낮아요 (평균 ${fmtSigned(Math.round(avg))}c)`;
  const nm = (r) => { const w = r.k - S.transpose; return `${midiName(w)} <small>${SOLFA[((w%12)+12)%12]}</small>`; };
  const weak = rows.filter(r => r.n >= 2 && (r.pct < 80 || Math.abs(r.avg) > S.tolC / 2)).sort((a, b) => a.pct - b.pct || Math.abs(b.avg) - Math.abs(a.avg)).slice(0, 3);
  const good = rows.filter(r => r.n >= 2 && r.pct >= 90 && !weak.includes(r)).sort((a, b) => b.n - a.n).slice(0, 4);
  const C = 2 * Math.PI * 52;
  let ov = $('tunerResult');
  if (!ov) { ov = document.createElement('div'); ov.id = 'tunerResult'; ov.className = 'tr-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '튜너 연습 결과'); document.body.appendChild(ov);
    ov.addEventListener('click', (ev) => { if (ev.target === ov || ev.target.closest('[data-tr-close]')) closeTunerResult(); else if (ev.target.closest('[data-tr-clear]')) { $('ncReset').click(); closeTunerResult(); } }); }
  ov.innerHTML = `<div class="tr-card">
    <div class="tr-top"><b>튜너 연습 결과</b><small>연습 시간 ${fmtDur(secs)} · 감지한 음 ${judged}개</small></div>
    <div class="tr-hero"><div class="rh-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rh-bg"/><circle cx="60" cy="60" r="52" class="rh-fg" style="stroke:${col};stroke-dasharray:${(C * acc / 100).toFixed(1)} ${C.toFixed(1)}"/></svg>
      <div class="rh-num"><b class="num">${acc}<small>%</small></b><span>음정 정확도</span></div></div>
      <div><div class="rh-word">${word}</div><div class="tr-line">±${S.tolC}c 안에 든 음 <b>${inTol}/${judged}</b></div><div class="tr-line" style="color:${pitchCol(avg)}">${trend}</div></div></div>
    ${weak.length ? `<div class="tr-sec"><b>더 연습할 음</b>${weak.map(r => `<span class="tr-chip" style="--c:${pitchCol(r.avg)}">${nm(r)} ${fmtSigned(Math.round(r.avg))}c · ${r.pct}%${Math.abs(r.avg) > S.tolC ? (r.avg > 0 ? ' 높음' : ' 낮음') : Math.abs(r.avg) > exactC() ? (r.avg > 0 ? ' 조금 높음' : ' 조금 낮음') : ''}</span>`).join('')}</div>` : ''}
    ${good.length ? `<div class="tr-sec"><b>잘 맞은 음</b>${good.map(r => `<span class="tr-chip" style="--c:var(--good)">${nm(r)} ${r.pct}%</span>`).join('')}</div>` : ''}
    <p class="tr-note">음마다 자세한 결과는 튜너 화면 아래 <b>음별 정확도</b>에 계속 쌓여 있어요.</p>
    <div class="tr-btns"><button type="button" class="btn ghost" data-tr-clear>기록 지우기</button><button type="button" class="btn primary" data-tr-close>닫기</button></div></div>`;
  ov.hidden = false;
  try { history.pushState({ ft: 'tr' }, ''); trPushed = true; } catch(e) {}
  const b = ov.querySelector('[data-tr-close]'); if (b) b.focus();
}
function closeTunerResult(fromBack){
  const ov = $('tunerResult'); if (!ov || ov.hidden) return; ov.hidden = true;
  if (trPushed && !fromBack) { trPushed = false; trIgnore = true; try { history.back(); } catch(e) { trIgnore = false; } }
  trPushed = false;
}
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeTunerResult(); });
$('metroBtn').onclick = () => toggleMetro();

/* during example playback the tuner card shows the note being played */
let demoShown = null;
function showDemoNote(n){
  if (n === demoShown) return; demoShown = n;
  if (!n) { $('tNote').textContent = '–'; $('tOct').textContent = ''; $('tHz').textContent = '– Hz'; return; }
  const w = n.written, snd = w + session.transpose;
  $('tNote').textContent = NAMES[((w%12)+12)%12]; $('tOct').textContent = Math.floor(w/12)-1;
  $('tTarget').innerHTML = `예시 음: <b>${midiName(w)}</b> <span style="color:var(--ink-3)">(${SOLFA[((w%12)+12)%12]}) · ${DUR_LABEL(n.baseDur || n.durQ)}</span>`;
  $('tHz').textContent = (S.a4*Math.pow(2,(snd-69)/12)).toFixed(1) + ' Hz';
  $('tCents').textContent = '예시'; $('tCents').style.color = 'var(--accent)'; setTunerStatus('demo');
  $('gNeedle').setAttribute('stroke','var(--accent)'); const [x,y] = gaugePoint(0, 92); $('gNeedle').setAttribute('x2', x); $('gNeedle').setAttribute('y2', y);
}
function resetDemoTuner(){ const mm = $('mmNeedle'); if (mm) { mm.style.left = '50%'; mm.style.background = ''; } demoShown = undefined; showDemoNote(null); $('tCents').textContent = '±0 c'; $('tCents').style.color = ''; $('gNeedle').setAttribute('stroke','var(--ink-3)'); $('tTarget').innerHTML = '악보 음: <b>–</b>'; setTunerStatus(''); }

/* ---------------- independent metronome (free / personal practice) ---------------- */
const metro = { on:false, timer:null, cur:null, clicks:[], k:0 };
function metroStart(){
  let [n, d] = S.freeMeter.split('/').map(Number);
  let beatSec = 60/S.bpm*4/d;
  // on the score screen the metronome follows the score's own meter (first bar)
  if (!noScore && mode === 'score' && score && score.measures && score.measures.length) { const m = score.measures[0]; n = beatsIn(m); beatSec = 60/S.bpm*beatOf(m); d = 4; }
  const seg = { t0: ctx.currentTime + 0.06, beatSec, n, d, grid: S.freeGrid, end: Infinity };
  metro.cur = seg; metro.k = 0; metro.clicks = []; metro.on = true;
  if (session && !session.demo && session.mode === 'free') session.metroSegs.push(seg);
  buildBeatDots(n);
  metro.timer = setInterval(() => {
    const horizon = ctx.currentTime + 0.15;
    while (true) {
      const t = seg.t0 + metro.k*beatSec; if (t >= horizon) break;
      const b = metro.k % n; const kind = b===0 ? 'acc' : (d===8 && b%3===0 ? 'mid' : 'norm');
      playClick(t, kind); const c = { t, k:b, n, kind }; metro.clicks.push(c); if (metro.clicks.length > 64) metro.clicks.shift();
      if (session && !session.demo && session.mode === 'free') session.clicks.push(c);
      for (const f of rhythmOffsets()) playClick(t + f*beatSec, 'sub');
      metro.k++;
    }
  }, 25);
}
function metroStop(){
  if (!metro.on) return;
  clearInterval(metro.timer); metro.timer = null; metro.on = false;
  if (metro.cur) metro.cur.end = ctx.currentTime;
  metro.clicks = []; lightBeat(-1);
}
async function toggleMetro(force){
  const want = typeof force === 'boolean' ? force : !metro.on;
  if (want === metro.on) return;
  if (want) { await ensureAudio(); startLoop(); metroStart(); } else metroStop();
  if (noScore && clockStart == null && metro.on) clockStart = performance.now();
  if (noScore && !metro.on && !(session && !session.demo) && clockStart) { addTodaySec((performance.now() - clockStart)/1000); clockStart = null; }
  updateMetroUI();
}
function metroRestartIfOn(){ if (metro.on) { metroStop(); metroStart(); } }   // tempo or meter changed while running
function updateMetroUI(){
  if ($('nsStart')) { $('nsStart').textContent = metro.on ? '■ 메트로놈 끄기' : '▶ 메트로놈 켜기'; $('nsStart').classList.toggle('on', metro.on); }
  if ($('metroBtn')) { $('metroBtn').textContent = metro.on ? '메트로놈 끄기' : '메트로놈 켜기'; $('metroBtn').classList.toggle('on', metro.on); }
  if (!metro.on && $('nsBar') && !(session && !session.demo)) $('nsBar').textContent = '메트로놈 꺼짐';
}

/* ---------------- main loop ---------------- */
function loop(){
  requestAnimationFrame(loop);
  if (!ctx) return;
  const tEnd = ctx.currentTime;
  const outLat = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  const s = session;
  let fr = null;
  // the plain tuner listens to quieter sound (phone mics read low); practice analysis keeps the sensitivity setting for note counting
  const gateNow = gateFor(!!(s && !s.demo));
  if (analyser) { analyser.getFloatTimeDomainData(buf); fr = liveProc(buf, tEnd, sr, gateNow, (s && !s.demo) ? s : null); }
  let target = null;
  const tA = tEnd - outLat;
  if (metro.on && !(s && (s.mode === 'score' || s.demo))) {
    let lc = null; for (let i = metro.clicks.length-1; i >= 0; i--) { if (metro.clicks[i].t <= tA) { lc = metro.clicks[i]; break; } }
    if (lc && tA - lc.t < 0.16) lightBeat(lc.k, lc.kind === 'acc'); else lightBeat(-1);
    const g = metro.cur; if (g && tA >= g.t0) { const bars = Math.floor((tA - g.t0)/(g.beatSec*g.n)) + 1; $('posText').textContent = `${bars}마디째`; if ($('nsBar')) $('nsBar').textContent = `메트로놈 ${bars}마디째`; }
  }
  if (s && s.free) {
    const sec = Math.floor(tA - s.t0); if (!metro.on) $('posText').textContent = `연습 중 ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
    if (fr) liveStats(s, fr, null);
    liveRhythm(s, tEnd);
  }
  if (s && !s.free) {
    const tAud = tEnd - outLat; // what the player hears now
    // beat lights
    let lastClick = null; for (let i=s.clicks.length-1;i>=0;i--){ if (s.clicks[i].t <= tAud){ lastClick=s.clicks[i]; break; } }
    if (lastClick && tAud - lastClick.t < 0.16) lightBeat(lastClick.k, lastClick.kind==='acc'); else lightBeat(-1);
    // countdown
    if (tAud < s.t0) {
      const beatsLeft = s.clicks.filter(c => c.t > tAud && c.t < s.t0 - 1e-6).length + 1;
      $('countdown').hidden = false; $('countdown').textContent = beatsLeft; $('posText').textContent = '예비박';
    } else $('countdown').hidden = true;
    if (s.mode === 'score') {
      const q = s.startQ + (tAud - s.t0)*S.bpm/60;
      if (tAud >= s.t0) cursorTo(q);
      const cur = s.notes.find(n => !n.rest && q >= n.q - 0.05 && q < n.q + n.durQ);
      if (cur) target = cur.written + s.transpose;
      const m = s.measures.find(m => q >= m.q && q < m.q + m.lenQ);
      if (m && tAud >= s.t0) $('posText').textContent = (s.demo ? '예시 · ' : '') + `${m.num}마디`;
      if (s.demo && !tunerOnly) showDemoNote(tAud >= s.t0 ? cur : null);
      if (tAud > s.tEnd + 0.5) { s.finished = true; stopAll(!s.demo); return; }
    } else if (tAud >= s.t0) {
      const bars = Math.floor((tAud - s.t0)/(s.beatSec*s.meter.n)) + 1; $('posText').textContent = `${bars}마디째`; if ($('nsBar')) $('nsBar').textContent = `${bars}마디째`;
    }
    if (fr && !s.demo) liveStats(s, fr, target);
  }
  if (fr && tunerOnly && noScore && !(s && !s.demo)) { if (!tunerLog) tunerLog = newTunerLog(); tunerLog.a4 = S.a4; liveStats(tunerLog, fr, null); }
  if (fr && ((s && !s.demo) || tunerOnly)) updateTuner(fr, (s && !s.demo) ? target : null);
}
/* Only a held, steady pitch counts as a note. Slides (trombone slide, glissando, scoops) move through
   many in-between pitches; they never stay inside a narrow band long enough, so they are skipped. */
const STEADY_RANGE = 0.45;          // semitones a held note may wander (vibrato included)
const STRING_INSTS = ['violin','viola','cello','contrabass'];
const isStringMode = () => S.stringMode === 'on' || (S.stringMode !== 'off' && STRING_INSTS.includes(S.toneInst));
const steadyMin = () => S.glideFilter || isStringMode() ? 0.18 : 0.07;   // seconds a pitch must hold before it is judged
/* string mode: vibrato swings the pitch up and down 5–7 times a second. A box average over ~0.2 s
   (about one vibrato cycle) cancels the swing and leaves the centre, while a slide keeps moving the average. */
function smoothPitch(vf, half){
  const out = new Array(vf.length); let a = 0, b = -1, sum = 0;
  for (let i = 0; i < vf.length; i++) {
    while (b + 1 < vf.length && vf[b+1].t <= vf[i].t + half) { b++; sum += vf[b].mf; }
    while (vf[a].t < vf[i].t - half) { sum -= vf[a].mf; a++; }
    out[i] = sum / (b - a + 1);
  }
  return out;
}
function stableStretch(vf, minDur){
  const str = isStringMode();
  const v = str ? smoothPitch(vf, 0.1) : vf.map(f => f.mf), range = str ? 0.3 : STEADY_RANGE;
  let best = null;
  for (let i = 0; i < vf.length; i++) {
    let lo = v[i], hi = v[i], rlo = vf[i].mf, rhi = vf[i].mf, j = i;
    while (j + 1 < vf.length && vf[j+1].t - vf[j].t < 0.07) {
      const m = v[j+1]; const nlo = Math.min(lo, m), nhi = Math.max(hi, m);
      if (nhi - nlo > range) break;
      if (str) { const r = vf[j+1].mf; if (Math.max(rhi, r) - Math.min(rlo, r) > 1.6) break; rlo = Math.min(rlo, r); rhi = Math.max(rhi, r); }
      lo = nlo; hi = nhi; j++;
    }
    const dur = vf[j].t - vf[i].t;
    if (!best || dur > best.dur) best = { i, j, dur };
    if (j === vf.length - 1) break;
  }
  if (!best || best.dur < minDur) return null;
  const part = vf.slice(best.i, best.j + 1), med = median(part.map(f => f.mf));
  const res = { frames: part, med, i: best.i, j: best.j };
  if (str) {   // vibrato width (peak, cents) and drift of the centre (cents) are reported separately
    const sm = v.slice(best.i, best.j + 1);
    res.vib = Math.round(Math.SQRT2 * 100 * Math.sqrt(mean(part.map((f, k) => (f.mf - sm[k])**2))));
    res.drift = 100 * Math.sqrt(mean(sm.map(x => (x - med)**2)));
  }
  return res;
}
/* string detail for one note: where the finger first landed, where it ended, how long finding the pitch took,
   and whether the note was slid into. vf = voiced frames from the note's start. */
function stringDetail(vf, ref, gliss){
  if (vf.length < 5) return null;
  const st = stableStretch(vf, Math.min(0.12, 0.5*(vf[vf.length-1].t - vf[0].t))); if (!st) return null;
  const fold = (x) => { let d = x - ref; if (S.octFree) d -= 12*Math.round(d/12); return d*100; };
  const sf = st.frames, tEnd = sf[sf.length-1].t, tS = sf[0].t;
  // with vibrato, follow the centre of the swing (0.18 s box) instead of the raw pitch
  const vibr = st.vib >= 12, light = smoothPitch(vf, vibr ? 0.09 : 0.03);
  const val = (i) => vibr ? light[i] : vf[i].mf;
  const fin = median(vf.map((f, i) => i).filter(i => i >= st.i && i <= st.j && vf[i].t >= tEnd - Math.max(0.1, 0.4*(tEnd - tS))).map(val));
  // landing = first moment the finger stops moving (pitch stays within 25c for 60 ms)
  let li = st.i;
  for (let i = 0; i < st.i + 1; i++) {
    let lo = light[i], hi = light[i], j = i;
    while (j + 1 < vf.length && vf[j+1].t - vf[i].t <= 0.06) { j++; lo = Math.min(lo, light[j]); hi = Math.max(hi, light[j]); }
    if (vf[j].t - vf[i].t >= 0.05 && hi - lo < (vibr ? 0.15 : 0.25)) { li = i; break; }
  }
  const landAt = (k) => median(vf.map((f, i) => i).filter(i => vf[i].t >= vf[k].t && vf[i].t <= vf[k].t + 0.1).map(val));
  let land = landAt(li);
  if (Math.abs(land - fin) > 0.6) { li = st.i; land = landAt(li); }
  const band = Math.max(10, S.tolC/2)/100;
  let found = null;
  for (let i = 0; i < vf.length && found == null; i++) {
    if (Math.abs(light[i] - fin) > band) continue;
    let j = i; while (j + 1 < vf.length && Math.abs(light[j+1] - fin) <= band) j++;
    if (vf[j].t - vf[i].t >= 0.08) found = vf[i].t;
  }
  const scoop = !gliss && vf[li].t - vf[0].t > 0.05 && Math.abs(light[0] - land) > 0.5;
  return { land: fold(land), fin: fold(fin), findMs: found == null ? null : Math.round(1000*(found - vf[0].t)), scoop, gliss: !!gliss, vib: st.vib, drift: st.drift };
}
function liveStats(s, fr, target){
  const L = s.liveSeg;
  if (fr.f > 0) {
    const mf = 69 + 12*Math.log2(fr.f/s.a4);
    if (!L.run) L.run = { fr: [], lo: mf, hi: mf, judged: false };
    let R = L.run;
    const str = isStringMode();
    // string mode: judge the 0.2 s running average so vibrato does not split the note
    if (!L.hist || (L.hist.length && fr.t - L.hist[L.hist.length-1].t > 0.08)) L.hist = [];
    L.hist.push({ t: fr.t, mf }); while (L.hist.length && L.hist[0].t < fr.t - 0.2) L.hist.shift();
    const v = str ? mean(L.hist.map(h => h.mf)) : mf;
    const lo = Math.min(R.lo, v), hi = Math.max(R.hi, v);
    if (hi - lo > (str ? 0.3 : STEADY_RANGE) || (R.fr.length && fr.t - R.fr[R.fr.length-1].t > 0.08)) {
      R = L.run = { fr: [], lo: v, hi: v, judged: false };     // pitch moved: a new (possibly sliding) stretch begins
    } else { R.lo = lo; R.hi = hi; }
    R.fr.push({ t: fr.t, mf });
    const dur = R.fr[R.fr.length-1].t - R.fr[0].t;
    if (!R.judged && dur >= steadyMin()) {
      R.judged = true;
      const vals = R.fr.filter(f => f.t >= R.fr[0].t + 0.03).map(f => f.mf);
      const med = median(vals.length ? vals : R.fr.map(f => f.mf)); const r = Math.round(med);
      L.count++; let d = med - (target != null ? target : r);
      if (S.octFree) d -= 12*Math.round(d/12);
      L.judged++; if (Math.abs(d*100) <= S.tolC) L.inTol++;
      if (s.free) { const key = target != null ? target : r; if (!L.byNote) L.byNote = new Map(); const e = L.byNote.get(key) || { n:0, sum:0, ok:0, ln:0, lsum:0 }; e.n++; e.sum += d*100; if (Math.abs(d*100) <= S.tolC) e.ok++;
        if (str) { const lf = R.fr.filter(f => f.t <= R.fr[0].t + 0.1).map(f => f.mf); let ld = median(lf) - key; if (S.octFree) ld -= 12*Math.round(ld/12); if (Math.abs(ld) < 0.6) { e.ln++; e.lsum += ld*100; } }
        L.byNote.set(key, e); renderLiveNotes(L); }
      $('liveNotes').textContent = L.count; $('liveIn').textContent = Math.round(100*L.inTol/L.judged) + '%';
      setLiveNs(L.count, Math.round(100*L.inTol/L.judged) + '%', null);
    }
  } else if (fr.r < gateFor(true)) L.run = null;
}

function updateStringBadge(){ const on = isStringMode(); document.body.classList.toggle('strmode', on); const b = $('strBadge'); if (b) { b.hidden = !on; } }
function syncVol(){ const v = S.vol; if ($('vol')) $('vol').value = Math.min(+$('vol').max, v); if ($('nsVol')) $('nsVol').value = v; if ($('nsVolT')) $('nsVolT').textContent = Math.round(v*100) + '%'; }
/* live intonation per note name: every judged note adds its cents to that pitch's row */
function renderLiveNotes(L){
  const box = $('nsNotes'); if (!box) return;
  const rows = L && L.byNote ? [...L.byNote.entries()].sort((a, b) => b[0] - a[0]) : [];
  if (!rows.length) { box.innerHTML = '<div class="nn-empty">아래 <b>(•) 튜너 켜기</b>를 누르고 연주하면 음마다 여기에 쌓여요.<br>막대가 오른쪽이면 높게, 왼쪽이면 낮게 낸 음이에요.</div>'; return; }
  const str = isStringMode();
  box.innerHTML = `<div class="nn-head"><span>음</span><span>평균 음정</span><span>정확${str ? ' · 첫 착지' : ''}</span></div>` + rows.map(([m, v]) => {
    const avg = v.sum / v.n, pct = Math.round(100*v.ok/v.n), c = clamp(avg, -50, 50);
    const col = pitchCol(avg);
    const w = m - S.transpose;
    return `<div class="nn-row"><span class="nn-n">${midiName(w)} <small>${SOLFA[((w%12)+12)%12]}</small></span>
      <span class="nn-bar"><i class="nn-tol" style="left:${50 - S.tolC/2}%;width:${S.tolC}%"></i><i class="nn-tol5" style="left:${50 - exactC()/2}%;width:${exactC()}%"></i><i class="nn-mid"></i><i class="nn-v" style="left:${Math.min(50, 50 + c/2)}%;width:${Math.max(1, Math.abs(c)/2)}%;background:${col}"></i></span>
      <span class="nn-p">${fmtSigned(Math.round(avg))}c · ${pct}% <small>(${v.n})</small>${str && v.ln ? `<br><small class="nn-land">처음 ${fmtSigned(Math.round(v.lsum/v.ln))}c</small>` : ''}</span></div>`;
  }).join('');
}
function setLiveNs(n, p, r){ if (!$('nsLive')) return; if (n != null) $('nsLiveN').textContent = n; if (p != null) $('nsLiveP').textContent = p; if (r != null) $('nsLiveR').textContent = r; }
/* live rhythm counter: each new attack is compared with the metronome grid once we know it starts a real note */
function liveRhythm(s, now){
  const L = s.liveSeg;
  while (L.seen < s.onsets.length) { L.pend.push(s.onsets[L.seen]); L.seen++; }
  const lat = s.latency;
  while (L.pend.length && now - L.pend[0].t > 0.2) {
    const o = L.pend.shift();
    const voiced = s.frames.filter(f => f.t >= o.t && f.t <= o.t + 0.18 && f.f > 0).length;
    if (voiced < 3) continue;
    const t = o.t - lat;
    const g = s.metroSegs.find(g => t >= g.t0 - g.beatSec/2 && t <= (g.end === Infinity ? Infinity : g.end + g.beatSec/2));
    if (!g) continue;
    const sub = g.beatSec / g.grid; const k = Math.round((t - g.t0)/sub); const err = (t - (g.t0 + k*sub))*1000;
    if (Math.abs(err) > sub*1000*0.45) continue;
    L.rJudged++; if (Math.abs(err) <= S.tolMs) L.rIn++;
    const pct = Math.round(100*L.rIn/L.rJudged) + '%';
    if ($('liveRh')) $('liveRh').textContent = pct; setLiveNs(null, null, pct);
  }
}

/* ---------------- analysis ---------------- */
function detectOnsets(s){
  const lat = s.latency;
  const fr = s.frames.map(f => ({ t: f.t - lat, f: f.f, r: f.r, mf: f.f>0 ? 69+12*Math.log2(f.f/s.a4) : null }));
  const voicedAt = (t0, t1) => fr.filter(f => f.t >= t0 && f.t <= t1 && f.mf != null).length;
  const clickArr = s.clicks.map(c => c.t);
  const nearClick = (t) => { for (const c of clickArr) if (Math.abs(c - t) < 0.03) return true; return false; };
  const cand = [];
  for (const o of s.onsets) {
    const t = o.t - lat;
    if (voicedAt(t, t + 0.18) < 3) continue;                       // must be followed by a pitched note
    if (s.clickFilter && o.prevVoiced && nearClick(t) && o.strength < 4) continue; // click bleed during a held note
    cand.push({ t, src:'e' });
  }
  // pitch-based onsets: start of voiced run, or change of stable note
  let prevStable = null, runStart = null, runR = null, runLen = 0, silent = 99;
  for (let i=0;i<fr.length;i++){
    const f = fr[i];
    if (f.mf == null) { silent++; if (silent >= 3) { prevStable = null; } runLen = 0; runR = null; continue; }
    const r = Math.round(f.mf);
    if (r !== runR) { runR = r; runStart = f.t; runLen = 1; } else runLen++;
    if (runLen === 3 && r !== prevStable) {
      cand.push({ t: runStart - 0.012, src: prevStable == null ? 's' : 'p' });
      prevStable = r;
    } else if (runLen >= 3) prevStable = r;
    silent = 0;
  }
  cand.sort((a,b)=>a.t-b.t);
  const out = [];
  for (const c of cand) {
    const last = out[out.length-1];
    if (last && c.t - last.t < 0.07) { if (c.src === 'e' && last.src !== 'e') { last.t = Math.min(last.t, c.t); last.src='e'; } else last.t = Math.min(last.t, c.t); continue; }
    out.push({ ...c });
  }
  return { frames: fr, onsets: out };
}

const DUR_LABEL = (q) => {
  const T = [[4,'온음표'],[3,'점2분음표'],[2,'2분음표'],[1.5,'점4분음표'],[1,'4분음표'],[0.75,'점8분음표'],[0.5,'8분음표'],[0.375,'점16분음표'],[0.25,'16분음표'],[0.125,'32분음표'],[2/3,'셋잇단 4분'],[1/3,'셋잇단 8분'],[1/6,'셋잇단 16분']];
  for (const [v,l] of T) if (Math.abs(q - v) < 0.01) return l;
  return q > 1 ? '긴 음표' : '기타 짧은 음표';
};

function analyzeScore(s){
  const { frames, onsets } = detectOnsets(s);
  const spq = 60/s.bpm; const tolC = S.tolC, tolMs = S.tolMs;
  const stopT = (s.stoppedAt || Infinity) - s.latency;
  const used = new Set();
  const results = [];
  const seq = s.notes;
  for (let k=0;k<seq.length;k++){
    const e = seq[k]; if (e.rest) continue;
    const ts = s.t0 + (e.q - s.startQ)*spq, durS = e.durQ*spq, te = ts + durS;
    if (ts > stopT - 0.05) break;
    const m = score.measures[e.m];
    const target = e.written + s.transpose;
    // pitch window
    let a = ts + Math.min(0.08, 0.3*durS), b = te - Math.min(0.04, 0.15*durS);
    if (b - a < 0.03) { a = ts + 0.2*durS; b = te - 0.05*durS; }
    const vf = frames.filter(f => f.t >= a && f.t <= b && f.mf != null);
    const res = { e, ts, durS, measure: m.num, written: e.written, cents: null, wrong: false, missed: false, played: null, err: null, wobble: null };
    if (vf.length < 2) { res.missed = true; }
    else {
      const st = S.glideFilter ? stableStretch(vf, Math.min(0.12, 0.5*(b - a))) : null;
      const use = st ? st.frames : vf;
      const med = st ? st.med : median(vf.map(f=>f.mf));
      let d = med - target; if (S.octFree) d -= 12*Math.round(d/12);
      if (Math.abs(d) > 0.6) { res.wrong = true; res.played = Math.round(med) - s.transpose; }
      else { res.cents = d*100; const dev = use.map(f => { let x = f.mf - target; if (S.octFree) x -= 12*Math.round(x/12); return (x*100 - res.cents); }); res.wobble = Math.sqrt(mean(dev.map(x=>x*x)));
        if (isStringMode()) { const sd = stringDetail(frames.filter(f => f.t >= ts - 0.04 && f.t <= b && f.mf != null), target, e.gliss); if (sd) { res.str = sd; res.wobble = sd.drift; } } }
    }
    // timing
    const W = clamp(0.5*durS, 0.07, 0.3);
    let best = null, bd = Infinity;
    for (let i=0;i<onsets.length;i++){
      if (used.has(i)) continue; const o = onsets[i];
      if (o.t < ts - W) continue; if (o.t > ts + W || o.t > te) break;
      const dd = Math.abs(o.t - ts); if (dd < bd) { bd = dd; best = i; }
    }
    if (best != null) { used.add(best); res.err = (onsets[best].t - ts)*1000; }
    // context tags
    const beatQ = beatOf(m);
    const pickup = (e.m===0 && m.lenQ < m.barQ - 1e-6) ? m.barQ - m.lenQ : 0;
    const posInBar = e.q - m.q + pickup;
    const frac = (posInBar/beatQ) % 1;
    const onBeat = frac < 0.02 || frac > 0.98;
    const tags = [];
    tags.push(posInBar < 0.01 ? '첫 박(강박)' : onBeat ? '정박' : '엇박');
    const prev = seq[k-1];
    if (prev && prev.rest) tags.push('쉼표 다음');
    if (!onBeat) { const nextBeat = (Math.floor(posInBar/beatQ)+1)*beatQ; if (posInBar + e.durQ > nextBeat + 1e-6) tags.push('당김음'); }
    if (prev && !prev.rest && [0.75,1.5,3,0.375].some(v => Math.abs(prev.durQ - v) < 0.01) && e.durQ < prev.durQ) tags.push('점음표 다음 짧은 음');
    if (e.tuplet) tags.push('셋잇단');
    if (e.tied) tags.push('붙임줄');
    res.durLabel = DUR_LABEL(e.baseDur || e.durQ);
    res.tags = tags;
    res.pitchOk = !res.missed && !res.wrong && Math.abs(res.cents) <= tolC;
    res.timeOk = res.err != null && Math.abs(res.err) <= tolMs;
    res.verdict = (res.missed || res.wrong) ? 'bad' : (res.pitchOk && (res.err == null || res.timeOk)) ? 'good' : 'warn';
    results.push(res);
  }
  return results;
}

function analyzeFree(s){
  const { frames, onsets } = detectOnsets(s);
  const tolC = S.tolC, tolMs = S.tolMs;
  const segs = (s.metroSegs || (s.beatSec ? [{ t0: s.t0, beatSec: s.beatSec, n: s.meter.n, grid: s.grid, end: Infinity }] : []));
  let barBase = 0; segs.forEach(g => { g.barBase = barBase; const end = g.end === Infinity ? (g.endAtStop || s.stoppedAt || g.t0) : g.end; barBase += Math.max(1, Math.ceil((end - g.t0)/(g.beatSec*g.n))); });
  const results = []; let slideFrom = null;
  for (let i=0;i<onsets.length;i++){
    const t = onsets[i].t; if (t < s.t0 - 0.05) continue;
    const tn = i+1 < onsets.length ? onsets[i+1].t : t + 1.0;
    const vf0 = frames.filter(f => f.t >= t + 0.03 && f.t <= Math.min(tn - 0.02, t + 2.5) && f.mf != null);
    if (vf0.length < 3) continue;
    const st = stableStretch(vf0, steadyMin());
    if (!st) { slideFrom = t; continue; }               // only a slide / passing pitch: not a note
    const slid = slideFrom != null && t - slideFrom < 0.6 && isStringMode(); const t1 = slid ? slideFrom : t; slideFrom = null;
    const vf = st.frames, med = st.med; const r = Math.round(med);
    const cents = (med - r)*100;
    let wob = Math.sqrt(mean(vf.map(f => ((f.mf - med)*100)**2)));
    const sd = isStringMode() ? stringDetail(frames.filter(f => f.t >= t1 - 0.02 && f.t <= Math.min(tn - 0.02, t + 2.5) && f.mf != null), r, false) : null;
    if (sd) wob = sd.drift;
    let err = null, measure = null, tags = ['메트로놈 없이']; const ta = t1;   // a slid-into note starts when the bow starts
    const g = segs.find(g => { const end = g.end === Infinity ? (g.endAtStop || Infinity) : g.end; return ta >= g.t0 - g.beatSec/2 && ta <= end + g.beatSec/2; });
    if (g) {
      const sub = g.grid, subSec = g.beatSec/sub;
      const k = Math.round((ta - g.t0)/subSec); const e = (ta - (g.t0 + k*subSec))*1000;
      if (Math.abs(e) <= subSec*1000*0.45) {
        err = e; const pos = ((k % sub) + sub) % sub; const beatInBar = ((Math.floor(k/sub) % g.n) + g.n) % g.n;
        let tag;
        if (pos === 0) tag = beatInBar === 0 ? '첫 박(강박)' : '정박';
        else if (sub === 2) tag = '8분 뒷박';
        else if (sub === 3) tag = pos === 1 ? '셋잇단 2번째' : '셋잇단 3번째';
        else tag = pos === 2 ? '8분 뒷박' : pos === 1 ? '16분 2번째' : '16분 4번째';
        tags = [tag]; measure = g.barBase + Math.floor(k/(sub*g.n)) + 1;
      }
    }
    const res = { ts:ta, measure, written: r - s.transpose, cents, wrong:false, missed:false, err, wobble: wob, str: sd,
      tags, durLabel:null, pitchOk: Math.abs(cents) <= tolC, timeOk: err != null && Math.abs(err) <= tolMs };
    res.verdict = res.pitchOk && (err == null || res.timeOk) ? 'good' : 'warn';
    results.push(res);
  }
  return results;
}

/* ---------------- report ---------------- */
function groupBy(arr, keyFn){ const m = new Map(); for (const x of arr){ const ks = [].concat(keyFn(x)); for (const k of ks){ if (k==null) continue; if(!m.has(k)) m.set(k, []); m.get(k).push(x); } } return m; }

function analyzeAndReport(s, fresh){
  const R = s.mode === 'score' ? analyzeScore(s) : analyzeFree(s);
  s.results = R;
  if (!R.length) { flash('분석할 음을 찾지 못했어요. 예비박이 끝난 뒤 연주를 시작했는지 확인해 주세요.', true); return; }
  const isScore = s.mode === 'score';
  const total = R.length;
  const pitchOk = R.filter(r=>r.pitchOk).length;
  const timed = R.filter(r=>r.err != null || r.missed);
  const timeOk = R.filter(r=>r.timeOk).length;
  const pitchAcc = Math.round(100*pitchOk/total);
  const rhythmAcc = timed.length ? Math.round(100*timeOk/timed.length) : null;
  const centsAll = R.filter(r=>r.cents != null).map(r=>r.cents);
  const errAll = R.filter(r=>r.err != null).map(r=>r.err);
  const meanC = mean(centsAll), meanE = mean(errAll);
  const missed = R.filter(r=>r.missed).length, wrong = R.filter(r=>r.wrong).length;

  $('report').hidden = false;
  const dt = new Date(s.startedAt);
  $('repSub').textContent = `${s.title} · ♩=${s.bpm} · ${dt.toLocaleString(LOC,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}` + (isScore ? ` · ${s.measures[0].num}–${s.measures[s.measures.length-1].num}마디` : ' · 자유 연습');

  const tile = (k, v, d, col) => `<div class="tile"><div class="k">${k}</div><div class="v" ${col?`style="color:${col}"`:''}>${v}</div><div class="d">${d}</div></div>`;
  const accCol = (v) => v == null ? '' : v >= 85 ? 'var(--good)' : v >= 65 ? 'var(--warn)' : 'var(--bad)';
  $('tiles').innerHTML =
    tile('음정 정확도', pitchAcc + '%', `±${S.tolC}c 안에 든 음 ${pitchOk}/${total}`, accCol(pitchAcc)) +
    tile('박자 정확도', rhythmAcc == null ? '–' : rhythmAcc + '%', `±${S.tolMs}ms 안에 시작 ${timeOk}/${timed.length}`, accCol(rhythmAcc)) +
    tile('음정 경향', isFinite(meanC) ? fmtSigned(meanC) + 'c' : '–', !isFinite(meanC) ? '' : Math.abs(meanC) < 5 ? '대체로 중심에 맞음' : meanC > 0 ? '전체적으로 높은 편' : '전체적으로 낮은 편') +
    tile('박자 경향', isFinite(meanE) ? fmtSigned(meanE) + 'ms' : '–', !isFinite(meanE) ? '' : Math.abs(meanE) < 12 ? '앞뒤로 고르게 맞음' : meanE < 0 ? '서두르는 편 (빨리 들어감)' : '끄는 편 (늦게 들어감)');

  // string mode summary
  const SR = R.filter(r => r.str && r.cents != null); let strLand = null, strFixed = 0;
  if ($('strTiles')) {
    $('strTiles').hidden = !SR.length;
    if (SR.length) {
      const landOk = SR.filter(r => Math.abs(r.str.land) <= S.tolC).length, landAcc = Math.round(100*landOk/SR.length);
      const fm = SR.filter(r => r.str.findMs != null).map(r => r.str.findMs), findAvg = fm.length ? Math.round(mean(fm)) : null;
      const scoops = SR.filter(r => r.str.scoop).length, fixed = SR.filter(r => Math.abs(r.str.land - r.str.fin) > Math.max(8, S.tolC/2) + (r.str.vib >= 12 ? 6 : 0)).length;
      strLand = landAcc; strFixed = fixed;
      const vibs = SR.map(r => r.str.vib).filter(v => v >= 12), vibAvg = vibs.length ? Math.round(mean(vibs)) : null;
      $('strTiles').innerHTML =
        tile('첫 착지 정확도', landAcc + '%', `처음 짚은 자리가 ±${S.tolC}c 안 ${landOk}/${SR.length}`, accCol(landAcc)) +
        tile('음 찾는 시간', findAvg == null ? '–' : findAvg + 'ms', findAvg == null ? '' : findAvg <= 80 ? '바로 제자리를 짚음' : findAvg <= 200 ? '조금 찾아 들어감' : '음을 찾는 데 오래 걸림') +
        tile('짚은 뒤 고친 음', fixed + '개', `끌어서 들어간 음 ${scoops}개`) +
        tile('비브라토', vibAvg == null ? '없음' : '±' + vibAvg + 'c', vibAvg == null ? '비브라토 없이 연주' : `${vibs.length}개 음 · 중심음으로 판정`);
    }
  }
  // pitch chart by written note
  const byNote = groupBy(R.filter(r=>r.cents != null), r => r.written);
  const rowsP = [...byNote.entries()].map(([w, arr]) => { const sa = arr.filter(r => r.str); return { w, c: mean(arr.map(r=>r.cents)), n: arr.length, wob: mean(arr.map(r=>r.wobble||0)),
    land: sa.length ? mean(sa.map(r => r.str.land)) : null, find: sa.filter(r => r.str.findMs != null).length ? mean(sa.filter(r => r.str.findMs != null).map(r => r.str.findMs)) : null, sn: sa.length }; }).sort((a,b)=>b.w-a.w);
  const sc = (c) => 50 + clamp(c,-50,50); // percent
  $('pitchChart').innerHTML = rowsP.map(p => {
    const left = Math.min(sc(0), sc(p.c)), width = Math.abs(sc(p.c) - sc(0));
    const col = Math.abs(p.c) <= S.tolC ? 'var(--neutral)' : p.c > 0 ? 'var(--sharp)' : 'var(--flat)';
    return `<div class="dv-row" data-tip="${esc(`${midiName(p.w)} (${SOLFA[((p.w%12)+12)%12]}) · ${p.n}회<br>평균 ${fmtSigned(p.c,1)}c · 흔들림 ±${p.wob.toFixed(0)}c${p.land != null ? `<br>첫 착지 평균 ${fmtSigned(p.land,1)}c${p.find != null ? ` · 음 찾기 ${Math.round(p.find)}ms` : ''}` : ''}`)}">
      <span class="lab">${midiName(p.w)}</span>
      <div class="dv-track"><div class="tol" style="left:${sc(-S.tolC)}%;width:${2*S.tolC}%"></div><div class="zero"></div><div class="bar" style="left:${left}%;width:${Math.max(width,0.8)}%;background:${col}"></div></div>
      <span class="val">${fmtSigned(p.c)}c · ${p.n}회</span></div>`;
  }).join('') || '<p class="msg">음정을 판정할 음이 없었어요.</p>';

  // rhythm chart
  const rh = R.filter(r => r.err != null);
  const mkRows = (m) => [...m.entries()].map(([k, arr]) => ({ k, abs: mean(arr.map(r=>Math.abs(r.err))), sg: mean(arr.map(r=>r.err)), n: arr.length, ok: arr.filter(r=>r.timeOk).length })).sort((a,b)=>b.abs-a.abs);
  const groupsHTML = (title, rows) => {
    if (!rows.length) return '';
    const maxV = Math.max(S.tolMs*1.6, ...rows.map(r=>r.abs));
    return `<div class="subhead">${title}</div>` + rows.map(r => {
      const tend = Math.abs(r.sg) < 10 ? '고름' : r.sg < 0 ? `서두름 ${Math.round(-r.sg)}` : `끌림 ${Math.round(r.sg)}`;
      return `<div class="hb-row" data-tip="${esc(`${r.k} · ${r.n}개<br>평균 오차 ${r.abs.toFixed(0)}ms · 허용 범위 안 ${r.ok}/${r.n}<br>경향 ${fmtSigned(r.sg)}ms (−는 빨리, +는 늦게)`)}">
        <span class="lab">${esc(r.k)}</span>
        <div class="hb-track"><div class="bar ${r.abs > S.tolMs ? 'over':''}" style="width:${(100*r.abs/maxV).toFixed(1)}%"></div><div class="tolmark" style="left:${(100*S.tolMs/maxV).toFixed(1)}%"></div></div>
        <span class="val">${r.abs.toFixed(0)}ms · ${tend}</span></div>`;
    }).join('');
  };
  const rowsDur = isScore ? mkRows(groupBy(rh, r=>r.durLabel)) : [];
  const rowsCtx = mkRows(groupBy(rh, r=>r.tags));
  $('rhythmChart').innerHTML = (groupsHTML(isScore ? '음표 길이별' : '', rowsDur) + groupsHTML(isScore ? '위치 · 패턴별' : '박 안의 위치별', rowsCtx)) || '<p class="msg">박자를 판정할 음이 없었어요.</p>';

  // measures
  const byM = groupBy(R, r => r.measure);
  const mlist = isScore ? s.measures.map(m => m.num) : [...byM.keys()].sort((a,b)=>a-b);
  $('measurePanel').hidden = !mlist.length;
  const mScores = mlist.map(num => { const arr = byM.get(num) || []; const v = arr.length ? mean(arr.map(r => r.verdict==='good'?1:r.verdict==='warn'?0.5:0)) : null; return { num, v, n: arr.length, arr }; });
  const seqCol = (v) => v == null ? null : v >= 0.9 ? 'var(--seq-4)' : v >= 0.75 ? 'var(--seq-3)' : v >= 0.55 ? 'var(--seq-2)' : 'var(--seq-1)';
  $('measures').innerHTML = mScores.map(m => m.v == null ? `<div class="m na" data-tip="${m.num}마디 · 연주한 음 없음"><b>${m.num}</b></div>` :
    `<div class="m" style="background:${seqCol(m.v)};color:${m.v>=0.75?'var(--surface)':'var(--ink)'}" data-tip="${esc(`${m.num}마디 · ${Math.round(m.v*100)}점<br>음 ${m.n}개 · 정확 ${m.arr.filter(r=>r.verdict==='good').length} · 주의 ${m.arr.filter(r=>r.verdict==='warn').length} · 틀림/놓침 ${m.arr.filter(r=>r.verdict==='bad').length}`)}"><b>${m.num}</b>${Math.round(m.v*100)}</div>`).join('');

  // coaching
  const tips = [];
  if (pitchAcc >= 90 && (rhythmAcc == null || rhythmAcc >= 90) && (strLand == null || strLand >= 80)) tips.push(['ok','좋아요', `음정 ${pitchAcc}%, 박자 ${rhythmAcc ?? '–'}%. 템포를 ${Math.round(s.bpm*1.08)}까지 올려 다시 해 보세요.`]);
  const badNotes = rowsP.filter(p => p.n >= 2 && Math.abs(p.c) > S.tolC*0.6).sort((a,b)=>Math.abs(b.c)-Math.abs(a.c)).slice(0,3);
  if (badNotes.length) tips.push(['pitch','음정', badNotes.map(p => `<b>${midiName(p.w)}</b> ${p.c>0?'높음':'낮음'} ${fmtSigned(p.c)}c`).join(', ') + ' — 이 음들을 튜너를 보며 길게 소리 내 중심을 다시 잡아 보세요.']);
  const wobbly = rowsP.filter(p => p.n >= 2 && p.wob > 18).sort((a,b)=>b.wob-a.wob).slice(0,2);
  if (wobbly.length) tips.push(['pitch','음정', wobbly.map(p => `<b>${midiName(p.w)}</b>`).join(', ') + ` 은(는) 한 음 안에서 ${SR.length ? '중심음이 움직여요' : '흔들림이 커요'} (±${Math.round(wobbly[0].wob)}c). ${SR.length ? '활 속도와 압력을 고르게 유지해 보세요.' : '비브라토를 뺀 롱톤으로 확인해 보세요.'}`]);
  if (SR.length) {
    const badLand = rowsP.filter(p => p.sn >= 2 && p.land != null && Math.abs(p.land) > S.tolC && Math.abs(p.land) > Math.abs(p.c) + 5).sort((a,b)=>Math.abs(b.land)-Math.abs(a.land)).slice(0,3);
    if (badLand.length) tips.push(['pitch','손가락 자리', badLand.map(p => `<b>${midiName(p.w)}</b> 처음 ${fmtSigned(p.land)}c → 최종 ${fmtSigned(p.c)}c`).join(', ') + ' — 귀로 고치기 전에 처음 짚는 자리가 어긋나 있어요. 이 음만 천천히 짚었다 떼기를 반복하며 손가락 자리를 익혀 보세요.']);
    const slowFind = rowsP.filter(p => p.sn >= 2 && p.find != null && p.find > 200).sort((a,b)=>b.find-a.find).slice(0,3);
    if (slowFind.length) tips.push(['pitch','음 찾기', slowFind.map(p => `<b>${midiName(p.w)}</b> ${Math.round(p.find)}ms`).join(', ') + ' — 제자리를 찾는 데 시간이 걸려요. 앞 음에서 이 음으로 넘어가는 손가락 이동만 따로 연습해 보세요.']);
    if (!badLand.length && strLand != null && strLand < 80) tips.push(['pitch','손가락 자리', `최종 음정은 맞췄지만, 처음 짚은 자리가 범위를 벗어난 음이 ${SR.length - Math.round(strLand*SR.length/100)}개예요 (짚은 뒤 귀로 고친 음 ${strFixed}개). 표의 '첫 착지' 열에서 어느 음인지 확인하고, 그 음만 천천히 짚었다 떼기를 반복해 보세요.`]);
    const sc = SR.filter(r => r.str.scoop).length;
    if (sc >= 2) tips.push(['pitch','끌어서 들어감', `${sc}개 음을 아래·위에서 끌어 올리거나 내리며 들어갔어요. 손가락을 미리 자리에 두고, 활과 동시에 정확히 내려놓아 보세요. (악보에 글리산도 표시가 있는 음은 빼고 셉니다)`]);
  }
  if (wrong) { const wl = groupBy(R.filter(r=>r.wrong), r => `${midiName(r.written)}→${midiName(r.played)}`); const top = [...wl.entries()].sort((a,b)=>b[1].length-a[1].length).slice(0,3); tips.push(['pitch','틀린 음', `${wrong}개. ` + top.map(([k,a]) => `${k}${a.length>1?` (${a.length}회)`:''}`).join(', ') + ' (악보 음 → 연주한 음)']); }
  const worstR = [...rowsDur, ...rowsCtx].filter(r => r.n >= 2 && r.abs > S.tolMs*0.8).sort((a,b)=>b.abs-a.abs).slice(0,2);
  for (const r of worstR) tips.push(['rhythm','리듬', `<b>${esc(r.k)}</b>에서 평균 ${Math.round(r.abs)}ms 어긋남${Math.abs(r.sg)>=10 ? (r.sg<0?', 주로 서두름':', 주로 늦음'):''}. 이 리듬만 템포 ${Math.round(s.bpm*0.8)}로 낮춰 반복해 보세요.`]);
  const weakM = mScores.filter(m => m.v != null && m.v < 0.7).sort((a,b)=>a.v-b.v).slice(0,3);
  if (weakM.length && isScore) tips.push(['measure','마디', `${weakM.map(m=>m.num+'마디').join(', ')}의 정확도가 가장 낮아요. 연습 구간을 <b>${Math.min(...weakM.map(m=>m.num))}~${Math.max(...weakM.map(m=>m.num))}마디</b>로 좁혀 반복해 보세요.`]);
  if (missed) tips.push(['measure','놓친 음', `${missed}개 음에서 소리가 감지되지 않았어요. 쉬었거나 소리가 작았을 수 있어요.`]);
  if (!tips.length) tips.push(['ok','안정적', '눈에 띄는 약점이 없어요. 허용 범위를 좁혀(설정) 더 정밀하게 확인해 보세요.']);
  $('coach').innerHTML = tips.map(([cls,tag,txt]) => `<li><span class="tag ${cls}">${tag}</span><span>${txt}</span></li>`).join('');

  // note table
  const vtxt = { good:'정확', warn:'주의', bad:'틀림/놓침' };
  $('noteTable').innerHTML = `<thead><tr><th>#</th><th>마디</th><th>음</th>${isScore?'<th>음표</th>':''}<th>위치</th><th style="text-align:right">음정(c)</th>${SR.length?'<th style="text-align:right">첫 착지(c)</th><th style="text-align:right">음 찾기(ms)</th>':''}<th style="text-align:right">타이밍(ms)</th><th>판정</th></tr></thead><tbody>` +
    R.map((r,i) => `<tr><td class="n">${i+1}</td><td class="n">${r.measure ?? '–'}</td><td>${midiName(r.written)}${r.wrong?` → ${midiName(r.played)}`:''}</td>${isScore?`<td>${r.durLabel}</td>`:''}<td>${r.tags.join(', ')}</td>
      <td class="n">${r.cents!=null?fmtSigned(r.cents):r.missed?'소리 없음':'–'}</td>${SR.length?`<td class="n">${r.str?fmtSigned(r.str.land)+(r.str.scoop?' ↗':r.str.gliss?' (글리산도)':''):'–'}</td><td class="n">${r.str&&r.str.findMs!=null?r.str.findMs:'–'}</td>`:''}<td class="n">${r.err!=null?fmtSigned(r.err):'–'}</td><td><span class="verdict ${r.verdict}">${vtxt[r.verdict]}</span></td></tr>`).join('') + '</tbody>';

  renderRepExtras(R, pitchAcc, rhythmAcc, s);
  if (isScore) colorNotes(R);
  if (fresh) {
    saveHistory({ at: s.startedAt, title: s.title, mode: s.mode, bpm: s.bpm, pitch: pitchAcc, rhythm: rhythmAcc, n: total, range: isScore ? `${s.measures[0].num}–${s.measures[s.measures.length-1].num}` : '' });
    $('report').scrollIntoView({ behavior:'smooth', block:'start' });
  }
}

/* color noteheads on the score */
let coloredEls = [];
function clearNoteColors(){ for (const el of coloredEls) { el.querySelectorAll('path,rect,ellipse').forEach(p => { p.style.fill=''; p.style.stroke=''; }); } coloredEls = []; noteResults = new Map(); $('noteLegend').hidden = true; }
let noteResults = new Map();
/* every note on the score is clickable: plays its pitch, and shows analysis if there is one */
function attachNoteHandlers(){
  if (!score) return;
  const bySrc = new Map(); for (const e of score.notes) if (!e.rest) for (const n of e.src) bySrc.set(n, e);
  try {
    for (const row of osmd.GraphicSheet.MeasureList) for (const gm of row) { if (!gm) continue;
      for (const gse of gm.staffEntries) for (const gve of gse.graphicalVoiceEntries) for (const gn of gve.notes) {
        const e = bySrc.get(gn.sourceNote); if (!e) continue;
        const el = gn.getSVGGElement ? gn.getSVGGElement() : null; if (!el) continue;
        el.style.cursor = 'pointer';
        el.onclick = (ev) => {
          ev.stopPropagation();
          if (!session) previewNote(e.written, Math.min(1.2, Math.max(0.35, e.durQ*60/S.bpm)));
          const r = noteResults.get(e);
          showTip(r ? noteTip(r) : `<b>${midiName(e.written)}</b> (${SOLFA[((e.written%12)+12)%12]}) · ${DUR_LABEL(e.baseDur || e.durQ)}`, ev.clientX, ev.clientY, r ? 3500 : 1600);
        };
      }
    }
  } catch(err) { console.warn('note handlers failed', err); }
}
function colorNotes(R){
  clearNoteColors();
  const bySrc = new Map(); for (const r of R) for (const n of r.e.src) bySrc.set(n, r);
  const COL = { good:'#1e8a4c', warn:'#b86e00', bad:'#c8323c' };
  try {
    for (const row of osmd.GraphicSheet.MeasureList) for (const gm of row) { if (!gm) continue;
      for (const gse of gm.staffEntries) for (const gve of gse.graphicalVoiceEntries) for (const gn of gve.notes) {
        const r = bySrc.get(gn.sourceNote); if (!r) continue;
        const el = gn.getSVGGElement ? gn.getSVGGElement() : null; if (!el) continue;
        el.querySelectorAll('path,rect,ellipse').forEach(p => { p.style.fill = COL[r.verdict]; p.style.stroke = COL[r.verdict]; });
        noteResults.set(r.e, r);
        coloredEls.push(el);
      }
    }
    $('noteLegend').hidden = false;
  } catch(e) { console.warn('note coloring failed', e); }
}
function noteTip(r){
  const p = r.missed ? '소리 감지 안 됨' : r.wrong ? `틀린 음: ${midiName(r.played)} 연주` : `음정 ${fmtSigned(r.cents)}c ${Math.abs(r.cents)<=S.tolC?'(범위 안)':r.cents>0?'(높음)':'(낮음)'}`;
  const t = r.err == null ? '시작 시점 감지 안 됨' : `타이밍 ${fmtSigned(r.err)}ms ${Math.abs(r.err)<=S.tolMs?'(범위 안)':r.err<0?'(빠름)':'(늦음)'}`;
  const sx = r.str ? `<br>첫 착지 ${fmtSigned(r.str.land)}c → 최종 ${fmtSigned(r.str.fin)}c${r.str.findMs != null ? ` · 음 찾기 ${r.str.findMs}ms` : ''}${r.str.scoop ? '<br>끌어서 들어감' : ''}${r.str.vib >= 12 ? `<br>비브라토 ±${r.str.vib}c` : ''}` : '';
  return `<b>${r.measure}마디 · ${midiName(r.written)}</b> ${r.durLabel||''}<br>${p}${sx}<br>${t}`;
}


/* ---------- click a measure to hear the example from there ---------- */
const hotTap = { num: null, n: 0, t: 0 };
function addMeasureHotspots(container, onPick, label, onStop){
  const svg = container.querySelector('svg'); if (!svg) return;
  svg.querySelectorAll('rect.mhot').forEach(r => r.remove());
  const NS = 'http://www.w3.org/2000/svg';
  const groups = [...svg.querySelectorAll('g.vf-measure')];
  for (const g of groups) {
    let bb; try { bb = g.getBBox(); } catch(e) { continue; }
    if (!bb || !bb.width) continue;
    const num = parseInt(g.id, 10); if (!isFinite(num)) continue;
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', bb.x); r.setAttribute('y', bb.y - 22); r.setAttribute('width', bb.width); r.setAttribute('height', bb.height + 44);
    r.setAttribute('class', 'mhot'); r.setAttribute('rx', 4);
    const t = document.createElementNS(NS, 'title'); t.textContent = label(num); r.appendChild(t);
    svg.insertBefore(r, svg.firstChild);
    const on = () => r.classList.add('hov'), off = () => r.classList.remove('hov');
    const pick = (ev) => {
      if (ev.target.closest && ev.target.closest('.vf-stavenote')) return; ev.stopPropagation();
      const now = Date.now();
      if (hotTap.num === num && now - hotTap.t < 600) hotTap.n++; else hotTap.n = 1;   // three quick taps on the same measure
      hotTap.num = num; hotTap.t = now;
      r.classList.add('tap' + Math.min(hotTap.n, 2)); setTimeout(() => r.classList.remove('tap1', 'tap2'), 600);
      if (hotTap.n === 1 && onStop && onStop()) return;   // one tap while playing stops it (two more taps jump here)
      if (hotTap.n >= 3) { hotTap.n = 0; onPick(num); }
    };
    for (const el of [r, g]) { el.addEventListener('mouseenter', on); el.addEventListener('mouseleave', off); el.addEventListener('click', pick); el.style.cursor = 'pointer'; }
  }
}

/* tooltip */
let tipTimer = null;
function showTip(html, x, y, ms){ const t = $('tip'); t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = clamp(x + 12, 8, innerWidth - w - 8) + 'px'; t.style.top = clamp(y + 12, 8, innerHeight - h - 8) + 'px'; clearTimeout(tipTimer); if (ms) tipTimer = setTimeout(()=>t.hidden=true, ms); }
document.addEventListener('mousemove', (ev) => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) showTip(el.getAttribute('data-tip'), ev.clientX, ev.clientY); else if (!tipTimer || $('tip').dataset.sticky!=='1') { if (!ev.target.closest('#osmd')) $('tip').hidden = true; } });
document.addEventListener('click', (ev) => { if (!ev.target.closest('#osmd')) $('tip').hidden = true; });

let toastTimer = null;
function flash(text, err){ const m = $('sideMsg'); m.textContent = text; m.classList.toggle('err', !!err);
  // phones hide the side card that holds this message: show it briefly at the bottom instead
  if (!window.matchMedia('(max-width:700px)').matches) return;
  const t = $('toast'); t.textContent = text; t.classList.toggle('err', !!err); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, Math.min(9000, 2500 + text.length*60));
}

/* ---------------- history ---------------- */
function loadHistory(){ try { return JSON.parse(localStorage.getItem(LS_HIST) || '[]'); } catch(e) { return []; } }
function saveHistory(item){ const h = loadHistory(); h.push(item); while (h.length > 3000) h.shift(); try { localStorage.setItem(LS_HIST, JSON.stringify(h)); } catch(e) {} renderHistory(item.title); }
let histShow = 8;
function renderHistory(selectTitle){
  const all = loadHistory();
  const titles = [...new Set(all.map(h=>h.title))];
  const sel = $('histFilter'); const cur = selectTitle !== undefined ? selectTitle : sel.value;
  sel.innerHTML = '<option value="">모든 곡</option>' + titles.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
  sel.value = titles.includes(cur) ? cur : '';
  const list = all.filter(h => !sel.value || h.title === sel.value);
  const svg = $('histChart');
  if (!list.length) { svg.innerHTML = `<text x="400" y="95" text-anchor="middle" font-size="14" fill="var(--ink-3)">연습을 마치면 여기에 음정·박자 정확도 추이가 쌓입니다.</text>`; $('hlist').innerHTML=''; return; }
  const pts = list.slice(-30);
  const W=800,H=180,L=40,Rr=16,T=14,B=26; const iw=W-L-Rr, ih=H-T-B;
  const x = (i) => L + (pts.length===1 ? iw/2 : i*iw/(pts.length-1)); const y = (v) => T + ih*(1 - v/100);
  let g = '';
  for (const v of [0,50,100]) g += `<line x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="var(--ink-3)">${v}%</text>`;
  const line = (key, col) => { const p = pts.map((h,i) => h[key]==null?null:[x(i), y(h[key])]).filter(Boolean); if (!p.length) return ''; return `<polyline fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" points="${p.map(q=>q.join(',')).join(' ')}"/>` + p.map((q,i)=> `<circle cx="${q[0]}" cy="${q[1]}" r="${i===p.length-1?4.5:3}" fill="${col}" stroke="var(--surface)" stroke-width="2"/>`).join(''); };
  g += line('pitch','var(--accent)') + line('rhythm','var(--sharp)');
  // hover targets
  pts.forEach((h,i) => { const d = new Date(h.at); g += `<rect x="${x(i)-Math.max(6, iw/pts.length/2)}" y="${T}" width="${Math.max(12, iw/pts.length)}" height="${ih}" fill="transparent" data-tip="${esc(`${d.toLocaleDateString(LOC)} ${d.toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'})}<br>${h.title}${h.range?` (${h.range}마디)`:''} · ♩=${h.bpm}<br>음정 ${h.pitch}% · 박자 ${h.rhythm ?? '–'}%`)}"/>`; });
  const lastP = pts[pts.length-1];
  const pUp = lastP.rhythm == null || lastP.pitch >= lastP.rhythm;
  const lab = (v, up) => `<text x="${x(pts.length-1)-8}" y="${up ? y(v)-9 : y(v)+18}" text-anchor="end" font-size="11.5" font-weight="600" fill="var(--ink)">${v}%</text>`;
  g += lab(lastP.pitch, pUp);
  if (lastP.rhythm != null) g += lab(lastP.rhythm, !pUp);
  g += `<text x="${L}" y="${H-6}" font-size="11" fill="var(--ink-3)">최근 ${pts.length}회</text>`;
  svg.innerHTML = g;
  $('hlist').innerHTML = `<div class="hitem head"><span>날짜</span><span>곡 · 구간</span><span>음정</span><span>박자</span><span class="bpmc">템포</span></div>` +
    list.slice(-histShow).reverse().map(h => { const d=new Date(h.at); return `<div class="hitem"><span class="num">${d.toLocaleDateString(LOC,{month:'2-digit',day:'2-digit'})} ${d.toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit',hour12:false})}</span><span class="t">${esc(h.title)}${h.range?` · ${h.range}마디`:h.mode==='free'?' · 자유':''}</span><span class="num">${h.pitch}%</span><span class="num">${h.rhythm ?? '–'}${h.rhythm!=null?'%':''}</span><span class="num bpmc">${h.bpm ?? '–'}</span></div>`; }).join('') + (list.length > histShow ? `<button type="button" class="btn sm ghost hmore" id="histMore">${histShow === 8 ? `기록 더 보기 (모두 ${list.length}회)` : '기록 더 보기'}</button>` : '');
  $('histSub').textContent = `이 기기에 저장돼요 · 모두 ${all.length}회`;
  const more = $('histMore'); if (more) more.onclick = () => { histShow += 30; renderHistory(); };
}
$('histFilter').onchange = () => { histShow = 8; renderHistory(); };
let clearArmed = false;
$('histClear').onclick = () => { if (!clearArmed) { clearArmed = true; $('histClear').textContent = '한 번 더 누르면 삭제'; setTimeout(()=>{clearArmed=false; $('histClear').textContent='기록 지우기';}, 3000); return; } try { localStorage.removeItem(LS_HIST); } catch(e) {} clearArmed=false; $('histClear').textContent='기록 지우기'; renderHistory(''); };

/* ---------------- latency calibration ---------------- */
$('calBtn').onclick = async () => {
  if (session) return;
  if (!(await ensureMic())) return;
  const msg = $('calMsg'); const bpm = 100, n = 10, spb = 60/bpm;
  const t0 = ctx.currentTime + 0.4; const clicks = [];
  for (let i=0;i<n;i++){ const t = t0 + i*spb; clicks.push(t); playClick(t, i%4===0?'acc':'norm', true); }
  const rec = { frames:[], onsets:[] }; const proc = makeProcessor();
  msg.textContent = '측정 중… (약 6초)'; $('calBtn').disabled = true;
  const prevVol = S.vol; if (S.vol < 0.5) S.vol = 0.8;
  await new Promise(res => { const step = () => { if (ctx.currentTime > t0 + n*spb + 0.4) return res(); analyser.getFloatTimeDomainData(buf); proc(buf, ctx.currentTime, sr, Math.min(S.gate, 0.004), rec); requestAnimationFrame(step); }; step(); });
  S.vol = prevVol; $('calBtn').disabled = false;
  const diffs = [];
  for (const c of clicks.slice(1)) { const o = rec.onsets.find(o => o.t >= c - 0.02 && o.t <= c + 0.35); if (o) diffs.push(o.t - c); }
  if (diffs.length < 4) { msg.textContent = '클릭 소리를 충분히 듣지 못했어요. 볼륨을 올리거나, 이어폰이면 손뼉을 쳐 주세요.'; msg.classList.add('err'); return; }
  const lat = Math.round(median(diffs)*1000);
  S.latency = lat; saveSettings(); updateLatChip(); msg.classList.remove('err');
  msg.textContent = `보정 완료: ${lat}ms (${diffs.length}회 측정)`;
};

/* ---------------- sample score (original etude) ---------------- */
function buildSampleXML(){
  const div = 12;
  const DUR = { w:[48,'whole'], h:[24,'half'], q:[12,'quarter'], e:[6,'eighth'], s:[3,'16th'] };
  const bars = [
    'G4:q B4:q D5:q B4:q',
    'C5:e B4:e A4:e G4:e A4:h',
    'B4:q. C5:e D5:q r:q',
    'E5:s D5:s C5:s B4:s A4:q F#4:q G4:q',
    'B4:e D5:q C5:e~ C5:q A4:q',
    'G4:e3 A4:e3 B4:e3 C5:e3 D5:e3 E5:e3 D5:h',
    'E5:q C5:q A4:q. B4:e',
    'G4:h. r:q'
  ];
  let trip = 0, xml = '';
  bars.forEach((bar, bi) => {
    xml += `<measure number="${bi+1}">`;
    if (bi === 0) xml += `<attributes><divisions>${div}</divisions><key><fifths>1</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>80</per-minute></metronome></direction-type><sound tempo="80"/></direction>`;
    const toks = bar.split(' ');
    toks.forEach((tok, ti) => {
      let [p, d] = tok.split(':'); const tieStart = d.endsWith('~'); d = d.replace('~','');
      const dotted = d.includes('.'), triplet = d.includes('3'); const base = d[0];
      let [len, type] = DUR[base]; if (dotted) len *= 1.5; if (triplet) len = len*2/3;
      const prevTie = ti>0 && toks[ti-1].endsWith('~');
      xml += '<note>';
      if (p === 'r') xml += '<rest/>';
      else { const m = p.match(/^([A-G])(#|b)?(\d)$/); xml += `<pitch><step>${m[1]}</step>${m[2]?`<alter>${m[2]==='#'?1:-1}</alter>`:''}<octave>${m[3]}</octave></pitch>`; }
      xml += `<duration>${len}</duration>`;
      if (tieStart) xml += '<tie type="start"/>'; if (prevTie) xml += '<tie type="stop"/>';
      xml += `<voice>1</voice><type>${type}</type>${dotted?'<dot/>':''}`;
      if (triplet) xml += '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>';
      let nota = '';
      if (tieStart) nota += '<tied type="start"/>'; if (prevTie) nota += '<tied type="stop"/>';
      if (triplet) { if (trip%3===0) nota += '<tuplet type="start" bracket="yes"/>'; if (trip%3===2) nota += '<tuplet type="stop"/>'; trip++; }
      if (nota) xml += `<notations>${nota}</notations>`;
      xml += '</note>';
    });
    if (bi === bars.length-1) xml += '<barline location="right"><bar-style>light-heavy</bar-style></barline>';
    xml += '</measure>';
  });
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>샘플 에튀드 (G장조)</work-title></work><identification><creator type="composer">연습용 예제</creator></identification><part-list><score-part id="P1"><part-name>Melody</part-name></score-part></part-list><part id="P1">${xml}</part></score-partwise>`;
}
const SAMPLE_XML = buildSampleXML();

/* ---------------- boot ---------------- */
let resizeT = null;
function rerenderScore(){ if (mode==='score' && osmd && osmd.Sheet && !session) { osmd.zoom = zoomBase * fitZoom() * (S.zoom || 1); osmd.render(); osmd.cursor.show(); buildCursorTimes(); attachNoteHandlers(); addPracticeHotspots(); if (lastSession && lastSession.results && lastSession.mode==='score') colorNotes(lastSession.results); } }
const scheduleRerender = (ms) => { clearTimeout(resizeT); resizeT = setTimeout(rerenderScore, ms); };
// re-draw whenever the score box changes width (rotating a tablet, tuner panel moving), so bars never run off the edge
(() => { let lastW = 0; const box = $('scoreScroll'); if (!box || !window.ResizeObserver) { window.addEventListener('resize', () => scheduleRerender(300)); return; }
  new ResizeObserver(() => { const w = box.clientWidth; if (Math.abs(w - lastW) < 4) return; lastW = w; if (w) scheduleRerender(250); }).observe(box); })();
// score size: − / + in the score header (remembered on this device)
const ZOOMS = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6, 1.8];
function showZoom(){ $('zoomVal').textContent = Math.round((S.zoom || 1) * 100) + '%'; document.documentElement.style.setProperty('--pz', S.zoom || 1); }
function stepZoom(d){ if (session) { flash('연습 중에는 크기를 바꿀 수 없어요. 연습을 멈춘 뒤 바꿔 주세요.'); return; }
  const cur = S.zoom || 1; let i = ZOOMS.findIndex(z => z >= cur - 0.001); if (i < 0) i = ZOOMS.length - 1;
  i = Math.max(0, Math.min(ZOOMS.length - 1, (Math.abs(ZOOMS[i] - cur) < 0.001 ? i : (d > 0 ? i - 1 : i)) + d));
  S.zoom = ZOOMS[i]; saveSettings(); showZoom(); scheduleRerender(60); }
$('zoomOut').onclick = () => stepZoom(-1); $('zoomIn').onclick = () => stepZoom(1); showZoom();
// a playing reference tone follows a new A4
function refRetune(){ if ($('refA4')) $('refA4').textContent = S.a4; if (refOsc) { const f = S.a4*Math.pow(2, (S.refNote - 69)/12); refOsc.o.frequency.value = f; refOsc.o2.frequency.value = f; } }
// settings popover: keep it inside the screen, close on outside tap or [완료]
function initSettingsPopover(){
  const d = $('settings'); if (!d) return;
  const done = () => { if (document.activeElement && d.contains(document.activeElement)) document.activeElement.blur(); d.open = false; };
  $('settingsDone').onclick = done;
  d.querySelectorAll('input[type=number]').forEach(el => el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } }));
  const stepA4 = (k) => { const el = $('a4'); el.value = Math.min(450, Math.max(415, (parseFloat(el.value) || S.a4) + k)); el.dispatchEvent(new Event('change')); };
  $('a4Down').onclick = () => stepA4(-1); $('a4Up').onclick = () => stepA4(1);
  const panel = d.querySelector('.settings-panel'), sum = d.querySelector('summary');
  const place = () => {
    if (!d.open) { d.classList.remove('placed'); return; }
    d.classList.add('placed');
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 12;
    const r = sum.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight;
    let left = r.right - w; if (left + w > vw - m) left = vw - m - w; if (left < m) left = m;
    let top = r.bottom + 8; if (top + h > vh - m) top = Math.max(m, vh - m - h);
    panel.style.left = left + 'px'; panel.style.top = top + 'px';
  };
  d.addEventListener('toggle', place);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, { passive: true });
  document.addEventListener('click', (ev) => { if (d.open && !panel.contains(ev.target) && !sum.contains(ev.target)) d.open = false; });
}
// phone: score buttons live in a menu opened from the top bar
function initScoreMenu(){
  const btn = $('menuBtn'), group = $('scoreGroup'), back = $('menuBackdrop');
  const set = (open) => { document.body.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', open); };
  btn.onclick = () => set(!document.body.classList.contains('menu-open'));
  back.onclick = () => set(false);
  group.addEventListener('click', (ev) => { if (ev.target.closest('.btn')) set(false); });
  const sync = () => { $('curTitle').textContent = $('fileName').textContent; };
  new MutationObserver(sync).observe($('fileName'), { childList: true, characterData: true, subtree: true }); sync();
}
// metronome rhythm: how each beat is split (durations in 1/12 of a beat); picked from the button beside the tempo
const RHYTHMS = [
  { id:'1', name:'박만', d:[12] }, { id:'2', name:'8분음표', d:[6,6] }, { id:'3', name:'셋잇단음표', d:[4,4,4], tup:3 },
  { id:'4', name:'16분음표', d:[3,3,3,3] }, { id:'d8s', name:'점8분 + 16분', d:[9,3] }, { id:'sd8', name:'16분 + 점8분', d:[3,9] },
  { id:'8ss', name:'8분 + 16분 둘', d:[6,3,3] }, { id:'ss8', name:'16분 둘 + 8분', d:[3,3,6] }, { id:'s8s', name:'16분 + 8분 + 16분', d:[3,6,3] },
  { id:'6', name:'6잇단음표', d:[2,2,2,2,2,2], tup:6 }
];
const curRhythm = () => RHYTHMS.find(r => r.id === String(S.subdiv)) || RHYTHMS[0];
function rhythmOffsets(){ const out = []; let acc = 0; const d = curRhythm().d; for (let i = 0; i < d.length - 1; i++) { acc += d[i]; out.push(acc/12); } return out; }
function rhythmSvg(r){
  const n = r.d.length, step = n > 4 ? 7 : 10, w = 8 + (n-1)*step + 6, lv = (d) => d >= 12 ? 0 : (d === 3 || d === 2) ? 2 : 1;
  const x = (i) => 4 + i*step, sx = (i) => x(i) + 2.4;
  let g = '';
  r.d.forEach((d, i) => { g += `<ellipse cx="${x(i)}" cy="25" rx="3.3" ry="2.4" transform="rotate(-20 ${x(i)} 25)"/><rect x="${sx(i)}" y="8" width="1.3" height="17"/>`; if (d === 9) g += `<circle cx="${x(i)+5.6}" cy="25" r="1.2"/>`; });
  if (n > 1) {
    g += `<rect x="${sx(0)}" y="8" width="${sx(n-1)-sx(0)+1.3}" height="2.6"/>`;
    r.d.forEach((d, i) => { if (lv(d) < 2) return;
      if (i+1 < n && lv(r.d[i+1]) === 2) g += `<rect x="${sx(i)}" y="12.5" width="${sx(i+1)-sx(i)+1.3}" height="2.6"/>`;
      else if (!(i > 0 && lv(r.d[i-1]) === 2)) { const x0 = i === n-1 ? sx(i)-5 : sx(i); g += `<rect x="${x0}" y="12.5" width="6.3" height="2.6"/>`; } });
  }
  if (r.tup) g += `<text x="${(sx(0)+sx(n-1))/2}" y="6" font-size="7.5" font-weight="700" text-anchor="middle">${r.tup}</text>`;
  return `<svg viewBox="0 0 ${w} 30" style="width:${w*0.9}px" aria-hidden="true">${g}</svg>`;
}
function markSub(){
  const r = curRhythm();
  $('rhythmBtn').innerHTML = rhythmSvg(r) + '<span class="rb-caret">▾</span>'; $('rhythmBtn').setAttribute('aria-label', '메트로놈 리듬: ' + r.name + ' (눌러서 바꾸기)');
  $('rhythmBtn').classList.toggle('on', r.id !== '1');
  document.querySelectorAll('#rhythmGrid button').forEach(b => { const on = b.dataset.r === r.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  if ($('nsSub')) $('nsSub').value = r.id;
}
function initSubButtons(){
  const btn = $('rhythmBtn'), pop = $('rhythmPop'), back = $('rhythmBack');
  $('rhythmGrid').innerHTML = RHYTHMS.map(r => `<button type="button" data-r="${r.id}">${rhythmSvg(r)}<small>${r.name}</small></button>`).join('');
  const close = () => { pop.hidden = true; back.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const open = () => {
    pop.hidden = false; back.hidden = false; btn.setAttribute('aria-expanded', 'true');
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 12, r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    let left = Math.min(Math.max(m, r.right - w), vw - m - w), top = r.bottom + 6; if (top + h > vh - m) top = Math.max(m, r.top - h - 6);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  };
  btn.onclick = () => pop.hidden ? open() : close();
  back.onclick = close;
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !pop.hidden) close(); });
  $('rhythmGrid').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; S.subdiv = b.dataset.r; saveSettings(); markSub(); close(); };
  markSub();
}
// phone: tempo, start, metronome/tuner buttons stay on top; example playback and settings move below the tuner
function initPhoneLayout(){
  const ids = ['rangeGroup','freeGroup','metroGroup','demoGroup','moreBtn','settings'];
  const marks = ids.map(id => { const c = document.createComment(id); $(id).before(c); return c; });
  const mq = window.matchMedia('(max-width:700px)');
  const apply = () => {
    if (mq.matches) ids.forEach(id => $('rail2').appendChild($(id)));
    else ids.forEach((id, k) => marks[k].after($(id)));
  };
  if (mq.addEventListener) mq.addEventListener('change', apply); else mq.addListener(apply);
  apply();
}
async function boot(){
  if (window.claude) document.body.classList.add('nomic');
  bindSettings(); initSettingsPopover(); initScoreMenu(); initNotePad(); initSubButtons(); initPhoneLayout(); drawGaugeTicks(); initSongs(); initDock(); initMiniTuner(); bindBars();
  try { pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([$('pdfWorkerSrc').textContent], { type:'text/javascript' })); } catch(e) {}
  initOSMD();
  loadNoScore();
  document.body.classList.remove('booting');   // hide the start-up splash only once the tuner screen is ready
  if (S.transpose) $('transpose').value = S.transpose;
  renderHistory();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch(e) {}
  document.addEventListener('keydown', (ev) => { if (ev.code === 'Space' && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) { ev.preventDefault(); startPractice(); } });
}
// test hooks
window.__coach = { get master(){return master;}, updateTuner, get ctx(){return ctx;}, loadInstrument, instCache, playTone, makeProcessor, yin, detectOnsets, analyzeScore, analyzeFree, analyzeAndReport, get score(){return score;}, S, setLast(s){ lastSession = s; }, buildClicks };
/* ---------- screen layout only: bottom dock, beat info row, score HUD labels (no analysis code here) ---------- */
function initDock(){
  const dock = $('dock'); if (!dock) return;
  const goTab = (id) => $(id).click();
  $('dkTuner').onclick = () => goTab('tabTuner');
  $('dkScore').onclick = () => goTab('tabScore');
  $('dkPlay').onclick = () => { const b = $('playBtn'); if (b && !b.disabled) b.click(); else if (document.body.classList.contains('pick-mode')) flash('먼저 연습할 악보를 골라 주세요.'); };
  $('dkMetro').onclick = () => $('metroBtn').click();
  $('dkLive').onclick = () => $('tunerBtn').click();
  const openSettings = () => { const d = $('settings'); const r = d.closest('.rail'); if (r && !r.classList.contains('open') && getComputedStyle(d).display === 'none') { r.classList.add('open'); d.dataset.dockOpened = '1'; } setTimeout(() => { d.open = true; }, 0); };
  $('hdSet').onclick = () => openModeSheet(openSettings);
  $('settings').addEventListener('toggle', () => { const d = $('settings'); if (!d.open && d.dataset.dockOpened) { delete d.dataset.dockOpened; const r = d.closest('.rail'); if (r) r.classList.remove('open'); } });
  $('hdMenu').onclick = () => $('songsBtn').click();
  // beat card: big BPM (tap to open tempo controls) and meter
  const card = $('beats').closest('.card');
  const info = document.createElement('div'); info.className = 'beat-info';
  info.innerHTML = '<button type="button" class="bi-tempo" id="biTempo" aria-expanded="false"><small>템포</small><b class="num" id="biBpm">80</b><span>BPM</span><i class="bi-caret">▾</i></button><div class="bi-meter"><small>박자</small><b class="num" id="biMeter">4/4</b></div>';
  card.appendChild(info);
  $('biTempo').onclick = () => { const o = card.classList.toggle('ctl-open'); $('biTempo').setAttribute('aria-expanded', o); };
  $('posText').insertAdjacentHTML('beforebegin', '<small class="pos-lab">마디</small>');
  // sound-wave panel: microphone wave on the left, pitch steadiness line on the right
  const wave = document.createElement('div'); wave.className = 'card wave-card'; wave.id = 'waveCard';
  wave.innerHTML = '<canvas id="waveCv" aria-label="소리 모양과 음정 흐름"></canvas><span class="wave-hint" id="waveHint">튜너를 켜면 소리 모양이 보여요</span>';
  card.parentElement.appendChild(wave);
  let showWave = true; try { showWave = localStorage.getItem('practice-coach-ui-wave') !== '0'; } catch(e) {}
  const applyWave = () => { wave.classList.toggle('off', !showWave); $('hdWave').classList.toggle('on', showWave); };
  $('hdWave').onclick = () => { showWave = !showWave; try { localStorage.setItem('practice-coach-ui-wave', showWave ? '1' : '0'); } catch(e) {} applyWave(); };
  applyWave();
  // reference-note keys: their own folding card under the wave panel on the tuner screen
  const padCard = document.createElement('details'); padCard.className = 'card pad-card'; padCard.id = 'padCard';
  padCard.innerHTML = '<summary>기준음 듣기 <small>C · C♯ · D … 누르면 그 음이 나요</small></summary>';
  wave.after(padCard);
  // per-note accuracy card (between the wave panel and the note keys)
  const notes = document.createElement('div'); notes.className = 'card notes-card'; notes.id = 'notesCard';
  notes.innerHTML = '<div class="nc-head" id="ncHead"><b>음별 정확도</b><small id="ncSub">튜너를 켠 동안 낸 음마다</small><button type="button" class="btn sm ghost" id="ncReset">지우기</button><button type="button" class="nc-fold" id="ncFold" aria-expanded="true" aria-label="음별 정확도 접기">▲</button></div><div class="nc-body" id="ncBody"></div>';
  padCard.after(notes);   // order: wave · 기준음 듣기 · 음별 정확도
  let ncOpen = true; try { ncOpen = localStorage.getItem('practice-coach-ui-notes') !== '0'; } catch(e) {}
  const ncSub = () => { if (ncOpen) { $('ncSub').textContent = '튜너를 켠 동안 낸 음마다'; return; } const n = $('nsLiveN'), p = $('nsLiveP'); $('ncSub').textContent = n && n.textContent !== '0' ? `감지 ${n.textContent}음 · 정확 ${p ? p.textContent : '–'}` : '접혀 있어요 — 눌러서 펼치기'; };
  const ncApply = () => { notes.classList.toggle('folded', !ncOpen); $('ncFold').textContent = ncOpen ? '▲' : '▼'; $('ncFold').setAttribute('aria-expanded', ncOpen); $('ncFold').setAttribute('aria-label', ncOpen ? '음별 정확도 접기' : '음별 정확도 펼치기'); ncSub(); };
  $('ncHead').addEventListener('click', (ev) => { if (ev.target.closest('#ncReset')) return; ncOpen = !ncOpen; try { localStorage.setItem('practice-coach-ui-notes', ncOpen ? '1' : '0'); } catch(e) {} ncApply(); });
  ncApply(); setInterval(() => { if (!ncOpen) ncSub(); }, 500);
  const relocate = () => { const body = $('ncBody'); const fresh = ['nsLive','nsNotes'].map(id => [...document.querySelectorAll('#' + id)]);
    fresh.forEach(list => { const outside = list.find(el => !body.contains(el)); if (outside) { list.filter(el => body.contains(el)).forEach(el => el.remove()); body.appendChild(outside); } }); };
  new MutationObserver(relocate).observe($('pdfView'), { childList: true }); relocate();
  $('ncReset').onclick = () => { tunerLog = null; if (tunerSess) tunerSess = { t0: tunerSess.t0, judged: 0, inTol: 0, by: new Map() }; renderLiveNotes(null); setLiveNs('0', '–', '–'); }; card.parentElement.querySelector(':scope > .card:nth-child(3)').classList.add('stat-card'); padCard.appendChild($('tTarget')); padCard.appendChild($('tPad'));
  const hist = new Array(160).fill(null); let lastPush = 0;
  const cv = $('waveCv'), g2 = cv.getContext('2d');
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#34d399';
  const drawWave = (now) => {
    requestAnimationFrame(drawWave);
    if (!document.body.classList.contains('ns-mode') || !showWave || document.hidden) return;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w*dpr)) { cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); }
    g2.setTransform(dpr,0,0,dpr,0,0); g2.clearRect(0,0,w,h);
    const mid = w*0.5, acc = css('--accent'), cy = css('--cyan'), line = css('--line');
    // grid on the right half
    g2.strokeStyle = line; g2.lineWidth = 1; g2.globalAlpha = .6;
    for (let x = mid; x <= w; x += (w-mid)/6) { g2.beginPath(); g2.moveTo(x,0); g2.lineTo(x,h); g2.stroke(); }
    for (let k = 1; k < 4; k++) { const y = h*k/4; g2.beginPath(); g2.moveTo(mid,y); g2.lineTo(w,y); g2.stroke(); }
    g2.globalAlpha = 1;
    // left: live wave (bars)
    const live = analyser && buf && (tunerOnly || session || metro.on);
    $('waveHint').hidden = !!live;
    const bars = 46, bw = mid/bars;
    for (let i = 0; i < bars; i++) {
      let a = 0; if (live) { const seg = Math.floor(buf.length/bars); for (let k = 0; k < seg; k += 4) a = Math.max(a, Math.abs(buf[i*seg+k])); a = Math.min(1, a*6); }
      const bh = Math.max(2, a*h*0.85); const x = i*bw + bw*0.2;
      const grd = g2.createLinearGradient(0, h/2 - bh/2, 0, h/2 + bh/2); grd.addColorStop(0, cy); grd.addColorStop(.5, acc); grd.addColorStop(1, cy);
      g2.fillStyle = grd; g2.globalAlpha = live ? .9 : .25; g2.fillRect(x, h/2 - bh/2, bw*0.6, bh);
    }
    g2.globalAlpha = 1;
    // right: pitch steadiness (cents over time)
    if (now - lastPush > 40) { lastPush = now; hist.shift(); hist.push($('tNote').textContent !== '–' ? clamp(needleC, -50, 50) : null); }
    g2.strokeStyle = acc; g2.lineWidth = 2; g2.shadowColor = acc; g2.shadowBlur = 6; g2.beginPath();
    let pen = false; const step = (w - mid)/(hist.length - 1);
    hist.forEach((c, i) => { const x = mid + i*step; if (c == null) { pen = false; return; } const y = h/2 - (c/50)*(h*0.42); if (!pen) { g2.moveTo(x,y); pen = true; } else g2.lineTo(x,y); });
    g2.stroke(); g2.shadowBlur = 0;
    const lastC = hist[hist.length-1]; if (lastC != null) { g2.fillStyle = acc; g2.beginPath(); g2.arc(w - 3, h/2 - (lastC/50)*(h*0.42), 3.5, 0, 7); g2.fill(); }
    // centre line
    g2.fillStyle = acc; g2.shadowColor = acc; g2.shadowBlur = 8; g2.fillRect(mid - 1, 0, 2, h); g2.shadowBlur = 0;
  };
  requestAnimationFrame(drawWave);
  // words inside the dial: "A4 = 440.0 Hz" and "정확해요 (+3 cents)"
  const STAT = { ok:'정확해요', near:'거의 맞아요', sharp:'높아요', flat:'낮아요', wait:'소리를 기다리는 중', quiet:'소리가 작아요 — 악기에 더 가까이', off:'아래 (•) 튜너 켜기를 누르세요', demo:'예시 음', '':'' };
  const sync = () => {
    const b = $('playBtn'), stop = b.classList.contains('stop');
    $('dkPlay').classList.toggle('stop', stop); $('dkPlayLab').textContent = stop ? '정지' : '연습 시작';
    $('dkPlay').classList.toggle('off', document.body.classList.contains('pick-mode'));
    $('dkMetro').classList.toggle('on', metro.on);
    const tOn = $('tunerBtn').classList.contains('on'); $('dkLive').classList.toggle('on', tOn); $('dkLiveLab').textContent = tOn ? '튜너 끄기' : '튜너 켜기';
    $('dkTuner').classList.toggle('on', $('tabTuner').classList.contains('on'));
    $('biBpm').textContent = $('bpm').value || S.bpm;
    $('biMeter').textContent = noScore ? ($('freeMeter').value || '4/4') : (scoreMeterText() || '');
    $('a4Line').textContent = `A4 = ${S.a4} Hz`;
    const note = $('tNote').textContent, k = $('tStatus').dataset.k || '';
    $('gLine1').textContent = note && note !== '–' ? `${note}${$('tOct').textContent} = ${$('tHz').textContent}` : `A4 = ${S.a4} Hz`;
    const c = Math.round(needleC);
    const pk = PITCH_COL[k] ? k : '';
    $('gLine2').textContent = pk ? `${STAT[k]} (${c > 0 ? '+' + c : c} cents)` : (STAT[k] != null ? STAT[k] : '');
    $('gLine2').setAttribute('fill', pk ? PITCH_COL[pk] : 'var(--ink-3)');
    $('gNeedle').classList.toggle('live', !!(note && note !== '–'));
  };
  const scoreMeterText = () => { const t = ($('scoreInfo').textContent || '').match(/(\d+\/\d+)/); return t ? t[1] : ''; };
  setInterval(sync, 120); sync();
  // tuner screen: tempo / meter / metronome controls live inside the beat card instead of the top box
  const box = document.createElement('div'); box.className = 'ns-ctl'; box.id = 'nsCtl'; card.appendChild(box);
  const moveIds = ['tempoGroup', 'freeGroup', 'metroGroup', 'metroBtn', 'tunerBtn'];
  let marks = null;
  const place = () => {
    const on = document.body.classList.contains('ns-mode');
    if (on && !marks) { marks = moveIds.map(id => { const el = $(id), c = document.createComment('ns-' + id); el.before(c); box.appendChild(el); return [c, el]; }); }
    else if (!on && marks) { marks.forEach(([c, el]) => { c.after(el); c.remove(); }); marks = null; }
  };
  new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ['class'] }); place();
  // tablet/phone score screen: the floating feedback box steps aside while reading the results below
  if ('IntersectionObserver' in window) { const seen = new Set(); const io = new IntersectionObserver((es) => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); document.body.classList.toggle('rep-view', seen.size > 0); }, { threshold: 0, rootMargin: '0px 0px -45% 0px' }); ['report','history'].forEach(id => $(id) && io.observe($(id))); }
}

/* ---------- report: overall score card + beat timeline (display only) ---------- */
function renderRepExtras(R, pitchAcc, rhythmAcc, s){
  const rep = $('report'); if (!rep) return;
  let hero = $('repHero');
  if (!hero) { hero = document.createElement('div'); hero.id = 'repHero'; hero.className = 'rep-hero'; $('tiles').before(hero); }
  const overall = Math.round(rhythmAcc == null ? pitchAcc : (pitchAcc + rhythmAcc) / 2);
  const col = (v) => v == null ? 'var(--ink-3)' : v >= 85 ? 'var(--good)' : v >= 65 ? 'var(--warn)' : 'var(--bad)';
  const C = 2*Math.PI*52, word = overall >= 90 ? '아주 좋아요' : overall >= 75 ? '좋아요' : overall >= 55 ? '조금 더 연습해요' : '천천히 다시 해 봐요';
  // per-note flow: one bar per note, up = high / late, coloured by result
  const W = 600, H = 70, n = R.length, bw = W / Math.max(n, 1);
  const bars = R.map((r, i) => {
    const c = r.cents != null ? clamp(r.cents, -50, 50) : 0, h = r.missed ? 4 : Math.max(4, Math.abs(c) / 50 * (H/2 - 4) + 4);
    const y = c >= 0 ? H/2 - h : H/2, fill = r.verdict === 'good' ? 'var(--good)' : r.verdict === 'warn' ? 'var(--warn)' : 'var(--bad)';
    return `<rect x="${(i*bw + bw*0.18).toFixed(1)}" y="${(r.missed ? H/2-2 : y).toFixed(1)}" width="${Math.max(1.5, bw*0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${fill}" opacity="${r.missed ? .35 : .9}"/>`;
  }).join('');
  hero.innerHTML = `<div class="rh-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rh-bg"/><circle cx="60" cy="60" r="52" class="rh-fg" style="stroke:${col(overall)};stroke-dasharray:${(C*overall/100).toFixed(1)} ${C.toFixed(1)}"/></svg>
      <div class="rh-num"><b class="num">${overall}<small>%</small></b><span>정확도</span></div></div>
    <div class="rh-body"><div class="rh-word">${word}</div>
      <div class="rh-badges"><span class="rh-b" style="--c:${col(pitchAcc)}">음정 <b class="num">${pitchAcc}%</b></span><span class="rh-b" style="--c:${col(rhythmAcc)}">박자 <b class="num">${rhythmAcc == null ? '–' : rhythmAcc + '%'}</b></span></div>
      <div class="rh-flow"><span>음마다 음정 (위 = 높게, 아래 = 낮게)</span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" y1="${H/2}" x2="${W}" y2="${H/2}" class="rh-mid"/>${bars}</svg></div></div>`;
  // beat timeline: each note's start, early (rush) below the line, late (drag) above
  let tl = $('beatTimeline');
  if (!tl) { tl = document.createElement('div'); tl.id = 'beatTimeline'; tl.className = 'panel beat-tl'; const cols = rep.querySelector('.cols'); cols.after(tl); }
  const T = R.filter(r => r.err != null);
  if (!T.length) { tl.hidden = true; return; }
  tl.hidden = false;
  const TW = 600, TH = 150, mid = TH/2, lim = Math.max(150, S.tolMs*2), py = (e) => mid - clamp(e, -lim, lim) / lim * (mid - 12);
  const step = TW / Math.max(T.length, 1), rush = T.filter(r => r.err < -S.tolMs).length, drag = T.filter(r => r.err > S.tolMs).length;
  const dots = T.map((r, i) => { const x = (i + .5) * step, y = py(r.err), k = Math.abs(r.err) <= S.tolMs ? 'var(--good)' : r.err < 0 ? 'var(--sharp)' : 'var(--flat)';
    return `<line x1="${x.toFixed(1)}" y1="${mid}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${k}" stroke-width="2" opacity=".45"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${k}"><title>${r.measure ?? ''}마디 ${midiName(r.written)} · ${fmtSigned(r.err)}ms</title></circle>`; }).join('');
  tl.innerHTML = `<h3>박자 타임라인</h3><div class="cap">음이 시작된 순간을 차례대로. 가운데 띠 안이면 정확, 아래는 <b style="color:var(--sharp)">서두름(빨리)</b>, 위는 <b style="color:var(--flat)">끌림(늦게)</b>.</div>
    <div class="tl-sum"><span><i style="background:var(--good)"></i>정확 ${T.length - rush - drag}</span><span><i style="background:var(--sharp)"></i>서두름 ${rush}</span><span><i style="background:var(--flat)"></i>끌림 ${drag}</span></div>
    <div class="tl-wrap"><span class="tl-lab up">늦게</span><span class="tl-lab dn">빨리</span><svg viewBox="0 0 ${TW} ${TH}" preserveAspectRatio="none" role="img" aria-label="박자 타임라인">
      <rect x="0" y="${py(S.tolMs).toFixed(1)}" width="${TW}" height="${(py(-S.tolMs) - py(S.tolMs)).toFixed(1)}" class="tl-band"/><line x1="0" y1="${mid}" x2="${TW}" y2="${mid}" class="tl-mid"/>${dots}</svg></div>`;
}

/* ---------- 악기별 맞춤 모드 (settings sheet in the mockup style) ---------- */
let modeSheetBuilt = false;
function openModeSheet(openDetail){
  if (!modeSheetBuilt) buildModeSheet(openDetail);
  syncModeSheet(); $('modeSheet').hidden = false; document.body.classList.add('sheet-open');
}
function closeModeSheet(){ $('modeSheet').hidden = true; document.body.classList.remove('sheet-open'); }
const MS_TRANS = [['0','C 악기','피아노·플루트·바이올린'],['-2','B♭','트럼펫·클라리넷'],['-7','F','호른'],['-9','E♭','알토 색소폰'],['-14','B♭ 테너','테너 색소폰'],['-21','E♭ 바리톤','바리톤 색소폰'],['-3','A','A 클라리넷'],['3','E♭ 소','E♭ 클라리넷'],['12','8va','피콜로'],['-12','8vb','콘트라베이스·기타']];
function buildModeSheet(openDetail){
  modeSheetBuilt = true;
  const ic = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const el = document.createElement('div'); el.id = 'modeSheet'; el.className = 'mode-sheet'; el.hidden = true;
  el.innerHTML = `<div class="ms-box" role="dialog" aria-label="악기별 맞춤 모드">
    <div class="ms-head"><button type="button" class="hd-btn ms-x" id="msClose" aria-label="닫기">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button><b>악기별 맞춤 모드</b><button type="button" class="btn primary sm" id="msDone">완료</button></div>
    <p class="ms-lead">관악기와 현악기에 맞춰 소리를 듣는 방법을 바꿔요.</p>
    <div class="ms-card ms-row"><span class="ms-ic">${ic('<path d="M3 12h11M14 8v8M14 12h7M18 9v6"/>')}</span><div class="ms-t"><b>트롬본·금관 슬라이드 거르기</b><small>슬라이드를 움직이거나 글리산도로 미끄러지는 중간 음은 세지 않고, 도착한 음만 판정해요.</small></div><button type="button" class="ms-sw" id="msGlide" role="switch" aria-label="트롬본·금관 슬라이드 거르기"><i></i></button></div>
    <div class="ms-card ms-row"><span class="ms-ic">${ic('<circle cx="12" cy="12" r="3"/><path d="M6.5 6.5a8 8 0 0 0 0 11M17.5 6.5a8 8 0 0 1 0 11"/>')}</span><div class="ms-t"><b>주변 소리 거르기</b><small>사람이 많은 곳에서 켜요. 주변 소리 크기를 2초 재고, 그보다 확실히 큰 소리(휴대폰 가까이에 있는 내 악기)만 들어요.</small></div><button type="button" class="ms-sw" id="msNear" role="switch" aria-label="주변 소리 거르기"><i></i></button></div>
    <div class="ms-card"><div class="ms-row"><span class="ms-ic">${ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>')}</span><div class="ms-t"><b>마이크 감도</b><small>옆 사람 소리나 말소리까지 잡히면 낮춰요. 너무 낮추면 작게 부는 내 소리도 안 잡힐 수 있어요.</small></div></div>
      <div class="ms-seg" id="msGate" role="radiogroup" aria-label="마이크 감도"><button type="button" data-v="0.004">높음</button><button type="button" data-v="0.008">보통</button><button type="button" data-v="0.018">낮음</button><button type="button" data-v="0.04">아주 낮음</button></div></div>
    <div class="ms-card"><div class="ms-row"><span class="ms-ic">${ic('<path d="M2 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0"/>')}</span><div class="ms-t"><b>현악기 비브라토 중심음 모드</b><small>비브라토는 흔들림의 가운데 음으로 판정하고, 처음 짚은 자리와 음을 찾는 데 걸린 시간도 따로 봐요.</small></div></div>
      <div class="ms-seg" id="msString" role="radiogroup" aria-label="현악기 모드"><button type="button" data-v="auto">자동</button><button type="button" data-v="on">항상 켜기</button><button type="button" data-v="off">끄기</button></div></div>
    <div class="ms-card"><div class="ms-row"><span class="ms-ic">${ic('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>')}</span><div class="ms-t"><b>이조 악기</b><small>악보에 적힌 음과 실제 울리는 음이 다른 악기는 여기서 골라요. 악보 파일에 이조 정보가 있으면 자동으로 맞춰요.</small></div></div>
      <div class="ms-chips" id="msTrans">${MS_TRANS.map(([v,a,b]) => `<button type="button" data-v="${v}"><b>${a}</b><small>${b}</small></button>`).join('')}</div></div>
    <div class="ms-card"><div class="ms-row"><span class="ms-ic">${ic('<path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16l3-6"/>')}</span><div class="ms-t"><b>기준음</b><small>합주에서 맞추는 A 음 높이예요.</small></div>
      <div class="ms-a4"><button type="button" class="btn sm" id="msA4Down" aria-label="1Hz 내리기">−</button><b class="num" id="msA4">440</b><span>Hz</span><button type="button" class="btn sm" id="msA4Up" aria-label="1Hz 올리기">+</button></div></div>
      <div class="ms-seg ms-a4q" id="msA4Quick"><button type="button" data-v="440">440</button><button type="button" data-v="441">441</button><button type="button" data-v="442">442</button><button type="button" data-v="443">443</button></div></div>
    <div class="ms-card"><div class="ms-row"><span class="ms-ic">${ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>')}</span><div class="ms-t"><b>언어 · Language</b></div></div>
      <select class="inp ms-lang" id="msLang" aria-label="Language" data-no-i18n>${langOptions()}</select></div>
    <div class="ms-sub">빠른 연습 · 점검</div>
    <div class="ms-grid">
      <button type="button" data-go="tuner">${ic('<path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16l3-6"/><circle cx="12" cy="16" r="1.3" class="fill"/>')}<span>튜너</span></button>
      <button type="button" data-go="wave">${ic('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/>')}<span>소리 모양</span></button>
      <button type="button" data-go="etude">${ic('<path d="M4 18h4V14h4v-4h4V6h4"/>')}<span>음계·음정 연습곡</span></button>
      <button type="button" data-go="metro">${ic('<path d="M9 3h6l3 18H6z"/><path d="M12 15l5-8"/>')}<span>박자 맞추기</span></button>
      <button type="button" data-go="hist">${ic('<path d="M4 19V5M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>')}<span>연습 기록</span></button>
      <button type="button" data-go="detail">${ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>')}<span>자세한 설정</span></button>
    </div>
    <p class="ms-foot">이어폰으로 박자기를 들으면 클릭 소리가 마이크에 섞이지 않아 더 정확해요. 모든 소리는 이 기기 안에서만 분석하고, 녹음하거나 어디로 보내지 않아요.</p>
  </div>`;
  document.body.appendChild(el);
  const fire = (id, v) => { const t = $(id); if (t.type === 'checkbox') t.checked = v; else t.value = v; t.dispatchEvent(new Event('change')); syncModeSheet(); };
  el.addEventListener('click', (ev) => { if (ev.target === el) closeModeSheet(); });
  $('msClose').onclick = closeModeSheet; $('msDone').onclick = closeModeSheet;
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !el.hidden) closeModeSheet(); });
  $('msGlide').onclick = () => fire('glideFilter', !S.glideFilter);
  $('msNear').onclick = () => fire('nearOnly', !S.nearOnly);
  $('msGate').onclick = (ev) => { const b = ev.target.closest('button'); if (b) fire('gate', b.dataset.v); };
  $('msString').onclick = (ev) => { const b = ev.target.closest('button'); if (b) fire('stringMode', b.dataset.v); };
  $('msTrans').onclick = (ev) => { const b = ev.target.closest('button'); if (b) fire('transpose', b.dataset.v); };
  $('msA4Quick').onclick = (ev) => { const b = ev.target.closest('button'); if (b) fire('a4', b.dataset.v); };
  $('msLang').onchange = (ev) => setLang(ev.target.value);
  $('msA4Down').onclick = () => fire('a4', Math.max(415, S.a4 - 1)); $('msA4Up').onclick = () => fire('a4', Math.min(450, S.a4 + 1));
  el.querySelector('.ms-grid').onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const go = b.dataset.go; closeModeSheet();
    const toTuner = () => { if (!document.body.classList.contains('ns-mode')) $('tabTuner').click(); };
    if (go === 'tuner') { toTuner(); if (!$('tunerBtn').classList.contains('on')) setTimeout(() => $('tunerBtn').click(), 60); }
    else if (go === 'wave') { toTuner(); setTimeout(() => { const w = $('waveCard'); if (w && w.classList.contains('off')) $('hdWave').click(); if (w) w.scrollIntoView({ behavior:'smooth', block:'center' }); }, 80); }
    else if (go === 'etude') openDrawer('builtin');
    else if (go === 'metro') { toTuner(); setTimeout(() => { if (!metro.on) $('metroBtn').click(); }, 60); }
    else if (go === 'hist') { const h = $('history'); if (h && h.offsetParent) h.scrollIntoView({ behavior:'smooth', block:'start' }); else { $('tabScore').click(); setTimeout(() => { const h2 = $('history'); if (h2 && h2.offsetParent) h2.scrollIntoView({ behavior:'smooth', block:'start' }); }, 400); } }
    else if (go === 'detail') openDetail();
  };
}
function syncModeSheet(){
  if (!modeSheetBuilt) return;
  $('msGlide').classList.toggle('on', !!S.glideFilter); $('msGlide').setAttribute('aria-checked', !!S.glideFilter);
  $('msGate').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === +S.gate));
  $('msNear').classList.toggle('on', !!S.nearOnly); $('msNear').setAttribute('aria-checked', !!S.nearOnly);
  $('msString').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S.stringMode));
  $('msTrans').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === +S.transpose));
  $('msA4').textContent = S.a4;
  $('msLang').value = savedLang();
  $('msA4Quick').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === +S.a4));
}


/* ---------- mini tuner on top of the score (shows the same values as the big tuner) ---------- */
function updateMiniTuner(voiced, target){
  const mt = $('miniTuner'); if (!mt) return;
  const note = $('tNote').textContent, has = voiced && note && note !== '–';
  $('mtNote').textContent = has ? note + $('tOct').textContent : '–';
  const c = Math.round(needleC), col = has ? pitchCol(needleC) : 'var(--ink-3)';
  $('mtCents').textContent = has ? fmtSigned(c) + 'c' : '±0c'; $('mtCents').style.color = has ? col : '';
  const n = $('mtNeedle'); n.style.left = (50 + clamp(has ? needleC : 0, -50, 50)) + '%'; n.style.background = col;
  mt.dataset.k = has ? pitchKey(needleC) : '';
  if (target != null) $('mtTarget').textContent = midiName(target - S.transpose);
  else if (mode === 'score') $('mtTarget').textContent = '–';
}
function initMiniTuner(){
  const mt = $('miniTuner'); if (!mt) return;
  let open = true; try { open = localStorage.getItem('practice-coach-ui-minituner') !== '0'; } catch(e) {}
  const apply = () => { mt.classList.toggle('folded', !open); $('mtFold').textContent = open ? '▲' : '▼'; $('mtFold').setAttribute('aria-expanded', open); $('mtFold').setAttribute('aria-label', open ? '미니 튜너 접기' : '미니 튜너 펼치기'); document.body.classList.toggle('mt-open', open); };
  $('mtFold').onclick = () => { open = !open; try { localStorage.setItem('practice-coach-ui-minituner', open ? '1' : '0'); } catch(e) {} apply(); };
  mt.addEventListener('click', (ev) => { if (!open && ev.target !== $('mtFold')) $('mtFold').click(); });
  apply();
  // wide screens (≥1200px): score can take the whole width; the mini tuner on top then does the tuner's job
  const wb = $('wideBtn');
  if (wb) {
    let wide = true; try { wide = localStorage.getItem('practice-coach-ui-wide') !== '0'; } catch(e) {}
    const applyWide = () => { document.body.classList.toggle('score-wide', wide); wb.setAttribute('aria-pressed', wide); wb.textContent = wide ? '▤ 튜너 칸 보기' : '⇔ 악보 넓게'; wb.title = wide ? '오른쪽 튜너·박 칸을 다시 보여요' : '오른쪽 튜너 칸을 숨기고 악보를 넓게 봐요'; };
    const fs = $('fsBtn'), fsEl = document.documentElement;
    if (fs && (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen)) {
      document.body.classList.add('can-fs');
      const fsNow = () => document.fullscreenElement || document.webkitFullscreenElement;
      const fsLab = () => { fs.textContent = fsNow() ? '⤡ 전체 화면 끝' : '⤢ 전체 화면'; fs.classList.toggle('on', !!fsNow()); };
      fs.onclick = () => { try { if (fsNow()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); } catch(e) {} };
      document.addEventListener('fullscreenchange', fsLab); document.addEventListener('webkitfullscreenchange', fsLab); fsLab();
    }
    const rm = $('railMore');
    if (rm) rm.onclick = () => { const o = document.body.classList.toggle('demo-open'); rm.textContent = o ? '접기 ▴' : '더보기 ▾'; rm.setAttribute('aria-expanded', o); };
    wb.onclick = () => { wide = !wide; try { localStorage.setItem('practice-coach-ui-wide', wide ? '1' : '0'); } catch(e) {} applyWide(); };
    applyWide();
  }
  // listening (practice or tuner on) → bright; otherwise "대기 중"
  setInterval(() => { const live = !!(tunerOnly || (session && !session.demo)); mt.classList.toggle('idle', !live); if (!live) updateMiniTuner(false, null); }, 200);
  // wide screens: hide while the big tuner is on screen
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { es.forEach(e => document.body.classList.toggle('big-tuner-seen', e.isIntersecting)); }).observe($('gauge'));
}

boot();
})();

