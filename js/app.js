/**
 * Lógica principal del Campus Virtual.
 * Estructurada por responsabilidades para facilitar su migración a componentes Angular.
 */
const N = INSTITUTION_NAME;
const IMG = CREST_SRC;
const S = INITIAL_STUDENTS;
const TODOS = INITIAL_TODOS;
const IC = ICONS;

let LOG = [];
let tab = 'home';
let rol = 'dir';
let me = 0;
let Q = '';
let fRisk = 'all';
let fCurso = 'all';
let openCurso = null;
let modalIdx = null;
let popOpen = false;

/* ==================== Utilidades y Servicio de Riesgo ==================== */
function esc(str) {
  return String(str).replace(/[&<>"']/g, m => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
  ));
}

function ic(k) {
  return '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>';
}

function tabs() {
  const m = ['msgs', 'bell', 'Mensajes', LOG.length];
  if (rol === 'est') return [['yo', 'cap', 'Mi resumen']];
  if (rol === 'pro') return [['asis', 'check', 'Asistencia'], ['home', 'home', 'Alertas'], m];
  return [['home', 'home', 'Inicio'], ['curso', 'chart', 'Por curso'], ['asis', 'check', 'Asistencia'], m];
}

function risk(s) {
  const f = [];
  let l = 0;
  if (s.p < 3) { f.push('Promedio ' + s.p.toFixed(1) + ' (bajo 3.0)'); l = 2; }
  else if (s.p < 3.5) { f.push('Promedio ' + s.p.toFixed(1) + ' en observación'); l = 1; }
  if (s.a < 80) { f.push('Asistencia ' + s.a + '%'); l = 2; }
  else if (s.a < 90) { f.push('Asistencia ' + s.a + '%'); l = Math.max(l, 1); }
  if (s.c >= 3) { f.push(s.c + ' faltas seguidas'); l = 2; }
  else if (s.c === 2) { f.push('2 faltas seguidas'); l = Math.max(l, 1); }
  return { l, f };
}

function hora() {
  return new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.setAttribute('role', 'status');
  d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3200);
}

/* ==================== Acciones y Simulador WhatsApp ==================== */
function send(s, t, tipo, dir) {
  LOG.unshift({
    to: s.ac,
    tel: s.tel,
    est: s.n,
    idx: S.indexOf(s),
    txt: t,
    t: hora(),
    tipo: tipo,
    dir: dir || 'out'
  });
  if ((dir || 'out') === 'out') toast('✓ WhatsApp enviado a ' + s.ac);
  else toast('💬 Respuesta recibida de ' + s.ac);
}

function marcar(i, v) {
  const s = S[i];
  if (s.hoy === v) return;
  if (v === 'A') {
    s.hoy = 'A';
    s.c++;
    s.a = Math.max(0, s.a - 2);
    send(s, 'Hola ' + s.ac + ', le escribimos de la ' + N + '. Le informamos que ' + s.n + ' (' + s.g + ') no asistió hoy a clases. Si hay una justificación, responda este mensaje. Gracias por su apoyo.', 'Inasistencia');
  } else {
    if (s.hoy === 'A') {
      s.c = Math.max(0, s.c - 1);
      s.a = Math.min(100, s.a + 2);
    }
    s.hoy = v;
  }
  draw();
}

function marcarRestantes() {
  let count = 0;
  getFiltered().forEach(i => {
    if (S[i].hoy === null) { S[i].hoy = 'P'; count++; }
  });
  if (count) toast('✓ ' + count + ' estudiantes marcados como Presente');
  draw();
}

function simularRespuesta() {
  const lastOut = LOG.find(m => m.dir === 'out');
  if (!lastOut) return;
  const s = S[lastOut.idx >= 0 ? lastOut.idx : 0];
  s.hoy = 'J';
  s.c = Math.max(0, s.c - 1);
  send(s, 'Buenos días profe, soy ' + s.ac + '. ' + s.n.split(' ')[0] + ' amaneció con malestar general, mañana lleva la excusa médica. Gracias por avisar.', 'Justificación recibida', 'in');
  draw();
}

