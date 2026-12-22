const SESSION_KEY = 'procare_active_session';
let currentSession = null;
let activeLoginRole = 'patient';

function selectLoginRole(role) {
  activeLoginRole = role;
  document.getElementById('role-tab-patient').classList.toggle('active', role === 'patient');
  document.getElementById('role-tab-researcher').classList.toggle('active', role === 'researcher');
  document.getElementById('login-id-label').textContent = role === 'patient' ? 'Kode / ID Pasien' : 'ID Peneliti / Observer';
  document.getElementById('login-pass-wrap').style.display = role === 'researcher' ? 'block' : 'none';
  document.getElementById('login-error').style.display = 'none';
}

function applySessionUI(session, navigateHome = true) {
  currentSession = session;
  const gateway = document.getElementById('login-gateway');
  const badge = document.getElementById('session-badge');
  if (!session) {
    gateway.classList.remove('hidden');
    badge.textContent = '👤 Tamu';
    return;
  }
  gateway.classList.add('hidden');
  const isResearcher = session.role === 'researcher';
  badge.textContent = `${isResearcher ? '🔬' : '🌿'} ${session.name} (${session.code})`;
  document.querySelector('.nav-btn[data-page="monitor"]').style.display = isResearcher ? 'inline-flex' : 'none';
  document.getElementById('obs-patient-form').style.display = isResearcher ? 'none' : 'block';
  document.getElementById('obs-nurse-view').style.display = isResearcher ? 'block' : 'none';
  document.getElementById('eval-patient-form').style.display = isResearcher ? 'none' : 'block';
  document.getElementById('eval-nurse-view').style.display = isResearcher ? 'block' : 'none';
  renderNurseSubViews();
  if (navigateHome) showPage('home');
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const code = document.getElementById('login-code').value.trim().toUpperCase();
  const name = document.getElementById('login-name').value.trim();
  const pin = document.getElementById('login-pin').value.trim();
  const errEl = document.getElementById('login-error');
  if (code.length < 2) { errEl.textContent = 'Kode minimal 2 karakter.'; errEl.style.display = 'block'; return; }
  if (activeLoginRole === 'researcher' && pin !== '2026') { errEl.textContent = 'PIN salah (Demo: 2026).'; errEl.style.display = 'block'; return; }
  errEl.style.display = 'none';
  const session = { role: activeLoginRole, code, name };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  applySessionUI(session, true);
  showToast(`Selamat datang, ${name}!`);
}

function quickDemoLogin(role) {
  const session = role === 'researcher'
    ? { role: 'researcher', code: 'OBS-DEMO', name: 'Observer Demo' }
    : { role: 'patient', code: 'PSN-DEMO', name: 'Sahabat PRO-CARE' };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  applySessionUI(session, true);
}

function logoutToGateway() {
  pausePMR();
  localStorage.removeItem(SESSION_KEY);
  applySessionUI(null, false);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove('show'), 2400);
}

