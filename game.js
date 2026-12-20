/* ============================================================
   WHO'S THAT POKÉMON — game.js
   ============================================================ */

/* == CONFIG =================================================== */
const CONFIG = {
  MAX_POKEMON_ID : 1025,
  LEVEL_THRESHOLD: 50,
  MASTER_VOLUME  : 0.95,
  CRY_VOLUME     : 0.5,    /* niveau de base des cris (× curseur de volume) */
  SAVE_KEY       : 'wtp_save',
  LEVELUP_HIDE   : 6000,
  HINT_RATIOS    : [0.2, 0.4, 0.6],   /* part du nom révélée à chaque indice (jamais le nom entier) */
  LEVELUP_SOUNDS : {
    picross: 'https://raw.githubusercontent.com/kevinraphael95/random-useful-stuff/main/pokemonlevelup/pok-mon-picross.mp3',
    bank   : 'https://raw.githubusercontent.com/kevinraphael95/random-useful-stuff/main/pokemonlevelup/pok-mon-bank.mp3',
  },
  CHALLENGE      : { TIME: 20, LIVES: 3 },   /* mode défi : secondes par Pokémon, vies */
  GRAPHQL: 'https://beta.pokeapi.co/graphql/v1beta',
};

/* == DRAPEAUX (SVG : les emojis drapeaux ne s'affichent pas sous Windows) == */
const FLAGS = {
  fr: '<svg viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#0055a4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ef4135"/></svg>',
  en: '<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#012169"/><path d="M0 0l60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" stroke-width="8"/></svg>',
};

/* == TEXTES =================================================== */
const T = {
  fr: {
    lab: 'Nom du Pokémon', ph: 'Écris le nom ici…', ask: 'Qui est ce Pokémon ?', load: 'Chargement…',
    guess: 'Valider ✓', hint: '💡 Indice', reveal: '👁 Voir la réponse', revealSub: 'compte comme raté',
    skip: '⏭ Passer', skipSub: 'sans pénalité', next: '▶ Suivant', nextSub: 'nouveau Pokémon',
    hintStep: (k) => k === 1 ? '1ʳᵉ lettre' : `${k} premières lettres`,
    lblOk: 'Trouvés', lblKo: 'Ratés', lblStreak: 'Série',
    langLabel: 'Langue : français. Passer en anglais',
    soundOn: 'Son activé. Couper le son', soundOff: 'Son coupé. Activer le son',
    good: 'Bravo !', bad: 'Raté, essaie encore.', done: 'Voici la réponse. Clique sur « Suivant ».',
    empty: 'Écris un nom avant de valider.', hintTxt: 'Indice :', err: 'Erreur de chargement. Clique sur « Suivant ».',
    keys: '<kbd>Entrée</kbd> valider · <kbd>Tab</kbd> indice · <kbd>Échap</kbd> passer',
    level: (l) => `NIVEAU ${l}`,
    xp: (x, l) => `${x} / ${CONFIG.LEVEL_THRESHOLD} bonnes réponses avant le niveau ${l + 1}`,
    popupTitle: 'NIVEAU SUPÉRIEUR', popupSub: (l) => `NIVEAU ${l} ATTEINT`,
    chalOff: 'Activer le mode défi', chalOn: 'Mode défi activé. Revenir au mode normal',
    timeUp: 'Temps écoulé ! −1 vie', lostLife: 'Raté ! −1 vie', loseLife: 'perd une vie', skipSubChal: 'perd une vie',
    lives: (n) => `${n} vies restantes`,
    hudScore: (s, b) => `SCORE ${s} · MAX ${b}`,
    gameOver: 'GAME OVER', finalScore: (s) => `SCORE : ${s}`, bestScore: (b) => `MEILLEUR : ${b}`, newRecord: 'NOUVEAU RECORD !',
    retry: 'REJOUER', quit: 'QUITTER',
    volume: 'Volume',
  },
  en: {
    lab: 'Pokémon name', ph: 'Type the name here…', ask: "Who's that Pokémon?", load: 'Loading…',
    guess: 'Submit ✓', hint: '💡 Hint', reveal: '👁 Show answer', revealSub: 'counts as a miss',
    skip: '⏭ Skip', skipSub: 'no penalty', next: '▶ Next', nextSub: 'new Pokémon',
    hintStep: (k) => k === 1 ? '1st letter' : `First ${k} letters`,
    lblOk: 'Found', lblKo: 'Missed', lblStreak: 'Streak',
    langLabel: 'Language: English. Switch to French',
    soundOn: 'Sound on. Mute', soundOff: 'Sound off. Turn on',
    good: 'Well done!', bad: 'Not quite, try again.', done: 'Here is the answer. Press “Next”.',
    empty: 'Type a name first.', hintTxt: 'Hint:', err: 'Loading error. Press “Next”.',
    keys: '<kbd>Enter</kbd> submit · <kbd>Tab</kbd> hint · <kbd>Esc</kbd> skip',
    level: (l) => `LEVEL ${l}`,
    xp: (x, l) => `${x} / ${CONFIG.LEVEL_THRESHOLD} correct answers to level ${l + 1}`,
    popupTitle: 'LEVEL UP', popupSub: (l) => `LEVEL ${l} REACHED`,
    chalOff: 'Start challenge mode', chalOn: 'Challenge mode on. Back to normal mode',
    timeUp: "Time's up! −1 life", lostLife: 'Missed! −1 life', loseLife: 'costs a life', skipSubChal: 'costs a life',
    lives: (n) => `${n} lives left`,
    hudScore: (s, b) => `SCORE ${s} · BEST ${b}`,
    gameOver: 'GAME OVER', finalScore: (s) => `SCORE: ${s}`, bestScore: (b) => `BEST: ${b}`, newRecord: 'NEW RECORD!',
    retry: 'RETRY', quit: 'QUIT',
    volume: 'Volume',
  },
};

