/* ============================================================
   LEADERSHIP QUIZ — script.js
   Pure Vanilla JS, no frameworks, GoDaddy hosting ready
   Score is shown ONLY after all questions are completed.
   Correct/wrong answer feedback shows immediately per question.
   ============================================================ */

/* ── QUIZ DATA ───────────────────────────────────────────── */
const QUESTIONS = [
  { q: "What is the primary role of a leader in a team?",
    options: ["Control employees", "Inspire and guide the team", "Avoid responsibility", "Work alone"],
    correct: 1 },
  { q: "Which leadership style encourages team participation in decision-making?",
    options: ["Autocratic", "Democratic", "Passive", "Bureaucratic"],
    correct: 1 },
  { q: "What is the first step in risk management?",
    options: ["Ignore the risk", "Identify the risk", "Transfer the risk", "Approve the risk"],
    correct: 1 },
  { q: "A good leader handles conflicts by:",
    options: ["Avoiding discussions", "Blaming team members", "Communicating openly and fairly", "Ignoring the issue"],
    correct: 2 },
  { q: "Which of the following is an example of workplace risk?",
    options: ["Team celebration", "Lack of communication", "Employee appreciation", "Training session"],
    correct: 1 },
  { q: "What does effective leadership mainly build within a team?",
    options: ["Fear", "Confusion", "Trust and motivation", "Competition only"],
    correct: 2 },
  { q: "Which risk response strategy reduces the impact of a risk?",
    options: ["Mitigation", "Ignoring", "Delay", "Escalation only"],
    correct: 0 },
  { q: "A leader should make decisions based on:",
    options: ["Assumptions only", "Emotions only", "Facts, analysis, and team input", "Personal opinions"],
    correct: 2 },
  { q: "What is the purpose of a contingency plan in risk management?",
    options: ["Increase workload", "Prepare for unexpected situations", "Replace leadership", "Avoid teamwork"],
    correct: 1 },
  { q: "Which quality is most important for successful leadership?",
    options: ["Ego", "Communication", "Strictness", "Silence"],
    correct: 1 },
];

const QUESTION_TIME = 20;
const MAX_POINTS = 1000;
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw4TKHeOA3uE_s4PCnLYgDQq5yhAlxUl_v2JmAth8oJjT2IjbCC6Ob_0cdRQrnbTogU/exec";
const LB_KEY = "quiz_leaderboard_v1";
const SHAPES = ["▲", "■", "●", "◆"];
const OPTION_CLASSES = ["opt-0", "opt-1", "opt-2", "opt-3"];

/* ── APP STATE ───────────────────────────────────────────── */
const state = {
  participant: { name: "", email: "", department: "" },
  qIndex: 0,
  score: 0,
  correctCount: 0,
  startedAt: 0,
  timerInterval: null,
  timeLeft: QUESTION_TIME,
  answered: false,
  answers: [],
};

/* ── LOCAL STORAGE ───────────────────────────────────────── */
function loadLeaderboard() {
  try { return JSON.parse(localStorage.getItem(LB_KEY) || "[]"); } catch { return []; }
}
function saveLeaderboard(rows) {
  localStorage.setItem(LB_KEY, JSON.stringify(rows));
}

/* ── SCREEN NAVIGATION ───────────────────────────────────── */
const App = {
  goTo(screen) {
    if (window.sfx && sfx.click) sfx.click();

    document.querySelectorAll(".screen").forEach(s => {
      s.classList.remove("active");
      s.style.animation = "none";
    });

    const el = document.getElementById("screen-" + screen);
    if (!el) return;

    el.style.animation = "none";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.animation = "";
        el.classList.add("active");
      });
    });
  },

  validateForm() {
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const valid = name.length > 1 && /^\S+@\S+\.\S+$/.test(email);
    document.getElementById("start-quiz-btn").disabled = !valid;
  },

  async startQuiz() {
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const dept = document.getElementById("reg-dept").value.trim();
    if (!name || !email) return;

    state.participant = { name, email, department: dept };
    state.qIndex = 0;
    state.score = 0;
    state.correctCount = 0;
    state.answers = [];
    state.startedAt = Date.now();

    await showMusicButtonAndPlay();

    App.goTo("quiz");
    renderQuestion();
  },

  retryQuiz() {
    document.getElementById("reg-name").value = "";
    document.getElementById("reg-email").value = "";
    document.getElementById("reg-dept").value = "";
    document.getElementById("start-quiz-btn").disabled = true;
    App.goTo("welcome");
  }
};

