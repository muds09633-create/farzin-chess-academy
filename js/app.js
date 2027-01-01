/**
 * Farzin Chess Academy — Main Interactive Controller
 * Handles Board Rendering (Click + Drag&Drop), Coach Farzin Persona,
 * Guided Practice, Watch/Autoplay, Play-Out vs AI Bot, Evaluation Bar,
 * Progress Persistence, Sound FX, and Confetti Celebrations.
 */
(function (global) {
  'use strict';

  const CA = global.ChessAcademy;
  const { ChessGame, getPieceSvg, soundFX, sqToIdx, idxToSq, OnlineRoomClient, generateRoomCode } = CA;

  const ALL_LESSONS = [
    ...(CA.CURRICULUM_OPENINGS || []),
    ...(CA.CURRICULUM_MIDDLEGAME || []),
    ...(CA.CURRICULUM_ENDGAME || []),
    ...(CA.CURRICULUM_TRAPS || []),
    ...(CA.DAILY_PUZZLES || [])
  ];

  const CATEGORY_META = {
    openings:   { title: '♟️ اوپنینگ‌ها و دفاع‌ها', sub: 'شروع‌های سفید و دفاع‌های سیاه' },
    middlegame: { title: '⚔️ میدل‌گیم‌ها و تاکتیک‌ها', sub: 'طرح‌های حمله، قربانی و ضدحمله' },
    endgame:    { title: '👑 پایان‌بازی‌های کلیدی', sub: 'مات‌ها، اپوزیسیون و پایان‌بازی رخ' },
    traps:      { title: '🪤 تله‌های شطرنجی', sub: 'تله‌های ویرانگر سفید و سیاه' },
    daily:      { title: '🧩 مسئله روزانه شطرنج', sub: 'هر روز یک چالش تاکتیکی تازه!' },
    pvp:        { title: '👥 مسابقه زنده دو نفره', sub: 'گوشی و کامپیوتر (۱ به ۱)' }
  };

  const DIFF_LABELS = {
    beginner: 'مبتدی',
    intermediate: 'متوسط',
    advanced: 'پیشرفته'
  };

  const RANKS = [
    { min: 0,    name: 'سرباز کنجکاو ♟️' },
    { min: 200,  name: 'سواره‌نظام تیزبین ♞' },
    { min: 500,  name: 'فیل استراتژیست ♝' },
    { min: 900,  name: 'فرمانده رخ‌ها ♜' },
    { min: 1400, name: 'وزیر تاکتیک‌دان ♛' },
    { min: 2000, name: 'استادبزرگ محدثه 👑' }
  ];

  const PIECE_FA = { p: 'پیاده', n: 'اسب', b: 'فیل', r: 'رخ', q: 'وزیر', k: 'شاه' };

  const STORAGE_KEY = 'farzin_chess_academy_v1';

  // ==================== APP STATE ====================
  const state = {
    category: 'openings',
    sideFilter: 'all',
    diffFilter: 'all',
    search: '',
    lesson: null,
    mode: 'practice', // 'practice' | 'watch' | 'play'
    game: new ChessGame(),
    orientation: 'w',
    stepIndex: 0, // next step index in lesson.steps
    selectedSq: null,
    legalTargets: [],
    lastMove: null, // { from, to }
    arrows: [], // [ [fromSq, toSq, color] ] (coach arrows)
    userArrows: [], // [ [fromSq, toSq, color] ] (Lichess-style right-click drag arrows)
    userCircles: [], // [ { sq, color } ] (Lichess-style right-click square rings)
    drawingArrow: null, // { from, to, color } live drag preview
    hintSquares: null, // { from, to }
    mistakes: 0,
    stepMistakes: 0,
    hintsUsed: 0,
    botLevel: 2,
    botThinking: false,
    autoPlayTimer: null,
    pendingTimer: null,
    pendingPromotion: null, // { from, to }
    progress: loadProgress(),
    pvp: {
      client: null,
      roomCode: null,
      role: null, // 'host' | 'guest'
      myColor: 'w',
      myName: 'محدثه',
      oppName: 'حریف',
      connected: false,
      opponentJoined: false,
      over: false,
      clockSeconds: 0,
      wTime: 0,
      bTime: 0,
      clockTimer: null,
      joinRetryTimer: null,
      pendingRequest: null // 'draw' | 'rematch'
    }
  };

  // ==================== DOM REFS ====================
  const $ = id => document.getElementById(id);

  const dom = {
    categoryTabs: $('category-tabs'),
    catalogHeading: $('catalog-heading'),
    catalogSubtitle: $('catalog-subtitle'),
    sideFilters: $('side-filters'),
    lessonSearch: $('lesson-search'),
    diffFilter: $('difficulty-filter'),
    lessonList: $('lesson-list'),
    catalogContent: $('catalog-content'),
    dailyBanner: $('daily-banner'),
    dailyDateLabel: $('daily-date-label'),
    dailyStreakBadge: $('daily-streak-badge'),
    dailyStatusText: $('daily-status-text'),
    btnJumpToday: $('btn-jump-today'),

    pvpPanel: $('pvp-panel'),
    pvpLobby: $('pvp-lobby'),
    pvpActive: $('pvp-active'),
    pvpPlayerName: $('pvp-player-name'),
    pvpHostColor: $('pvp-host-color'),
    pvpTimeControl: $('pvp-time-control'),
    btnPvpCreate: $('btn-pvp-create'),
    pvpJoinCode: $('pvp-join-code'),
    btnPvpJoin: $('btn-pvp-join'),
    pvpStatusDot: $('pvp-status-dot'),
    pvpStatusText: $('pvp-status-text'),
    pvpCodeCard: $('pvp-code-card'),
    pvpRoomCodeDisplay: $('pvp-room-code-display'),
    btnPvpCopyCode: $('btn-pvp-copy-code'),
    btnPvpCopyLink: $('btn-pvp-copy-link'),
    pvpRequestBanner: $('pvp-request-banner'),
    pvpRequestText: $('pvp-request-text'),
    btnPvpReqAccept: $('btn-pvp-req-accept'),
    btnPvpReqDecline: $('btn-pvp-req-decline'),
    btnPvpDraw: $('btn-pvp-draw'),
    btnPvpResign: $('btn-pvp-resign'),
    btnPvpRematch: $('btn-pvp-rematch'),
    btnPvpLeave: $('btn-pvp-leave'),
    pvpQuickReactions: $('pvp-quick-reactions'),
    pvpChatMessages: $('pvp-chat-messages'),
    pvpChatForm: $('pvp-chat-form'),
    pvpChatInput: $('pvp-chat-input'),

    modeTabs: $('mode-tabs'),
    botLevelWrap: $('bot-level-wrap'),
    botLevel: $('bot-level'),

    evalWhite: $('eval-white'),
    evalScore: $('eval-score'),
    topAvatar: $('top-avatar'),
    topName: $('top-name'),
    topCaptured: $('top-captured'),
    topTurn: $('top-turn'),
    topClock: $('top-clock'),
    bottomAvatar: $('bottom-avatar'),
    bottomName: $('bottom-name'),
    bottomCaptured: $('bottom-captured'),
    bottomTurn: $('bottom-turn'),
    bottomClock: $('bottom-clock'),

    boardFrame: $('board-frame'),
    chessboard: $('chessboard'),
    arrowLayer: $('arrow-layer'),
    promoOverlay: $('promo-overlay'),
    promoChoices: $('promo-choices'),
    boardToast: $('board-toast'),

    btnHint: $('btn-hint'),
    btnSolution: $('btn-solution'),
    btnAutoplay: $('btn-autoplay'),
    btnStepPrev: $('btn-step-prev'),
    btnStepNext: $('btn-step-next'),
    btnUndo: $('btn-undo'),
    btnReset: $('btn-reset'),
    btnFlip: $('btn-flip'),

    lessonEco: $('lesson-eco'),
    lessonSideTag: $('lesson-side-tag'),
    lessonDiffTag: $('lesson-diff-tag'),
    lessonTitle: $('lesson-title'),
    lessonEnglish: $('lesson-english'),
    lessonGoal: $('lesson-goal'),
    stepProgressText: $('step-progress-text'),
    stepProgressFill: $('step-progress-fill'),
    starsPreview: $('stars-preview'),

    coachCard: $('coach-card'),
    coachAvatar: $('coach-avatar'),
    coachStatus: $('coach-status'),
    moveSanPill: $('move-san-pill'),
    coachBadgeLabel: $('coach-badge-label'),
    coachMessage: $('coach-message'),
    coachTip: $('coach-tip'),
    coachTipText: $('coach-tip-text'),

    completionCta: $('completion-cta'),
    ctaTitle: $('cta-title'),
    ctaSub: $('cta-sub'),
    btnContinueVsBot: $('btn-continue-vs-bot'),
    btnNextLesson: $('btn-next-lesson'),

    moveList: $('move-list'),
    btnPlayFromHere: $('btn-play-from-here'),

    rankName: $('rank-name'),
    xpVal: $('xp-val'),
    xpFill: $('xp-fill'),
    btnRandomDrill: $('btn-random-drill'),
    btnInstallPwa: $('btn-install-pwa'),
    offlineBanner: $('offline-banner'),
    btnSound: $('btn-sound'),
    confettiCanvas: $('confetti-canvas')
  };

  // ==================== PERSISTENCE ====================
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { completed: {}, xp: 0, theme: 'emerald', sound: true };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch (_) {}
  }

  // ==================== GOTHAMCHESS (LEVY ROZMAN) AVATAR SVG ====================
  function renderCoachAvatar(mood = 'happy') {
    const mouths = {
      happy:     `<path d="M22 37 Q30 43 38 37" fill="none" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/>`,
      celebrate: `<path d="M20 35 Q30 45 40 35 Z" fill="#ef4444" stroke="#1e293b" stroke-width="1.8"/><path d="M24 36 L36 36" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
      thinking:  `<path d="M24 38 Q30 36 36 38" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>`,
      warning:   `<path d="M22 40 Q30 34 38 40" fill="none" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round"/>`
    };
    const brows = {
      happy:     `<path d="M18 22 Q23 19 27 21.5 M33 21.5 Q37 19 42 22" fill="none" stroke="#1e293b" stroke-width="2.1" stroke-linecap="round"/>`,
      celebrate: `<path d="M17 20 Q23 15 27 19.5 M33 19.5 Q37 15 43 20" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>`,
      thinking:  `<path d="M18 22 Q23 20 27 22 M33 19 Q38 17 42 20" fill="none" stroke="#1e293b" stroke-width="2.1" stroke-linecap="round"/>`,
      warning:   `<path d="M18 19.5 L27 22.5 M42 19.5 L33 22.5" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>`
    };
    const bg = mood === 'celebrate' ? '#fef3c7' : mood === 'warning' ? '#ffe4e6' : '#e0f2fe';

    dom.coachAvatar.innerHTML = `
      <svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
        <rect width="60" height="60" rx="14" fill="${bg}"/>
        <!-- GothamChess Dark Hoodie & Red Accent -->
        <path d="M8 60 C10 46 19 43 30 43 C41 43 50 46 52 60 Z" fill="#0f172a"/>
        <path d="M23 44 L30 53 L37 44" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="37" y="50" width="9" height="6" rx="2" fill="#ef4444"/>
        <polygon points="40.5,51.5 40.5,54.5 43.5,53" fill="#fff"/>
        <!-- Head -->
        <ellipse cx="30" cy="29.5" rx="14" ry="15" fill="#fde4c8" stroke="#1e293b" stroke-width="1.5"/>
        <!-- Levy's Textured Dark Wavy Hair -->
        <path d="M15 26 C14 14 21 9 30 10 C39 9 46 14 45 26 C43 20 39 16 34 17 C31 14 25 14 22 17 C18 17 16 21 15 26 Z" fill="#1e293b"/>
        <path d="M21 13 Q26 10 31 13 Q36 10 40 14" fill="none" stroke="#475569" stroke-width="1.4" stroke-linecap="round"/>
        <!-- Iconic Rectangular Dark-Rimmed Glasses -->
        <rect x="17.5" y="24.5" width="10.5" height="6.8" rx="2" fill="rgba(255,255,255,0.68)" stroke="#0f172a" stroke-width="2"/>
        <rect x="32" y="24.5" width="10.5" height="6.8" rx="2" fill="rgba(255,255,255,0.68)" stroke="#0f172a" stroke-width="2"/>
        <line x1="28" y1="27.5" x2="32" y2="27.5" stroke="#0f172a" stroke-width="2"/>
        <!-- Eyes -->
        <circle cx="22.8" cy="27.9" r="1.7" fill="#0f172a"/>
        <circle cx="37.2" cy="27.9" r="1.7" fill="#0f172a"/>
        ${brows[mood] || brows.happy}
        ${mouths[mood] || mouths.happy}
      </svg>`;
  }

  function setCoach({ mood = 'happy', badge = '', message = '', tip = '', san = '' }) {
    dom.coachCard.dataset.mood = mood;
    renderCoachAvatar(mood);
    dom.coachBadgeLabel.textContent = badge;
    dom.coachMessage.textContent = message;

    if (tip) {
      dom.coachTip.classList.remove('hidden');
      dom.coachTipText.textContent = tip;
    } else {
      dom.coachTip.classList.add('hidden');
    }

    if (san) {
      dom.moveSanPill.classList.remove('hidden');
      dom.moveSanPill.textContent = san;
    } else {
      dom.moveSanPill.classList.add('hidden');
    }
  }

  // ==================== TOAST ====================
  let toastTimeout = null;
  function showToast(text, kind = '') {
    clearTimeout(toastTimeout);
    dom.boardToast.textContent = text;
    dom.boardToast.className = 'board-toast ' + kind;
    toastTimeout = setTimeout(() => dom.boardToast.classList.add('hidden'), 2400);
  }

  // ==================== CONFETTI ====================
  function launchConfetti() {
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#10b981', '#f59e0b', '#8b5cf6', '#38bdf8', '#f43f5e', '#fef08a'];
    const parts = Array.from({ length: 95 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      r: 4 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        ctx.restore();
      }
      frames++;
      if (frames < 120) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  // ==================== TIMERS CLEANUP ====================
  function clearTimers() {
    if (state.pendingTimer) { clearTimeout(state.pendingTimer); state.pendingTimer = null; }
    if (state.autoPlayTimer) { clearInterval(state.autoPlayTimer); state.autoPlayTimer = null; }
    dom.btnAutoplay.innerHTML = '<span>▶️</span> پخش خودکار';
  }

  // ==================== XP & COUNTS ====================
  function updateStatsUI() {
    const xp = state.progress.xp || 0;
    let currentRank = RANKS[0];
    let nextRank = RANKS[RANKS.length - 1];
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].min) {
        currentRank = RANKS[i];
        nextRank = RANKS[i + 1] || { min: RANKS[i].min + 600 };
      }
    }
    const pct = Math.min(100, Math.round(((xp - currentRank.min) / Math.max(1, nextRank.min - currentRank.min)) * 100));
    dom.rankName.textContent = currentRank.name;
    dom.xpVal.textContent = `${xp} XP`;
    dom.xpFill.style.width = `${pct}%`;

    for (const cat of ['openings', 'middlegame', 'endgame', 'traps']) {
      const list = ALL_LESSONS.filter(l => l.category === cat);
      const done = list.filter(l => state.progress.completed[l.id]).length;
      const el = $('count-' + cat);
      if (el) el.textContent = `${done}/${list.length}`;
    }

    // Daily Puzzle streak pill & banner
    const dailyEl = $('count-daily');
    const streak = state.progress.dailyStreak || { count: 0, lastDate: '' };
    const todayKey = getTodayDateKey();
    const solvedToday = streak.lastDate === todayKey;
    if (dailyEl) {
      dailyEl.textContent = solvedToday ? `✓ 🔥 ${streak.count}` : `🔥 ${streak.count}`;
    }
    if (dom.dailyDateLabel) {
      try {
        dom.dailyDateLabel.textContent = '📅 ' + new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date());
      } catch (_) {
        dom.dailyDateLabel.textContent = '📅 ' + todayKey;
      }
    }
    if (dom.dailyStreakBadge) {
      dom.dailyStreakBadge.textContent = `🔥 ${streak.count} روز متوالی`;
    }
    if (dom.dailyStatusText) {
      dom.dailyStatusText.textContent = solvedToday
        ? '✅ مسئله امروز حل شد! می‌تونی مسائل آرشیو رو هم تمرین کنی!'
        : '🎯 مسئله امروز منتظر حل شدنه! (+30 XP جایزه استریک)';
    }
  }

  function getTodayDateKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getYesterdayDateKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getTodayDailyPuzzle() {
    const list = CA.DAILY_PUZZLES || [];
    if (list.length === 0) return null;
    const now = new Date();
    const dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return list[Math.abs(dayNum) % list.length];
  }

  // ==================== CATALOG RENDERING ====================
  function renderCatalog() {
    const meta = CATEGORY_META[state.category] || { title: '♟️ آموزش شطرنج', sub: '' };
    dom.catalogHeading.textContent = meta.title;
    dom.catalogSubtitle.textContent = meta.sub;
    if (dom.dailyBanner) {
      dom.dailyBanner.classList.toggle('hidden', state.category !== 'daily');
    }

    const q = state.search.trim().toLowerCase();
    const todayPuzzle = getTodayDailyPuzzle();
    const filtered = ALL_LESSONS.filter(l => {
      if (l.category !== state.category) return false;
      if (state.sideFilter !== 'all' && l.side !== state.sideFilter) return false;
      if (state.diffFilter !== 'all' && l.difficulty !== state.diffFilter) return false;
      if (q) {
        const hay = `${l.title} ${l.englishTitle} ${l.badge} ${l.eco} ${l.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Pin today's featured daily puzzle at the top in Daily tab
    if (state.category === 'daily' && todayPuzzle) {
      filtered.sort((a, b) => (a.id === todayPuzzle.id ? -1 : b.id === todayPuzzle.id ? 1 : 0));
    }

    if (filtered.length === 0) {
      dom.lessonList.innerHTML = `<div class="empty-moves" style="padding:28px 10px">درسی با این فیلتر پیدا نشد! فیلترها را تغییر بده.</div>`;
      return;
    }

    dom.lessonList.innerHTML = filtered.map(l => {
      const done = state.progress.completed[l.id];
      const stars = done ? '⭐'.repeat(done.stars) + '☆'.repeat(3 - done.stars) : `+${l.xp} XP`;
      const activeCls = state.lesson && state.lesson.id === l.id ? 'active' : '';
      const doneCls = done ? 'completed' : '';
      const isToday = state.category === 'daily' && todayPuzzle && l.id === todayPuzzle.id;
      const todayCls = isToday ? 'today-puzzle' : '';
      const sideLabel = l.side === 'w' ? '♔ سفید' : '♚ سیاه';
      const badgeHtml = isToday
        ? `<span class="today-pill">⭐ مسئله امروز</span>`
        : `<span class="lc-badge">${l.badge}</span>`;
      return `
        <button class="lesson-card ${activeCls} ${doneCls} ${todayCls}" data-id="${l.id}">
          <div class="lc-top">
            <span class="lc-side ${l.side}">${sideLabel}</span>
            <span class="lc-stars">${stars}</span>
          </div>
          <div class="lc-title">${l.title}</div>
          <div class="lc-sub">
            ${badgeHtml}
            <span class="lc-diff ${l.difficulty}">${DIFF_LABELS[l.difficulty]}</span>
          </div>
        </button>`;
    }).join('');

    dom.lessonList.querySelectorAll('.lesson-card').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = ALL_LESSONS.find(x => x.id === btn.dataset.id);
        if (found) loadLesson(found);
      });
    });
  }

  // ==================== LOAD LESSON ====================
  function loadLesson(lesson, targetMode = 'practice') {
    clearTimers();
    state.lesson = lesson;
    state.category = lesson.category;
    state.mode = targetMode;
    state.game = new ChessGame(lesson.startFen);
    state.orientation = lesson.side;
    state.stepIndex = 0;
    state.selectedSq = null;
    state.legalTargets = [];
    state.lastMove = null;
    state.arrows = [];
    clearUserAnnotations();
    state.hintSquares = null;
    state.mistakes = 0;
    state.stepMistakes = 0;
    state.hintsUsed = 0;
    state.botThinking = false;
    state.pendingPromotion = null;
    dom.promoOverlay.classList.add('hidden');
    dom.completionCta.classList.add('hidden');

    // Sync active category tab
    dom.categoryTabs.querySelectorAll('.cat-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.cat === lesson.category);
    });

    // Update lesson metadata
    dom.lessonEco.textContent = lesson.eco;
    dom.lessonSideTag.textContent = lesson.side === 'w' ? '♔ بازی با سفید' : '♚ بازی با سیاه';
    dom.lessonDiffTag.textContent = DIFF_LABELS[lesson.difficulty];
    dom.lessonDiffTag.className = 'diff-tag ' + lesson.difficulty;
    dom.lessonTitle.textContent = lesson.title;
    dom.lessonEnglish.textContent = lesson.englishTitle;
    dom.lessonGoal.textContent = lesson.goal;

    updateModeUI();
    renderCatalog();
    updateProgressUI();
    renderBoard();
    renderMoveList();
    updateEvalBar();

    if (state.mode === 'practice') {
      preparePracticeTurn();
    } else if (state.mode === 'watch') {
      setCoach({
        mood: 'happy',
        badge: '👀 حالت نمایش و مرور',
        message: `${lesson.summary} با دکمه‌های «بعدی / قبلی» یا «پخش خودکار» تمام حرکت‌ها و توضیحات استاد را ببین!`,
        tip: 'هر لحظه خواستی خودت جای مهره‌ها بازی کنی، روی «آموزش عملی» یا «ادامه بازی با ربات» کلیک کن!'
      });
    } else {
      startBotModeFromCurrentPosition();
    }
  }

  function updateModeUI() {
    const isPvp = state.mode === 'pvp';
    const isPractice = state.mode === 'practice';
    const isWatch = state.mode === 'watch';
    const isPlay = state.mode === 'play';

    dom.catalogContent.classList.toggle('hidden', isPvp);
    dom.pvpPanel.classList.toggle('hidden', !isPvp);
    dom.modeTabs.parentElement.classList.toggle('hidden', isPvp);
    document.body.classList.toggle('in-pvp-lobby', isPvp && !state.pvp.opponentJoined);

    dom.modeTabs.querySelectorAll('.mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === state.mode);
    });

    dom.botLevelWrap.classList.toggle('hidden', !isPlay);
    dom.btnHint.classList.toggle('hidden', isWatch || isPvp);
    dom.btnSolution.classList.toggle('hidden', !isPractice);
    dom.btnAutoplay.classList.toggle('hidden', !isWatch);
    dom.btnStepPrev.classList.toggle('hidden', !isWatch);
    dom.btnStepNext.classList.toggle('hidden', !isWatch);
    dom.btnUndo.classList.toggle('hidden', isWatch || isPvp);
    dom.btnReset.classList.toggle('hidden', isPvp);
    dom.btnPlayFromHere.classList.toggle('hidden', isPlay || isPvp);

    dom.coachStatus.textContent = isPvp
      ? 'گزارشگر زنده مسابقه دو نفره!'
      : isPlay
        ? 'تحلیل‌گر زنده بازی شما با ربات'
        : isWatch
          ? 'توضیح قدم‌به‌قدم تمام حرکت‌ها'
          : 'استاد بین‌المللی (IM Levy Rozman)';
  }

  function updateProgressUI() {
    if (!state.lesson) return;
    const total = state.lesson.steps.length;
    const cur = Math.min(state.stepIndex, total);
    dom.stepProgressText.textContent = `حرکت ${cur} از ${total}`;
    dom.stepProgressFill.style.width = `${total ? Math.round((cur / total) * 100) : 0}%`;

    const stars = calcStars();
    dom.starsPreview.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  }

  function calcStars() {
    const penalty = state.mistakes + state.hintsUsed;
    if (penalty === 0) return 3;
    if (penalty <= 2) return 2;
    return 1;
  }

  // ==================== BOARD RENDERING ====================
  function renderBoard() {
    const boardEl = dom.chessboard;
    boardEl.innerHTML = '';

    const flip = state.orientation === 'b';
    const files = flip ? ['h','g','f','e','d','c','b','a'] : ['a','b','c','d','e','f','g','h'];
    const ranks = flip ? ['1','2','3','4','5','6','7','8'] : ['8','7','6','5','4','3','2','1'];

    const kingInCheckSq = state.game.inCheck(state.game.turn)
      ? idxToSq(state.game.findKing(state.game.turn))
      : null;

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sqName = files[f] + ranks[r];
        const sqIdx = sqToIdx(sqName);
        const realR = sqIdx >> 3;
        const realF = sqIdx & 7;
        const isLight = (realR + realF) % 2 === 0;

        const sqEl = document.createElement('div');
        sqEl.className = 'square ' + (isLight ? 'light' : 'dark');
        sqEl.dataset.sq = sqName;

        if (state.selectedSq === sqName) sqEl.classList.add('selected');
        if (state.lastMove && (state.lastMove.from === sqName || state.lastMove.to === sqName)) {
          sqEl.classList.add('last-move');
        }
        if (kingInCheckSq === sqName) sqEl.classList.add('in-check');
        if (state.hintSquares && (state.hintSquares.from === sqName || state.hintSquares.to === sqName)) {
          sqEl.classList.add(state.hintSquares.from === sqName ? 'hint-from' : 'hint-to');
        }

        // Coordinates on edge squares
        if (f === 0) {
          const rSpan = document.createElement('span');
          rSpan.className = 'coord-rank';
          rSpan.textContent = ranks[r];
          sqEl.appendChild(rSpan);
        }
        if (r === 7) {
          const fSpan = document.createElement('span');
          fSpan.className = 'coord-file';
          fSpan.textContent = files[f];
          sqEl.appendChild(fSpan);
        }

        const piece = state.game.get(sqIdx);

        // Legal move target indicator
        const isTarget = state.legalTargets.includes(sqName);
        if (isTarget) {
          const ind = document.createElement('div');
          ind.className = piece ? 'legal-ring' : 'legal-dot';
          sqEl.appendChild(ind);
        }

        if (piece) {
          const pEl = document.createElement('div');
          pEl.className = 'piece';
          pEl.innerHTML = getPieceSvg(piece.color, piece.type);
          const canDrag = canUserInteract() && piece.color === state.game.turn;
          pEl.draggable = canDrag;
          if (canDrag) {
            pEl.addEventListener('dragstart', e => {
              selectSquare(sqName, true);
              e.dataTransfer.setData('text/plain', sqName);
              e.dataTransfer.effectAllowed = 'move';
            });
          }
          sqEl.appendChild(pEl);
        }

        sqEl.addEventListener('click', () => handleSquareClick(sqName));
        sqEl.addEventListener('dragover', e => {
          if (canUserInteract()) {
            e.preventDefault();
            sqEl.classList.add('drag-over');
          }
        });
        sqEl.addEventListener('dragleave', () => sqEl.classList.remove('drag-over'));
        sqEl.addEventListener('drop', e => {
          e.preventDefault();
          sqEl.classList.remove('drag-over');
          const fromSq = e.dataTransfer.getData('text/plain');
          if (fromSq && fromSq !== sqName) {
            attemptUserMove(fromSq, sqName);
          }
        });

        boardEl.appendChild(sqEl);
      }
    }

    renderArrows();
    updatePlayerBars();
  }

  function clearUserAnnotations() {
    state.userArrows = [];
    state.userCircles = [];
    state.drawingArrow = null;
  }

  function getSquareFromPointer(e) {
    const rect = dom.chessboard.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      return null;
    }
    const col = Math.min(7, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * 8)));
    const flip = state.orientation === 'b';
    const fileIdx = flip ? 7 - col : col;
    const rankIdx = flip ? 7 - row : row;
    return idxToSq(rankIdx * 8 + fileIdx);
  }

  function getAnnotationColor(e) {
    if (e.ctrlKey || (e.shiftKey && e.altKey)) return 'amber';
    if (e.shiftKey) return 'red';
    if (e.altKey) return 'blue';
    return 'green';
  }

  function renderArrows() {
    const layer = dom.arrowLayer;
    layer.innerHTML = '';

    const hasCoach = state.arrows && state.arrows.length > 0;
    const hasUserArrows = state.userArrows && state.userArrows.length > 0;
    const hasUserCircles = state.userCircles && state.userCircles.length > 0;
    const hasPreview = !!state.drawingArrow;
    if (!hasCoach && !hasUserArrows && !hasUserCircles && !hasPreview) return;

    const flip = state.orientation === 'b';
    const centerOf = sq => {
      const idx = sqToIdx(sq);
      const r = idx >> 3;
      const f = idx & 7;
      const col = flip ? 7 - f : f;
      const row = flip ? 7 - r : r;
      return { x: col * 100 + 50, y: row * 100 + 50 };
    };

    const palette = {
      green: 'rgba(16, 185, 129, 0.86)',
      amber: 'rgba(245, 158, 11, 0.86)',
      red:   'rgba(244, 63, 94, 0.86)',
      blue:  'rgba(56, 189, 248, 0.86)'
    };

    const drawCircle = (sq, color = 'green', opacity = 1) => {
      const c = centerOf(sq);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', c.x);
      circle.setAttribute('cy', c.y);
      circle.setAttribute('r', '42');
      circle.setAttribute('fill', 'none');
      circle.setAttribute('stroke', palette[color] || palette.green);
      circle.setAttribute('stroke-width', '8');
      if (opacity < 1) circle.setAttribute('opacity', String(opacity));
      layer.appendChild(circle);
    };

    const drawArrow = (fromSq, toSq, color = 'green', opacity = 1) => {
      if (!fromSq || !toSq || fromSq === toSq) return;
      const a = centerOf(fromSq);
      const b = centerOf(toSq);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 10) return;
      const sx = a.x + (dx / len) * 18;
      const sy = a.y + (dy / len) * 18;
      const ex = b.x - (dx / len) * 24;
      const ey = b.y - (dy / len) * 24;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', sx);
      line.setAttribute('y1', sy);
      line.setAttribute('x2', ex);
      line.setAttribute('y2', ey);
      line.setAttribute('stroke', palette[color] || palette.green);
      line.setAttribute('stroke-width', '14');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('marker-end', `url(#arrow-${color in palette ? color : 'green'})`);
      if (opacity < 1) line.setAttribute('opacity', String(opacity));
      layer.appendChild(line);
    };

    // 1. Coach arrows
    if (hasCoach) {
      for (const [fromSq, toSq, color = 'green'] of state.arrows) {
        drawArrow(fromSq, toSq, color, 1);
      }
    }

    // 2. User square circles (Lichess right-click)
    if (hasUserCircles) {
      for (const item of state.userCircles) {
        drawCircle(item.sq, item.color, 1);
      }
    }

    // 3. User drawn arrows (Lichess right-click drag)
    if (hasUserArrows) {
      for (const [fromSq, toSq, color = 'green'] of state.userArrows) {
        drawArrow(fromSq, toSq, color, 1);
      }
    }

    // 4. Live right-click drag preview
    if (hasPreview) {
      const { from, to, color } = state.drawingArrow;
      if (from && to && from !== to) {
        drawArrow(from, to, color, 0.55);
      } else if (from) {
        drawCircle(from, color, 0.55);
      }
    }
  }

  function updatePlayerBars() {
    const bottomColor = state.orientation;
    const topColor = bottomColor === 'w' ? 'b' : 'w';
    const userSide = state.mode === 'pvp' ? state.pvp.myColor : (state.lesson ? state.lesson.side : 'w');

    dom.bottomAvatar.textContent = bottomColor === 'w' ? '♔' : '♚';
    dom.topAvatar.textContent = topColor === 'w' ? '♔' : '♚';

    const labelFor = c => {
      const colorName = c === 'w' ? 'سفید' : 'سیاه';
      if (state.mode === 'pvp') {
        if (c === state.pvp.myColor) return `${state.pvp.myName || 'شما'} (${colorName})`;
        return `${state.pvp.opponentJoined ? state.pvp.oppName : 'منتظر حریف...'} (${colorName})`;
      }
      if (c === userSide) return `شما (${colorName})`;
      return state.mode === 'play' ? `ربات حریف (${colorName})` : `حریف آموزشی (${colorName})`;
    };

    dom.bottomName.textContent = labelFor(bottomColor);
    dom.topName.textContent = labelFor(topColor);

    const turn = state.game.turn;
    const status = state.game.gameStatus();
    if (status.over) {
      dom.bottomTurn.textContent = 'پایان بازی';
      dom.topTurn.textContent = 'پایان بازی';
      dom.bottomTurn.classList.remove('active-turn');
      dom.topTurn.classList.remove('active-turn');
    } else {
      dom.bottomTurn.textContent = turn === bottomColor ? 'نوبت حرکت' : '';
      dom.topTurn.textContent = turn === topColor ? (state.botThinking ? 'در حال فکر...' : 'نوبت حرکت') : '';
      dom.bottomTurn.classList.toggle('active-turn', turn === bottomColor);
      dom.topTurn.classList.toggle('active-turn', turn === topColor);
    }

    // Captured pieces & material diff
    const mat = state.game.materialBalance();
    const renderCaps = (el, pieces, capColor, diff) => {
      let html = pieces.map(t => `<span class="captured-mini">${getPieceSvg(capColor, t)}</span>`).join('');
      if (diff > 0) html += `<span class="mat-diff">+${diff}</span>`;
      el.innerHTML = html;
    };
    if (bottomColor === 'w') {
      renderCaps(dom.bottomCaptured, mat.capturedByW, 'b', mat.diff);
      renderCaps(dom.topCaptured, mat.capturedByB, 'w', -mat.diff);
    } else {
      renderCaps(dom.bottomCaptured, mat.capturedByB, 'w', -mat.diff);
      renderCaps(dom.topCaptured, mat.capturedByW, 'b', mat.diff);
    }
  }

  function updateEvalBar() {
    const status = state.game.gameStatus();
    let cp = state.game.evaluate();
    let display = '';
    let whitePct = 50;

    if (status.over && status.reason === 'checkmate') {
      whitePct = status.winner === 'w' ? 100 : 0;
      display = status.winner === 'w' ? 'M' : '-M';
    } else if (status.over) {
      whitePct = 50;
      display = '0.0';
    } else {
      const pawns = cp / 100;
      display = (pawns > 0 ? '+' : '') + pawns.toFixed(1);
      // Sigmoid mapping for smooth visual bar
      whitePct = Math.max(5, Math.min(95, 50 + (50 * (2 / (1 + Math.exp(-0.0038 * cp)) - 1))));
    }

    dom.evalWhite.style.height = `${whitePct}%`;
    dom.evalScore.textContent = display;
  }

  function renderMoveList() {
    const hist = state.game.history;
    if (hist.length === 0) {
      dom.moveList.innerHTML = `<div class="empty-moves">هنوز حرکتی انجام نشده است.</div>`;
      return;
    }

    let html = '';
    for (let i = 0; i < hist.length; i++) {
      if (i % 2 === 0) {
        html += `<span class="move-num">${Math.floor(i / 2) + 1}.</span>`;
      }
      const isCur = i === hist.length - 1 ? 'current' : '';
      html += `<button class="move-chip ${isCur}" data-idx="${i}">${hist[i].san}</button>`;
    }
    dom.moveList.innerHTML = html;
    dom.moveList.scrollTop = dom.moveList.scrollHeight;

    if (state.mode === 'watch') {
      dom.moveList.querySelectorAll('.move-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          jumpWatchToStep(parseInt(btn.dataset.idx, 10) + 1);
        });
      });
    }
  }

  // ==================== USER INTERACTION ====================
  function canUserInteract() {
    if (state.botThinking || state.pendingTimer) return false;
    if (state.mode === 'watch') return false;
    const status = state.game.gameStatus();
    if (status.over) return false;
    if (state.mode === 'practice') {
      if (!state.lesson || state.stepIndex >= state.lesson.steps.length) return false;
      return state.game.turn === state.lesson.side;
    }
    if (state.mode === 'play') {
      return state.game.turn === (state.lesson ? state.lesson.side : 'w');
    }
    if (state.mode === 'pvp') {
      return state.pvp.opponentJoined && !state.pvp.over && state.game.turn === state.pvp.myColor;
    }
    return false;
  }

  function selectSquare(sqName, keepRender = false) {
    if (!canUserInteract()) return;
    const p = state.game.get(sqName);
    if (!p || p.color !== state.game.turn) {
      state.selectedSq = null;
      state.legalTargets = [];
      if (!keepRender) renderBoard();
      return;
    }
    state.selectedSq = sqName;
    const moves = state.game.legalMoves(sqName);
    state.legalTargets = [...new Set(moves.map(m => m.toSq))];
    if (!keepRender) renderBoard();
  }

  function handleSquareClick(sqName) {
    if (!canUserInteract()) return;

    if (state.selectedSq) {
      if (state.selectedSq === sqName) {
        state.selectedSq = null;
        state.legalTargets = [];
        renderBoard();
        return;
      }
      if (state.legalTargets.includes(sqName)) {
        attemptUserMove(state.selectedSq, sqName);
        return;
      }
    }

    const p = state.game.get(sqName);
    if (p && p.color === state.game.turn) {
      selectSquare(sqName);
    } else {
      state.selectedSq = null;
      state.legalTargets = [];
      renderBoard();
    }
  }

  function attemptUserMove(fromSq, toSq) {
    const legal = state.game.legalMoves(fromSq).filter(m => m.toSq === toSq);
    if (legal.length === 0) {
      state.selectedSq = null;
      state.legalTargets = [];
      renderBoard();
      return;
    }

    // Check if promotion choice is needed
    const isPromo = legal.some(m => m.promotion);
    if (isPromo) {
      if (state.mode === 'practice') {
        const expected = state.lesson.steps[state.stepIndex].move;
        if (expected.startsWith(fromSq + toSq) && expected.length === 5) {
          executeUserMove(fromSq, toSq, expected[4]);
          return;
        }
      }
      openPromotionModal(fromSq, toSq, state.game.turn);
      return;
    }

    executeUserMove(fromSq, toSq, null);
  }

  function openPromotionModal(fromSq, toSq, color) {
    state.pendingPromotion = { from: fromSq, to: toSq };
    dom.promoChoices.innerHTML = ['q', 'r', 'b', 'n'].map(t => `
      <button class="promo-btn" data-promo="${t}" title="${PIECE_FA[t]}">
        ${getPieceSvg(color, t)}
      </button>`).join('');
    dom.promoOverlay.classList.remove('hidden');

    dom.promoChoices.querySelectorAll('.promo-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const promo = btn.dataset.promo;
        dom.promoOverlay.classList.add('hidden');
        const p = state.pendingPromotion;
        state.pendingPromotion = null;
        if (p) executeUserMove(p.from, p.to, promo);
      });
    });
  }

  function playMoveSound(rec) {
    if (!rec) return;
    if (rec.isCheckmate) soundFX.victory();
    else if (rec.inCheck) soundFX.check();
    else if (rec.castle) soundFX.castle();
    else if (rec.captured) soundFX.capture();
    else soundFX.move();
  }

  function executeUserMove(fromSq, toSq, promo) {
    state.selectedSq = null;
    state.legalTargets = [];

    if (state.mode === 'practice') {
      handlePracticeUserMove(fromSq, toSq, promo);
    } else if (state.mode === 'play') {
      handleBotPlayUserMove(fromSq, toSq, promo);
    } else if (state.mode === 'pvp') {
      handlePvpUserMove(fromSq, toSq, promo);
    }
  }

  // ==================== PRACTICE MODE LOGIC ====================
  function preparePracticeTurn() {
    const lesson = state.lesson;
    if (!lesson) return;

    if (state.stepIndex >= lesson.steps.length) {
      finishPracticeLesson();
      return;
    }

    const step = lesson.steps[state.stepIndex];
    const isUserTurn = state.game.turn === lesson.side;

    if (isUserTurn) {
      setCoach({
        mood: 'happy',
        badge: `🎯 نوبت حرکت شما (قدم ${state.stepIndex + 1} از ${lesson.steps.length})`,
        message: step.prompt || 'بهترین حرکت آموزشی این پوزیسیون را پیدا کن و روی صفحه انجام بده!',
        tip: state.stepIndex === 0 ? lesson.summary : ''
      });
    } else {
      // Opponent's scripted opening/response move
      setCoach({
        mood: 'thinking',
        badge: '⏳ نوبت حرکت حریف...',
        message: 'حریف در حال انجام حرکت خودش است، ببین چه جوابی می‌دهد!'
      });
      state.pendingTimer = setTimeout(() => {
        state.pendingTimer = null;
        playScriptedOpponentStep();
      }, state.stepIndex === 0 ? 550 : 1250);
    }
  }

  function playScriptedOpponentStep() {
    const lesson = state.lesson;
    if (!lesson || state.mode !== 'practice' || state.stepIndex >= lesson.steps.length) return;

    const step = lesson.steps[state.stepIndex];
    const rec = state.game.move(step.move);
    if (!rec) return;

    state.lastMove = { from: rec.fromSq, to: rec.toSq };
    state.arrows = step.arrows || [];
    clearUserAnnotations();
    state.hintSquares = null;
    state.stepIndex++;
    state.stepMistakes = 0;

    playMoveSound(rec);
    updateProgressUI();
    renderBoard();
    renderMoveList();
    updateEvalBar();

    if (state.stepIndex >= lesson.steps.length) {
      setCoach({
        mood: 'celebrate',
        badge: `📢 حریف ${rec.san} بازی کرد`,
        message: step.explain,
        tip: step.tip || '',
        san: rec.san
      });
      finishPracticeLesson();
      return;
    }

    const nextStep = lesson.steps[state.stepIndex];
    setCoach({
      mood: 'happy',
      badge: `🎯 حریف ${rec.san} بازی کرد — نوبت شما!`,
      message: `${step.explain}\n\n👈 ${nextStep.prompt || 'حالا نوبت حرکت درست توست!'}`,
      tip: step.tip || '',
      san: rec.san
    });
  }

  function handlePracticeUserMove(fromSq, toSq, promo) {
    const lesson = state.lesson;
    const step = lesson.steps[state.stepIndex];
    const uci = fromSq + toSq + (promo || '');

    if (uci === step.move) {
      const rec = state.game.move(uci);
      state.lastMove = { from: rec.fromSq, to: rec.toSq };
      state.arrows = step.arrows || [];
      state.hintSquares = null;
      state.stepIndex++;
      state.stepMistakes = 0;

      playMoveSound(rec);
      soundFX.correct();
      updateProgressUI();
      renderBoard();
      renderMoveList();
      updateEvalBar();

      // Flash target square green
      const tEl = dom.chessboard.querySelector(`.square[data-sq="${rec.toSq}"]`);
      if (tEl) tEl.classList.add('correct-flash');

      showToast(`آفرین! حرکت عالی: ${rec.san} ✓`, 'success');

      setCoach({
        mood: 'happy',
        badge: `✅ آفرین! چرا ${rec.san} عالی بود؟`,
        message: step.explain,
        tip: step.tip || '',
        san: rec.san
      });

      if (state.stepIndex >= lesson.steps.length) {
        finishPracticeLesson();
      } else {
        // Trigger opponent's reply after giving user time to appreciate their move
        state.pendingTimer = setTimeout(() => {
          state.pendingTimer = null;
          playScriptedOpponentStep();
        }, 1550);
      }
    } else {
      // Wrong move! Give friendly, educational feedback
      state.mistakes++;
      state.stepMistakes++;
      soundFX.mistake();
      updateProgressUI();

      dom.boardFrame.classList.remove('shake');
      void dom.boardFrame.offsetWidth;
      dom.boardFrame.classList.add('shake');

      const expectedFrom = step.move.slice(0, 2);
      const movingPiece = state.game.get(expectedFrom);
      const pieceName = movingPiece ? PIECE_FA[movingPiece.type] : 'مهره';

      let nudge = `این حرکت بد نبود، اما در این درس دنبال ایده دقیق‌تری هستیم! ${step.prompt || ''}`;
      if (state.stepMistakes >= 2) {
        state.hintSquares = { from: expectedFrom, to: null };
        nudge = `کمک کوچک استاد: به ${pieceName} در خانه ${expectedFrom} نگاه کن! ${step.prompt || ''}`;
      }

      showToast('دوباره امتحان کن! GothamChess راهنماییت می‌کنه 💡', 'error');
      setCoach({
        mood: 'warning',
        badge: '🤔 نه دقیقاً! دوباره فکر کن...',
        message: nudge,
        tip: 'اگر گیر کردی، روی دکمه «💡 راهنمایی» کلیک کن تا فلش حرکت درست رو بهت نشون بدم!'
      });
      renderBoard();
    }
  }

  function finishPracticeLesson() {
    const lesson = state.lesson;
    const stars = calcStars();
    const prev = state.progress.completed[lesson.id];

    if (!prev) {
      state.progress.xp += lesson.xp;
      state.progress.completed[lesson.id] = { stars };
    } else if (stars > prev.stars) {
      state.progress.completed[lesson.id] = { stars };
    }

    // Award Daily Streak bonus if today's Daily Puzzle was just solved!
    let streakBonusMsg = '';
    const todayPuzzle = getTodayDailyPuzzle();
    if (lesson.category === 'daily' && todayPuzzle && lesson.id === todayPuzzle.id) {
      const todayKey = getTodayDateKey();
      const yestKey = getYesterdayDateKey();
      const curStreak = state.progress.dailyStreak || { count: 0, lastDate: '' };
      if (curStreak.lastDate !== todayKey) {
        const nextCount = curStreak.lastDate === yestKey ? curStreak.count + 1 : 1;
        state.progress.dailyStreak = { count: nextCount, lastDate: todayKey };
        state.progress.xp += 30;
        streakBonusMsg = ` 🔥 استریک روزانه: ${nextCount} روز (+30 XP جایزه!)`;
      }
    }

    saveProgress();
    updateStatsUI();
    renderCatalog();

    soundFX.victory();
    launchConfetti();

    const status = state.game.gameStatus();
    dom.ctaTitle.textContent = `تبریک! «${lesson.title}» کامل شد! (${'⭐'.repeat(stars)})${streakBonusMsg}`;
    dom.ctaSub.textContent = status.over
      ? 'بازی در این درس به نتیجه رسید! می‌توانی درس بعدی را شروع کنی یا دوباره تمرین کنی.'
      : 'حالا بهترین بخش: دکمه زیر را بزن و از همین پوزیسیون بازی را با ربات ادامه بده تا کامل مسلط شوی!';
    dom.btnContinueVsBot.classList.toggle('hidden', status.over);
    dom.completionCta.classList.remove('hidden');

    dom.coachCard.dataset.mood = 'celebrate';
    renderCoachAvatar('celebrate');
  }

  // ==================== WATCH / AUTO-PLAY MODE ====================
  function jumpWatchToStep(targetIndex) {
    if (!state.lesson) return;
    const clamped = Math.max(0, Math.min(state.lesson.steps.length, targetIndex));
    state.game = new ChessGame(state.lesson.startFen);
    state.stepIndex = 0;
    state.lastMove = null;
    state.arrows = [];
    clearUserAnnotations();
    state.hintSquares = null;

    let lastStep = null;
    let lastRec = null;
    for (let i = 0; i < clamped; i++) {
      const s = state.lesson.steps[i];
      const rec = state.game.move(s.move);
      if (rec) {
        lastRec = rec;
        lastStep = s;
        state.lastMove = { from: rec.fromSq, to: rec.toSq };
        state.stepIndex = i + 1;
      }
    }

    if (lastRec) playMoveSound(lastRec);
    state.arrows = lastStep ? (lastStep.arrows || []) : [];

    updateProgressUI();
    renderBoard();
    renderMoveList();
    updateEvalBar();

    if (lastStep && lastRec) {
      const who = lastRec.color === state.lesson.side ? 'حرکت اصلی ما' : 'پاسخ حریف';
      setCoach({
        mood: state.stepIndex >= state.lesson.steps.length ? 'celebrate' : 'happy',
        badge: `👀 ${who}: ${lastRec.san} (حرکت ${state.stepIndex} از ${state.lesson.steps.length})`,
        message: lastStep.explain,
        tip: lastStep.tip || '',
        san: lastRec.san
      });
    } else {
      setCoach({
        mood: 'happy',
        badge: '👀 نقطه شروع درس',
        message: state.lesson.summary,
        tip: 'دکمه «بعدی» یا «پخش خودکار» را بزن تا حرکت‌ها یکی‌یکی اجرا شوند.'
      });
    }
  }

  function toggleAutoPlay() {
    if (state.autoPlayTimer) {
      clearInterval(state.autoPlayTimer);
      state.autoPlayTimer = null;
      dom.btnAutoplay.innerHTML = '<span>▶️</span> پخش خودکار';
      return;
    }
    if (state.stepIndex >= state.lesson.steps.length) {
      jumpWatchToStep(0);
    }
    dom.btnAutoplay.innerHTML = '<span>⏸️</span> توقف پخش';
    state.autoPlayTimer = setInterval(() => {
      if (state.stepIndex >= state.lesson.steps.length) {
        clearInterval(state.autoPlayTimer);
        state.autoPlayTimer = null;
        dom.btnAutoplay.innerHTML = '<span>▶️</span> پخش مجدد';
        return;
      }
      jumpWatchToStep(state.stepIndex + 1);
    }, 2200);
  }

  // ==================== PLAY OUT VS AI BOT MODE ====================
  function startBotModeFromCurrentPosition() {
    clearTimers();
    state.mode = 'play';
    state.arrows = [];
    clearUserAnnotations();
    state.hintSquares = null;
    state.selectedSq = null;
    state.legalTargets = [];
    dom.completionCta.classList.add('hidden');
    updateModeUI();
    renderBoard();

    const userSide = state.lesson ? state.lesson.side : 'w';
    const status = state.game.gameStatus();
    if (status.over) {
      handleBotGameOver(status);
      return;
    }

    setCoach({
      mood: 'happy',
      badge: '🤖 حالت ادامه بازی آزاد با ربات',
      message: `عالی! حالا بازی از همین پوزیسیون به صورت کامل و آزاد در جریان است! تو با ${userSide === 'w' ? 'سفید' : 'سیاه'} بازی می‌کنی و من کنارتم تا هر حرکتت رو تحلیل کنم.`,
      tip: 'هر وقت حین بازی با ربات شک داشتی چه حرکتی بهترینه، روی «💡 راهنمایی» بزن تا بهترین حرکت رو با فلش نشونت بدم!'
    });

    if (state.game.turn !== userSide) {
      triggerBotMove();
    }
  }

  function handleBotPlayUserMove(fromSq, toSq, promo) {
    const evalBefore = state.game.evaluate();
    const userSide = state.lesson ? state.lesson.side : 'w';
    const sign = userSide === 'w' ? 1 : -1;

    const rec = state.game.move(fromSq + toSq + (promo || ''));
    if (!rec) return;

    state.lastMove = { from: rec.fromSq, to: rec.toSq };
    state.arrows = [];
    state.hintSquares = null;
    playMoveSound(rec);
    renderBoard();
    renderMoveList();
    updateEvalBar();

    const status = state.game.gameStatus();
    if (status.over) {
      handleBotGameOver(status);
      return;
    }

    // Live Coach feedback on user's move
    const evalAfter = state.game.evaluate();
    const delta = (evalAfter - evalBefore) * sign;

    let feedback = `حرکت ${rec.san} را انجام دادی.`;
    let mood = 'happy';
    let badge = '🎙️ گزارش زنده GothamChess';

    if (rec.inCheck) {
      feedback = `ایول! با ${rec.san} به شاه حریف کیش دادی و فشار را حفظ کردی!`;
    } else if (rec.castle) {
      feedback = `حرکت عالی! با قلعه رفتن شاهت را امن کردی و رخت وارد بازی شد.`;
    } else if (rec.promotion) {
      feedback = `تبریک! پیاده‌ات وزیر شد! حالا راحت بازی را تمام کن!`;
      mood = 'celebrate';
    } else if (rec.captured) {
      feedback = `با ${rec.san} یک ${PIECE_FA[rec.captured]} از حریف زدی!`;
    }

    if (delta < -220) {
      mood = 'warning';
      badge = '⚠️ مراقب باش!';
      feedback += ' به نظر می‌رسد مهره‌ای را بی‌دفاع گذاشتی یا فرصت خوبی به ربات دادی. می‌توانی «↩️ بازگشت» بزنی و دوباره امتحان کنی!';
    } else if (evalAfter * sign > 350) {
      feedback += ' برتری مادی و موقعیتی فوق‌العاده‌ای داری — مهره‌ها را تعویض کن و ساده ببر!';
    }

    setCoach({ mood, badge, message: feedback, san: rec.san });
    triggerBotMove();
  }

  function triggerBotMove() {
    state.botThinking = true;
    updatePlayerBars();

    state.pendingTimer = setTimeout(() => {
      state.pendingTimer = null;
      const result = state.game.getBestMove(state.botLevel);
      state.botThinking = false;
      if (!result || !result.move) {
        renderBoard();
        return;
      }

      const rec = state.game.move(result.move.uci);
      if (!rec) return;

      state.lastMove = { from: rec.fromSq, to: rec.toSq };
      state.arrows = [[rec.fromSq, rec.toSq, 'red']];
      clearUserAnnotations();
      playMoveSound(rec);
      renderBoard();
      renderMoveList();
      updateEvalBar();

      const status = state.game.gameStatus();
      if (status.over) {
        handleBotGameOver(status);
        return;
      }

      const userSide = state.lesson ? state.lesson.side : 'w';
      const evalCp = state.game.evaluate() * (userSide === 'w' ? 1 : -1);
      let botMsg = `ربات حرکت ${rec.san} را بازی کرد.`;
      if (rec.inCheck) botMsg += ' مواظب باش، به شاهت کیش داده!';
      else if (rec.captured) botMsg += ` حواست باشد یک ${PIECE_FA[rec.captured]} از تو زد!`;

      let tip = 'نوبت توست! دنبال مهره‌های بی‌دفاع حریف، کیش‌ها و چنگال‌ها بگرد.';
      if (evalCp > 300) tip = 'تو الان کاملاً برتری! بدون عجله حمله را تمام کن.';
      else if (evalCp < -300) tip = 'کمی عقبی ولی ناامید نشو! دنبال ضدحمله یا ترفند تاکتیکی باش (یا از «💡 راهنمایی» کمک بگیر).';

      setCoach({
        mood: rec.inCheck ? 'warning' : 'happy',
        badge: `🤖 پاسخ ربات: ${rec.san} — نوبت شما!`,
        message: botMsg,
        tip,
        san: rec.san
      });
    }, 480);
  }

  function handleBotGameOver(status) {
    const userSide = state.lesson ? state.lesson.side : 'w';
    if (status.reason === 'checkmate') {
      if (status.winner === userSide) {
        soundFX.victory();
        launchConfetti();
        state.progress.xp += 40;
        saveProgress();
        updateStatsUI();
        setCoach({
          mood: 'celebrate',
          badge: '🏆 کیش‌مات! تو برنده شدی! (+40 XP)',
          message: 'فوق‌العاده بود قهرمان!! ربات حریف را کاملاً کیش‌مات کردی! این تمرین عملی واقعاً نتیجه داد!',
          tip: 'حالا می‌توانی سراغ درس یا تله بعدی بروی یا سطح ربات را سخت‌تر کنی!'
        });
      } else {
        soundFX.mistake();
        setCoach({
          mood: 'warning',
          badge: '😅 کیش‌مات شدی!',
          message: 'اشکالی نداره، بهترین استادبزرگ‌ها هم با باختن یاد می‌گیرن! می‌توانی «↩️ بازگشت» یا «🔄 شروع مجدد» را بزنی و انتقام بگیری!',
          tip: 'دوباره از همین پوزیسیون امتحان کن و هر جا شک داشتی از راهنمایی GothamChess کمک بگیر.'
        });
      }
    } else {
      const reasonFa = {
        stalemate: 'پات (Stalemate)',
        insufficient: 'مهره ناکافی برای مات',
        'fifty-move': 'قانون ۵۰ حرکت',
        repetition: 'تکرار سه‌باره پوزیسیون'
      }[status.reason] || 'تساوی';
      setCoach({
        mood: 'happy',
        badge: `🤝 پایان بازی: تساوی (${reasonFa})`,
        message: `بازی با ${reasonFa} به تساوی رسید! اگر در حال تمرین دفاع پایان‌بازی بودی، این یک پیروزی بزرگ است!`
      });
    }
    renderBoard();
  }

  function explainBotHintMove(game, m, bestScore) {
    const myColor = game.turn;
    const oppColor = myColor === 'w' ? 'b' : 'w';
    const sign = myColor === 'w' ? 1 : -1;
    const myVal = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
    const centerSqs = new Set(['d4', 'e4', 'd5', 'e5']);
    const extCenterSqs = new Set(['c3', 'd3', 'e3', 'f3', 'c4', 'f4', 'c5', 'f5', 'c6', 'd6', 'e6', 'f6']);

    const wasInCheck = game.inCheck(myColor);
    const fromIdx = m.from;
    const toIdx = m.to;
    const fromR = fromIdx >> 3, fromF = fromIdx & 7;
    const toR = toIdx >> 3, toF = toIdx & 7;
    const files = 'abcdefgh';

    // Check which of our pieces were hanging/threatened BEFORE the move
    const wasMovingPieceThreatened =
      game.isSquareAttacked(fromIdx, oppColor) &&
      (!game.isSquareAttacked(fromIdx, myColor) || m.piece !== 'p');

    const hangingBefore = [];
    for (let i = 0; i < 64; i++) {
      const p = game.board[i];
      if (!p || p.color !== myColor || p.type === 'k' || i === fromIdx) continue;
      if (game.isSquareAttacked(i, oppColor) && !game.isSquareAttacked(i, myColor)) {
        hangingBefore.push({ idx: i, sq: idxToSq(i), type: p.type });
      }
    }

    // Simulate the recommended move on a cloned board
    const sim = game.clone();
    const rec = sim.move(m.uci);
    if (!rec) {
      return {
        message: `بهترین حرکت پیشنهادی: ${PIECE_FA[m.piece]} از ${m.fromSq} به ${m.toSq}.`,
        tip: '',
        extraArrows: []
      };
    }

    const reasons = [];
    const extraArrows = [];

    // 1. Checkmate or forced mate sequence
    if (rec.isCheckmate) {
      reasons.push('ضربه تمام‌کننده! این حرکت مستقیماً شاه حریف را کیش‌مات می‌کند!');
    } else if (bestScore * sign > 45000) {
      reasons.push('شروع یک ترکیب مات اجباری است و حریف دیگر راه فراری ندارد!');
    }

    // 2. Escaping check
    if (wasInCheck && !rec.isCheckmate) {
      if (m.piece === 'k') reasons.push('شاهت در کیش بود؛ با این حرکت شاه را به خانه امن می‌بری.');
      else if (m.captured) reasons.push(`کیش حریف را با زدن ${PIECE_FA[m.captured]} مهاجم برطرف می‌کند.`);
      else reasons.push(`مسیر کیش حریف را با ${PIECE_FA[m.piece]} مسدود می‌کند و شاهت را نجات می‌دهد.`);
    }

    // 3. Captures (free piece / winning trade / recapture)
    if (m.captured && !wasInCheck) {
      const targetDefendedBefore = game.isSquareAttacked(toIdx, oppColor);
      if (!targetDefendedBefore) {
        reasons.push(`${PIECE_FA[m.captured]} بی‌دفاع حریف در خانه ${m.toSq} را مجانی می‌زند!`);
      } else if (myVal[m.captured] > myVal[m.piece]) {
        reasons.push(`یک تعویض سودآور! با ${PIECE_FA[m.piece]}، ${PIECE_FA[m.captured]} ارزشمندتر حریف را می‌زند.`);
      } else if (myVal[m.captured] === myVal[m.piece]) {
        reasons.push(`${PIECE_FA[m.captured]} حریف را در ${m.toSq} می‌زند و تعادل/ساختار حریف را به هم می‌ریزد.`);
      } else {
        reasons.push(`${PIECE_FA[m.captured]} حریف را در ${m.toSq} می‌زند تا خط حمله باز شود یا امتیاز تاکتیکی بگیرد.`);
      }
    }

    // 4. Castling / Promotion
    if (m.castle) {
      const sideFa = (m.castle === 'K' || m.castle === 'k') ? 'کوچک' : 'بزرگ';
      reasons.push(`با قلعه ${sideFa}، شاهت را به پناهگاه امن می‌برد و همزمان رخت را به مرکز بازی وارد می‌کند.`);
    }
    if (m.promotion) {
      reasons.push(`پیاده‌ات را در عرض آخر به ${PIECE_FA[m.promotion]} تبدیل می‌کند و برتری قاطع می‌سازد!`);
    }

    // 5. Saving the moving piece from threat, or defending another hanging piece
    const nowSafe = !sim.isSquareAttacked(toIdx, oppColor) || sim.isSquareAttacked(toIdx, myColor);
    if (wasMovingPieceThreatened && !m.captured && !wasInCheck && nowSafe && m.piece !== 'k') {
      reasons.push(`${PIECE_FA[m.piece]} تو در خانه ${m.fromSq} زیر ضرب حریف بود و با رفتن به ${m.toSq} نجاتش می‌دهی.`);
    }
    const rescued = hangingBefore.find(h => sim.isSquareAttacked(h.idx, myColor));
    if (rescued && reasons.length < 2) {
      reasons.push(`از ${PIECE_FA[rescued.type]} بی‌دفاعت در خانه ${rescued.sq} حمایت می‌کند تا مفت از دست نرود.`);
      extraArrows.push([m.toSq, rescued.sq, 'amber']);
    }

    // 6. Tactical threats created by the moved piece on toSq (Forks, Attacks, Checks, Pins)
    const attackedEnemy = [];
    // Inspect squares attacked by our moved piece specifically
    const probe = sim.clone();
    probe.turn = myColor;
    const nextFromTo = probe._generatePseudoMoves(myColor, true).filter(x => x.from === toIdx && x.captured);
    const seenTargets = new Set();
    for (const atk of nextFromTo) {
      if (seenTargets.has(atk.to)) continue;
      seenTargets.add(atk.to);
      const tSq = idxToSq(atk.to);
      const tType = atk.captured;
      if (tType === 'k') continue;
      const tUndef = !sim.isSquareAttacked(atk.to, oppColor);
      if (tType !== 'p' || tUndef) {
        attackedEnemy.push({ sq: tSq, type: tType, val: myVal[tType], undef: tUndef });
      }
    }
    attackedEnemy.sort((a, b) => (b.val + (b.undef ? 2 : 0)) - (a.val + (a.undef ? 2 : 0)));

    if (rec.inCheck && !rec.isCheckmate) {
      if (attackedEnemy.length > 0) {
        const t = attackedEnemy[0];
        reasons.push(`هم به شاه حریف کیش می‌دهد و هم همزمان به ${PIECE_FA[t.type]} ${t.undef ? 'بی‌دفاع ' : ''}حریف در ${t.sq} حمله می‌کند (چنگال با کیش)!`);
        extraArrows.push([m.toSq, t.sq, 'amber']);
      } else {
        reasons.push('به شاه حریف کیش می‌دهد و او را مجبور به واکنش دفاعی می‌کند.');
      }
    } else if (!rec.isCheckmate && attackedEnemy.length >= 2 && attackedEnemy[0].val >= 3 && attackedEnemy[1].val >= 3) {
      const t1 = attackedEnemy[0], t2 = attackedEnemy[1];
      reasons.push(`چنگال (حمله دوگانه)! همزمان به ${PIECE_FA[t1.type]} در ${t1.sq} و ${PIECE_FA[t2.type]} در ${t2.sq} حمله می‌کند.`);
      extraArrows.push([m.toSq, t1.sq, 'amber'], [m.toSq, t2.sq, 'amber']);
    } else if (!rec.isCheckmate && attackedEnemy.length >= 1 && !m.captured) {
      const t = attackedEnemy[0];
      if (t.undef || t.val >= myVal[m.piece]) {
        reasons.push(`مستقیماً به ${PIECE_FA[t.type]} ${t.undef ? 'بی‌دفاع ' : ''}حریف در خانه ${t.sq} حمله می‌کند و حریف را به دفاع وادار می‌کند.`);
        extraArrows.push([m.toSq, t.sq, 'amber']);
      }
    }

    // Check for pin created by sliding piece (bishop / rook / queen)
    if (reasons.length < 2 && (m.piece === 'b' || m.piece === 'r' || m.piece === 'q')) {
      const dirs = m.piece === 'b'
        ? [[-1,-1],[-1,1],[1,-1],[1,1]]
        : m.piece === 'r'
          ? [[-1,0],[1,0],[0,-1],[0,1]]
          : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of dirs) {
        let nr = toR + dr, nc = toF + dc;
        let firstEnemy = null;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const cell = sim.board[nr * 8 + nc];
          if (cell) {
            if (cell.color === myColor) break;
            if (!firstEnemy) {
              firstEnemy = { type: cell.type, sq: idxToSq(nr * 8 + nc) };
            } else {
              if (cell.type === 'k' || (cell.type === 'q' && myVal[firstEnemy.type] < 9)) {
                reasons.push(`${PIECE_FA[firstEnemy.type]} حریف در ${firstEnemy.sq} را به ${PIECE_FA[cell.type]} آچمز می‌کند!`);
                extraArrows.push([m.toSq, idxToSq(nr * 8 + nc), 'amber']);
              }
              break;
            }
          }
          nr += dr; nc += dc;
        }
      }
    }

    // 7. Concrete Positional / Strategic Reasons (so quiet moves always have a real chess reason!)
    if (reasons.length === 0) {
      const homeRank = myColor === 'w' ? 7 : 0;
      const seventhRank = myColor === 'w' ? 1 : 6;
      const nearPromoRank = myColor === 'w' ? 2 : 5;

      // Count non-pawn material to detect endgame
      let nonPawnCount = 0;
      for (let i = 0; i < 64; i++) {
        const p = sim.board[i];
        if (p && p.type !== 'p' && p.type !== 'k') nonPawnCount++;
      }
      const isEndgame = nonPawnCount <= 4;

      if (m.piece === 'p') {
        // Check if passed pawn
        let isPassed = true;
        for (let df = -1; df <= 1; df++) {
          const nf = toF + df;
          if (nf < 0 || nf > 7) continue;
          const step = myColor === 'w' ? -1 : 1;
          for (let rr = toR + step; rr >= 0 && rr < 8; rr += step) {
            const q = sim.board[rr * 8 + nf];
            if (q && q.color === oppColor && q.type === 'p') { isPassed = false; break; }
          }
        }
        if (isPassed && (isEndgame || (myColor === 'w' ? toR <= nearPromoRank : toR >= nearPromoRank))) {
          reasons.push(`پیاده رونده‌ات را در ستون ${files[toF]} جلو می‌راند تا تهدید وزیر شدن بسازد.`);
        } else if (centerSqs.has(m.toSq)) {
          reasons.push(`مستقیماً مرکز صفحه (خانه ${m.toSq}) را تصاحب می‌کند و مسیر گسترش فیل‌ها و وزیرت را باز می‌کند.`);
        } else if ((m.toSq === 'c4' || m.toSq === 'c5' || m.toSq === 'f4' || m.toSq === 'f5') && attackedEnemy.length === 0) {
          reasons.push(`فضای جناحی می‌گیرد و به ساختار مرکزی حریف فشار می‌آورد.`);
        } else if ((m.toSq === 'g3' || m.toSq === 'b3' || m.toSq === 'g6' || m.toSq === 'b6')) {
          const fSq = m.toSq === 'g3' ? 'g2' : m.toSq === 'b3' ? 'b2' : m.toSq === 'g6' ? 'g7' : 'b7';
          reasons.push(`خانه ${fSq} را برای فینچتو فیل آماده می‌کند (یا سپر پیاده‌ای شاه را تقویت می‌کند).`);
        } else if ((m.toSq === 'h3' || m.toSq === 'h6' || m.toSq === 'a3' || m.toSq === 'a6')) {
          reasons.push(`جلوی پرش مهره‌های حریف به خانه‌های حساس جناحی را می‌گیرد و فضای تنفس (هواکش) می‌سازد.`);
        } else if (extCenterSqs.has(m.toSq)) {
          reasons.push(`زنجیره پیاده‌ای مرکز را مستحکم می‌کند و از خانه‌های کلیدی جلویش محافظت می‌کند.`);
        } else {
          reasons.push(`فضای بیشتری در ستون ${files[toF]} می‌گیرد و دست حریف را برای گسترش می‌بندد.`);
        }
      } else if ((m.piece === 'n' || m.piece === 'b') && fromR === homeRank) {
        reasons.push(`${PIECE_FA[m.piece]} را از ردیف اول وارد میدان می‌کند (گسترش سریع مهره) تا کنترل مرکز را بگیری و مسیر قلعه باز شود.`);
      } else if (m.piece === 'r') {
        let ownPawnsOnFile = 0, oppPawnsOnFile = 0;
        for (let r = 0; r < 8; r++) {
          const q = sim.board[r * 8 + toF];
          if (q && q.type === 'p') {
            if (q.color === myColor) ownPawnsOnFile++;
            else oppPawnsOnFile++;
          }
        }
        if (toR === seventhRank) {
          reasons.push('رخ را به عرض هفتم (عرض طلایی) می‌فرستد تا به پیاده‌های پایه و شاه حریف فشار سنگین بیاورد.');
        } else if (ownPawnsOnFile === 0 && oppPawnsOnFile === 0) {
          reasons.push(`رخ را روی ستون کاملاً باز ${files[toF]} مستقر می‌کند تا کنترل کل این خط را بگیرد.`);
        } else if (ownPawnsOnFile === 0) {
          reasons.push(`رخ را به ستون نیمه‌باز ${files[toF]} می‌آورد تا به پیاده‌های حریف در این ستون فشار بیاورد.`);
        } else {
          reasons.push(`رخ را به مرکزتر (ستون ${files[toF]}) می‌آورد تا از پیاده‌های مرکزی حمایت کرده و آماده باز شدن خطوط شود.`);
        }
      } else if (m.piece === 'k') {
        if (isEndgame) {
          reasons.push('در پایان‌بازی، شاه یک مهره تهاجمی کلیدی است! نزدیک کردن شاه به مرکز و پیاده‌ها مسیر برد را باز می‌کند.');
        } else {
          reasons.push(`شاه را به خانه امن‌تر ${m.toSq} منتقل می‌کند تا از خطرات تاکتیکی و کیش‌ها دور بماند.`);
        }
      } else if (m.piece === 'q') {
        reasons.push(`وزیر را به خانه استراتژیک ${m.toSq} می‌برد تا همزمان چند ستون و قطر کلیدی را کنترل کرده و ارتباط رخ‌ها را برقرار کند.`);
      } else if (m.piece === 'n') {
        reasons.push(`اسب را به خانه مرکزی‌تر ${m.toSq} منتقل می‌کند که تعداد خانه‌های تحت کنترلش را به حداکثر می‌رساند.`);
      } else if (m.piece === 'b') {
        reasons.push(`فیل را روی قطر بازتری در ${m.toSq} قرار می‌دهد تا هر دو جناح صفحه را زیر آتش بگیرد.`);
      }
    }

    // Compute evaluation summary tip
    const evalPawns = (bestScore * sign) / 100;
    let tip = '';
    if (bestScore * sign > 45000) {
      tip = 'وضعیت: مات اجباری به نفع تو! دقیق بازی کن تا کار تمام شود.';
    } else if (evalPawns >= 2.5) {
      tip = `ارزیابی استاد: برتری قاطع با تو (+${evalPawns.toFixed(1)}) — با دقت این برتری را حفظ کن.`;
    } else if (evalPawns >= 0.6) {
      tip = `ارزیابی استاد: وضعیت به نفع توست (+${evalPawns.toFixed(1)}).`;
    } else if (evalPawns <= -2.0) {
      tip = `ارزیابی استاد: الان عقب هستی (${evalPawns.toFixed(1)})، ولی این حرکت بهترین دفاع و شانس مقاومت توست.`;
    } else {
      tip = `ارزیابی استاد: بازی تقریباً متعادل است (${evalPawns >= 0 ? '+' : ''}${evalPawns.toFixed(1)}) و این دقیق‌ترین ادامه است.`;
    }

    const message = `پیشنهاد استاد: ${rec.san} (${PIECE_FA[m.piece]} از ${m.fromSq} به ${m.toSq}) — چرا؟ ${reasons.slice(0, 2).join(' ')}`;
    return { message, tip, san: rec.san, extraArrows };
  }

  // ==================== BUTTON HANDLERS ====================
  function handleHint() {
    if (state.mode === 'practice') {
      if (!state.lesson || state.stepIndex >= state.lesson.steps.length) return;
      if (state.game.turn !== state.lesson.side) return;
      const step = state.lesson.steps[state.stepIndex];
      const fromSq = step.move.slice(0, 2);
      const toSq = step.move.slice(2, 4);
      state.hintsUsed++;
      state.hintSquares = { from: fromSq, to: toSq };
      state.arrows = [[fromSq, toSq, 'green']];
      updateProgressUI();
      renderBoard();

      const p = state.game.get(fromSq);
      setCoach({
        mood: 'thinking',
        badge: '💡 راهنمایی GothamChess',
        message: `${p ? PIECE_FA[p.type] : 'مهره'} خانه ${fromSq} را به خانه ${toSq} ببر! ${step.prompt || ''}`,
        tip: 'فلش سبز روی صفحه دقیقاً مسیر حرکت درست را نشانت می‌دهد.'
      });
    } else if (state.mode === 'play' && canUserInteract()) {
      const best = state.game.getBestMove(3);
      if (!best || !best.move) return;
      const m = best.move;
      const explained = explainBotHintMove(state.game, m, best.score);

      state.hintSquares = { from: m.fromSq, to: m.toSq };
      state.arrows = [[m.fromSq, m.toSq, 'green'], ...(explained.extraArrows || [])];
      renderBoard();

      setCoach({
        mood: 'thinking',
        badge: '💡 تحلیل و دلیل پیشنهاد GothamChess',
        message: explained.message,
        tip: explained.tip,
        san: explained.san || ''
      });
    }
  }

  function handleShowSolution() {
    if (state.mode !== 'practice' || !canUserInteract()) return;
    const step = state.lesson.steps[state.stepIndex];
    state.hintsUsed++;
    updateProgressUI();
    executeUserMove(step.move.slice(0, 2), step.move.slice(2, 4), step.move[4] || null);
  }

  function handleUndo() {
    clearTimers();
    state.botThinking = false;
    state.arrows = [];
    clearUserAnnotations();
    state.hintSquares = null;
    state.selectedSq = null;
    state.legalTargets = [];

    if (state.mode === 'play') {
      // Undo both bot move and user move if possible
      const userSide = state.lesson ? state.lesson.side : 'w';
      if (state.game.history.length === 0) return;
      state.game.undo();
      if (state.game.turn !== userSide && state.game.history.length > 0) {
        state.game.undo();
      }
      const prev = state.game.history[state.game.history.length - 1];
      state.lastMove = prev ? { from: prev.fromSq, to: prev.toSq } : null;
      renderBoard();
      renderMoveList();
      updateEvalBar();
      showToast('یک حرکت به عقب برگشتیم ↩️');
    } else if (state.mode === 'practice') {
      if (state.stepIndex <= 0) return;
      // Step back to previous user turn
      const userSide = state.lesson.side;
      while (state.stepIndex > 0) {
        state.game.undo();
        state.stepIndex--;
        if (state.game.turn === userSide) break;
      }
      dom.completionCta.classList.add('hidden');
      const prev = state.game.history[state.game.history.length - 1];
      state.lastMove = prev ? { from: prev.fromSq, to: prev.toSq } : null;
      updateProgressUI();
      renderBoard();
      renderMoveList();
      updateEvalBar();
      preparePracticeTurn();
    }
  }

  function goToNextLesson() {
    const catList = ALL_LESSONS.filter(l => l.category === state.category);
    const idx = catList.findIndex(l => l.id === state.lesson.id);
    const next = catList[(idx + 1) % catList.length] || ALL_LESSONS[0];
    loadLesson(next, 'practice');
  }

  function startRandomDrill() {
    if (state.mode === 'pvp') leavePvpRoom(true);
    const unfinished = ALL_LESSONS.filter(l => !state.progress.completed[l.id]);
    const pool = unfinished.length > 0 ? unfinished : ALL_LESSONS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    loadLesson(pick, 'practice');
    showToast(`چالش تصادفی: ${pick.title} 🎲`, 'success');
  }

  // ==================== 2-PLAYER ONLINE PVP MODE (PC & PHONE) ====================
  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function updatePvpClocksUI() {
    const show = state.mode === 'pvp' && state.pvp.clockSeconds > 0 && state.pvp.opponentJoined;
    dom.topClock.classList.toggle('hidden', !show);
    dom.bottomClock.classList.toggle('hidden', !show);
    if (!show) return;

    const bottomColor = state.orientation;
    const topColor = bottomColor === 'w' ? 'b' : 'w';
    const bSec = bottomColor === 'w' ? state.pvp.wTime : state.pvp.bTime;
    const tSec = topColor === 'w' ? state.pvp.wTime : state.pvp.bTime;

    dom.bottomClock.textContent = formatClock(bSec);
    dom.topClock.textContent = formatClock(tSec);

    const activeTurn = state.pvp.over ? null : state.game.turn;
    dom.bottomClock.classList.toggle('running', activeTurn === bottomColor);
    dom.topClock.classList.toggle('running', activeTurn === topColor);
    dom.bottomClock.classList.toggle('low-time', bSec <= 30);
    dom.topClock.classList.toggle('low-time', tSec <= 30);
  }

  function stopPvpClock() {
    if (state.pvp.clockTimer) {
      clearInterval(state.pvp.clockTimer);
      state.pvp.clockTimer = null;
    }
  }

  function startPvpClock() {
    stopPvpClock();
    if (state.pvp.clockSeconds <= 0 || state.pvp.over) return;
    updatePvpClocksUI();
    state.pvp.clockTimer = setInterval(() => {
      if (state.mode !== 'pvp' || !state.pvp.opponentJoined || state.pvp.over) {
        stopPvpClock();
        return;
      }
      if (state.game.history.length === 0) return; // Clock starts after first move
      if (state.game.turn === 'w') state.pvp.wTime = Math.max(0, state.pvp.wTime - 1);
      else state.pvp.bTime = Math.max(0, state.pvp.bTime - 1);
      updatePvpClocksUI();

      if (state.pvp.wTime <= 0 || state.pvp.bTime <= 0) {
        const winner = state.pvp.wTime <= 0 ? 'b' : 'w';
        finishPvpMatch(winner, 'timeout');
      }
    }, 1000);
  }

  function setPvpStatus(kind, text) {
    dom.pvpStatusDot.className = 'pvp-dot ' + kind;
    dom.pvpStatusText.textContent = text;
  }

  function appendPvpChat(kind, text, sender = '') {
    const div = document.createElement('div');
    if (kind === 'sys') {
      div.className = 'chat-sys';
      div.textContent = text;
    } else {
      div.className = 'chat-msg ' + kind;
      if (sender) {
        const s = document.createElement('span');
        s.className = 'chat-sender';
        s.textContent = sender;
        div.appendChild(s);
      }
      const body = document.createElement('span');
      body.textContent = text;
      div.appendChild(body);
    }
    dom.pvpChatMessages.appendChild(div);
    dom.pvpChatMessages.scrollTop = dom.pvpChatMessages.scrollHeight;
  }

  function enterPvpTab() {
    clearTimers();
    state.category = 'pvp';
    state.mode = 'pvp';
    dom.categoryTabs.querySelectorAll('.cat-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.cat === 'pvp');
    });
    dom.catalogHeading.textContent = CATEGORY_META.pvp.title;
    dom.catalogSubtitle.textContent = CATEGORY_META.pvp.sub;
    dom.completionCta.classList.add('hidden');

    if (!state.pvp.roomCode) {
      state.game = new ChessGame();
      state.orientation = 'w';
      state.lastMove = null;
      state.arrows = [];
      clearUserAnnotations();
      dom.pvpLobby.classList.remove('hidden');
      dom.pvpActive.classList.add('hidden');
    } else {
      dom.pvpLobby.classList.add('hidden');
      dom.pvpActive.classList.remove('hidden');
    }

    // Update left meta card for PvP match
    dom.lessonEco.textContent = '1v1 آنلاین';
    dom.lessonSideTag.textContent = '📱 گوشی و 💻 کامپیوتر';
    dom.lessonDiffTag.textContent = 'زنده';
    dom.lessonDiffTag.className = 'diff-tag';
    dom.lessonTitle.textContent = 'مسابقه دو نفره آکادمی محدثه';
    dom.lessonEnglish.textContent = 'Live Cross-Device Chess Match';
    dom.lessonGoal.textContent = 'اتاق بساز و کد ۴ رقمی یا لینک دعوت را بفرست تا همزمان روی گوشی و کامپیوتر مسابقه بدید!';
    dom.stepProgressText.textContent = state.pvp.roomCode ? `اتاق #${state.pvp.roomCode}` : 'آماده ساخت یا ورود به اتاق';
    dom.stepProgressFill.style.width = state.pvp.opponentJoined ? '100%' : '20%';
    dom.starsPreview.textContent = '⚔️';

    updateModeUI();
    updatePvpClocksUI();
    renderBoard();
    renderMoveList();
    updateEvalBar();

    if (!state.pvp.opponentJoined) {
      setCoach({
        mood: 'happy',
        badge: '🎙️ GothamChess — میزبان مسابقه زنده',
        message: 'سلام! لِوی هستم (GothamChess)! آماده یک دوئل واقعی با برادرت یا دوستت هستی؟ یک اتاق بساز، کد ۴ رقمی یا لینک را بفرست تا من هم گزارش زنده بازی‌تون رو بدم!',
        tip: 'هیچ نیازی به نصب برنامه یا ثبت‌نام نیست؛ روی گوشی فقط لینک را باز کند یا کد ۴ رقمی را بزند!'
      });
    }
  }

  function ensurePvpClient() {
    if (state.pvp.client) state.pvp.client.disconnect(true);
    state.pvp.client = new OnlineRoomClient({
      onStatus: status => {
        if (status === 'connecting') {
          setPvpStatus('waiting', 'در حال اتصال به سرور آنلاین...');
        } else if (status === 'reconnecting') {
          state.pvp.connected = false;
          setPvpStatus('waiting', 'در حال اتصال مجدد...');
        } else if (status === 'error') {
          state.pvp.connected = false;
          setPvpStatus('error', 'اتصال برقرار نشد — اینترنت را چک کن و دوباره امتحان کن');
        } else if (status === 'connected') {
          state.pvp.connected = true;
          if (state.pvp.role === 'host') {
            if (state.pvp.opponentJoined) {
              setPvpStatus('online', `متصل — بازی با ${state.pvp.oppName}`);
            } else {
              setPvpStatus('waiting', `اتاق ${state.pvp.roomCode} آماده است! منتظر ورود حریف...`);
            }
          } else {
            setPvpStatus('waiting', `متصل به اتاق ${state.pvp.roomCode} — در حال هماهنگی با میزبان...`);
            sendGuestJoinHandshake();
          }
        }
      },
      onMessage: msg => handlePvpMessage(msg)
    });
  }

  function sendGuestJoinHandshake() {
    clearInterval(state.pvp.joinRetryTimer);
    let tries = 0;
    const sendNow = () => {
      if (!state.pvp.client || state.pvp.opponentJoined || state.mode !== 'pvp') {
        clearInterval(state.pvp.joinRetryTimer);
        return;
      }
      state.pvp.client.send({ type: 'join', name: state.pvp.myName });
      tries++;
      if (tries >= 8) clearInterval(state.pvp.joinRetryTimer);
    };
    sendNow();
    state.pvp.joinRetryTimer = setInterval(sendNow, 1800);
  }

  function createPvpRoom() {
    if (navigator.onLine === false) {
      showToast('الان آفلاینی! مسابقه آنلاین اینترنت می‌خواد، ولی تمام ۷۴ درس و ربات آفلاین کار می‌کنن 📡', 'error');
      return;
    }
    const code = generateRoomCode();
    const myName = (dom.pvpPlayerName.value || '').trim() || 'محدثه';
    let color = dom.pvpHostColor.value;
    if (color === 'r') color = Math.random() < 0.5 ? 'w' : 'b';
    const clockSec = parseInt(dom.pvpTimeControl.value, 10) || 0;

    stopPvpClock();
    clearInterval(state.pvp.joinRetryTimer);

    state.game = new ChessGame();
    state.lastMove = null;
    state.arrows = [];
    clearUserAnnotations();

    state.pvp.roomCode = code;
    state.pvp.role = 'host';
    state.pvp.myColor = color;
    state.pvp.myName = myName;
    state.pvp.oppName = 'حریف';
    state.pvp.opponentJoined = false;
    state.pvp.over = false;
    state.pvp.clockSeconds = clockSec;
    state.pvp.wTime = clockSec;
    state.pvp.bTime = clockSec;
    state.pvp.pendingRequest = null;
    state.orientation = color;

    dom.pvpLobby.classList.add('hidden');
    dom.pvpActive.classList.remove('hidden');
    dom.pvpRoomCodeDisplay.textContent = code;
    dom.pvpCodeCard.classList.remove('hidden');
    dom.pvpRequestBanner.classList.add('hidden');
    dom.btnPvpRematch.classList.add('hidden');
    dom.pvpChatMessages.innerHTML = '';
    appendPvpChat('sys', `اتاق #${code} ساخته شد! کد یا لینک را برای حریف بفرست.`);
    dom.stepProgressText.textContent = `اتاق #${code}`;

    ensurePvpClient();
    state.pvp.client.connect(code);

    updateModeUI();
    updatePvpClocksUI();
    renderBoard();
    renderMoveList();
    updateEvalBar();

    setCoach({
      mood: 'thinking',
      badge: `📡 اتاق #${code} ساخته شد!`,
      message: `کد ${code} را به برادرت بده یا روی «کپی لینک دعوت» بزن و براش بفرست تا روی گوشیش باز کنه! به محض ورودش، بازی خودکار شروع میشه!`,
      tip: 'رنگ مهره تو: ' + (color === 'w' ? 'سفید ♔ (شروع‌کننده بازی)' : 'سیاه ♚')
    });
  }

  function joinPvpRoom(rawCode) {
    if (navigator.onLine === false) {
      showToast('الان آفلاینی! برای اتصال به اتاق دوستت اینترنت لازمه 📡', 'error');
      return;
    }
    const code = String(rawCode || dom.pvpJoinCode.value || '').replace(/\s+/g, '').toUpperCase();
    if (code.length < 3) {
      showToast('کد ۴ رقمی اتاق را درست وارد کن!', 'error');
      return;
    }
    const myName = (dom.pvpPlayerName.value || '').trim() || 'حریف';

    stopPvpClock();
    clearInterval(state.pvp.joinRetryTimer);

    state.game = new ChessGame();
    state.lastMove = null;
    state.arrows = [];
    clearUserAnnotations();

    state.pvp.roomCode = code;
    state.pvp.role = 'guest';
    state.pvp.myColor = 'b';
    state.pvp.myName = myName;
    state.pvp.oppName = 'میزبان';
    state.pvp.opponentJoined = false;
    state.pvp.over = false;
    state.pvp.clockSeconds = 0;
    state.pvp.wTime = 0;
    state.pvp.bTime = 0;
    state.pvp.pendingRequest = null;

    dom.pvpLobby.classList.add('hidden');
    dom.pvpActive.classList.remove('hidden');
    dom.pvpRoomCodeDisplay.textContent = code;
    dom.pvpCodeCard.classList.add('hidden');
    dom.pvpRequestBanner.classList.add('hidden');
    dom.btnPvpRematch.classList.add('hidden');
    dom.pvpChatMessages.innerHTML = '';
    appendPvpChat('sys', `در حال اتصال به اتاق #${code}...`);
    dom.stepProgressText.textContent = `اتاق #${code}`;

    ensurePvpClient();
    state.pvp.client.connect(code);

    updateModeUI();
    renderBoard();
    renderMoveList();
  }

  function leavePvpRoom(silent = false) {
    stopPvpClock();
    clearInterval(state.pvp.joinRetryTimer);
    if (state.pvp.client) {
      if (!silent && state.pvp.connected) {
        state.pvp.client.send({ type: 'leave', name: state.pvp.myName });
      }
      state.pvp.client.disconnect(true);
      state.pvp.client = null;
    }
    state.pvp.roomCode = null;
    state.pvp.role = null;
    state.pvp.connected = false;
    state.pvp.opponentJoined = false;
    state.pvp.over = false;
    state.pvp.clockSeconds = 0;
    state.pvp.pendingRequest = null;

    dom.pvpLobby.classList.remove('hidden');
    dom.pvpActive.classList.add('hidden');
    dom.pvpRequestBanner.classList.add('hidden');
    dom.topClock.classList.add('hidden');
    dom.bottomClock.classList.add('hidden');
    document.body.classList.toggle('in-pvp-lobby', state.mode === 'pvp');

    // Clean ?room param from URL if present
    if (window.location.search.includes('room=')) {
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch (_) {}
    }

    if (!silent && state.mode === 'pvp') {
      enterPvpTab();
      showToast('از اتاق بازی خارج شدی.');
    }
  }

  function sendHostSync() {
    if (!state.pvp.client || state.pvp.role !== 'host') return;
    state.pvp.client.send({
      type: 'sync',
      fen: state.game.fen(),
      moves: state.game.history.map(h => h.uci),
      hostName: state.pvp.myName,
      guestName: state.pvp.oppName,
      hostColor: state.pvp.myColor,
      clockSeconds: state.pvp.clockSeconds,
      wTime: state.pvp.wTime,
      bTime: state.pvp.bTime,
      over: state.pvp.over
    });
  }

  function gothamLiveComment(rec, actorName) {
    if (rec.isCheckmate) return;
    if (rec.captured === 'r') {
      setCoach({
        mood: 'celebrate',
        badge: `🔥 گزارش زنده GothamChess — ${rec.san}`,
        message: `THE ROOOOOK!! ${actorName} رخ را زد (${rec.san})!! چه بازی پرهیجانی شد!`,
        san: rec.san
      });
    } else if (rec.captured === 'q') {
      setCoach({
        mood: 'celebrate',
        badge: `😱 گزارش زنده GothamChess — ${rec.san}`,
        message: `وااای!! وزیر افتاد!! ${actorName} با ${rec.san} وزیر را زد! ببینیم الان چی میشه!`,
        san: rec.san
      });
    } else if (rec.inCheck) {
      setCoach({
        mood: 'warning',
        badge: `⚡ کیش! — ${rec.san}`,
        message: `کیش از ${actorName} با حرکت ${rec.san}! مراقب شاهت باش!`,
        san: rec.san
      });
    } else if (rec.castle) {
      setCoach({
        mood: 'happy',
        badge: `🏰 قلعه رفت! — ${rec.san}`,
        message: `آفرین ${actorName}! شاه را با ${rec.san} به جای امن برد و بازی جدی شد!`,
        san: rec.san
      });
    } else if (rec.promotion) {
      setCoach({
        mood: 'celebrate',
        badge: `👑 تاج‌گذاری! — ${rec.san}`,
        message: `بوووم! ${actorName} پیاده‌اش را وزیر کرد (${rec.san})!!`,
        san: rec.san
      });
    } else if (rec.captured) {
      setCoach({
        mood: 'happy',
        badge: `⚔️ تعویض مهره — ${rec.san}`,
        message: `${actorName} با ${rec.san} یک ${PIECE_FA[rec.captured]} زد! نوبت حرکت بعدی است.`,
        san: rec.san
      });
    } else {
      const nextName = state.game.turn === state.pvp.myColor ? state.pvp.myName : state.pvp.oppName;
      setCoach({
        mood: 'happy',
        badge: `🎙️ گزارش زنده GothamChess — ${rec.san}`,
        message: `${actorName} حرکت ${rec.san} را بازی کرد. حالا نوبت ${nextName} است!`,
        san: rec.san
      });
    }
  }

  function handlePvpUserMove(fromSq, toSq, promo) {
    if (!state.pvp.opponentJoined || state.pvp.over) return;
    if (state.game.turn !== state.pvp.myColor) return;

    const rec = state.game.move(fromSq + toSq + (promo || ''));
    if (!rec) return;

    state.lastMove = { from: rec.fromSq, to: rec.toSq };
    state.arrows = [];
    playMoveSound(rec);
    renderBoard();
    renderMoveList();
    updateEvalBar();
    updatePvpClocksUI();

    if (state.pvp.client) {
      state.pvp.client.send({
        type: 'move',
        uci: rec.uci,
        wTime: state.pvp.wTime,
        bTime: state.pvp.bTime,
        seq: state.game.history.length
      });
    }

    const status = state.game.gameStatus();
    if (status.over) {
      finishPvpMatch(status.winner, status.reason);
    } else {
      gothamLiveComment(rec, state.pvp.myName);
    }
  }

  function finishPvpMatch(winnerColor, reason) {
    state.pvp.over = true;
    stopPvpClock();
    dom.btnPvpRematch.classList.remove('hidden');
    dom.pvpRequestBanner.classList.add('hidden');
    updatePvpClocksUI();
    renderBoard();

    const reasonFa = {
      checkmate: 'کیش‌مات',
      timeout: 'اتمام زمان',
      resign: 'تسلیم حریف',
      draw_agreed: 'توافق تساوی',
      stalemate: 'پات (Stalemate)',
      insufficient: 'مهره ناکافی',
      repetition: 'تکرار سه‌باره',
      'fifty-move': 'قانون ۵۰ حرکت'
    }[reason] || 'پایان بازی';

    if (!winnerColor) {
      appendPvpChat('sys', `🤝 بازی مساوی شد (${reasonFa}).`);
      setCoach({
        mood: 'happy',
        badge: `🤝 تساوی (${reasonFa})`,
        message: 'عجب نبرد پایاپایی! بازی با تساوی تمام شد! روی «🔄 بازی مجدد» بزنید تا دست بعدی را با رنگ‌های برعکس شروع کنید!'
      });
    } else if (winnerColor === state.pvp.myColor) {
      soundFX.victory();
      launchConfetti();
      state.progress.xp += 50;
      saveProgress();
      updateStatsUI();
      appendPvpChat('sys', `🏆 ${state.pvp.myName} با ${reasonFa} برنده شد!`);
      setCoach({
        mood: 'celebrate',
        badge: `🏆 پیروزی برای ${state.pvp.myName}! (${reasonFa}) +50 XP`,
        message: `ایول!! ${state.pvp.myName} با ${reasonFa} برنده این مسابقه شد! لِوی (GothamChess) بهت افتخار می‌کنه! 🔥`,
        tip: 'روی دکمه «🔄 بازی مجدد» بزن تا دست بعدی را با جابه‌جایی سفید و سیاه بازی کنید!'
      });
    } else {
      soundFX.mistake();
      appendPvpChat('sys', `👑 ${state.pvp.oppName} با ${reasonFa} برنده شد!`);
      setCoach({
        mood: 'warning',
        badge: `👑 برد برای ${state.pvp.oppName} (${reasonFa})`,
        message: `${state.pvp.oppName} این دست رو با ${reasonFa} برد! وقت انتقامه — روی «🔄 بازی مجدد» بزن!`
      });
    }
  }

  function startPvpRematch(swapColors = true) {
    if (swapColors) {
      state.pvp.myColor = state.pvp.myColor === 'w' ? 'b' : 'w';
    }
    state.orientation = state.pvp.myColor;
    state.game = new ChessGame();
    state.lastMove = null;
    state.arrows = [];
    clearUserAnnotations();
    state.pvp.over = false;
    state.pvp.pendingRequest = null;
    state.pvp.wTime = state.pvp.clockSeconds;
    state.pvp.bTime = state.pvp.clockSeconds;

    dom.btnPvpRematch.classList.add('hidden');
    dom.pvpRequestBanner.classList.add('hidden');
    appendPvpChat('sys', `🔄 بازی جدید شروع شد! رنگ شما: ${state.pvp.myColor === 'w' ? 'سفید ♔' : 'سیاه ♚'}`);

    startPvpClock();
    renderBoard();
    renderMoveList();
    updateEvalBar();
    soundFX.correct();

    setCoach({
      mood: 'happy',
      badge: '🔥 دست جدید شروع شد!',
      message: `رنگ‌ها جابه‌جا شدند! الان تو با ${state.pvp.myColor === 'w' ? 'سفید ♔' : 'سیاه ♚'} بازی می‌کنی. بریم برای یک بازی خفن دیگه!`
    });
  }

  function handlePvpMessage(msg) {
    if (state.mode !== 'pvp') return;

    if (msg.type === 'join' && state.pvp.role === 'host') {
      state.pvp.oppName = msg.name || 'حریف';
      const firstJoin = !state.pvp.opponentJoined;
      state.pvp.opponentJoined = true;
      dom.pvpCodeCard.classList.add('hidden');
      dom.stepProgressFill.style.width = '100%';
      setPvpStatus('online', `🟢 بازی زنده با ${state.pvp.oppName}`);
      updateModeUI();
      sendHostSync();

      if (firstJoin) {
        soundFX.victory();
        appendPvpChat('sys', `🎉 ${state.pvp.oppName} وارد اتاق شد! بازی شروع شد.`);
        startPvpClock();
        renderBoard();
        setCoach({
          mood: 'celebrate',
          badge: `⚔️ ${state.pvp.oppName} وارد شد — شروع مسابقه!`,
          message: `عالیه! ${state.pvp.oppName} وصل شد! تو با ${state.pvp.myColor === 'w' ? 'سفید ♔ (نوبت توست!)' : 'سیاه ♚ (منتظر حرکت اول سفید)'} بازی می‌کنی. موفق باشی!`,
          tip: 'یادت باشه با راست‌کلیک می‌تونی برای خودت فلش بکشی!'
        });
      }
    } else if (msg.type === 'sync' && state.pvp.role === 'guest') {
      clearInterval(state.pvp.joinRetryTimer);
      state.pvp.oppName = msg.hostName || 'میزبان';
      state.pvp.myColor = msg.hostColor === 'w' ? 'b' : 'w';
      state.pvp.clockSeconds = msg.clockSeconds || 0;
      state.pvp.wTime = msg.wTime || 0;
      state.pvp.bTime = msg.bTime || 0;
      state.pvp.over = !!msg.over;
      const firstJoin = !state.pvp.opponentJoined;
      state.pvp.opponentJoined = true;
      state.orientation = state.pvp.myColor;

      // Rebuild game from start + moves so history stays synced
      state.game = new ChessGame();
      let lastRec = null;
      if (Array.isArray(msg.moves) && msg.moves.length > 0) {
        for (const uci of msg.moves) {
          const r = state.game.move(uci);
          if (r) lastRec = r;
        }
      } else if (msg.fen) {
        state.game.loadFen(msg.fen);
      }
      state.lastMove = lastRec ? { from: lastRec.fromSq, to: lastRec.toSq } : null;
      state.arrows = [];
      clearUserAnnotations();

      dom.stepProgressFill.style.width = '100%';
      setPvpStatus('online', `🟢 بازی زنده با ${state.pvp.oppName}`);
      updateModeUI();
      startPvpClock();
      renderBoard();
      renderMoveList();
      updateEvalBar();

      if (firstJoin) {
        soundFX.victory();
        appendPvpChat('sys', `🎉 به اتاق ${state.pvp.oppName} وصل شدی! رنگ شما: ${state.pvp.myColor === 'w' ? 'سفید ♔' : 'سیاه ♚'}`);
        setCoach({
          mood: 'celebrate',
          badge: `⚔️ وصل شدی به ${state.pvp.oppName}!`,
          message: `خوش اومدی! لِوی هستم (GothamChess)! الان روبه‌روی ${state.pvp.oppName} نشستی و با مهره ${state.pvp.myColor === 'w' ? 'سفید ♔ (نوبت حرکت توست!)' : 'سیاه ♚'} بازی می‌کنی!`,
          tip: 'هر حرکتی روی گوشی یا کامپیوتر انجام بدی، لحظه‌ای روی صفحه حریف ظاهر میشه!'
        });
      }
    } else if (msg.type === 'move') {
      if (state.pvp.over) return;
      if (typeof msg.seq === 'number' && msg.seq <= state.game.history.length) return;
      const rec = state.game.move(msg.uci);
      if (!rec) {
        if (state.pvp.role === 'guest' && state.pvp.client) {
          state.pvp.client.send({ type: 'join', name: state.pvp.myName });
        }
        return;
      }
      if (typeof msg.wTime === 'number') state.pvp.wTime = msg.wTime;
      if (typeof msg.bTime === 'number') state.pvp.bTime = msg.bTime;

      state.lastMove = { from: rec.fromSq, to: rec.toSq };
      state.arrows = [[rec.fromSq, rec.toSq, 'red']];
      clearUserAnnotations();
      playMoveSound(rec);
      renderBoard();
      renderMoveList();
      updateEvalBar();
      updatePvpClocksUI();

      const status = state.game.gameStatus();
      if (status.over) {
        finishPvpMatch(status.winner, status.reason);
      } else {
        gothamLiveComment(rec, state.pvp.oppName);
      }
    } else if (msg.type === 'chat') {
      appendPvpChat('opp', msg.text, msg.name || state.pvp.oppName);
      showToast(`${msg.name || state.pvp.oppName}: ${msg.text}`);
    } else if (msg.type === 'resign') {
      finishPvpMatch(state.pvp.myColor, 'resign');
    } else if (msg.type === 'draw_offer') {
      state.pvp.pendingRequest = 'draw';
      dom.pvpRequestText.textContent = `🤝 ${state.pvp.oppName} پیشنهاد تساوی داده است! قبول می‌کنی؟`;
      dom.pvpRequestBanner.classList.remove('hidden');
      showToast('حریف پیشنهاد تساوی داد!');
    } else if (msg.type === 'draw_accept') {
      finishPvpMatch(null, 'draw_agreed');
    } else if (msg.type === 'draw_decline') {
      showToast('حریف پیشنهاد تساوی را رد کرد — بازی ادامه دارد!', 'error');
    } else if (msg.type === 'rematch_req') {
      state.pvp.pendingRequest = 'rematch';
      dom.pvpRequestText.textContent = `🔄 ${state.pvp.oppName} درخواست بازی مجدد داده! پایه هستی؟`;
      dom.pvpRequestBanner.classList.remove('hidden');
      showToast('درخواست بازی مجدد از حریف! 🔄', 'success');
    } else if (msg.type === 'rematch_accept') {
      startPvpRematch(true);
    } else if (msg.type === 'leave') {
      appendPvpChat('sys', `🚪 ${msg.name || state.pvp.oppName} از اتاق خارج شد.`);
      setPvpStatus('waiting', 'حریف از اتاق خارج شد');
      showToast('حریف از اتاق خارج شد.', 'error');
    }
  }

  // ==================== EVENT BINDINGS ====================
  function bindEvents() {
    // Category tabs
    dom.categoryTabs.querySelectorAll('.cat-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const nextCat = tab.dataset.cat;
        if (nextCat === 'pvp') {
          enterPvpTab();
          return;
        }
        if (state.mode === 'pvp') {
          leavePvpRoom(true);
        }
        // Reset active filters when switching category so lessons/daily puzzles always show up cleanly
        state.sideFilter = 'all';
        state.diffFilter = 'all';
        state.search = '';
        if (dom.lessonSearch) dom.lessonSearch.value = '';
        if (dom.diffFilter) dom.diffFilter.value = 'all';
        dom.sideFilters.querySelectorAll('.filter-pill').forEach(b => {
          b.classList.toggle('active', b.dataset.side === 'all');
        });

        state.category = nextCat;
        dom.categoryTabs.querySelectorAll('.cat-tab').forEach(t => t.classList.toggle('active', t === tab));
        renderCatalog();
        if (nextCat === 'daily') {
          const todayP = getTodayDailyPuzzle();
          if (todayP) loadLesson(todayP, 'practice');
        } else {
          const firstInCat = ALL_LESSONS.find(l => l.category === state.category);
          if (firstInCat) loadLesson(firstInCat, 'practice');
        }
      });
    });

    if (dom.btnJumpToday) {
      dom.btnJumpToday.addEventListener('click', () => {
        const todayP = getTodayDailyPuzzle();
        if (todayP) {
          loadLesson(todayP, 'practice');
          showToast('📅 مسئله امروز بارگذاری شد!', 'success');
        }
      });
    }

    // 2-Player Online PvP Controls
    dom.btnPvpCreate.addEventListener('click', createPvpRoom);
    dom.btnPvpJoin.addEventListener('click', () => joinPvpRoom(dom.pvpJoinCode.value));
    dom.pvpJoinCode.addEventListener('keydown', e => {
      if (e.key === 'Enter') joinPvpRoom(dom.pvpJoinCode.value);
    });

    dom.btnPvpCopyCode.addEventListener('click', () => {
      if (!state.pvp.roomCode) return;
      navigator.clipboard?.writeText(state.pvp.roomCode).catch(() => {});
      showToast(`کد ${state.pvp.roomCode} کپی شد! 📋`, 'success');
    });

    dom.btnPvpCopyLink.addEventListener('click', () => {
      if (!state.pvp.roomCode) return;
      const url = `${window.location.origin}${window.location.pathname}?room=${state.pvp.roomCode}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      showToast('لینک دعوت کپی شد! بفرست برای گوشیش 🔗', 'success');
    });

    dom.btnPvpDraw.addEventListener('click', () => {
      if (!state.pvp.opponentJoined || state.pvp.over || !state.pvp.client) return;
      state.pvp.client.send({ type: 'draw_offer' });
      showToast('پیشنهاد تساوی برای حریف ارسال شد 🤝');
    });

    dom.btnPvpResign.addEventListener('click', () => {
      if (!state.pvp.opponentJoined || state.pvp.over || !state.pvp.client) return;
      state.pvp.client.send({ type: 'resign' });
      const oppColor = state.pvp.myColor === 'w' ? 'b' : 'w';
      finishPvpMatch(oppColor, 'resign');
    });

    dom.btnPvpRematch.addEventListener('click', () => {
      if (!state.pvp.client) return;
      state.pvp.client.send({ type: 'rematch_req' });
      showToast('درخواست بازی مجدد ارسال شد! 🔄');
    });

    dom.btnPvpReqAccept.addEventListener('click', () => {
      const req = state.pvp.pendingRequest;
      state.pvp.pendingRequest = null;
      dom.pvpRequestBanner.classList.add('hidden');
      if (!state.pvp.client) return;
      if (req === 'draw') {
        state.pvp.client.send({ type: 'draw_accept' });
        finishPvpMatch(null, 'draw_agreed');
      } else if (req === 'rematch') {
        state.pvp.client.send({ type: 'rematch_accept' });
        startPvpRematch(true);
      }
    });

    dom.btnPvpReqDecline.addEventListener('click', () => {
      const req = state.pvp.pendingRequest;
      state.pvp.pendingRequest = null;
      dom.pvpRequestBanner.classList.add('hidden');
      if (req === 'draw' && state.pvp.client) {
        state.pvp.client.send({ type: 'draw_decline' });
      }
    });

    dom.btnPvpLeave.addEventListener('click', () => leavePvpRoom(false));

    const sendPvpChatText = txt => {
      const clean = (txt || '').trim();
      if (!clean || !state.pvp.client) return;
      state.pvp.client.send({ type: 'chat', text: clean, name: state.pvp.myName });
      appendPvpChat('me', clean, state.pvp.myName);
    };

    dom.pvpQuickReactions.querySelectorAll('.react-chip').forEach(btn => {
      btn.addEventListener('click', () => sendPvpChatText(btn.dataset.msg));
    });

    dom.pvpChatForm.addEventListener('submit', e => {
      e.preventDefault();
      sendPvpChatText(dom.pvpChatInput.value);
      dom.pvpChatInput.value = '';
    });

    // Side filter pills
    dom.sideFilters.querySelectorAll('.filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.sideFilter = btn.dataset.side;
        dom.sideFilters.querySelectorAll('.filter-pill').forEach(b => b.classList.toggle('active', b === btn));
        renderCatalog();
      });
    });

    dom.lessonSearch.addEventListener('input', e => {
      state.search = e.target.value;
      renderCatalog();
    });

    dom.diffFilter.addEventListener('change', e => {
      state.diffFilter = e.target.value;
      renderCatalog();
    });

    // Mode tabs
    dom.modeTabs.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === state.mode) return;
        if (nextMode === 'play') {
          startBotModeFromCurrentPosition();
        } else if (nextMode === 'watch') {
          clearTimers();
          state.mode = 'watch';
          dom.completionCta.classList.add('hidden');
          updateModeUI();
          jumpWatchToStep(state.stepIndex);
        } else {
          loadLesson(state.lesson, 'practice');
        }
      });
    });

    dom.botLevel.addEventListener('change', e => {
      state.botLevel = parseInt(e.target.value, 10) || 2;
      showToast(`سطح ربات تغییر کرد: ${e.target.options[e.target.selectedIndex].text}`);
    });

    // Board controls
    dom.btnHint.addEventListener('click', handleHint);
    dom.btnSolution.addEventListener('click', handleShowSolution);
    dom.btnAutoplay.addEventListener('click', toggleAutoPlay);
    dom.btnStepPrev.addEventListener('click', () => {
      clearTimers();
      jumpWatchToStep(state.stepIndex - 1);
    });
    dom.btnStepNext.addEventListener('click', () => {
      clearTimers();
      jumpWatchToStep(state.stepIndex + 1);
    });
    dom.btnUndo.addEventListener('click', handleUndo);
    dom.btnReset.addEventListener('click', () => loadLesson(state.lesson, state.mode === 'watch' ? 'watch' : 'practice'));
    dom.btnFlip.addEventListener('click', () => {
      state.orientation = state.orientation === 'w' ? 'b' : 'w';
      renderBoard();
      updatePvpClocksUI();
    });

    dom.btnContinueVsBot.addEventListener('click', startBotModeFromCurrentPosition);
    dom.btnPlayFromHere.addEventListener('click', startBotModeFromCurrentPosition);
    dom.btnNextLesson.addEventListener('click', goToNextLesson);
    dom.btnRandomDrill.addEventListener('click', startRandomDrill);

    // Theme picker
    document.querySelectorAll('.theme-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const theme = dot.dataset.theme;
        document.body.dataset.boardTheme = theme;
        document.querySelectorAll('.theme-dot').forEach(d => d.classList.toggle('active', d === dot));
        state.progress.theme = theme;
        saveProgress();
      });
    });

    // Sound toggle
    dom.btnSound.addEventListener('click', () => {
      soundFX.enabled = !soundFX.enabled;
      dom.btnSound.textContent = soundFX.enabled ? '🔊' : '🔇';
      state.progress.sound = soundFX.enabled;
      saveProgress();
    });

    // Lichess-style right-click square marking & arrow drawing
    dom.boardFrame.addEventListener('contextmenu', e => {
      e.preventDefault();
    });

    dom.chessboard.addEventListener('mousedown', e => {
      if (e.button !== 2) return;
      e.preventDefault();
      const sq = getSquareFromPointer(e);
      if (!sq) return;
      state.drawingArrow = { from: sq, to: sq, color: getAnnotationColor(e) };
      renderArrows();
    });

    window.addEventListener('mousemove', e => {
      if (!state.drawingArrow) return;
      const sq = getSquareFromPointer(e);
      if (sq && sq !== state.drawingArrow.to) {
        state.drawingArrow.to = sq;
        renderArrows();
      }
    });

    window.addEventListener('mouseup', e => {
      if (!state.drawingArrow || e.button !== 2) return;
      const { from, color } = state.drawingArrow;
      const to = getSquareFromPointer(e) || state.drawingArrow.to;
      state.drawingArrow = null;

      if (from && to) {
        if (from === to) {
          const idx = state.userCircles.findIndex(c => c.sq === from);
          if (idx >= 0) {
            if (state.userCircles[idx].color === color) state.userCircles.splice(idx, 1);
            else state.userCircles[idx].color = color;
          } else {
            state.userCircles.push({ sq: from, color });
          }
        } else {
          const idx = state.userArrows.findIndex(a => a[0] === from && a[1] === to);
          if (idx >= 0) {
            if (state.userArrows[idx][2] === color) state.userArrows.splice(idx, 1);
            else state.userArrows[idx][2] = color;
          } else {
            state.userArrows.push([from, to, color]);
          }
        }
      }
      renderArrows();
    });

    // Keyboard shortcuts (Left/Right in Watch mode)
    document.addEventListener('keydown', e => {
      if (state.mode === 'watch') {
        if (e.key === 'ArrowLeft') { clearTimers(); jumpWatchToStep(state.stepIndex + 1); }
        if (e.key === 'ArrowRight') { clearTimers(); jumpWatchToStep(state.stepIndex - 1); }
      }
    });
  }

  // ==================== PWA INSTALL & OFFLINE SUPPORT ====================
  let deferredInstallPrompt = null;

  function setupPwa() {
    // Register Offline-First Service Worker (works on HTTPS & localhost)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => {
          reg.update().catch(() => {});
        })
        .catch(() => {});
    }

    // Hide install button if already running as installed standalone app
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone && dom.btnInstallPwa) {
      dom.btnInstallPwa.classList.add('hidden');
    }

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (dom.btnInstallPwa) dom.btnInstallPwa.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (dom.btnInstallPwa) dom.btnInstallPwa.classList.add('hidden');
      showToast('اپلیکیشن «آکادمی شطرنج محدثه» نصب شد! از این به بعد آفلاین هم باز میشه 🎉', 'success');
    });

    if (dom.btnInstallPwa) {
      dom.btnInstallPwa.addEventListener('click', async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice.catch(() => null);
          if (choice && choice.outcome === 'accepted') {
            deferredInstallPrompt = null;
          }
        } else {
          const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
          const msg = isIos
            ? 'در آیفون (Safari): دکمه Share (مربع با فلش بالا) را بزن و «Add to Home Screen» را انتخاب کن!'
            : 'در منوی مرورگر (سه نقطه یا آیکون نصب در نوار آدرس) گزینه «نصب اپلیکیشن / Install App» یا «افزودن به صفحه اصلی» را بزن!';
          setCoach({
            mood: 'happy',
            badge: '📲 راهنمای نصب اپلیکیشن (قابل اجرا بدون اینترنت!)',
            message: msg,
            tip: 'بعد از یک بار باز شدن، کل ۷۴ درس، تله‌ها، مسئله روز و ربات ۳ سطحی روی دستگاهت ذخیره میشن و حتی در قطعی کامل اینترنت یا نت ملی باز میشن!'
          });
          showToast('راهنمای نصب اپ در باکس GothamChess نمایش داده شد 📲', 'success');
        }
      });
    }

    // Live Online/Offline status indicator
    const syncOnlineStatus = () => {
      const offline = navigator.onLine === false;
      if (dom.offlineBanner) dom.offlineBanner.classList.toggle('hidden', !offline);
    };
    window.addEventListener('online', () => {
      syncOnlineStatus();
      showToast('اینترنت وصل شد! بخش مسابقه آنلاین دو نفره آماده است 🌐', 'success');
    });
    window.addEventListener('offline', () => {
      syncOnlineStatus();
      showToast('حالت آفلاین فعال شد — همه درس‌ها و ربات همچنان کار می‌کنند 📡');
    });
    syncOnlineStatus();
  }

  // ==================== BOOT ====================
  function init() {
    setupPwa();
    // Restore theme & sound preferences
    const savedTheme = state.progress.theme || 'emerald';
    document.body.dataset.boardTheme = savedTheme;
    document.querySelectorAll('.theme-dot').forEach(d => {
      d.classList.toggle('active', d.dataset.theme === savedTheme);
    });
    soundFX.enabled = state.progress.sound !== false;
    dom.btnSound.textContent = soundFX.enabled ? '🔊' : '🔇';

    bindEvents();
    updateStatsUI();
    renderCoachAvatar('happy');

    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom && inviteRoom.trim().length >= 3) {
      dom.pvpPlayerName.value = 'بازیکن ۲';
      enterPvpTab();
      joinPvpRoom(inviteRoom.trim());
    } else if (ALL_LESSONS.length > 0) {
      loadLesson(ALL_LESSONS[0], 'practice');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
