/**
 * Datos iniciales, estado persistente (localStorage) y lógica de dominio.
 */
const INSTITUTION_NAME = 'I.E.D. Gerardo Valencia Cano';
const CREST_SRC = 'assets/escudo.webp';

const MATERIAS = [
  'Matemáticas',
  'Lengua Castellana',
  'Ciencias Naturales',
  'Ciencias Sociales',
  'Inglés'
];

const DEFAULT_STUDENTS = [
  ['Valentina Ríos', '9°A', 2.6, 78, 3, 'Marta Ríos', '+57 300 111 2201', [2.4, 2.8, 2.5, 2.7, 2.6]],
  ['Andrés Mejía', '9°A', 3.9, 96, 0, 'Luis Mejía', '+57 300 111 2202', [4.0, 3.8, 4.1, 3.7, 3.9]],
  ['Camila Torres', '10°B', 3.2, 88, 1, 'Ana Torres', '+57 300 111 2203', [3.0, 3.5, 3.1, 3.3, 3.1]],
  ['Sebastián Pardo', '10°B', 4.3, 98, 0, 'Jorge Pardo', '+57 300 111 2204', [4.5, 4.2, 4.4, 4.1, 4.3]],
  ['Daniela Rojas', '11°A', 3.4, 82, 2, 'Paola Rojas', '+57 300 111 2205', [3.2, 3.6, 3.3, 3.5, 3.4]],
  ['Mateo Cruz', '11°A', 4.0, 94, 0, 'Sandra Cruz', '+57 300 111 2206', [4.1, 3.9, 4.2, 3.8, 4.0]],
  ['Nicolás Arango', '8°A', 2.5, 72, 4, 'Claudia Arango', '+57 300 111 2207', [2.2, 2.7, 2.4, 2.6, 2.6]],
  ['Sofía Giraldo', '8°A', 4.5, 100, 0, 'Diego Giraldo', '+57 300 111 2208', [4.6, 4.4, 4.7, 4.3, 4.5]],
  ['Luciana Pérez', '6°A', 4.1, 95, 0, 'Carmen Pérez', '+57 300 111 2209', [4.2, 4.0, 4.3, 4.1, 3.9]],
  ['Samuel Navarro', '6°A', 2.9, 84, 2, 'Rosa Navarro', '+57 300 111 2210', [2.8, 3.0, 2.9, 3.1, 2.7]],
  ['Isabela Gómez', '7°B', 3.7, 90, 1, 'Pedro Gómez', '+57 300 111 2211', [3.6, 3.8, 3.7, 3.9, 3.5]],
  ['Tomás Herrera', '7°B', 2.7, 79, 3, 'Elena Herrera', '+57 300 111 2212', [2.6, 2.8, 2.5, 2.9, 2.7]]
].map(r => ({
  n: r[0], g: r[1], p: r[2], a: r[3], c: r[4], ac: r[5], tel: r[6], mat: r[7], hoy: null, cita: null
}));

const DEFAULT_TODOS = [
  { id: 't1', txt: 'Generar boletines del periodo', col: 'var(--y)', done: false, href: 'boletines.html' },
  { id: 't2', txt: 'Revisar casos de riesgo alto', col: 'var(--hi)', done: false, href: 'dashboard.html' },
  { id: 't3', txt: 'Confirmar citas de orientación', col: '#7a3fd1', done: false, href: 'mensajes.html' }
];

const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>'
};

let S = DEFAULT_STUDENTS.map(d => ({ ...d, mat: d.mat.slice() }));
let LOG = [];
let TODOS = DEFAULT_TODOS.map(t => ({ ...t }));
let rol = localStorage.getItem('gvc_rol') || 'dir';
let me = Number(localStorage.getItem('gvc_me') || 0);

function saveState() {
  localStorage.setItem('gvc_rol', rol);
  localStorage.setItem('gvc_me', String(me));
}

function esc(str) {
  return String(str).replace(/[&<>"']/g, m => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
  ));
}

function ic(k) {
  return '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[k] + '</svg>';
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
  saveState();
  if ((dir || 'out') === 'out') toast('✓ WhatsApp enviado a ' + s.ac);
  else toast('💬 Respuesta recibida de ' + s.ac);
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
