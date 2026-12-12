/**
 * Shell compartido para todas las vistas HTML del Campus Virtual.
 */
let Q = '';
let fCurso = 'all';
let modalIdx = null;
let popOpen = false;
let onRenderView = null;

function getNavTabs() {
  const msgs = ['mensajes.html', 'bell', 'Mensajes', LOG.length];
  if (rol === 'est') return [
    ['estudiante.html', 'home', 'Mi resumen'],
    ['materias.html', 'book', 'Materias'],
    ['notas.html', 'award', 'Notas'],
    ['horario.html', 'calendar', 'Mi horario']
  ];
  if (rol === 'pro') return [
    ['docente-cursos.html', 'book', 'Mis cursos'],
    ['horario.html', 'calendar', 'Mi horario'],
    ['dashboard.html', 'home', 'Alertas'],
    msgs
  ];
  return [
    ['dashboard.html', 'home', 'Inicio'],
    ['cursos.html', 'chart', 'Por curso'],
    ['horario.html', 'calendar', 'Horarios'],
    ['boletines.html', 'award', 'Boletines PDF'],
    msgs
  ];
}

function getFilteredIndices() {
  const q = Q.trim().toLowerCase();
  return S.map((_, i) => i).filter(i => {
    const s = S[i];
    if (fCurso !== 'all' && s.g !== fCurso) return false;
    if (q && !s.n.toLowerCase().includes(q) && !s.g.toLowerCase().includes(q) && !s.ac.toLowerCase().includes(q)) return false;
    return true;
  });
}

function coursePills() {
  return '<div class="fbar"><span style="font-size:12.5px;font-weight:700;color:var(--mut)">Curso:</span>'
    + ['all', ...cursos()].map(c =>
      '<button class="fbtn ' + (fCurso === c ? 'on' : '') + '" onclick="fCurso=\'' + c + '\';renderAll()">' + (c === 'all' ? 'Todos' : c) + '</button>'
    ).join('') + '</div>';
}

function setQ(val) {
  Q = val;
  const el = document.getElementById('q');
  if (el && el.value !== val) el.value = val;
  const clr = document.getElementById('qClr');
  if (clr) clr.style.display = Q ? 'grid' : 'none';
  renderAll();
}

function applySavedTheme() {
  const t = localStorage.getItem('gvc_theme') || 'light';
  document.documentElement.setAttribute('data-theme', t);
  updateThemeBtn();
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('gvc_theme', next);
  updateThemeBtn();
}

function updateThemeBtn() {
  const btn = document.getElementById('themeBtn');
  if (!btn) return;
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  btn.innerHTML = ic(cur === 'dark' ? 'sun' : 'moon');
}

function togglePop(e) {
  e.stopPropagation();
  popOpen = !popOpen;
  renderPop();
}

function renderPop() {
  const el = document.getElementById('pop');
  if (!el) return;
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
    saveState();
    renderAll();
    return;
  }
  if (t.href) window.location.href = t.href;
}

function openModal(i) { modalIdx = i; renderModal(); }
function closeModal() { modalIdx = null; const r = document.getElementById('modalRoot'); if (r) r.innerHTML = ''; }

function sendCustomMsg(i) {
  const s = S[i], txt = document.getElementById('mTxt').value.trim();
  if (!txt) return;
  send(s, txt, 'Mensaje directo');
  closeModal();
  renderAll();
}

function agendarCita(i) {
  const s = S[i], dt = document.getElementById('mCita').value;
  if (!dt) { toast('Seleccione fecha y hora para la cita'); return; }
  s.cita = dt;
  const fStr = new Date(dt).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  send(s, 'Hola ' + s.ac + ', confirmamos cita con orientación escolar para acompañar a ' + s.n + ' el ' + fStr + '. ¡Los esperamos!', 'Cita agendada');
  TODOS.unshift({ id: 'c' + Date.now(), txt: 'Cita: ' + s.n.split(' ')[0] + ' (' + fStr + ')', col: '#7a3fd1', done: false, href: 'mensajes.html' });
  saveState();
  closeModal();
  renderAll();
}

function renderModal() {
  const root = document.getElementById('modalRoot');
  if (!root || modalIdx === null) { if (root) root.innerHTML = ''; return; }
  const s = S[modalIdx], x = risk(s);
  const defMsg = 'Hola ' + s.ac + ', le saludamos de la ' + INSTITUTION_NAME + '. Queremos conversar sobre el proceso de ' + s.n + ' (' + s.g + ').';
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

let calOffset = 0;

function moveCal(delta) {
  calOffset += delta;
  document.getElementById('cal').innerHTML = buildCal();
}

function buildCal() {
  const now = new Date();
  const n = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const y = n.getFullYear(), m = n.getMonth();
  const f = (new Date(y, m, 1).getDay() + 6) % 7, d = new Date(y, m + 1, 0).getDate();
  const isCurMonth = y === now.getFullYear() && m === now.getMonth();
  let h = '<div class="cal-hd"><button class="cal-nav" onclick="moveCal(-1)" aria-label="Mes anterior">‹</button>'
    + '<h3>' + n.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }) + '</h3>'
    + '<button class="cal-nav" onclick="moveCal(1)" aria-label="Mes siguiente">›</button></div><div class="gr">'
    + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => '<u>' + x + '</u>').join('');
  for (let i = 0; i < f; i++) h += '<span></span>';
  for (let i = 1; i <= d; i++) {
    const hasEv = S.some(s => s.cita && new Date(s.cita).getMonth() === m && new Date(s.cita).getDate() === i);
    h += '<b class="' + (isCurMonth && i === now.getDate() ? 'hoy' : '') + (hasEv ? ' ev' : '') + '">' + i + '</b>';
  }
  return h + '</div>';
}