/* ── QUESTION RENDERER ───────────────────────────────────── */
function renderQuestion() {
  clearInterval(state.timerInterval);
  state.answered = false;
  state.timeLeft = QUESTION_TIME;

  const q = QUESTIONS[state.qIndex];
  const total = QUESTIONS.length;

  document.getElementById("q-num").textContent = state.qIndex + 1;
  document.getElementById("q-total").textContent = total;
  document.getElementById("question-text").textContent = q.q;

  const pct = (state.qIndex / total) * 100;
  document.getElementById("q-progress-bar").style.width = pct + "%";

  updateTimerDisplay(QUESTION_TIME);

  const grid = document.getElementById("options-grid");
  grid.innerHTML = "";

  q.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "option-btn " + OPTION_CLASSES[i];
    btn.innerHTML = `
      <div class="option-inner">
        <div class="option-shape">${SHAPES[i]}</div>
        <div class="option-text">${escapeHtml(opt)}</div>
        <div class="option-icon" id="opt-icon-${i}"></div>
      </div>
      <span class="shimmer-layer"></span>
    `;
    btn.addEventListener("click", () => pickAnswer(i));
    grid.appendChild(btn);
  });

  const startMs = Date.now();
  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerDisplay(state.timeLeft);

    if (state.timeLeft <= 5 && state.timeLeft > 0 && window.sfx && sfx.tick) {
      sfx.tick();
    }

    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      if (!state.answered) {
        processAnswer(-1, Date.now() - startMs);
      }
    }
  }, 1000);

  state._qStartMs = Date.now();
}

function updateTimerDisplay(t) {
  document.getElementById("timer-display").textContent = t;
  const ring = document.getElementById("timer-ring");
  const inner = document.querySelector(".timer-inner");
  const circumference = 2 * Math.PI * 30;
  const offset = (1 - t / QUESTION_TIME) * circumference;
  ring.style.strokeDashoffset = offset;
  const danger = t <= 5;
  ring.style.stroke = danger ? "#f87171" : "#38bdf8";
  if (inner) inner.classList.toggle("danger", danger);
}

/* ── ANSWER PROCESSING ───────────────────────────────────── */
function pickAnswer(chosen) {
  if (state.answered) return;
  const ms = Date.now() - state._qStartMs;
  clearInterval(state.timerInterval);
  processAnswer(chosen, ms);
}

function processAnswer(chosen, ms) {
  state.answered = true;
  const q = QUESTIONS[state.qIndex];
  const isCorrect = chosen !== -1 && chosen === q.correct;

  if (window.sfx) {
    if (isCorrect && sfx.correct) sfx.correct();
    else if (!isCorrect && sfx.wrong) sfx.wrong();
  }

  const timeFrac = Math.max(0, 1 - ms / (QUESTION_TIME * 1000));
  const points = isCorrect ? Math.round(MAX_POINTS * (0.5 + 0.5 * timeFrac)) : 0;
  state.score += points;
  if (isCorrect) state.correctCount++;

  state.answers.push({ chosen, correct: isCorrect, ms });

  const btns = document.querySelectorAll(".option-btn");
  btns.forEach((btn, i) => {
    btn.disabled = true;
    const shimmer = btn.querySelector(".shimmer-layer");
    if (shimmer) shimmer.remove();

    if (i === q.correct) {
      btn.classList.add("correct-ans");
      const icon = document.getElementById("opt-icon-" + i);
      if (icon) icon.innerHTML = svgCheck();
    } else if (i === chosen && !isCorrect) {
      btn.classList.add("wrong-ans");
      const icon = document.getElementById("opt-icon-" + i);
      if (icon) icon.innerHTML = svgX();
    } else {
      btn.classList.add("dimmed");
    }
  });

  setTimeout(() => {
    if (state.qIndex + 1 < QUESTIONS.length) {
      state.qIndex++;
      App.goTo("quiz");
      setTimeout(renderQuestion, 50);
    } else {
      finishQuiz();
    }
  }, 1200);
}