function showPage(id) {
  if (id === 'monitor' && currentSession?.role !== 'researcher') id = 'home';
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === id));
  if (id === 'practice') ensureSmoothLoopVideo();
  if (id === 'monitor') renderMonitorPanel();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openGuideTab(name) {
  showPage('guide');
  document.querySelectorAll('#page-guide .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.guide === name));
  document.querySelectorAll('#page-guide .tab-panel').forEach(p => p.classList.toggle('active', p.id === 'guide-' + name));
}

function openPracticeTab(name) {
  showPage('practice');
  document.querySelectorAll('#page-practice .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.practice === name));
  document.querySelectorAll('#page-practice .tab-panel').forEach(p => p.classList.toggle('active', p.id === 'practice-' + name));
  if (name === 'pmr') ensureSmoothLoopVideo();
}

const pmrMoves = [
  { id: 1, title: "Dahi", videoSrc: "assests/vidio/gerakan_dahi.mp4", instr: "Angkat kedua alis ke arah atas sehingga otot dahi menegang dan kulit dahi berkerut secara natural.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_dahi.mp4" },
  { id: 2, title: "Mata dan Hidung", videoSrc: "assests/vidio/gerakan_mahi.mp4", instr: "Pejamkan mata secara perlahan dan kerutkan hidung tanpa memberikan tekanan berlebihan.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_mahi.mp4" },
  { id: 3, title: "Pipi, Mulut, dan Rahang", videoSrc: "assests/vidio/gerakan_pimura.mp4", instr: "Tarik sudut bibir sedikit ke arah samping dan rapatkan gigi secara ringan.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_pimura.mp4" },
  { id: 4, title: "Leher", videoSrc: "assests/vidio/gerakan_leher.mp4", instr: "Tekan kepala secara sangat perlahan ke arah sandaran bantal atau tempat tidur.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_leher.mp4" },
  { id: 5, title: "Tangan dan Lengan Bawah Kanan", videoSrc: "assests/vidio/gerakan_tangan.mp4", instr: "Kepalkan tangan kanan secara perlahan hingga otot telapak tangan dan lengan bawah menegang.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_tangan.mp4" },
  { id: 6, title: "Lengan Atas Kanan", videoSrc: "assests/vidio/gerakan_lengkan.mp4", instr: "Tekuk siku kanan dan arahkan lengan bawah mendekati bahu secara perlahan.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_lengkan.mp4" },
  { id: 7, title: "Tangan dan Lengan Bawah Kiri", videoSrc: "assests/vidio/gerakan_lengkir.mp4", instr: "Kepalkan tangan kiri secara perlahan hingga otot telapak tangan dan lengan bawah menegang.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_lengkir.mp4" },
  { id: 8, title: "Lengan Atas Kiri", videoSrc: "assests/vidio/gerakan_lengakir.mp4", instr: "Tekuk siku kiri dan arahkan lengan bawah mendekati bahu secara perlahan.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_lengakir.mp4" },
  { id: 9, title: "Bahu, Dada, dan Punggung Atas", videoSrc: "assests/vidio/gerakan_badapu.mp4", instr: "Tarik kedua bahu sedikit ke belakang hingga tulang belikat terasa saling mendekat.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_badapu.mp4" },
  { id: 10, title: "Perut", videoSrc: "assests/vidio/gerakan_perut.mp4", instr: "Kencangkan otot perut secara perlahan sambil tetap bernapas normal.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_perut.mp4" },
  { id: 11, title: "Paha Kanan", videoSrc: "assests/vidio/gerakan_paka.mp4", instr: "Tekan bagian belakang lutut kanan secara perlahan ke arah tempat tidur.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_paka.mp4" },
  { id: 12, title: "Betis Kanan", videoSrc: "assests/vidio/gerakan_bekan.mp4", instr: "Arahkan ujung kaki kanan ke arah tubuh sehingga bagian betis meregang.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_bekan.mp4" },
  { id: 13, title: "Telapak Kaki Kanan", videoSrc: "assests/vidio/gerakan_kanan.mp4", instr: "Arahkan ujung kaki kanan ke bawah secara perlahan seperti menunjuk.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_kanan.mp4" },
  { id: 14, title: "Paha Kiri", videoSrc: "assests/vidio/gerakan_paki.mp4", instr: "Tekan bagian belakang lutut kiri secara perlahan ke arah tempat tidur.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_paki.mp4" },
  { id: 15, title: "Betis Kiri", videoSrc: "assests/vidio/gerakan_bekir.mp4", instr: "Arahkan ujung kaki kiri ke arah tubuh secara perlahan.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_bekir.mp4" },
  { id: 16, title: "Telapak Kaki Kiri", videoSrc: "assests/vidio/gerakan_kakiri.mp4", instr: "Arahkan ujung kaki kiri ke bawah secara perlahan seperti menunjuk.", caption: "Preview MP4 (Loop): assests/vidio/gerakan_kakiri.mp4" }
];

const quotes = [
  '"Setiap langkah kecil yang Anda lakukan adalah bagian dari usaha menjaga diri."',
  '"Bernapas pelan sudah cukup untuk memulai hari yang lebih tenang."',
  '"Dukungan keluarga membuat proses ini terasa lebih ringan."'
];
let qIdx = 0;
function nextQuote() { qIdx = (qIdx + 1) % quotes.length; document.getElementById('daily-quote').textContent = quotes[qIdx]; }

let breathTimer = null;
function toggleBreathGuide() {
  const orb = document.getElementById('breath-orb');
  const txt = document.getElementById('breath-text');
  const btn = document.getElementById('btn-breath');
  if (breathTimer) {
    clearInterval(breathTimer); breathTimer = null;
    orb.classList.remove('inhale'); orb.textContent = 'NAPAS'; btn.textContent = 'Mulai Napas';
    return;
  }
  btn.textContent = 'Hentikan';
  let step = 0;
  const run = () => {
    if (step++ % 2 === 0) { orb.classList.add('inhale'); orb.textContent = 'HIRUP'; txt.textContent = 'Tarik napas pelan melalui hidung...'; }
    else { orb.classList.remove('inhale'); orb.textContent = 'HEMBUS'; txt.textContent = 'Hembuskan perlahan dan lembut.'; }
  };
  run();
  breathTimer = setInterval(run, 4000);
}

let voiceOn = true, chimeOn = true, speechToken = 0, availableVoices = [], selectedVoiceURI = 'auto';
function populateVoices() {
  if (!('speechSynthesis' in window)) return;
  availableVoices = window.speechSynthesis.getVoices() || [];
  const sel = document.getElementById('voice-select');
  sel.innerHTML = '<option value="auto">Otomatis Panduan Suara (Tenang)</option>';
  availableVoices.slice(0, 12).forEach(v => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI; opt.textContent = `${v.name} (${v.lang})`;
    sel.appendChild(opt);
  });
}
function selectManualVoice() { selectedVoiceURI = document.getElementById('voice-select').value; }
function toggleVoice() { voiceOn = !voiceOn; document.getElementById('btn-voice-toggle').textContent = voiceOn ? '🎙️ Panduan Suara: ON' : '🔇 Suara: OFF'; if (!voiceOn) stopSpeech(); }
function toggleChime() { chimeOn = !chimeOn; document.getElementById('btn-chime-toggle').textContent = chimeOn ? '🔔 Chime: ON' : '🔕 Chime: OFF'; }
function stopSpeech() { speechToken++; if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }
function playSoftChime(freq = 528) {
  if (!chimeOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.0);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 1.05);
  } catch (e) {}
}
function speakTextAndWait(text) {
  document.getElementById('audio-status-text').textContent = text;
  return new Promise(resolve => {
    if (!voiceOn || !('speechSynthesis' in window)) { setTimeout(resolve, 500); return; }
    const myToken = ++speechToken;
    window.speechSynthesis.cancel();
    setTimeout(() => {
      if (myToken !== speechToken) { resolve(); return; }
      const u = new SpeechSynthesisUtterance(text);
      const v = availableVoices.find(x => x.voiceURI === selectedVoiceURI) || availableVoices.find(x => (x.lang || '').toLowerCase().startsWith('id'));
      if (v) u.voice = v;
      u.lang = 'id-ID'; u.rate = 0.86; u.pitch = 1.08;
      u.volume = parseFloat(document.getElementById('voice-volume')?.value || '0.9');
      u.onend = () => setTimeout(resolve, 200); u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    }, 120);
  });
}
function testFemaleVoice() { playSoftChime(587.33); speakTextAndWait('Halo Sahabat PRO-CARE, mari tarik napas perlahan.'); }
if ('speechSynthesis' in window) { populateVoices(); window.speechSynthesis.onvoiceschanged = populateVoices; }