function avisar(i) {
  const s = S[i], x = risk(s);
  send(s, 'Hola ' + s.ac + ', desde la ' + N + ' queremos acompañar a ' + s.n + '. Detectamos: ' + x.f.join(', ') + '. Le invitamos a agendar una cita con orientación escolar.', 'Alerta de riesgo');
  draw();
}

function setQ(val) {
  Q = val;
  const el = document.getElementById('q');
  if (el && el.value !== val) el.value = val;
  document.getElementById('qClr').style.display = Q ? 'grid' : 'none';
  draw();
}

function getFiltered() {
  const q = Q.trim().toLowerCase();
  return S.map((_, i) => i).filter(i => {
    const s = S[i];
    if (fCurso !== 'all' && s.g !== fCurso) return false;
    if (q && !s.n.toLowerCase().includes(q) && !s.g.toLowerCase().includes(q) && !s.ac.toLowerCase().includes(q)) return false;
    return true;
  });
}

function cursos() {
  return [...new Set(S.map(s => s.g))].sort();
}

function exportCSV() {
  const rows = [['Estudiante', 'Curso', 'Promedio', 'Asistencia %', 'Faltas seguidas', 'Riesgo', 'Acudiente', 'Telefono']];
  S.forEach(s => {
    const x = risk(s);
    rows.push([s.n, s.g, s.p.toFixed(1), s.a, s.c, x.l === 2 ? 'Alto' : x.l === 1 ? 'Medio' : 'Bajo', s.ac, s.tel]);
  });
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'reporte-campus-gvc.csv';
  a.click();
  toast('✓ Reporte CSV descargado');
}

/* ==================== Tema, Popover, Pendientes y Modal ==================== */
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const isDark = cur === 'dark' || (!cur && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
  updateThemeBtn();
}