/* ── FINISH & FINAL SCREEN ───────────────────────────────── */
async function finishQuiz() {
  if (window.sfx && sfx.finish) sfx.finish();

  const timeTaken = Math.round((Date.now() - state.startedAt) / 1000);
  const p = state.participant;

  const row = {
    name: p.name,
    email: p.email,
    department: p.department || "—",
    score: state.score,
    correct: state.correctCount,
    submittedAt: new Date().toISOString(),
  };

  const lb = [...loadLeaderboard(), row].sort((a, b) => b.score - a.score).slice(0, 100);
  saveLeaderboard(lb);

  submitToGoogleSheets({
    name: p.name,
    email: p.email,
    department: p.department || "",
    score: state.score,
    correctAnswers: state.correctCount,
    timeTaken,
    submittedAt: row.submittedAt,
  });

  renderFinalScreen(lb);
  launchConfetti();
  App.goTo("final");
}

function renderFinalScreen(lb) {
  const p = state.participant;
  const correct = state.correctCount;
  const total = QUESTIONS.length;
  const score = state.score;

  const myRankIdx = lb.findIndex(r => r.email === p.email && r.score === score);
  const myRank = myRankIdx >= 0 ? myRankIdx + 1 : lb.length;

  const heading = correct >= 8 ? "Outstanding!" : correct >= 5 ? "Great job!" : "Good effort!";
  document.getElementById("final-heading").textContent = heading;
  document.getElementById("final-subtext").textContent = p.name + ", here's your final score.";
  document.getElementById("final-score-val").textContent = score.toLocaleString();
  document.getElementById("final-score-meta").textContent = correct + " / " + total + " correct · Rank #" + myRank;

  const top = lb.slice(0, 10);
  const rows = document.getElementById("lb-rows");
  rows.innerHTML = "";

  if (top.length === 0) {
    rows.innerHTML = '<div class="lb-empty">No scores yet.</div>';
    return;
  }

  top.forEach((r, i) => {
    const isMe = r.email === p.email && r.score === score;
    const row = document.createElement("div");
    row.className = "lb-row" + (isMe ? " lb-me" : "");
    row.style.animationDelay = (i * 0.05) + "s";

    const rankIcon = i === 0 ? svgCrown("amber") : i === 1 ? svgMedal("silver") : i === 2 ? svgMedal("gold") : "";

    row.innerHTML = `
      <div class="lb-rank">${rankIcon}${i + 1}</div>
      <div class="lb-name">${escapeHtml(r.name)}${isMe ? '<span class="lb-me-tag">YOU</span>' : ""}</div>
      <div class="lb-dept hide-sm">${escapeHtml(r.department)}</div>
      <div class="lb-score">${r.score.toLocaleString()}</div>
    `;
    rows.appendChild(row);
  });
}

/* ── GOOGLE SHEETS SUBMIT ────────────────────────────────── */
async function submitToGoogleSheets(data) {
  const payload = {
    name: data.name,
    email: data.email,
    department: data.department,
    score: data.score,
    correctAnswers: data.correctAnswers,
    timeTaken: data.timeTaken,
    submittedAt: data.submittedAt || new Date().toISOString(),
  };

  console.log("[submit] POST →", GOOGLE_SCRIPT_URL, payload);

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    console.log("[submit] sent (opaque no-cors response)");
  } catch (err) {
    console.error("[submit] failed", err);
  }
}

/* ── CONFETTI ────────────────────────────────────────────── */
function launchConfetti() {
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = [];
  const colors = ["#38bdf8", "#3b82f6", "#a78bfa", "#f472b6", "#fbbf24", "#34d399"];
  const count = 220;

  for (let i = 0; i < count; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: 8 + Math.random() * 8,
      h: 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 4,
      rot: Math.random() * 360,
      rotV: (Math.random() - 0.5) * 8,
      alpha: 1,
    });
  }

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.rotV;
      if (frame > 90) p.alpha = Math.max(0, p.alpha - 0.015);
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 160) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(draw);
}