let curMove = 0, curRep = 1, completedMoves = new Set(), timerInterval = null, isRunning = false;
const customVideos = {};

function ensureSmoothLoopVideo() {
  const vid = document.getElementById('pmr-custom-video');
  if (!vid || vid.style.display === 'none') return;
  vid.muted = true;
  vid.loop = true;
  vid.playbackRate = 1.0;
  if (vid.paused) vid.play().catch(() => {});
}

function renderChips() {
  const wrap = document.getElementById('move-chips');
  wrap.innerHTML = '';
  pmrMoves.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'chip' + (i === curMove ? ' active' : '') + (completedMoves.has(i) ? ' done' : '');
    b.textContent = m.id;
    b.onclick = () => { pausePMR(); curMove = i; curRep = 1; renderMove(); };
    wrap.appendChild(b);
  });
}

function renderMove() {
  const m = pmrMoves[curMove];
  document.getElementById('pmr-counter').textContent = `GERAKAN ${m.id} DARI 16`;
  document.getElementById('pmr-title').textContent = m.title;
  document.getElementById('pmr-instruction').textContent = `"${m.instr}"`;
  document.getElementById('pmr-visual-caption').textContent = m.caption;
  document.getElementById('pmr-rep-badge').textContent = `Pengulangan ${curRep} dari 2`;
  document.getElementById('pmr-progress').style.width = `${((curMove + 1) / 16) * 100}%`;

  const vid = document.getElementById('pmr-custom-video');
  const fallback = document.getElementById('pmr-video-fallback');
  const clearBtn = document.getElementById('btn-clear-video');
  document.getElementById('pmr-video-filename').textContent = m.videoSrc;
  clearBtn.style.display = customVideos[curMove] ? 'inline-flex' : 'none';

  const targetSrc = customVideos[curMove] || m.videoSrc;
  fallback.style.display = 'none';
  vid.style.display = 'block';
  vid.muted = true;
  vid.loop = true;

  vid.onerror = () => { vid.style.display = 'none'; fallback.style.display = 'block'; };
  vid.oncanplay = () => { fallback.style.display = 'none'; ensureSmoothLoopVideo(); };

  if (vid.getAttribute('data-active-src') !== targetSrc) {
    vid.setAttribute('data-active-src', targetSrc);
    vid.src = targetSrc;
    vid.load();
  } else {
    ensureSmoothLoopVideo();
  }

  const box = document.getElementById('pmr-visual-box');
  box.classList.remove('phase-tense', 'phase-relax');
  document.getElementById('pmr-phase-pill').textContent = 'Preview MP4';
  updateTimerVisual(6, 6, 'DETIK', '#6FA38D');
  renderChips();
}

function updateTimerVisual(left, total, label, color) {
  document.getElementById('timer-num').textContent = left;
  document.getElementById('timer-label').textContent = label;
  const deg = ((total - left) / total) * 360;
  document.getElementById('timer-circle').style.background = `conic-gradient(${color} ${deg}deg, #E8F3EE ${deg}deg)`;
}

function countdown(seconds, label, color) {
  return new Promise(resolve => {
    let left = seconds;
    updateTimerVisual(left, seconds, label, color);
    timerInterval = setInterval(() => {
      if (!isRunning) { clearInterval(timerInterval); resolve(false); return; }
      left--;
      updateTimerVisual(Math.max(left, 0), seconds, label, color);
      if (left <= 0) { clearInterval(timerInterval); resolve(true); }
    }, 1000);
  });
}