/* == STORAGE ================================================== */
const Storage = {
  load() {
    try { return JSON.parse(localStorage.getItem(CONFIG.SAVE_KEY)) || null; }
    catch { return null; }
  },
  save(state) {
    try { localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(state)); }
    catch (e) { console.error('Save error:', e); }
  },
};

/* == API : PokéAPI + cache + noms pour l'autocomplétion ======= */
const Api = (() => {
  const cache = new Map();

  async function fetchJSON(url) {
    if (cache.has(url)) return cache.get(url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
    const data = await res.json();
    cache.set(url, data);
    return data;
  }

  function preloadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload  = () => resolve(url);
      img.onerror = () => reject(new Error(`Image failed: ${url}`));
      img.src = url;
    });
  }

  async function loadPokemon(id) {
    const data    = await fetchJSON(`https://pokeapi.co/api/v2/pokemon/${id}`);
    const species = await fetchJSON(data.species.url);
    const imgUrl  = data.sprites.other?.['official-artwork']?.front_default || data.sprites.front_default;
    await preloadImage(imgUrl);
    return { data, species, imgUrl };
  }

  /* Tous les noms FR/EN en une requête (language_id 5 = fr, 9 = en).
     Si ça échoue, le jeu marche pareil, juste sans suggestions. */
  async function loadNames() {
    const query = '{ pokemon_v2_pokemonspeciesname(where:{language_id:{_in:[5,9]}}) { name language_id } }';
    const res = await fetch(CONFIG.GRAPHQL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) throw new Error(`GraphQL ${res.status}`);
    const rows = (await res.json()).data.pokemon_v2_pokemonspeciesname;
    const out = { fr: [], en: [] };
    rows.forEach(r => out[r.language_id === 5 ? 'fr' : 'en'].push(r.name));
    out.fr.sort((a, b) => a.localeCompare(b, 'fr'));
    out.en.sort();
    return out;
  }

  return { loadPokemon, loadNames };
})();