/* ── PARTICLES BACKGROUND ────────────────────────────────── */
function initParticles() {
  const canvas = document.getElementById("particles-canvas");
  const ctx = canvas.getContext("2d");
  let W, H, particles;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createParticles() {
    particles = [];
    const count = Math.min(60, Math.floor((W * H) / 18000));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.6 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        alpha: 0.2 + Math.random() * 0.5,
      });
    }
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(148,194,240,${p.alpha})`;
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 120) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(148,194,240,${0.12 * (1 - d / 120)})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(animate);
  }

  resize();
  createParticles();
  animate();
  window.addEventListener("resize", () => {
    resize();
    createParticles();
  });
}

/* ── QR CODE ─────────────────────────────────────────────── */
function initQR() {
  const container = document.getElementById("qr-container");
  if (!container) return;
  try {
    new QRCode(container, {
      text: window.location.href,
      width: 180,
      height: 180,
      colorDark: "#0a1736",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M,
    });
  } catch (e) {
    container.innerHTML = '<div style="color:var(--muted);font-size:0.8rem;padding:1rem;text-align:center">QR unavailable</div>';
  }
}

/* ── SVG ICONS ───────────────────────────────────────────── */
function svgCheck() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" width="22" height="22"><path d="M20 6 9 17l-5-5"/></svg>`;
}
function svgX() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" width="22" height="22"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
}
function svgCrown(color) {
  const c = color === "amber" ? "#fcd34d" : "#cbd5e1";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" width="16" height="16"><path d="m2 4 3 12h14l3-12-6 5-4-5-4 5-6-5zm3 16h14"/></svg>`;
}
function svgMedal(color) {
  const c = color === "silver" ? "#cbd5e1" : "#d97706";
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" width="16" height="16">ircle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`;
}

/* ── UTILITY ─────────────────────────────────────────────── */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ── SOUND EFFECTS (WebAudio, no external files needed) ─── */
let _audioCtx = null;

function getAudioCtx() {
  if (!_audioCtx) {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (_audioCtx.state === "suspended") _audioCtx.resume();
  return _audioCtx;
}

function tone(freq, dur = 0.15, type = "sine", gain = 0.15) {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur);
  } catch (e) {}
}

const sfx = {
  click: () => tone(520, 0.08, "triangle", 0.1),
  correct: () => {
    tone(660, 0.12, "sine", 0.18);
    setTimeout(() => tone(880, 0.18, "sine", 0.18), 110);
  },
  wrong: () => {
    tone(220, 0.18, "sawtooth", 0.15);
    setTimeout(() => tone(160, 0.22, "sawtooth", 0.15), 120);
  },
  tick: () => tone(900, 0.03, "square", 0.05),
  finish: () => {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => tone(f, 0.18, "triangle", 0.18), i * 120)
    );
  },
};

/* ── BACKGROUND MUSIC ───────────────────────────────────── */
let musicStarted = false;
let musicMuted = false;

function initBackgroundMusicToggle() {
  const btn = document.getElementById("music-toggle");
  const audio = document.getElementById("bg-music");
  if (!btn || !audio) return;

  btn.classList.add("hidden");
  musicStarted = false;
  musicMuted = false;
  updateMusicToggleIcon();

  btn.addEventListener("click", () => {
    if (audio.muted || musicMuted) {
      audio.muted = false;
      musicMuted = false;
    } else {
      audio.muted = true;
      musicMuted = true;
    }
    updateMusicToggleIcon();
  });
}

async function showMusicButtonAndPlay() {
  const btn = document.getElementById("music-toggle");
  const audio = document.getElementById("bg-music");
  if (!btn || !audio) return;

  btn.classList.remove("hidden");

  if (!musicStarted) {
    try {
      audio.volume = 0.35;
      audio.muted = false;
      await audio.play();
      musicStarted = true;
      musicMuted = false;
      updateMusicToggleIcon();
    } catch (err) {
      console.warn("Audio play blocked:", err);
      musicStarted = false;
      musicMuted = true;
      updateMusicToggleIcon();
    }
  }
}

function updateMusicToggleIcon() {
  const btn = document.getElementById("music-toggle");
  if (!btn) return;

  if (musicMuted) {
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4V5z"></path>
        e x1="16" y1="9" x2="21" y2="14"></line>
        e x1="21" y1="9" x2="16" y2="14"></line>
      </svg>
    `;
    btn.setAttribute("aria-label", "Unmute background music");
    btn.setAttribute("title", "Unmute");
  } else {
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4V5z"></path>
        <path d="M15.5 8.5a5 5 0 0 1 0 7"></path>
        <path d="M18 6a8.5 8.5 0 0 1 0 12"></path>
      </svg>
    `;
    btn.setAttribute("aria-label", "Mute background music");
    btn.setAttribute("title", "Mute");
  }
}

/* ── INIT ────────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  initParticles();
  initQR();
  initBackgroundMusicToggle();
  App.goTo("welcome");
});