async function startPMRSequence() {
  if (isRunning) return;
  isRunning = true;
  ensureSmoothLoopVideo();
  const m = pmrMoves[curMove];
  const box = document.getElementById('pmr-visual-box');
  const pill = document.getElementById('pmr-phase-pill');

  playSoftChime(528);
  pill.textContent = 'Persiapan';
  await speakTextAndWait(`Gerakan ${m.id}, ${m.title}. ${m.instr}`);
  if (!isRunning) return;

  box.classList.remove('phase-relax'); box.classList.add('phase-tense');
  pill.textContent = 'KONTRAKSI (6 detik)';
  playSoftChime(659.25);
  await speakTextAndWait('Silakan tegangkan otot secara perlahan.');
  if (!isRunning) return;
  if (!(await countdown(6, 'KONTRAKSI', '#C27456'))) return;

  box.classList.remove('phase-tense'); box.classList.add('phase-relax');
  pill.textContent = 'RILEKS (20 detik)';
  playSoftChime(440);
  await speakTextAndWait('Sekarang lepaskan ketegangan dan bernapaslah dengan tenang.');
  if (!isRunning) return;
  if (!(await countdown(20, 'RILEKS', '#4F7F6B'))) return;

  completedMoves.add(curMove);
  curRep = curRep < 2 ? curRep + 1 : 1;
  isRunning = false;
  box.classList.remove('phase-tense', 'phase-relax');
  pill.textContent = 'Preview MP4';
  renderChips();
}

function pausePMR() {
  isRunning = false;
  clearInterval(timerInterval);
  stopSpeech();
  document.getElementById('pmr-phase-pill').textContent = 'Dijeda';
}
function repeatCurrentAudio() { const m = pmrMoves[curMove]; speakTextAndWait(`Gerakan ${m.id}, ${m.title}. ${m.instr}`); }
function nextMove() { pausePMR(); if (curMove < pmrMoves.length - 1) { curMove++; curRep = 1; renderMove(); } }
function prevMove() { pausePMR(); if (curMove > 0) { curMove--; curRep = 1; renderMove(); } }
function loadCustomVideo(e) {
  const file = e.target.files?.[0]; if (!file) return;
  customVideos[curMove] = URL.createObjectURL(file);
  document.getElementById('pmr-custom-video').removeAttribute('data-active-src');
  e.target.value = '';
  renderMove();
  showToast(`Video MP4 gerakan ${curMove + 1} dimuat.`);
}
function clearCustomVideo() {
  delete customVideos[curMove];
  document.getElementById('pmr-custom-video').removeAttribute('data-active-src');
  renderMove();
}

function saveCognitiveJournal() {
  const s1 = document.getElementById('cog-step1').value.trim();
  const s2 = document.getElementById('cog-step2').value.trim();
  const s3 = document.getElementById('cog-step3').value.trim();
  if (!s1 && !s2 && !s3) return;
  const list = JSON.parse(localStorage.getItem('procare_cog_journal') || '[]');
  list.unshift({ date: new Date().toLocaleString('id-ID'), s1, s2, s3 });
  localStorage.setItem('procare_cog_journal', JSON.stringify(list));
  document.getElementById('cog-step1').value = ''; document.getElementById('cog-step2').value = ''; document.getElementById('cog-step3').value = '';
  renderCogHistory(); showToast('Catatan jurnal tersimpan!');
}
function renderCogHistory() {
  const list = JSON.parse(localStorage.getItem('procare_cog_journal') || '[]');
  document.getElementById('cog-history').innerHTML = list.map(i => `<div style="background:var(--cream);padding:10px;border-radius:12px;margin-bottom:8px;"><strong>${i.date}</strong>: ${i.s1 || '-'} / ${i.s3 || '-'}</div>`).join('');
}