/* == SONS ===================================================== */
const Sfx = (() => {
  let actx = null, muted = false, vol = 1;   /* vol = curseur de volume, 0 à 1 */
  const buffers = {};
  const ctx = () => {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  };

  /* Chaque son = liste de notes : f (Hz), f2 (glissando), t (début), d (durée), v (volume) */
  const SOUNDS = {
    ui     : [{ type: 'sine',     f: 520, f2: 620, t: 0,   d: .12, v: .5 }],
    correct: [523, 659, 784].map((f, i) => ({ type: 'sine', f, t: i * .12, d: .2, v: .6 })),
    wrong  : [{ type: 'sine',     f: 300, f2: 180, t: 0,   d: .3,  v: .4 }],
    reveal : [392, 494, 587].map((f, i) => ({ type: 'triangle', f, t: i * .12, d: .25, v: .5 })),
    hint   : [{ type: 'sine',     f: 600, f2: 740, t: 0,   d: .2,  v: .35 }],
    newmon : [{ type: 'sine',     f: 500, f2: 220, t: 0,   d: .4,  v: .5 }],
    levelup: [[523, 0], [659, .15], [784, .3], [988, .5], [784, .75]].map(([f, t]) => ({ type: 'triangle', f, t, d: .5, v: .6 })),
  };

  function play(name) {
    if (muted || vol <= 0) return;
    try {
      const c = ctx(), now = c.currentTime;
      SOUNDS[name].forEach(({ type, f, f2, t, d, v }) => {
        const osc = c.createOscillator(), gain = c.createGain(), s = now + t;
        osc.type = type;
        osc.frequency.setValueAtTime(f, s);
        if (f2) osc.frequency.exponentialRampToValueAtTime(f2, s + d);
        gain.gain.setValueAtTime(CONFIG.MASTER_VOLUME * v * vol, s);
        gain.gain.exponentialRampToValueAtTime(0.001, s + d);
        osc.connect(gain); gain.connect(c.destination);
        osc.start(s); osc.stop(s + d);
      });
    } catch (e) { console.warn('Audio error:', e); }
  }

  async function preload() {
    for (const [key, url] of Object.entries(CONFIG.LEVELUP_SOUNDS)) {
      try {
        const ab = await (await fetch(url)).arrayBuffer();
        buffers[key] = await ctx().decodeAudioData(ab);
      } catch (e) { console.warn(`Audio preload failed [${key}]:`, e); }
    }
  }

  function playLevelUp() {
    if (muted || vol <= 0) return;
    const buf = buffers[Math.random() < 0.99 ? 'picross' : 'bank'];
    if (!buf) return play('levelup');
    const c = ctx(), src = c.createBufferSource(), gain = c.createGain();
    gain.gain.value = 0.6 * vol;
    src.buffer = buf; src.connect(gain); gain.connect(c.destination); src.start(0);
  }

  /* Cri du Pokémon (fichier audio fourni par PokéAPI) */
  let cryAudio = null;
  function playCry(url) {
    /* la promesse se résout quand le cri est fini (ou tout de suite s'il n'y a rien à jouer) */
    return new Promise((resolve) => {
      if (muted || vol <= 0 || !url) return resolve();
      try {
        if (cryAudio) cryAudio.pause();
        const a = cryAudio = new Audio(url);
        a.volume = Math.min(1, CONFIG.CRY_VOLUME * vol);
        a.addEventListener('ended', resolve, { once: true });
        a.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 3000);   /* sécurité si l'événement « ended » n'arrive jamais */
        a.play().catch(resolve);
      } catch (e) { console.warn('Cry error:', e); resolve(); }
    });
  }

  return {
    play, preload, playLevelUp, playCry,
    setMuted: (v) => { muted = v; },
    setVolume: (v) => { vol = Math.max(0, Math.min(1, v)); if (cryAudio) cryAudio.volume = Math.min(1, CONFIG.CRY_VOLUME * vol); },
    getVolume: () => vol,
    isMuted : () => muted,
  };
})();

/* == DOM ====================================================== */
const $ = (id) => document.getElementById(id);