function updateThemeBtn() {
  const cur = document.documentElement.getAttribute('data-theme');
  const isDark = cur === 'dark' || (!cur && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.getElementById('themeBtn').innerHTML = ic(isDark ? 'sun' : 'moon');
}

function togglePop(e) {
  e.stopPropagation();
  popOpen = !popOpen;
  renderPop();
}

function renderPop() {
  const el = document.getElementById('pop');
  if (!popOpen) { el.style.display = 'none'; return; }
  const R = S.map(risk);
  const altos = S.map((s, i) => ({ s, i, x: R[i] })).filter(o => o.x.l === 2);
  el.style.display = 'block';
  el.innerHTML = '<h4><span>Alertas prioritarias (' + altos.length + ')</span><button class="fbtn" onclick="popOpen=false;renderPop()">Cerrar</button></h4>'
    + (altos.length ? altos.map(o =>
      '<div class="pop-it" onclick="popOpen=false;renderPop();openModal(' + o.i + ')"><b>' + esc(o.s.n) + '</b> · ' + o.s.g + '<br><small style="color:var(--hi)">' + o.x.f.join(' · ') + '</small></div>'
    ).join('') : '<div style="font-size:13px;color:var(--mut)">Sin alertas críticas activas.</div>');
}

function toggleTodo(id, e) {
  const t = TODOS.find(x => x.id === id);
  if (!t) return;
  if (e.target.closest('.td-chk')) {
    t.done = !t.done;
    draw();
    return;
  }
  if (t.go) {
    if (rol === 'est') rol = 'dir';
    tab = t.go;
    if (t.rf) fRisk = t.rf;
    document.getElementById('rol').value = rol;
    draw();
  }
}

function openModal(i) { modalIdx = i; renderModal(); }
function closeModal() { modalIdx = null; document.getElementById('modalRoot').innerHTML = ''; }

function sendCustomMsg(i) {
  const s = S[i], txt = document.getElementById('mTxt').value.trim();
  if (!txt) return;
  send(s, txt, 'Mensaje directo');
  closeModal();
  draw();
}

function agendarCita(i) {
  const s = S[i], dt = document.getElementById('mCita').value;
  if (!dt) { toast('Seleccione fecha y hora para la cita'); return; }
  s.cita = dt;
  const fStr = new Date(dt).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  send(s, 'Hola ' + s.ac + ', confirmamos cita con orientación escolar para acompañar a ' + s.n + ' el ' + fStr + '. ¡Los esperamos!', 'Cita agendada');
  TODOS.unshift({ id: 'c' + Date.now(), txt: 'Cita: ' + s.n.split(' ')[0] + ' (' + fStr + ')', col: '#7a3fd1', done: false, go: 'msgs' });
  closeModal();
  draw();
}

function renderModal() {
  const root = document.getElementById('modalRoot');
  if (modalIdx === null) { root.innerHTML = ''; return; }
  const s = S[modalIdx], x = risk(s);
  const defMsg = 'Hola ' + s.ac + ', le saludamos de la ' + N + '. Queremos conversar sobre el proceso de ' + s.n + ' (' + s.g + ').';
  const defDt = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  root.innerHTML = '<div class="modal-bg" onclick="if(event.target===this)closeModal()">'
    + '<div class="modal" role="dialog" aria-modal="true" aria-label="Ficha de ' + esc(s.n) + '">'
    + '<button class="modal-x" onclick="closeModal()" aria-label="Cerrar">✕</button>'
    + '<div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">'
    + '<div class="av l' + x.l + '" style="width:52px;height:52px;font-size:17px">' + s.n.split(' ').map(w => w[0]).slice(0, 2).join('') + '</div>'
    + '<div><h3 style="margin:0;font-size:20px">' + esc(s.n) + '</h3><div style="color:var(--mut);font-size:13.5px">Curso ' + s.g + ' · Acudiente: <b>' + esc(s.ac) + '</b> (' + esc(s.tel) + ')</div></div></div>'
    + '<div class="chips" style="margin-bottom:14px">' + (x.f.length ? x.f.map(f => '<span class="chip ' + (x.l === 2 ? 'hi' : 'mid') + '">' + f + '</span>').join('') : '<span class="chip ok">Desempeño adecuado</span>')
    + (s.cita ? '<span class="chip">📅 Cita: ' + new Date(s.cita).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) + '</span>' : '') + '</div>'
    + '<div class="kp" style="grid-template-columns:repeat(3,1fr);margin:0 0 16px">'
    + '<div class="k"><div><b>' + s.p.toFixed(1) + '</b><span>Promedio</span></div></div>'
    + '<div class="k"><div><b>' + s.a + '%</b><span>Asistencia</span></div></div>'
    + '<div class="k' + (s.c >= 2 ? ' h' : '') + '"><div><b>' + s.c + '</b><span>Faltas seguidas</span></div></div></div>'
    + '<b style="font-size:13.5px">Desempeño por asignatura</b><div class="subj">'
    + MATERIAS.map((m, idx) => {
      const v = s.mat[idx], pct = Math.min(100, Math.round(v * 20)), col = v < 3 ? 'var(--hi)' : v < 3.5 ? 'var(--mid)' : 'var(--g)';
      return '<div class="subj-it"><div class="subj-top"><span>' + m + '</span><span style="color:' + col + '">' + v.toFixed(1) + '</span></div><div class="subj-bar"><i style="width:' + pct + '%;background:' + col + '"></i></div></div>';
    }).join('') + '</div>'
    + '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">'
    + '<b style="font-size:13.5px">Enviar mensaje por WhatsApp</b>'
    + '<textarea id="mTxt" rows="2">' + esc(defMsg) + '</textarea>'
    + '<div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="pill s" onclick="sendCustomMsg(' + modalIdx + ')">Enviar WhatsApp</button></div></div>'
    + '<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)">'
    + '<b style="font-size:13.5px">Agendar cita con orientación escolar</b>'
    + '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">'
    + '<input type="datetime-local" id="mCita" value="' + defDt + '" style="margin:0;flex:1">'
    + '<button class="pill s o" onclick="agendarCita(' + modalIdx + ')">Agendar y notificar</button></div></div>'
    + '</div></div>';
}