// ========= LEMBAR OBSERVASI (24 ITEM UTAMA + SUB-ITEM 12a–12p) =========
const obsSubCodes = ['12a','12b','12c','12d','12e','12f','12g','12h','12i','12j','12k','12l','12m','12n','12o','12p'];
const obsItems = [
  { cat: 'I. TAHAP PRA-INTERAKSI' },
  { n: 1, t: 'Observer/perawat memeriksa rekam medis, status klinis, dan tingkat kesadaran pasien (GCS 15, compos mentis).' },
  { n: 2, t: 'Mengidentifikasi adanya kontraindikasi/area nyeri, fraktur, luka operasi, atau akses infus pada tubuh pasien.' },
  { n: 3, t: 'Menyiapkan media pendukung: SOP, Website PRO-CARE pada perangkat smartphone, dan lembar pencatatan.' },
  { n: 4, t: 'Memastikan lingkungan rawat inap tenang, nyaman, dan menjaga privasi pasien.' },
  { cat: 'II. TAHAP ORIENTASI' },
  { n: 5, t: 'Mengucapkan salam hangat, memperkenalkan diri, dan mengonfirmasi identitas pasien serta pendamping keluarga.' },
  { n: 6, t: 'Menjelaskan tujuan, manfaat, dan tiga pilar intervensi PRO-CARE (PMR 16 otot, Family Support, Cognitive Reappraisal).' },
  { n: 7, t: 'Menjelaskan hak pasien untuk menghentikan latihan apabila merasakan pusing, lelah, atau nyeri.' },
  { n: 8, t: 'Meminta persetujuan pasien dan keluarga untuk mengikuti sesi intervensi.' },
  { cat: 'III. TAHAP KERJA: A. EDUKASI PRO-CARE & B. PMR 16 OTOT' },
  { n: 9, t: 'Memberikan psikoedukasi terkait hubungan stres/kecemasan dengan kondisi penyakit kanker dan proses pengobatan.' },
  { n: 10, t: 'Memperkenalkan dan mendemonstrasikan navigasi Website PRO-CARE (modul latihan mandiri dan fitur pemantauan).' },
  { n: 11, t: 'Mengarahkan posisi pasien nyaman (duduk/berbaring) dan memandu pernapasan dalam yang teratur.' },
  { n: 12, t: 'Memandu kontraksi otot (5–7 detik) dan relaksasi (20–30 detik) secara berurutan pada 16 kelompok otot.' },
  ...['12a. Otot dahi','12b. Otot mata & hidung','12c. Pipi, mulut & rahang','12d. Otot leher','12e. Tangan & lengan bawah kanan','12f. Lengan atas kanan','12g. Tangan & lengan bawah kiri','12h. Lengan atas kiri','12i. Bahu, dada & punggung atas','12j. Otot perut','12k. Paha kanan','12l. Betis kanan','12m. Telapak kaki kanan','12n. Paha kiri','12o. Betis kiri','12p. Telapak kaki kiri'].map((s, idx) => ({ sub: s, code: obsSubCodes[idx] })),
  { n: 13, t: 'Menyesuaikan/memodifikasi gerakan PMR apabila terdapat area nyeri, infus, fraktur, atau luka operasi.' },
  { cat: 'III. TAHAP KERJA: C. FAMILY SUPPORT & D. COGNITIVE REAPPRAISAL' },
  { n: 14, t: 'Dukungan Emosional: keluarga hadir mendampingi, memberikan empati, mendengarkan, dan kata-kata menenangkan.' },
  { n: 15, t: 'Dukungan Instrumental: keluarga membantu menyiapkan posisi pasien, merapikan area latihan, dan mendampingi gerakan.' },
  { n: 16, t: 'Dukungan Penilaian (Appraisal): keluarga memberikan pujian, penguatan positif, dan motivasi atas usaha pasien.' },
  { n: 17, t: 'Membimbing pasien mengidentifikasi pikiran/penilaian negatif terkait penyakit, pengobatan, atau rawat inap.' },
  { n: 18, t: 'Mengajak pasien mengenali respons emosional dan ketegangan yang muncul akibat pikiran negatif tersebut.' },
  { n: 19, t: 'Membimbing pasien menganalisis dan mengevaluasi pikiran negatif berdasarkan fakta medis yang objektif.' },
  { n: 20, t: 'Membimbing pasien merumuskan cara pandang/penilaian baru yang lebih realistis, positif, dan adaptif.' },
  { cat: 'IV. TAHAP TERMINASI DAN EVALUASI' },
  { n: 21, t: 'Memastikan pasien dalam posisi aman, rileks, dan merasa nyaman setelah latihan selesai.' },
  { n: 22, t: 'Mengevaluasi respons subjektif pasien (perasaan rileks, penurunan ketegangan/cemas).' },
  { n: 23, t: 'Memberikan apresiasi dan penguatan positif kepada pasien dan pendamping keluarga.' },
  { n: 24, t: 'Mengingatkan kontrak latihan mandiri tiga kali seminggu selama tiga minggu serta mencatat pada Website PRO-CARE.' }
];

function buildObsTable() {
  document.getElementById('obs-tbody').innerHTML = obsItems.map(it => {
    if (it.cat) return `<tr class="cat-row"><td colspan="4">${it.cat}</td></tr>`;
    if (it.sub) return `<tr class="sub-row"><td></td><td>${it.sub}</td><td style="text-align:center;"><input type="checkbox" name="obs_sub_${it.code}"></td><td style="text-align:center;">—</td></tr>`;
    return `<tr>
      <td><strong>${it.n}</strong></td>
      <td>${it.t}</td>
      <td style="text-align:center;"><input type="radio" name="obs_${it.n}" value="1" onchange="calcFidelity()"></td>
      <td style="text-align:center;"><input type="radio" name="obs_${it.n}" value="0" onchange="calcFidelity()"></td>
    </tr>`;
  }).join('');
}

function calcFidelity() {
  let score = 0;
  for (let i = 1; i <= 24; i++) if (document.querySelector(`input[name="obs_${i}"]:checked`)?.value === '1') score++;
  const pct = Math.round((score / 24) * 100);
  document.getElementById('obs-summary').textContent = `Skor: ${score} / 24 (${pct}%) — Kategori: ${pct >= 80 ? 'Tinggi' : (pct >= 60 ? 'Sedang' : 'Rendah')}`;
}

