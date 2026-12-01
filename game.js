var c = document.getElementById('c'), ctx = c.getContext('2d', { alpha: false });
var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
var estado = 'INICIO', modo = 'PROX', fase = 1, maxFaseSalva = 1, pontos = 0, combo = 1, comboT = 0;
var modoInfinito = false, q = 0, abates = 0, totalAbatesPartida = 0, tirosDisparados = 0, tirosAcertados = 0, metaAbates = 24;
var chefeOn = false, miniChefeOn = false, tremor = 0, flashTela = 0, mudo = false, ac = null;
var alertaChefeT = 0, nomeAlertaChefe = '', bgmTimer = null, bgmPasso = 0, raioFlash = 0;
var tipoNaveSelecionada = 1, bulletTimeAtivo = false, bulletTimeCooldown = 120;
var btTeclado = false, btTouch = false, gpBtAnterior = false, hitstop = 0;
var corCustomizadaNave = '#00f3ff', ultimoTempo = 0, intervaloFps = 1000 / 60;
var MAX_PARTS = isMobile ? 45 : 90;

var hudEls = {
  pts: document.getElementById('pts'),
  wpnLvl: document.getElementById('wpn-lvl'),
  hpBar: document.getElementById('hp-bar'),
  ultBar: document.getElementById('ult-bar'),
  btBar: document.getElementById('bt-bar'),
  shBar: document.getElementById('sh-bar'),
  comboTag: document.getElementById('combo-tag'),
  btnUlt: document.getElementById('btn-ult'),
  btnDash: document.getElementById('btn-dash'),
  sectorProgBar: document.getElementById('sector-prog-bar')
};

var PERFIS_NAVE = {
  1: { vel: 7.4, hpInicial: 100, multDano: 1.0, multCadencia: 0.85, drones: 2, icone: '🚀', stVel: 95, stHp: 65, stDmg: 72 },
  2: { vel: 6.1, hpInicial: 130, multDano: 1.35, multCadencia: 1.05, drones: 2, icone: '🔥', stVel: 65, stHp: 100, stDmg: 95 },
  3: { vel: 6.7, hpInicial: 110, multDano: 1.15, multCadencia: 0.95, drones: 2, icone: '⚡', stVel: 80, stHp: 80, stDmg: 88 }
};

var nave = { x: 300, y: 650, hp: 100, maxHp: 100, t: 0, arma: 1, ult: 0, laserT: 0, escudoT: 0, dashT: 0, dashCd: 0, invulnT: 0, tilt: 0, drones: 2, rastro: [] };
var tiros = [], tChefe = [], inimigos = [], itens = [], parts = [], ondas = [], estrelas = [], meteoros = [], textosDano = [], clima = [], raiosChefe = [], bombasChefe = [];
var chefe = null, miniChefe = null, teclas = {}, alvoX = 300, alvoY = 650, tocando = false;
var gradFundoCache = null, faseGradCache = -1;

function obterGradFundo() {
  if (faseGradCache === fase && gradFundoCache) return gradFundoCache;
  faseGradCache = fase;
  var g = ctx.createRadialGradient(300, 380, 50, 300, 380, 520);
  if (fase >= 22) {
    g.addColorStop(0, '#004d26');
    g.addColorStop(1, '#020a04');
  } else if (fase === 21) {
    g.addColorStop(0, '#4a0066');
    g.addColorStop(1, '#0a0014');
  } else if (fase >= 19) {
    g.addColorStop(0, '#5e0f22');
    g.addColorStop(1, '#040106');
  } else if (fase % 3 === 0) {
    g.addColorStop(0, '#0e365c');
    g.addColorStop(1, '#010208');
  } else {
    g.addColorStop(0, '#0f233c');
    g.addColorStop(1, '#010206');
  }
  gradFundoCache = g;
  return g;
}

var planetas = [
  { x: 95, y: 140, r: 32, vy: 0.35, cor: '#1e3a5f', anel: true },
  { x: 510, y: 540, r: 20, vy: 0.45, cor: '#4c1d3d', anel: false }
];

for (var i = 0; i < (isMobile ? 16 : 32); i++) {
  clima.push({ x: Math.random() * 600, y: Math.random() * 760, vx: (Math.random() - 0.5) * 1.1, vy: 1.2 + Math.random() * 2, r: 1.5 + Math.random() * 2 });
}
for (var i = 0; i < (isMobile ? 55 : 100); i++) {
  var camada = (i % 3) + 1;
  estrelas.push({ x: Math.random() * 600, y: Math.random() * 760, v: camada * 1.4, r: camada * 0.9, cor: camada === 3 ? '#ff85b3' : (camada === 2 ? '#ffffff' : '#00f3ff') });
}