function toggleSidebar() {
  const shell = document.querySelector('.shell');
  if (!shell) return;
  if (window.innerWidth <= 1120) {
    shell.classList.toggle('sb-open');
  } else {
    const off = shell.classList.toggle('sb-off');
    localStorage.setItem('gvc_sb_off', off ? '1' : '0');
  }
}

let activePage = 'index.html';

function onNavSelect() {
  const shell = document.querySelector('.shell');
  if (shell) shell.classList.remove('sb-open');
  if (window.innerWidth > 1120) {
    localStorage.setItem('gvc_sb_off', '1');
  }
}

function renderShell() {
  const R = S.map(risk);
  const alto = R.filter(x => x.l === 2).length;
  const L = { dir: ['Rectoría', 'RE'], pro: ['Prof. Carlos', 'DC'], est: ['Valentina Ríos', 'ES'] }[rol];
  const savedName = localStorage.getItem('gvc_name');

  document.getElementById('nav').innerHTML = getNavTabs().map(t =>
    '<a class="nv ' + (activePage === t[0] ? 'on' : '') + '" href="' + t[0] + '" onclick="onNavSelect()">' + ic(t[1]) + '<span>' + t[2] + '</span>' + (t[3] !== undefined ? '<span class="nb">' + t[3] + '</span>' : '') + '</a>'
  ).join('');
  document.getElementById('cal').innerHTML = buildCal();
  document.getElementById('bd').textContent = alto;
  document.getElementById('mn').textContent = savedName || L[0];
  document.getElementById('mav').textContent = L[1];
  document.getElementById('rol').value = rol;
  document.getElementById('td').innerHTML = TODOS.filter(t => rol === 'dir' || t.href !== 'boletines.html').map(t =>
    '<div class="td ' + (t.done ? 'done' : '') + '" onclick="toggleTodo(\'' + t.id + '\',event)"><span class="td-chk">' + (t.done ? '✓' : '') + '</span><span>' + esc(t.txt) + '</span><i style="background:' + t.col + '"></i></div>'
  ).join('');
}

function renderAll() {
  renderShell();
  if (typeof onRenderView === 'function') onRenderView();
}

function initShell(pageName, renderFn) {
  activePage = pageName;
  onRenderView = renderFn;

  const shell = document.querySelector('.shell');
  if (shell && localStorage.getItem('gvc_sb_off') === '1' && window.innerWidth > 1120) {
    shell.classList.add('sb-off');
  }
  if (shell && !document.querySelector('.sb-backdrop')) {
    const bd = document.createElement('div');
    bd.className = 'sb-backdrop';
    bd.onclick = () => shell.classList.remove('sb-open');
    shell.appendChild(bd);
  }

  document.getElementById('sb').innerHTML =
    '<div class="brand"><img src="' + CREST_SRC + '" alt="Escudo de la institución"><div><b>' + INSTITUTION_NAME + '</b><small>San Zenón · Estudio y Trabajo</small></div><button class="sb-close" onclick="toggleSidebar()" aria-label="Cerrar menú">✕</button></div>'
    + '<div class="nav-lbl">Menú principal</div><div id="nav" style="display:contents"></div>'
    + '<div class="sb-foot"><div class="per"><div class="per-top"><span>Periodo <b>3</b> de 4</span><b>75%</b></div><div class="bar"><i></i></div></div>'
    + '<a href="login.html" class="logout-btn">↩ Cambiar usuario / Salir</a></div>';

  document.getElementById('topbar').innerHTML =
    '<button class="ib" id="menuBtn" aria-label="Mostrar u ocultar menú" title="Mostrar u ocultar menú" onclick="toggleSidebar()">'
    + '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>'
    + '<div class="sw"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>'
    + '<input class="search" id="q" placeholder="Buscar estudiante, curso o acudiente..." aria-label="Buscar estudiante, curso o acudiente">'
    + '<button class="sw-clr" id="qClr" style="display:none" aria-label="Limpiar búsqueda" onclick="setQ(\'\')">✕</button></div>'
    + '<button class="ib" id="themeBtn" aria-label="Cambiar tema claro u oscuro" title="Cambiar tema" onclick="toggleTheme()"></button>'
    + '<button class="ib" id="bellBtn" aria-label="Ver alertas recientes" title="Alertas recientes" onclick="togglePop(event)">'
    + '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"/></svg><span id="bd"></span></button>'
    + '<div class="me"><div class="av" id="mav"></div><div><b id="mn"></b><small>San Zenón, Magdalena</small></div></div>'
    + '<div class="pop" id="pop" style="display:none"></div>';

  document.getElementById('rp').innerHTML =
    '<div class="rp-card rol-box"><label for="rol">Vista de usuario</label>'
    + '<select id="rol"><option value="dir">Directivo / Rectoría</option><option value="pro">Docente</option><option value="est">Estudiante</option></select></div>'
    + '<div class="cal" id="cal"></div>'
    + '<div class="rp-card"><h2 style="font-size:15px;margin:0 0 8px">Pendientes de hoy</h2><div id="td"></div></div>';

  document.getElementById('q').addEventListener('input', function () { setQ(this.value); });
  document.getElementById('rol').addEventListener('change', function () {
    rol = this.value;
    localStorage.removeItem('gvc_name');
    saveState();
    const dest = rol === 'est' ? 'estudiante.html' : rol === 'pro' ? 'docente-cursos.html' : 'dashboard.html';
    if (activePage !== dest) window.location.href = dest;
    else renderAll();
  });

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

  applySavedTheme();
  renderAll();
}