function saveObservation() {
  const code = document.getElementById('obs-code').value.trim() || currentSession?.code || 'Anonim';
  const session = document.getElementById('obs-session').value;
  const name = document.getElementById('obs-name').value.trim() || currentSession?.name || '-';
  let score = 0;
  const answers = {};
  for (let i = 1; i <= 24; i++) {
    const val = document.querySelector(`input[name="obs_${i}"]:checked`)?.value ?? '';
    answers[`item_${i}`] = val;
    if (val === '1') score++;
  }
  const subAnswers = {};
  obsSubCodes.forEach(c => {
    subAnswers[c] = document.querySelector(`input[name="obs_sub_${c}"]`)?.checked ? 'YA' : 'TIDAK';
  });
  const pct = Math.round((score / 24) * 100);
  const category = pct >= 80 ? 'Tinggi' : (pct >= 60 ? 'Sedang' : 'Rendah');
  const records = JSON.parse(localStorage.getItem('procare_obs_records') || '[]');
  records.unshift({ time: new Date().toLocaleString('id-ID'), code, session, name, score, pct, category, answers, subAnswers });
  localStorage.setItem('procare_obs_records', JSON.stringify(records));
  renderNurseSubViews(); renderMonitorPanel(); showToast('Lembar observasi & jawaban per item tersimpan!');
}

// ========= EVALUASI KOGNITIF (3 HARI × 10 BENAR-SALAH + PERTANYAAN TERBUKA) =========
const evalData = {
  1: {
    purpose: 'Mengetahui pengetahuan awal pasien mengenai stres dan kecemasan, tanda gejala, serta pemahaman awal relaksasi, dukungan keluarga, dan pengelolaan pikiran.',
    items: [
      'Stres dan kecemasan dapat muncul ketika seseorang menghadapi diagnosis penyakit kanker.',
      'Kesulitan tidur, perasaan gelisah, dan pikiran berlebihan dapat menjadi tanda seseorang mengalami stres atau kecemasan.',
      'Stres dan kecemasan hanya memengaruhi pikiran dan tidak berhubungan dengan kondisi fisik.',
      'Ketegangan otot merupakan salah satu respons fisik yang dapat muncul ketika seseorang mengalami stres.',
      'Relaksasi otot progresif dilakukan dengan menegangkan dan kemudian mengendurkan kelompok otot secara bertahap.',
      'Latihan relaksasi dapat membantu mengurangi ketegangan otot dan memberikan perasaan lebih rileks.',
      'Pasien harus tetap melakukan latihan relaksasi meskipun muncul rasa nyeri atau ketidaknyamanan.',
      'Dukungan keluarga dapat diberikan melalui perhatian, mendengarkan keluhan, dan memberikan semangat kepada pasien.',
      'Pikiran negatif mengenai penyakit kanker dapat memengaruhi perasaan dan kondisi emosional pasien.',
      'Mengelola pikiran negatif berarti mengabaikan seluruh kekhawatiran yang dirasakan pasien.'
    ],
    openQuestions: [
      'Apa saja perubahan atau keluhan yang Bapak/Ibu rasakan ketika sedang mengalami stres atau kecemasan selama menjalani penyakit kanker?',
      'Hal apa yang biasanya paling membuat Bapak/Ibu merasa khawatir atau cemas mengenai penyakit dan pengobatan yang sedang dijalani?',
      'Menurut Bapak/Ibu, bantuan atau dukungan seperti apa yang paling dibutuhkan dari keluarga ketika sedang merasa cemas atau mengalami kesulitan menghadapi penyakit?'
    ]
  },
  2: {
    purpose: 'Mengetahui pemahaman pasien mengenai penerapan PMR, keterlibatan keluarga, serta kemampuan mengenali dan mengevaluasi pikiran negatif.',
    items: [
      'PRO-CARE merupakan program yang menggabungkan relaksasi otot progresif, dukungan keluarga, dan penilaian kembali pikiran negatif.',
      'Relaksasi otot progresif dilakukan dengan menegangkan seluruh otot secara bersamaan tanpa perlu dilakukan secara bertahap.',
      'Saat melakukan relaksasi otot progresif, pasien perlu memperhatikan perbedaan sensasi ketika otot menegang dan mengendur.',
      'Latihan relaksasi perlu disesuaikan dengan kondisi fisik dan kenyamanan pasien.',
      'Keluarga dapat membantu pasien mengingatkan dan mendampingi latihan relaksasi.',
      'Dukungan keluarga hanya diperlukan ketika pasien mengalami kondisi fisik yang memburuk.',
      'Pikiran seperti "penyakit saya pasti akan semakin parah" perlu dievaluasi kembali berdasarkan fakta dan kondisi yang sebenarnya.',
      'Semua pikiran negatif yang muncul ketika menghadapi penyakit harus dianggap sebagai kenyataan.',
      'Pasien dapat mencoba mengganti pikiran negatif dengan pemikiran yang lebih realistis dan adaptif tanpa mengabaikan kondisi penyakitnya.',
      'Pengelolaan stres dan kecemasan dapat dilakukan melalui latihan relaksasi, dukungan keluarga, dan pengelolaan pikiran secara bersamaan.'
    ],
    openQuestions: [
      'Ketika memikirkan penyakit atau pengobatan yang sedang dijalani, pikiran apa yang biasanya muncul dan bagaimana perasaan Bapak/Ibu ketika memikirkan hal tersebut?',
      'Jika muncul pikiran yang membuat Bapak/Ibu merasa takut atau khawatir, bagaimana cara Bapak/Ibu melihat kembali pikiran tersebut agar lebih sesuai dengan fakta dan kondisi yang sebenarnya?',
      'Bagaimana Bapak/Ibu dan keluarga dapat saling membantu dalam melakukan latihan relaksasi, memberikan dukungan, serta menghadapi pikiran yang menimbulkan kecemasan?'
    ]
  },
  3: {
    purpose: 'Mengetahui pemahaman pasien dalam menerapkan prinsip PRO-CARE serta fungsi website PRO-CARE sebagai panduan edukasi dan latihan mandiri.',
    items: [
      'Pikiran negatif yang muncul ketika menghadapi penyakit dapat memengaruhi perasaan dan respons seseorang.',
      'Mengenali pikiran yang membuat cemas merupakan langkah awal dalam melakukan penilaian kembali terhadap pikiran tersebut.',
      'Setiap pikiran yang muncul ketika merasa takut selalu menggambarkan keadaan yang sebenarnya.',
      'Dalam mengevaluasi pikiran negatif, pasien dapat mempertimbangkan fakta dan informasi yang sesuai dengan kondisi dirinya.',
      'Pikiran alternatif yang realistis berarti berpikir positif secara berlebihan dan mengabaikan kondisi yang sebenarnya.',
      'Pasien dapat mengganti pikiran yang terlalu mengkhawatirkan dengan pemikiran yang lebih seimbang dan sesuai fakta.',
      'Keluarga dapat membantu pasien dengan mendengarkan kekhawatiran tanpa menghakimi atau meremehkan perasaan pasien.',
      'Latihan relaksasi otot progresif dapat dilakukan sesuai panduan dan disesuaikan dengan kondisi serta kenyamanan pasien.',
      'Website PRO-CARE dapat digunakan sebagai sumber panduan untuk mempelajari materi dan mengingat kembali tahapan latihan yang telah diajarkan.',
      'Penggunaan website PRO-CARE menggantikan seluruh kebutuhan konsultasi dan pelayanan kesehatan dari tenaga kesehatan.'
    ],
    openQuestions: [
      'Ketika muncul pikiran yang membuat Bapak/Ibu cemas mengenai penyakit atau pengobatan, bagaimana Bapak/Ibu dapat memeriksa apakah pikiran tersebut sesuai dengan fakta atau masih berupa kekhawatiran?',
      'Bisakah Bapak/Ibu menyampaikan contoh pemikiran yang lebih realistis dan membantu ketika menghadapi kekhawatiran tersebut?',
      'Bagian atau panduan apa dari website PRO-CARE yang menurut Bapak/Ibu paling membantu untuk dipelajari atau dilakukan bersama keluarga? Apakah ada bagian yang masih membingungkan atau perlu diperjelas?'
    ]
  }
};