/* == JEU ====================================================== */
const Game = (() => {
  /* État */
  let current = null, nextPromise = null, lang = 'fr';
  let ok = 0, ko = 0, streak = 0, level = 1, xp = 0;
  let hintStep = 0, revealed = false, loading = false;
  let lastPokemonId = null, wasRevealed = false;
  let names = { fr: [], en: [] }, matches = [], sel = -1;
  let bannerState = ['info', '❔', 'ask'];
  let levelupTimer = null, pendingLevelUp = false;
  let challenge = { on: false, lives: 0, score: 0 }, chalBest = 0;
  let roundId = 0, timerId = null, chalStart = 0;

  const t = () => T[lang];
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const randomId = () => Math.floor(Math.random() * CONFIG.MAX_POKEMON_ID) + 1;
  const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

  function getNames() {
    if (!current) return { en: '', fr: '' };
    const find = (l) => current.species.names.find(n => n.language.name === l)?.name ?? current.data.name;
    return { en: find('en'), fr: find('fr') };
  }
  const currentName = () => getNames()[lang];

  /* Indices adaptés à la longueur du nom : toujours au moins 1 lettre cachée */
  const hintCount = () => current ? Math.max(0, Math.min(CONFIG.HINT_RATIOS.length, [...currentName()].length - 1)) : 0;
  const hintLen = (step) => {
    const n = [...currentName()].length;
    return Math.min(n - 1, Math.max(step, Math.round(n * CONFIG.HINT_RATIOS[step - 1])));
  };
  const renderHintCost = () => {
    $('hint-cost').textContent = hintStep >= hintCount() ? '—' : t().hintStep(hintLen(hintStep + 1));
  };

  /* == Sauvegarde == */
  function persist() {
    Storage.save({
      level, xp, correct: ok, wrong: ko, streak,
      muted: Sfx.isMuted(),
      lastPokemonId: current?.data?.id ?? lastPokemonId,
      wasRevealed: revealed,
      best: chalBest,
      volume: Sfx.getVolume(),
    });
  }

  function loadSave() {
    const s = Storage.load();
    if (!s) return;
    level = s.level || 1; xp = s.xp || 0;
    ok = s.correct || 0;  ko = s.wrong || 0; streak = s.streak || 0;
    lastPokemonId = s.lastPokemonId || null;
    wasRevealed   = s.wasRevealed || false;
    chalBest      = s.best || 0;
    if (typeof s.volume === 'number') Sfx.setVolume(s.volume);
    if (s.muted) Sfx.setMuted(true);
  }

  /* == Affichage == */
  /* « idle » = message d'attente (« Qui est ce Pokémon ? ») : le CSS le masque sur mobile */
  function banner(kind, icon, key, extra = '') {
    bannerState = [kind, icon, key, extra];
    const b = $('banner');
    b.className = `banner ${kind}`;
    b.classList.toggle('idle', key === 'ask');
    $('banner-icon').textContent = icon;
    $('banner-text').textContent = (t()[key] ?? key) + extra;
  }

  /* Petit écran : tirets (nombre de lettres) + lettres d'indice, puis nom complet */
  function renderName() {
    const el = $('lcd-name');
    el.classList.toggle('hidden', !revealed);
    if (!current) { el.textContent = '_ _ _'; return; }
    const n = currentName(), shown = hintStep ? hintLen(Math.min(hintStep, hintCount())) : 0;
    el.textContent = revealed
      ? n.toUpperCase()
      : [...n].map((c, i) => (c === ' ' || c === '-') ? c : (i < shown ? c.toUpperCase() : '_')).join('');
  }

  function renderStats() {
    $('level-display').textContent = t().level(level);
    $('ok-n').textContent = ok;
    $('ko-n').textContent = ko;
    $('streak-n').textContent = streak;
    $('xp-fill').style.width = `${(xp / CONFIG.LEVEL_THRESHOLD) * 100}%`;
    $('xp-label').textContent = t().xp(xp, level);
    $('xp-bar').setAttribute('aria-valuenow', xp);
  }

  function renderSkip() {
    const b = $('btn-skip');
    $('skip-label').textContent = revealed ? t().next : t().skip;
    $('skip-sub').textContent   = revealed ? t().nextSub : (challenge.on ? t().skipSubChal : t().skipSub);
    b.classList.toggle('go', revealed);
  }

  /* Réglages : drapeau = langue actuelle, icône = état du son */
  function renderSettings() {
    const lb = $('btn-lang');
    lb.innerHTML = FLAGS[lang];
    lb.setAttribute('aria-label', t().langLabel);
    lb.title = t().langLabel;

    const mb = $('btn-mute'), muted = Sfx.isMuted();
    mb.firstElementChild.textContent = muted ? '🔇' : '🔊';
    mb.classList.toggle('off', muted);
    mb.setAttribute('aria-pressed', !muted);
    mb.setAttribute('aria-label', muted ? t().soundOff : t().soundOn);
    mb.title = muted ? t().soundOff : t().soundOn;

    const cb = $('btn-challenge');
    cb.classList.toggle('active', challenge.on);
    cb.setAttribute('aria-pressed', challenge.on);
    cb.setAttribute('aria-label', challenge.on ? t().chalOn : t().chalOff);
    cb.title = challenge.on ? t().chalOn : t().chalOff;

    const vs = $('vol');
    vs.value = Math.round(Sfx.getVolume() * 100);
    vs.setAttribute('aria-label', t().volume);
    vs.title = t().volume;
  }

  function renderTexts() {
    document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = t()[el.dataset.t]; });
    $('guess-input').placeholder = t().ph;
    if (challenge.on) document.querySelector('#btn-reveal small').textContent = t().loseLife;
    renderHud();
    renderHintCost();
    document.documentElement.lang = lang;
    renderSettings();
    banner(...bannerState);
    renderStats(); renderSkip(); renderName();
  }

  function setPlayable(on) {
    ['btn-guess', 'btn-hint', 'btn-reveal'].forEach(id => { $(id).disabled = !on; });
    $('guess-input').disabled = !on;
  }

  /* == Suggestions == */
  function closeSugg() {
    $('sugg').hidden = true;
    $('guess-input').setAttribute('aria-expanded', 'false');
    $('guess-input').removeAttribute('aria-activedescendant');
    sel = -1;
  }
  function openSugg() {
    const q = normalize($('guess-input').value);
    if (!q) return closeSugg();
    matches = names[lang].filter(n => normalize(n).startsWith(q)).slice(0, 5);
    if (!matches.length || (matches.length === 1 && normalize(matches[0]) === q)) return closeSugg();
    $('sugg').innerHTML = matches.map((m, i) => `<li role="option" id="opt${i}" data-i="${i}">${m}</li>`).join('');
    $('sugg').hidden = false;
    $('guess-input').setAttribute('aria-expanded', 'true');
    sel = -1;
  }
  function pick(i) { $('guess-input').value = matches[i]; closeSugg(); $('guess-input').focus(); }
  function moveSel(d) {
    const items = [...$('sugg').children];
    if (!items.length) return;
    sel = (sel + d + items.length) % items.length;
    items.forEach((li, i) => li.setAttribute('aria-selected', i === sel));
    $('guess-input').setAttribute('aria-activedescendant', `opt${sel}`);
  }

  /* == XP / niveau == */
  function addXP() {
    xp++;
    if (xp >= CONFIG.LEVEL_THRESHOLD) { xp = 0; level++; pendingLevelUp = true; }   /* le popup s'affiche après le cri, dans endRound */
  }
  function levelUp() {
    Sfx.playLevelUp();
    $('levelup-title').textContent = t().popupTitle;
    $('levelup-sub').textContent   = t().popupSub(level);
    $('levelup').classList.add('show');
    $('levelup-ok').focus();
    clearTimeout(levelupTimer);
    levelupTimer = setTimeout(hideLevelUp, CONFIG.LEVELUP_HIDE);
    const lvl = $('level-display');
    lvl.classList.add('flash');
    setTimeout(() => lvl.classList.remove('flash'), 1500);
  }
  function hideLevelUp() {
    if (!$('levelup').classList.contains('show')) return;
    $('levelup').classList.remove('show');
    clearTimeout(levelupTimer);
    if (revealed) $('btn-skip').focus({ preventScroll: true });
  }

  /* == MODE DÉFI == */
  function renderHud() {
    const max = CONFIG.CHALLENGE.LIVES, lives = Math.max(0, challenge.lives);
    $('hearts').textContent = '❤️'.repeat(lives) + '🖤'.repeat(max - lives);
    $('hearts').setAttribute('aria-label', t().lives(lives));
    $('hud-score').textContent = t().hudScore(challenge.score, Math.max(chalBest, challenge.score));
  }

  function renderTimer(left) {
    $('hud-time').textContent = Math.ceil(left);
    $('hud-fill').style.width = `${(left / CONFIG.CHALLENGE.TIME) * 100}%`;
    $('hud-bar').classList.toggle('low', left <= 5);
  }

  function stopTimer() { clearInterval(timerId); timerId = null; }

  function startTimer() {
    stopTimer();
    chalStart = performance.now();
    renderTimer(CONFIG.CHALLENGE.TIME);
    timerId = setInterval(() => {
      const left = CONFIG.CHALLENGE.TIME - (performance.now() - chalStart) / 1000;
      if (left <= 0) { renderTimer(0); timeUp(); } else renderTimer(left);
    }, 100);
  }

  function timeUp() {
    if (!challenge.on || revealed || !current) return;
    stopTimer();
    Sfx.play('wrong');
    banner('ko', '⏰', 'timeUp');
    endRound(false);
  }

  /* Après chaque manche du défi : on enlève une vie si raté, puis suivant (ou game over) tout seul */
  function afterChallengeRound(correct, cryDone) {
    const id = roundId;
    if (!correct) { challenge.lives--; renderHud(); }
    const over = challenge.lives <= 0;
    Promise.all([cryDone, sleep(correct ? 900 : 2200)]).then(() => {
      if (!challenge.on || id !== roundId) return;   /* le joueur a déjà cliqué sur « Suivant » */
      if (over) gameOver(); else newPokemon();
    });
  }

  function gameOver() {
    stopTimer();
    const record = challenge.score > chalBest;
    if (record) chalBest = challenge.score;
    persist();
    Sfx.play('wrong');
    $('gameover-title').textContent = t().gameOver;
    $('gameover-score').textContent = t().finalScore(challenge.score);
    $('gameover-best').textContent  = record ? t().newRecord : t().bestScore(chalBest);
    $('gameover-retry').textContent = t().retry;
    $('gameover-quit').textContent  = t().quit;
    renderHud();
    $('gameover').classList.add('show');
    $('gameover-retry').focus();
  }
  function hideGameOver() { $('gameover').classList.remove('show'); }

  function applyMode() {
    $('screen').classList.toggle('chal', challenge.on);
    $('hud').hidden = !challenge.on;
    renderTexts();
  }

  function startChallenge() {
    challenge = { on: true, lives: CONFIG.CHALLENGE.LIVES, score: 0 };
    hideGameOver();
    Sfx.play('ui');
    applyMode();
    newPokemon();
  }

  function quitChallenge() {
    stopTimer(); roundId++;
    challenge.on = false;
    hideGameOver();
    Sfx.play('ui');
    applyMode();
    newPokemon();
  }

  function toggleChallenge() { challenge.on ? quitChallenge() : startChallenge(); }

  /* == Fin de manche == */
  function endRound(correct) {
    stopTimer();
    revealed = true;
    $('screen').classList.add('revealed');
    if (correct) $('screen').classList.add('flash');
    $('lcd-name').classList.toggle('correct', !!correct);
    setPlayable(false);
    closeSugg();
    renderName(); renderSkip(); renderStats();
    persist();
    const cries = current?.data?.cries;
    const cryDone = Sfx.playCry(cries?.latest || cries?.legacy);
    if (pendingLevelUp) { pendingLevelUp = false; cryDone.then(levelUp); }
    if (!$('levelup').classList.contains('show')) $('btn-skip').focus({ preventScroll: true });
    if (challenge.on) afterChallengeRound(correct, cryDone);
  }

  /* == Nouveau Pokémon == */
  async function newPokemon() {
    if (loading) return;
    loading = true;
    roundId++; stopTimer();
    hintStep = 0;
    const screen = $('screen');
    screen.classList.add('loading');   /* 'revealed' reste le temps du fondu */
    $('lcd-name').classList.remove('correct');
    $('guess-input').value = '';
    $('guess-input').classList.remove('shake', 'wrong');
    closeSugg();
    setPlayable(false);
    $('btn-skip').disabled = true;
    banner('info', '⏳', 'load');
    await sleep(250);

    try {
      /* si le préchargement a échoué (null), on recharge un Pokémon tout de suite */
      const payload = (nextPromise && await nextPromise) || await Api.loadPokemon(randomId());
      nextPromise = null;
      current = payload; revealed = false;

      /* image encore invisible : on repasse en silhouette sans transition, puis on la fait réapparaître */
      screen.classList.add('snap');
      screen.classList.remove('revealed', 'flash');
      $('pokemon-img').src = payload.imgUrl;
      void screen.offsetWidth;
      screen.classList.remove('snap', 'loading');
      setPlayable(true);
      banner('info', '❔', 'ask');
      renderName(); renderSkip(); renderTexts();
      persist();
      prefetchNext();
      if (challenge.on) startTimer();
      if (!('ontouchstart' in window)) $('guess-input').focus({ preventScroll: true });
    } catch (err) {
      console.error('newPokemon error:', err);
      nextPromise = null;
      screen.classList.remove('loading');
      banner('ko', '⚠', 'err');
    } finally {
      loading = false;
      $('btn-skip').disabled = false;
    }
  }

  function prefetchNext() {
    nextPromise = Api.loadPokemon(randomId()).catch(() => null);
  }

  /* == Actions == */
  function check() {
    if (!current || revealed) return;
    const input = $('guess-input'), guess = input.value.trim();
    if (!guess) return banner('info', '✏️', 'empty');

    const n = getNames();
    if (normalize(guess) === normalize(n.en) || normalize(guess) === normalize(n.fr)) {
      if (challenge.on) { challenge.score++; renderHud(); }   /* le défi ne touche pas aux stats du mode normal */
      else { ok++; streak++; addXP(); }
      banner('ok', '✔', 'good');
      endRound(true);
    } else {
      if (!challenge.on) { ko++; streak = 0; }   /* en défi, une faute ne coûte pas de vie */
      Sfx.play('wrong');
      banner('ko', '✖', 'bad');
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake', 'wrong');
      input.select();
      renderStats(); persist();
    }
  }

  function hint() {
    if (!current || revealed || hintStep >= hintCount()) return;
    Sfx.play('hint');
    hintStep++;
    const start = [...currentName()].slice(0, hintLen(hintStep)).join('').toUpperCase();
    banner('info', '💡', 'hintTxt', ` ${start}…`);
    renderHintCost();
    renderName();
  }

  function reveal() {
    if (!current || revealed) return;
    if (challenge.on) banner('ko', '💔', 'lostLife');
    else { ko++; streak = 0; banner('info', '👁', 'done'); }
    endRound(false);
  }

  /* « Passer » avant la fin de manche, « Suivant » après : même bouton */
  function skipOrNext() {
    if (loading) return;
    if (challenge.on) {
      if (challenge.lives <= 0) return;   /* game over en cours */
      if (!revealed) return reveal();     /* « Passer » = perdre une vie */
    }
    Sfx.play('newmon');
    newPokemon();
  }

  /* Un seul bouton : le drapeau affiché est la langue actuelle, un clic bascule */
  function toggleLang() {
    lang = lang === 'fr' ? 'en' : 'fr';
    Sfx.play('ui');
    closeSugg();
    renderTexts();
  }

  function toggleMute() {
    Sfx.setMuted(!Sfx.isMuted());
    renderSettings();
    persist();
  }

  /* == Init == */
  async function init() {
    loadSave();
    renderTexts();
    Sfx.preload();
    Api.loadNames().then(n => { names = n; }).catch(e => console.warn('Noms indisponibles (pas de suggestions):', e));

    /* Écouteurs */
    $('btn-guess').addEventListener('click', () => { Sfx.play('ui'); check(); });
    $('btn-hint').addEventListener('click', hint);
    $('btn-reveal').addEventListener('click', reveal);
    $('btn-skip').addEventListener('click', skipOrNext);
    $('btn-lang').addEventListener('click', toggleLang);
    $('btn-mute').addEventListener('click', toggleMute);
    $('levelup-ok').addEventListener('click', hideLevelUp);
    $('btn-challenge').addEventListener('click', toggleChallenge);
    $('gameover-retry').addEventListener('click', startChallenge);
    $('gameover-quit').addEventListener('click', quitChallenge);
    $('vol').addEventListener('input', (e) => Sfx.setVolume(e.target.value / 100));
    $('vol').addEventListener('change', () => { Sfx.play('ui'); persist(); });   /* petit bip pour entendre le niveau */

    const input = $('guess-input');
    input.addEventListener('input', () => { input.classList.remove('wrong'); openSugg(); });
    input.addEventListener('blur', closeSugg);
    input.addEventListener('focus', () => { if (input.value) openSugg(); });
    $('sugg').addEventListener('mousedown', (e) => {
      const li = e.target.closest('li');
      if (li) { e.preventDefault(); pick(+li.dataset.i); }
    });
    input.addEventListener('keydown', (e) => {
      const open = !$('sugg').hidden;
      if (e.key === 'ArrowDown' && open)      { e.preventDefault(); moveSel(1); }
      else if (e.key === 'ArrowUp' && open)   { e.preventDefault(); moveSel(-1); }
      else if (e.key === 'Enter')             { e.preventDefault(); open && sel >= 0 ? pick(sel) : (Sfx.play('ui'), check()); }
      else if (e.key === 'Tab' && !e.shiftKey && !revealed) { e.preventDefault(); hint(); }
      else if (e.key === 'Escape')            { open ? closeSugg() : skipOrNext(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideLevelUp();
      if (e.key === 'Enter' && revealed && document.activeElement === document.body) skipOrNext();
    });

    /* Reprend la session précédente si possible */
    if (lastPokemonId !== null) {
      try {
        current = await Api.loadPokemon(lastPokemonId);
        $('pokemon-img').src = current.imgUrl;
        revealed = wasRevealed;
        if (revealed) {
          $('screen').classList.add('revealed');
          setPlayable(false);
          banner('info', '👁', 'done');
        } else {
          setPlayable(true);
          banner('info', '❔', 'ask');
        }
        renderName(); renderSkip(); renderTexts();
        prefetchNext();
        return;
      } catch { /* on retombe sur un nouveau Pokémon */ }
    }
    newPokemon();
  }

  document.addEventListener('DOMContentLoaded', init);
  return { newPokemon, check, reveal, hint };
})();

/* == ADAPTATION À LA FENÊTRE (desktop) ==========================
   La console est dessinée à 1100px de large (voir .dex dans le CSS).
   On calcule un ratio selon la taille de la fenêtre et on l'applique
   via la variable CSS --s. Sur mobile (≤ 820px) : pas de scale. */
(() => {
  const desktop = window.matchMedia('(min-width: 821px)');
  let dex = null;

  function fit() {
    if (!dex) return;
    if (!desktop.matches) { dex.style.removeProperty('--s'); return; }
    const s = Math.min((innerWidth - 40) / dex.offsetWidth, (innerHeight - 40) / dex.offsetHeight);
    dex.style.setProperty('--s', Math.max(0.05, s).toFixed(3));
  }

  function start() {
    dex = document.querySelector('.dex');
    if (!dex) return;
    addEventListener('resize', fit);
    addEventListener('orientationchange', fit);
    addEventListener('load', fit);
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(dex);  /* si la hauteur de la console change */
    fit();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