/* ==================== Componentes de Vista ==================== */
function phone() {
  const L = LOG.slice(0, 5).reverse();
  const hasOut = LOG.some(m => m.dir === 'out');
  return '<div class="phone" aria-label="Vista previa de WhatsApp Business">'
    + '<div class="ph-h"><div class="ph-av">WA</div><div><b>' + N + '</b><br><small style="opacity:.75">WhatsApp Business · En línea</small></div></div>'
    + '<div class="ph-b">'
    + (L.length
      ? L.map(m => '<div class="bub ' + (m.dir === 'in' ? 'in' : '') + '">' + esc(m.txt) + '<small>' + (m.dir === 'in' ? esc(m.to) : 'Para ' + esc(m.tel)) + ' · ' + m.t + (m.dir === 'out' ? ' ✓✓' : '') + '</small></div>').join('')
      : '<div class="em">Marque una inasistencia o envíe una alerta y verá la conversación en tiempo real aquí.</div>')
    + '</div>'
    + (hasOut ? '<div class="ph-sim"><button onclick="simularRespuesta()">💬 Simular respuesta del acudiente</button></div>' : '')
    + '</div>';
}

function cal() {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  const f = (new Date(y, m, 1).getDay() + 6) % 7, d = new Date(y, m + 1, 0).getDate();
  let h = '<h3>' + n.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }) + '</h3><div class="gr">'
    + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => '<u>' + x + '</u>').join('');
  for (let i = 0; i < f; i++) h += '<span></span>';
  for (let i = 1; i <= d; i++) {
    const hasEv = S.some(s => s.cita && new Date(s.cita).getDate() === i);
    h += '<b class="' + (i === n.getDate() ? 'hoy' : '') + (hasEv ? ' ev' : '') + '">' + i + '</b>';
  }
  return h + '</div>';
}

function coursePills() {
  return '<div class="fbar"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">Curso:</span>'
    + ['all', ...cursos()].map(c =>
      '<button class="fbtn ' + (fCurso === c ? 'on' : '') + '" onclick="fCurso=\'' + c + '\';draw()">' + (c === 'all' ? 'Todos' : c) + '</button>'
    ).join('') + '</div>';
}