let curEvalDay = 1, evalAnswers = { 1: {}, 2: {}, 3: {} };

function openEvalDay(day) {
  curEvalDay = day;
  document.querySelectorAll('#page-evaluation .tab-btn').forEach((b, i) => b.classList.toggle('active', i + 1 === day));
  document.getElementById('eval-purpose').textContent = 'Tujuan: ' + evalData[day].purpose;
  document.getElementById('eval-questions').innerHTML = evalData[day].items.map((q, idx) => {
    const ans = evalAnswers[day][idx];
    return `<div class="eval-card"><span class="badge badge-blue">Pertanyaan ${idx + 1} dari 10</span><p style="font-weight:700;margin-top:8px;">${q}</p><div class="tf-group"><button class="tf-btn ${ans === true ? 'selected-true' : ''}" onclick="setEvalAns(${day},${idx},true)">✅ BENAR</button><button class="tf-btn ${ans === false ? 'selected-false' : ''}" onclick="setEvalAns(${day},${idx},false)">❌ SALAH</button></div></div>`;
  }).join('');
  document.getElementById('eval-open-questions').innerHTML = evalData[day].openQuestions.map((oq, i) => `
    <div>
      <label class="field-label">${String.fromCharCode(97 + i)}. ${oq}</label>
      <textarea id="eval-open-${day}-${i}" rows="2" placeholder="Tuliskan jawaban pasien secara deskriptif..."></textarea>
    </div>
  `).join('');
}

function setEvalAns(day, idx, val) { evalAnswers[day][idx] = val; openEvalDay(day); }

function saveEvaluation() {
  const code = document.getElementById('eval-code').value.trim() || currentSession?.code || 'Anonim';
  const date = document.getElementById('eval-date').value || new Date().toISOString().slice(0, 10);
  const openNotes = evalData[curEvalDay].openQuestions.map((_, i) =>
    document.getElementById(`eval-open-${curEvalDay}-${i}`)?.value.trim() || ''
  );
  const dayAnswers = { ...evalAnswers[curEvalDay] };
  const answeredCount = Object.values(dayAnswers).filter(v => v === true || v === false).length;
  const pct = Math.round((answeredCount / 10) * 100);
  const allEval = JSON.parse(localStorage.getItem('procare_eval_records') || '[]');
  allEval.unshift({
    time: new Date().toLocaleString('id-ID'),
    code,
    date,
    day: curEvalDay,
    answers: dayAnswers,
    answeredCount,
    pct,
    openNotes
  });
  localStorage.setItem('procare_eval_records', JSON.stringify(allEval));
  renderNurseSubViews(); renderMonitorPanel(); showToast('Evaluasi kognitif & jawaban tersimpan!');
}