function mudarAba(nome, btn) {
  document.querySelectorAll('.tab-panel').forEach(function(p) { p.classList.add('hidden'); });
  document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
  var alvo = document.getElementById('tab-' + nome);
  if (alvo) alvo.classList.remove('hidden');
  if (btn) btn.classList.add('active');
}

function atualizarBarrasNave() {
  var p = PERFIS_NAVE[tipoNaveSelecionada] || PERFIS_NAVE[1];
  document.getElementById('st-vel').style.width = p.stVel + '%';
  document.getElementById('st-hp').style.width = p.stHp + '%';
  document.getElementById('st-dmg').style.width = p.stDmg + '%';
}

function criarTextoDano(x, y, valor, cor) {
  if (textosDano.length > 18) textosDano.shift();
  textosDano.push({ x: x + (Math.random() - 0.5) * 16, y: y - 8, txt: '-' + Math.round(valor), cor: cor || '#ffee00', vida: 24, maxVida: 24 });
}

function desenharModeloNave(g, tipo, cor, escala, chama) {
  g.save();
  g.scale(escala, escala);
  if (chama) {
    g.fillStyle = '#ff3300';
    g.beginPath();
    g.moveTo(-12, 20);
    g.lineTo(0, 40 + Math.random() * 12);
    g.lineTo(12, 20);
    g.fill();
    g.fillStyle = '#ffee00';
    g.beginPath();
    g.moveTo(-6, 20);
    g.lineTo(0, 28 + Math.random() * 8);
    g.lineTo(6, 20);
    g.fill();
  }
  g.fillStyle = cor;
  if (tipo === 1) {
    g.beginPath();
    g.moveTo(-10, 6);
    g.lineTo(-40, 24);
    g.lineTo(-16, 16);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(10, 6);
    g.lineTo(40, 24);
    g.lineTo(16, 16);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(0, -38);
    g.lineTo(-22, 20);
    g.lineTo(0, 12);
    g.lineTo(22, 20);
    g.closePath();
    g.fill();
  } else if (tipo === 2) {
    g.fillRect(-30, -8, 12, 30);
    g.fillRect(18, -8, 12, 30);
    g.beginPath();
    g.moveTo(0, -32);
    g.lineTo(-26, 18);
    g.lineTo(26, 18);
    g.closePath();
    g.fill();
    g.fillStyle = '#ff0055';
    g.beginPath();
    g.arc(0, 2, 7, 0, Math.PI * 2);
    g.fill();
  } else {
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(-42, 14);
    g.lineTo(-36, 24);
    g.lineTo(-14, 18);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(14, 0);
    g.lineTo(42, 14);
    g.lineTo(36, 24);
    g.lineTo(14, 18);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(0, -34);
    g.lineTo(-18, 22);
    g.lineTo(18, 22);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffee00';
    g.fillRect(-34, 8, 6, 12);
    g.fillRect(28, 8, 6, 12);
  }
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.moveTo(0, -24);
  g.lineTo(-8, 6);
  g.lineTo(0, 2);
  g.lineTo(8, 6);
  g.closePath();
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.6;
  g.stroke();
  g.restore();
}

function renderizarPreviasNaves() {
  for (var n = 1; n <= 3; n++) {
    var cv = document.getElementById('prev-' + n);
    if (!cv) continue;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    g.save();
    g.translate(30, 29);
    desenharModeloNave(g, n, corCustomizadaNave, 0.52, false);
    g.restore();
  }
}

var CONQUISTAS_DEF = [
  { id: 'sangue', nome: '🩸 Primeiro Sangue' },
  { id: 'chefe', nome: '🎅 Caça-Noel' },
  { id: 'arma', nome: '⚡ Arsenal Nv.6' },
  { id: 'combo', nome: '🔥 Combo x10' },
  { id: 'inferno', nome: '💀 Sobreviveu F19' },
  { id: 'lenda', nome: '🏆 Grinch Destruído' }
];
var conquistasSalvas = {};
try { conquistasSalvas = JSON.parse(localStorage.getItem('wm_conq') || '{}'); } catch (e) {}

var creditos = 0, upgPerm = { hp: 0, bt: 0, dr: 0 };
try {
  creditos = parseInt(localStorage.getItem('wm_cred') || '0', 10) || 0;
  upgPerm = Object.assign({ hp: 0, bt: 0, dr: 0 }, JSON.parse(localStorage.getItem('wm_upg') || '{}'));
} catch (e) {}

function atualizarUIUpgrades() {
  var cEl = document.getElementById('cred-val');
  if (cEl) cEl.textContent = creditos;
  var hEl = document.getElementById('upg-hp-lv'), bEl = document.getElementById('upg-bt-lv'), dEl = document.getElementById('upg-dr-lv');
  if (hEl) hEl.