function draw() {
  const R = S.map(risk);
  const alto = R.filter(x => x.l === 2).length;
  const aus = S.filter(s => s.hoy === 'A').length;
  const idxList = getFiltered();
  let h = '';

  document.getElementById('nav').innerHTML = tabs().map(t =>
    '<button class="nv ' + (tab === t[0] ? 'on' : '') + '" onclick="tab=\'' + t[0] + '\';draw()">' + ic(t[1]) + '<span>' + t[2] + '</span>' + (t[3] !== undefined ? '<span class="nb">' + t[3] + '</span>' : '') + '</button>'
  ).join('');
  document.getElementById('cal').innerHTML = cal();
  document.getElementById('bd').textContent = alto;
  const L = { dir: ['Rectoría', 'RE'], pro: ['Docente', 'DC'], est: ['Estudiante', 'ES'] }[rol];
  document.getElementById('mn').textContent = L[0];
  document.getElementById('mav').textContent = L[1];
  document.getElementById('td').innerHTML = TODOS.map(t =>
    '<div class="td ' + (t.done ? 'done' : '') + '" onclick="toggleTodo(\'' + t.id + '\',event)"><span class="td-chk">' + (t.done ? '✓' : '') + '</span><span>' + esc(t.txt) + '</span><i style="background:' + t.col + '"></i></div>'
  ).join('');

  if (tab === 'home') {
    const med = R.filter(x => x.l === 1).length, baj = R.filter(x => x.l === 0).length;
    const tot = S.length || 1, c1 = Math.round((alto / tot) * 251.2), c2 = Math.round((med / tot) * 251.2), c3 = Math.max(0, 251.2 - c1 - c2);
    h += '<div class="hero"><div><span class="hero-badge">🎓 Año lectivo 2026 · Sistema de Alerta Temprana</span><h1>Hola, ' + (rol === 'pro' ? 'docente' : 'equipo directivo') + '</h1><p>Hoy hay <b>' + alto + ' estudiantes en riesgo alto</b> y <b>' + aus + ' inasistencias</b> notificadas a los acudientes. Actuar a tiempo evita la deserción escolar.</p><div class="hero-acts"><button class="pill" onclick="tab=\'' + (rol === 'pro' ? 'asis' : 'curso') + '\';draw()">' + (rol === 'pro' ? 'Tomar asistencia' : 'Ver por curso') + '</button><button class="pill w" onclick="exportCSV()">⬇ Exportar reporte</button></div></div><img src="' + IMG + '" alt="Escudo institucional"></div>';
    h += '<div class="kp">'
      + '<div class="k clk" onclick="fRisk=\'all\';fCurso=\'all\';draw()"><div class="k-ic"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg></div><div><b>' + S.length + '</b><span>Estudiantes activos</span></div></div>'
      + '<div class="k h clk" onclick="fRisk=\'2\';draw()"><div class="k-ic"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div><div><b>' + alto + '</b><span>Riesgo alto</span></div></div>'
      + '<div class="k m clk" onclick="tab=\'asis\';draw()"><div class="k-ic"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div><div><b>' + aus + '</b><span>Ausentes hoy</span></div></div>'
      + '<div class="k clk" onclick="tab=\'msgs\';draw()"><div class="k-ic"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg></div><div><b>' + LOG.length + '</b><span>Avisos WhatsApp</span></div></div>'
      + '</div>';

    const G = {};
    S.forEach(s => { (G[s.g] = G[s.g] || []).push(s.a); });
    const keys = Object.keys(G).sort();
    h += '<h2><span>Panorama académico y de asistencia</span><small style="font-size:12.5px;color:var(--mut);font-weight:700">Clic en barras o categorías para filtrar</small></h2>'
      + '<div class="viz-grid">'
      + '<div class="chart-box"><div class="chart-title"><span>Asistencia por curso</span><span style="font-size:12px;color:var(--mut);font-weight:600">Meta: &ge;92%</span></div><div class="chart">'
      + keys.map(k => {
        const v = Math.round(G[k].reduce((a, b) => a + b) / G[k].length);
        const col = v < 85 ? 'linear-gradient(180deg,#ef4444,var(--hi))' : v < 92 ? 'linear-gradient(180deg,#fbbf24,var(--y))' : 'linear-gradient(180deg,#22c55e,var(--g))';
        return '<div class="bc" onclick="fCurso=\'' + k + '\';draw()" title="Filtrar ' + k + '"><div class="bv" style="height:' + Math.round(v * 1.35) + 'px;background:' + col + '"><em>' + v + '%</em></div></div>';
      }).join('')
      + '</div><div class="bc-lbl">' + keys.map(k => '<span>' + k + '</span>').join('') + '</div>'
      + '<div class="chart-leg"><span><i style="background:var(--g)"></i>Óptima (&ge;92%)</span><span><i style="background:var(--y)"></i>Alerta (85-91%)</span><span><i style="background:var(--hi)"></i>Crítica (&lt;85%)</span></div></div>'
      + '<div class="chart-box"><div class="chart-title"><span>Semáforo de riesgo</span><span style="font-size:12px;color:var(--mut);font-weight:600">' + S.length + ' estudiantes</span></div>'
      + '<div class="donut-wrap"><div class="donut-center"><svg class="donut-svg" viewBox="0 0 100 100">'
      + '<circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="14"/>'
      + '<circle cx="50" cy="50" r="40" fill="none" stroke="var(--ok)" stroke-width="14" stroke-dasharray="' + c3 + ' 251.2" stroke-dashoffset="0"/>'
      + '<circle cx="50" cy="50" r="40" fill="none" stroke="var(--mid)" stroke-width="14" stroke-dasharray="' + c2 + ' 251.2" stroke-dashoffset="-' + c3 + '"/>'
      + '<circle cx="50" cy="50" r="40" fill="none" stroke="var(--hi)" stroke-width="14" stroke-dasharray="' + c1 + ' 251.2" stroke-dashoffset="-' + (c3 + c2) + '"/>'
      + '</svg><div class="donut-txt"><b>' + Math.round((baj / tot) * 100) + '%</b><small>Sin alerta</small></div></div>'
      + '<div class="d-leg">'
      + '<div class="d-item" onclick="fRisk=\'2\';draw()"><span><i class="d-dot" style="background:var(--hi)"></i>Riesgo alto</span><b>' + alto + '</b></div>'
      + '<div class="d-item" onclick="fRisk=\'1\';draw()"><span><i class="d-dot" style="background:var(--mid)"></i>Observación</span><b>' + med + '</b></div>'
      + '<div class="d-item" onclick="fRisk=\'0\';draw()"><span><i class="d-dot" style="background:var(--ok)"></i>Sin alertas</span><b>' + baj + '</b></div>'
      + '</div></div></div>'
      + '</div>';

    const list = idxList.filter(i => fRisk === 'all' || String(R[i].l) === fRisk).sort((a, b) => R[b].l - R[a].l);
    h += '<h2><span>Estudiantes que necesitan atención</span><span style="font-size:13px;color:var(--mut);font-weight:700">' + list.length + ' mostrados</span></h2>';
    h += coursePills();
    h += '<div class="fbar"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">Riesgo:</span>'
      + [['all', 'Todos'], ['2', 'Riesgo alto'], ['1', 'Observación'], ['0', 'Sin alertas']].map(r =>
        '<button class="fbtn ' + (fRisk === r[0] ? 'on' : '') + '" onclick="fRisk=\'' + r[0] + '\';draw()">' + r[1] + '</button>'
      ).join('') + '</div>';

    if (!list.length) {
      h += '<div class="note">No hay estudiantes que coincidan con los filtros actuales.</div>';
    } else {
      list.forEach(i => {
        const s = S[i], x = R[i];
        h += '<div class="row"><div class="row-l"><div class="av l' + x.l + '">' + s.n.split(' ').map(w => w[0]).slice(0, 2).join('') + '</div>'
          + '<div class="who"><a href="javascript:void(0)" class="who-link" onclick="openModal(' + i + ')"><b>' + esc(s.n) + ' · ' + s.g + '</b></a>'
          + '<small>Acudiente: ' + esc(s.ac) + ' · ' + esc(s.tel) + '</small>'
          + '<div class="chips">' + (x.f.length ? x.f.map(f => '<span class="chip ' + (x.l === 2 ? 'hi' : 'mid') + '">' + f + '</span>').join('') : '<span class="chip ok">Sin alertas</span>') + '</div></div></div>'
          + '<div class="row-acts"><button class="pill s o" onclick="openModal(' + i + ')">Ver ficha</button>'
          + (x.l ? '<button class="pill s" onclick="avisar(' + i + ')">Avisar</button>' : '') + '</div></div>';
      });
    }
    h += '<h2>Acciones recomendadas</h2><div class="cards">'
      + '<button class="cd y" onclick="fRisk=\'2\';draw()"><b>Orientación escolar</b><span>' + R.filter(x => x.l > 0).length + ' casos por acompañar &rarr;</span></button>'
      + '<button class="cd r" onclick="fRisk=\'2\';draw()"><b>Inasistencia crítica</b><span>' + S.filter(s => s.c >= 3).length + ' estudiantes con 3 o más faltas &rarr;</span></button></div>';
  }

  if (tab === 'asis') {
    h += '<h2><span>Asistencia · ' + new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) + '</span><button class="pill s o" onclick="marcarRestantes()">✓ Marcar restantes presentes</button></h2>';
    h += '<div class="note">💡 <b>Modo Demo:</b> Al marcar <i>Ausente</i> se simula el envío por WhatsApp Business. Puede simular la respuesta del acudiente en el teléfono.</div>';
    h += coursePills();
    h += '<div class="split"><div>';
    if (!idxList.length) {
      h += '<div class="note">No se encontraron estudiantes con ese criterio.</div>';
    } else {
      idxList.forEach(i => {
        const s = S[i];
        h += '<div class="row"><div class="who"><a href="javascript:void(0)" class="who-link" onclick="openModal(' + i + ')"><b>' + esc(s.n) + '</b></a><small>' + s.g + ' · Asistencia ' + s.a + '% · Acudiente: ' + esc(s.ac) + '</small></div>'
          + '<div class="row-acts">'
          + '<button class="pill s ' + (s.hoy === 'P' ? 'j' : 'o') + '" aria-pressed="' + (s.hoy === 'P') + '" onclick="marcar(' + i + ',\'P\')">' + (s.hoy === 'P' ? '✓ ' : '') + 'Presente</button>'
          + '<button class="pill s ' + (s.hoy === 'A' ? 'a' : s.hoy === 'J' ? 'j' : 'o') + '" aria-pressed="' + (s.hoy === 'A') + '" onclick="marcar(' + i + ',\'A\')">' + (s.hoy === 'A' ? 'Ausente · enviado' : s.hoy === 'J' ? 'Justificada ✓' : 'Ausente') + '</button>'
          + '</div></div>';
      });
    }
    h += '</div>' + phone() + '</div>';
  }

  if (tab === 'curso') {
    const G = {};
    S.forEach((s, i) => {
      const g = G[s.g] = G[s.g] || { n: 0, p: 0, a: 0, r: 0, list: [] };
      g.n++; g.p += s.p; g.a += s.a;
      if (R[i].l === 2) g.r++;
      g.list.push(i);
    });
    h += '<h2>Resumen por curso</h2>';
    Object.keys(G).sort().forEach(k => {
      const g = G[k], isOpen = openCurso === k;
      h += '<div class="row" style="cursor:pointer" onclick="openCurso=(openCurso===\'' + k + '\'?null:\'' + k + '\');draw()">'
        + '<div class="who"><b>Curso ' + k + '</b><small>' + g.n + ' estudiantes · Clic para ' + (isOpen ? 'ocultar' : 'ver lista') + '</small></div>'
        + '<div class="chips"><span class="chip">Promedio ' + (g.p / g.n).toFixed(1) + '</span><span class="chip">Asistencia ' + Math.round(g.a / g.n) + '%</span>'
        + '<span class="chip ' + (g.r ? 'hi' : 'ok') + '">Riesgo alto: ' + g.r + '</span></div></div>';
      if (isOpen) {
        g.list.forEach(idx => {
          const s = S[idx], x = R[idx];
          h += '<div class="row" style="margin-left:18px;background:var(--soft)"><div class="row-l"><div class="av l' + x.l + '" style="width:34px;height:34px;font-size:12px">' + s.n.split(' ').map(w => w[0]).slice(0, 2).join('') + '</div><div class="who"><b>' + esc(s.n) + '</b><small>Prom: ' + s.p.toFixed(1) + ' · Asist: ' + s.a + '%</small></div></div><button class="pill s o" onclick="event.stopPropagation();openModal(' + idx + ')">Ver ficha</button></div>';
        });
      }
    });
  }

  if (tab === 'msgs') {
    h += '<h2><span>Historial de WhatsApp</span>' + (LOG.length ? '<button class="pill s o" onclick="LOG=[];draw()">Limpiar</button>' : '') + '</h2>';
    if (!LOG.length) {
      h += '<div class="note">Aún no hay mensajes. Marque una inasistencia en <b>Asistencia</b> o envíe una alerta desde <b>Inicio</b>.</div>';
    } else {
      LOG.forEach(m => {
        h += '<div class="row"><div class="who"><b>' + esc(m.tipo) + ' · ' + esc(m.est) + '</b><small>' + (m.dir === 'in' ? 'Recibido de ' : 'Enviado a ') + esc(m.to) + ' (' + esc(m.tel) + ') · ' + m.t + '</small><div style="margin-top:6px;font-size:14px">' + esc(m.txt) + '</div></div><span class="chip ' + (m.dir === 'in' ? 'mid' : 'ok') + '">' + (m.dir === 'in' ? 'Respuesta ↙' : 'Entregado ✓✓') + '</span></div>';
      });
    }
  }

  if (tab === 'yo') {
    const s = S[me], x = R[me];
    h += '<div class="hero"><div><span class="hero-badge">🎓 Portal del Estudiante</span><h1>Hola, ' + esc(s.n.split(' ')[0]) + '</h1><p>' + (x.l ? 'Estamos pendientes de ti: ' + x.f.join(', ') + '. Habla con tu director de grupo y armen juntos un plan de apoyo.' : 'Vas muy bien en tu año escolar. ¡Sigue así!') + '</p><select onchange="me=+this.value;draw()" aria-label="Ver como estudiante" style="max-width:260px">' + S.map((q, i) => '<option value="' + i + '"' + (i === me ? ' selected' : '') + '>' + esc(q.n) + ' (' + q.g + ')</option>').join('') + '</select></div><img src="' + IMG + '" alt="Escudo institucional"></div>';
    h += '<div class="kp"><div class="k"><div><b>' + s.p.toFixed(1) + '</b><span>Promedio</span></div></div><div class="k"><div><b>' + s.a + '%</b><span>Asistencia</span></div></div><div class="k' + (s.c > 1 ? ' h' : '') + '"><div><b>' + s.c + '</b><span>Faltas seguidas</span></div></div><div class="k"><div><b>' + s.g + '</b><span>Curso actual</span></div></div></div>';
    h += '<h2>Mis asignaturas</h2><div class="subj">'
      + MATERIAS.map((m, idx) => {
        const v = s.mat[idx], pct = Math.min(100, Math.round(v * 20)), col = v < 3 ? 'var(--hi)' : v < 3.5 ? 'var(--mid)' : 'var(--g)';
        return '<div class="subj-it"><div class="subj-top"><span>' + m + '</span><span style="color:' + col + '">' + v.toFixed(1) + ' / 5.0</span></div><div class="subj-bar"><i style="width:' + pct + '%;background:' + col + '"></i></div></div>';
      }).join('') + '</div>';
    h += '<h2>Avisos enviados a tu acudiente</h2>';
    const M = LOG.filter(m => m.est === s.n);
    h += M.length ? M.map(m => '<div class="row"><div class="who"><b>' + esc(m.tipo) + '</b> · ' + m.t + '<div style="margin-top:4px">' + esc(m.txt) + '</div></div></div>').join('') : '<div class="note">Sin avisos recientes para tu acudiente.</div>';
  }

  document.getElementById('app').innerHTML = h;
}

/* ==================== Inicialización ==================== */
document.getElementById('q').addEventListener('input', function () { setQ(this.value); });
document.getElementById('rol').addEventListener('change', function () { rol = this.value; tab = tabs()[0][0]; draw(); });
document.addEventListener('click', e => {
  if (popOpen && !e.target.closest('#pop') && !e.target.closest('#bellBtn')) {
    popOpen = false;
    renderPop();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    if (popOpen) { popOpen = false; renderPop(); }
  }
});

updateThemeBtn();
draw();