function renderNurseSubViews() {
  const obsRecords = JSON.parse(localStorage.getItem('procare_obs_records') || '[]');
  const evalRecords = JSON.parse(localStorage.getItem('procare_eval_records') || '[]');
  document.getElementById('obs-nurse-tbody').innerHTML = obsRecords.length
    ? obsRecords.map(r => `<tr><td>${r.time}</td><td>${r.code}</td><td>${r.name}</td><td>${r.session}</td><td>${r.score}/24</td><td>${r.pct}%</td><td>${r.category}</td></tr>`).join('')
    : '<tr><td colspan="7" style="text-align:center;">Belum ada data.</td></tr>';
  document.getElementById('eval-nurse-tbody').innerHTML = evalRecords.length
    ? evalRecords.map(r => {
        const pct = r.pct ?? Math.round(((r.answeredCount || 0) / 10) * 100);
        return `<tr><td>${r.time}</td><td>${r.code}</td><td>Hari ${r.day}</td><td>${r.answeredCount}/10</td><td>${pct}%</td><td>${(r.openNotes||[]).filter(Boolean).join(' | ') || '-'}</td></tr>`;
      }).join('')
    : '<tr><td colspan="6" style="text-align:center;">Belum ada data.</td></tr>';
}

function renderMonitorPanel() {
  renderNurseSubViews();
  document.getElementById('monitor-obs-tbody').innerHTML = document.getElementById('obs-nurse-tbody').innerHTML;
  document.getElementById('monitor-eval-tbody').innerHTML = document.getElementById('eval-nurse-tbody').innerHTML;
}

function downloadCSVFile(filename, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + rows.map(r => r.map(esc).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportObservationCSV() {
  const obsRecords = JSON.parse(localStorage.getItem('procare_obs_records') || '[]');
  if (!obsRecords.length) {
    showToast('Belum ada data Lembar Observasi untuk diunduh.');
    return;
  }

  const headers = [
    'WAKTU', 'KODE_PASIEN', 'NAMA', 'SESI_OBSERVASI',
    'SKOR', 'PERSENTASE', 'KATEGORI',
    ...Array.from({ length: 24 }, (_, i) => `Item_${i + 1}`),
    ...obsSubCodes.map(c => `Sub_${c}`)
  ];

  const rows = [headers];
  obsRecords.forEach(r => {
    const ans = r.answers || {};
    const sub = r.subAnswers || {};
    rows.push([
      r.time,
      r.code,
      r.name,
      r.session,
      `${r.score}/24`,
      `${r.pct}%`,
      r.category,
      ...Array.from({ length: 24 }, (_, i) => {
        const v = ans[`item_${i + 1}`];
        return v === '1' ? 'YA (1)' : (v === '0' ? 'TIDAK (0)' : '');
      }),
      ...obsSubCodes.map(c => sub[c] || '')
    ]);
  });

  const stamp = new Date().toISOString().slice(0, 10);
  downloadCSVFile(`Observasi_PRO-CARE_${stamp}.csv`, rows);
  showToast('Excel/CSV Lembar Observasi berhasil diunduh!');
}

function exportEvaluationCSV() {
  const evalRecords = JSON.parse(localStorage.getItem('procare_eval_records') || '[]');
  if (!evalRecords.length) {
    showToast('Belum ada data Evaluasi Kognitif untuk diunduh.');
    return;
  }

  const headers = [
    'WAKTU', 'KODE_PASIEN', 'TANGGAL', 'HARI',
    'TERJAWAB', 'PERSENTASE_TERJAWAB',
    ...Array.from({ length: 10 }, (_, i) => `P${i + 1}`),
    'TERBUKA_A', 'TERBUKA_B', 'TERBUKA_C'
  ];

  const rows = [headers];
  evalRecords.forEach(r => {
    const ans = r.answers || {};
    const pct = r.pct ?? Math.round(((r.answeredCount || 0) / 10) * 100);
    const notes = r.openNotes || [];
    rows.push([
      r.time,
      r.code,
      r.date || '',
      `Hari ${r.day}`,
      `${r.answeredCount}/10`,
      `${pct}%`,
      ...Array.from({ length: 10 }, (_, i) => {
        const v = ans[i];
        return v === true ? 'BENAR' : (v === false ? 'SALAH' : 'BELUM DIJAWAB');
      }),
      notes[0] || '',
      notes[1] || '',
      notes[2] || ''
    ]);
  });

  const stamp = new Date().toISOString().slice(0, 10);
  downloadCSVFile(`Evaluasi_Kognitif_PRO-CARE_${stamp}.csv`, rows);
  showToast('Excel/CSV Evaluasi Kognitif berhasil diunduh!');
}

function exportAllToExcelCSV() {
  exportObservationCSV();
  exportEvaluationCSV();
}

// Selalu mulai dari gerbang login saat halaman dimuat ulang
localStorage.removeItem(SESSION_KEY);
document.getElementById('eval-date').valueAsDate = new Date();
buildObsTable();
openEvalDay(1);
renderMove();
renderCogHistory();
renderMonitorPanel();
applySessionUI(null, false);