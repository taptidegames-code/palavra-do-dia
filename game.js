/* ============================================================
   Palavra do Dia — Lógica do jogo
   ============================================================ */
(function () {
  "use strict";

  // ---------- Constantes ----------
  var ROWS = 6, COLS = 5;
  var EPOCH = new Date(2026, 0, 1);          // dia 0 do jogo
  var KEY_LAYOUT = [
    "Q W E R T Y U I O P".split(" "),
    "A S D F G H J K L".split(" "),
    ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACK"]
  ];

  // ---------- Textos localizados ----------
  var STRINGS = {
    "pt-pt": {
      title: "Palavra do Dia",
      notInList: "Essa palavra não está na lista",
      tooShort: "Faltam letras",
      win: ["Génio!", "Excelente!", "Muito bem!", "Boa!", "Mesmo a tempo!", "Ufa!"],
      lose: "A palavra era",
      howToTitle: "Como jogar",
      howTo1: "Adivinha a <b>Palavra do Dia</b> em 6 tentativas.",
      howTo2: "Cada tentativa tem de ser uma palavra válida de 5 letras.",
      howTo3: "A cor das letras muda para mostrar o quão perto estás.",
      howTo4: "Não precisas de escrever acentos.",
      howTo5: "Uma palavra nova todos os dias!",
      exCorrect: "A letra está na palavra e na posição certa.",
      exPresent: "A letra está na palavra mas na posição errada.",
      exAbsent: "A letra não está na palavra.",
      statsTitle: "Estatísticas",
      stPlayed: "Jogos", stWin: "% vitórias", stStreak: "Seq. atual", stMax: "Melhor seq.",
      distTitle: "Distribuição de tentativas",
      nextWord: "Próxima palavra", share: "Partilhar",
      langTitle: "Idioma", langNote: "Cada idioma tem a sua própria palavra do dia.",
      copied: "Resultado copiado!", playFirst: "Termina o jogo de hoje primeiro"
    },
    "pt-br": {
      title: "Palavra do Dia",
      notInList: "Essa palavra não está na lista",
      tooShort: "Faltam letras",
      win: ["Gênio!", "Excelente!", "Muito bem!", "Boa!", "Quase no fim!", "Ufa!"],
      lose: "A palavra era",
      howToTitle: "Como jogar",
      howTo1: "Adivinhe a <b>Palavra do Dia</b> em 6 tentativas.",
      howTo2: "Cada tentativa precisa ser uma palavra válida de 5 letras.",
      howTo3: "A cor das letras muda para mostrar o quão perto você está.",
      howTo4: "Você não precisa digitar acentos.",
      howTo5: "Uma palavra nova todo dia!",
      exCorrect: "A letra está na palavra e na posição certa.",
      exPresent: "A letra está na palavra mas na posição errada.",
      exAbsent: "A letra não está na palavra.",
      statsTitle: "Estatísticas",
      stPlayed: "Jogos", stWin: "% vitórias", stStreak: "Seq. atual", stMax: "Melhor seq.",
      distTitle: "Distribuição de tentativas",
      nextWord: "Próxima palavra", share: "Compartilhar",
      langTitle: "Idioma", langNote: "Cada idioma tem a sua própria palavra do dia.",
      copied: "Resultado copiado!", playFirst: "Termine o jogo de hoje primeiro"
    },
    "en": {
      title: "Word of the Day",
      notInList: "Not in word list",
      tooShort: "Not enough letters",
      win: ["Genius!", "Excellent!", "Great!", "Nice!", "Just in time!", "Phew!"],
      lose: "The word was",
      howToTitle: "How to play",
      howTo1: "Guess the <b>Word of the Day</b> in 6 tries.",
      howTo2: "Each guess must be a valid 5-letter word.",
      howTo3: "The color of the tiles shows how close you are.",
      howTo4: "Accents are not needed.",
      howTo5: "A new word every day!",
      exCorrect: "This letter is in the word and in the correct spot.",
      exPresent: "This letter is in the word but in the wrong spot.",
      exAbsent: "This letter is not in the word.",
      statsTitle: "Statistics",
      stPlayed: "Played", stWin: "Win %", stStreak: "Current streak", stMax: "Max streak",
      distTitle: "Guess distribution",
      nextWord: "Next word", share: "Share",
      langTitle: "Language", langNote: "Each language has its own word of the day.",
      copied: "Result copied!", playFirst: "Finish today's game first"
    }
  };

  // ---------- Estado ----------
  var lang, t, target, guesses, current, status, dayNum;
  var locked = false; // bloqueia input durante animação

  // ---------- Utilitários ----------
  function $(s) { return document.querySelector(s); }
  function norm(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase(); }

  function todayDayNum() {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.floor((today - EPOCH) / 86400000);
  }

  function wordForDay(code, n) {
    var list = LANGS[code].answers;
    var idx = ((n % list.length) + list.length) % list.length;
    return list[idx];
  }

  function ls(key, val) {
    try {
      if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }

  function defaultStats() {
    return { played: 0, wins: 0, streak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0], lastDay: null, lastWin: false };
  }

  // ---------- Avaliação ----------
  function evaluate(guess, sol) {
    var res = new Array(COLS).fill("absent");
    var counts = {};
    var i, c;
    for (i = 0; i < COLS; i++) { c = sol[i]; counts[c] = (counts[c] || 0) + 1; }
    for (i = 0; i < COLS; i++) { if (guess[i] === sol[i]) { res[i] = "correct"; counts[guess[i]]--; } }
    for (i = 0; i < COLS; i++) {
      if (res[i] === "correct") continue;
      if (counts[guess[i]] > 0) { res[i] = "present"; counts[guess[i]]--; }
    }
    return res;
  }

  // ---------- Render do tabuleiro ----------
  function buildBoard() {
    var board = $("#board");
    board.innerHTML = "";
    for (var r = 0; r < ROWS; r++) {
      var row = document.createElement("div");
      row.className = "row";
      row.dataset.row = r;
      for (var c = 0; c < COLS; c++) {
        var tile = document.createElement("div");
        tile.className = "tile";
        row.appendChild(tile);
      }
      board.appendChild(row);
    }
  }

  function rowEl(r) { return $("#board").children[r]; }

  function renderSubmitted() {
    for (var r = 0; r < guesses.length; r++) {
      var states = evaluate(guesses[r], target);
      var tiles = rowEl(r).children;
      for (var c = 0; c < COLS; c++) {
        tiles[c].textContent = guesses[r][c];
        tiles[c].classList.add("filled");
        tiles[c].dataset.state = states[c];
      }
    }
  }

  function renderCurrent() {
    if (status !== "playing") return;
    var tiles = rowEl(guesses.length).children;
    for (var c = 0; c < COLS; c++) {
      tiles[c].textContent = current[c] || "";
      tiles[c].classList.toggle("filled", c < current.length);
      delete tiles[c].dataset.state;
    }
  }

  // ---------- Teclado ----------
  function buildKeyboard() {
    var kb = $("#keyboard");
    kb.innerHTML = "";
    KEY_LAYOUT.forEach(function (rowKeys) {
      var row = document.createElement("div");
      row.className = "kb-row";
      rowKeys.forEach(function (k) {
        var btn = document.createElement("button");
        btn.className = "key";
        btn.dataset.key = k;
        if (k === "ENTER") { btn.textContent = "ENTER"; btn.classList.add("wide"); }
        else if (k === "BACK") { btn.textContent = "⌫"; btn.classList.add("wide"); }
        else { btn.textContent = k; }
        btn.addEventListener("click", function () { onKey(k); });
        row.appendChild(btn);
      });
      kb.appendChild(row);
    });
  }

  function paintKeyboard() {
    // Estado por tecla com prioridade correct > present > absent
    var best = {};
    var rank = { absent: 0, present: 1, correct: 2 };
    for (var r = 0; r < guesses.length; r++) {
      var states = evaluate(guesses[r], target);
      for (var c = 0; c < COLS; c++) {
        var ch = guesses[r][c], st = states[c];
        if (!best[ch] || rank[st] > rank[best[ch]]) best[ch] = st;
      }
    }
    document.querySelectorAll(".key").forEach(function (key) {
      var k = key.dataset.key;
      if (best[k]) key.dataset.state = best[k]; else delete key.dataset.state;
    });
  }

  // ---------- Input ----------
  function onKey(k) {
    if (status !== "playing" || locked) return;
    if (k === "ENTER") return submit();
    if (k === "BACK") { current = current.slice(0, -1); return renderCurrent(); }
    if (/^[A-Z]$/.test(k) && current.length < COLS) { current += k; renderCurrent(); }
  }

  function submit() {
    if (current.length < COLS) { shakeRow(); return toast(t.tooShort); }
    var guess = current;
    if (!LANGS[lang].valid.has(guess) && LANGS[lang].answers.indexOf(guess) < 0) {
      shakeRow(); return toast(t.notInList);
    }
    var states = evaluate(guess, target);
    var rowIndex = guesses.length;
    guesses.push(guess);
    current = "";
    locked = true;

    var tiles = rowEl(rowIndex).children;
    for (var c = 0; c < COLS; c++) {
      (function (c) {
        setTimeout(function () {
          tiles[c].classList.add("reveal");
          setTimeout(function () { tiles[c].dataset.state = states[c]; }, 250);
        }, c * 300);
      })(c);
    }

    setTimeout(function () {
      locked = false;
      paintKeyboard();
      var won = guess === target;
      if (won) { status = "won"; rowEl(rowIndex).classList.add("win"); }
      else if (guesses.length >= ROWS) { status = "lost"; }
      saveState();
      if (status !== "playing") { recordResult(); setTimeout(showStats, won ? 1400 : 600); }
    }, COLS * 300 + 250);
  }

  function shakeRow() {
    var row = rowEl(guesses.length);
    if (!row) return;
    row.classList.add("shake");
    setTimeout(function () { row.classList.remove("shake"); }, 450);
  }

  // ---------- Persistência ----------
  function stateKey() { return "pdd:state:" + lang; }
  function statsKey() { return "pdd:stats:" + lang; }

  function saveState() {
    ls(stateKey(), { day: dayNum, guesses: guesses, status: status });
  }

  function loadState() {
    var s = ls(stateKey());
    if (s && s.day === dayNum) {
      guesses = s.guesses || [];
      status = s.status || "playing";
    } else {
      guesses = []; status = "playing";
    }
    current = "";
  }

  function recordResult() {
    var stats = ls(statsKey()) || defaultStats();
    if (stats.lastDay === dayNum) return; // já registado
    stats.played++;
    if (status === "won") {
      stats.wins++;
      stats.dist[guesses.length - 1]++;
      stats.streak = (stats.lastDay === dayNum - 1 && stats.lastWin) ? stats.streak + 1 : 1;
      stats.lastWin = true;
    } else {
      stats.streak = 0;
      stats.lastWin = false;
    }
    if (stats.streak > stats.maxStreak) stats.maxStreak = stats.streak;
    stats.lastDay = dayNum;
    ls(statsKey(), stats);
  }

  // ---------- Toast ----------
  var toastTimer;
  function toast(msg, ms) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, ms || 1500);
  }

  // ---------- Modais ----------
  function openModal(id) {
    $("#overlay").hidden = false;
    document.querySelectorAll(".modal").forEach(function (m) { m.hidden = true; });
    $(id).hidden = false;
  }
  function closeModal() {
    $("#overlay").hidden = true;
    stopCountdown();
  }

  function applyStrings() {
    document.documentElement.lang = lang.indexOf("pt") === 0 ? "pt" : "en";
    $("#game-title").textContent = t.title;
    document.querySelectorAll("[data-i]").forEach(function (el) {
      var key = el.getAttribute("data-i");
      if (t[key]) el.innerHTML = t[key];
    });
    buildHelpExamples();
  }

  function buildHelpExamples() {
    var box = $("#help-examples");
    if (!box) return;
    var demos = lang === "en"
      ? [["W", "O", "R", "L", "D"], ["P", "L", "A", "N", "T"], ["G", "H", "O", "S", "T"]]
      : [["P", "R", "A", "T", "O"], ["C", "A", "M", "P", "O"], ["V", "I", "D", "R", "O"]];
    var hl = [
      { i: 0, state: "correct", txt: t.exCorrect },
      { i: 1, state: "present", txt: t.exPresent },
      { i: 2, state: "absent", txt: t.exAbsent }
    ];
    box.innerHTML = "";
    hl.forEach(function (h, idx) {
      var word = demos[idx];
      var row = document.createElement("div");
      row.className = "ex-row";
      word.forEach(function (ch, c) {
        var tile = document.createElement("div");
        tile.className = "ex-tile" + (c === h.i ? " " + h.state : "");
        tile.textContent = ch;
        row.appendChild(tile);
      });
      var txt = document.createElement("span");
      txt.className = "ex-text";
      txt.textContent = h.txt;
      row.appendChild(txt);
      box.appendChild(row);
    });
  }

  // ---------- Estatísticas ----------
  function showStats() {
    var stats = ls(statsKey()) || defaultStats();
    $("#st-played").textContent = stats.played;
    $("#st-win").textContent = stats.played ? Math.round(stats.wins / stats.played * 100) : 0;
    $("#st-streak").textContent = stats.streak;
    $("#st-max").textContent = stats.maxStreak;

    var maxBar = Math.max.apply(null, stats.dist.concat([1]));
    var dist = $("#dist");
    dist.innerHTML = "";
    var currentRow = (status === "won") ? guesses.length : -1;
    for (var i = 0; i < ROWS; i++) {
      var row = document.createElement("div");
      row.className = "dist-row";
      var n = document.createElement("span"); n.className = "n"; n.textContent = (i + 1);
      var bar = document.createElement("div");
      bar.className = "dist-bar" + ((i + 1) === currentRow ? " current" : "");
      bar.style.width = Math.max(8, stats.dist[i] / maxBar * 100) + "%";
      bar.textContent = stats.dist[i];
      row.appendChild(n); row.appendChild(bar);
      dist.appendChild(row);
    }
    startCountdown();
    openModal("#modal-stats");
  }

  // ---------- Contagem decrescente ----------
  var cdTimer;
  function startCountdown() {
    stopCountdown();
    function tick() {
      var now = new Date();
      var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      var diff = Math.max(0, next - now);
      var h = Math.floor(diff / 3600000);
      var m = Math.floor(diff % 3600000 / 60000);
      var s = Math.floor(diff % 60000 / 1000);
      function p(x) { return (x < 10 ? "0" : "") + x; }
      $("#countdown").textContent = p(h) + ":" + p(m) + ":" + p(s);
      if (diff === 0) location.reload();
    }
    tick();
    cdTimer = setInterval(tick, 1000);
  }
  function stopCountdown() { if (cdTimer) clearInterval(cdTimer); cdTimer = null; }

  // ---------- Partilha ----------
  function buildShare() {
    var emoji = { correct: "🟩", present: "🟨", absent: "⬛" };
    var head = t.title + " (" + LANGS[lang].flag + ") #" + dayNum + " " +
      (status === "won" ? guesses.length : "X") + "/" + ROWS;
    var grid = guesses.map(function (g) {
      return evaluate(g, target).map(function (s) { return emoji[s]; }).join("");
    }).join("\n");
    return head + "\n\n" + grid;
  }

  function share() {
    if (status === "playing") { toast(t.playFirst); return; }
    var text = buildShare();
    if (navigator.share) {
      navigator.share({ text: text }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () { toast(t.copied); });
    } else {
      toast(text, 3000);
    }
  }

  // ---------- Idiomas ----------
  function buildLangList() {
    var list = $("#lang-list");
    list.innerHTML = "";
    Object.keys(LANGS).forEach(function (code) {
      var btn = document.createElement("button");
      btn.className = "lang-opt" + (code === lang ? " active" : "");
      btn.innerHTML = '<span class="flag">' + LANGS[code].flag + '</span>' +
        '<span>' + LANGS[code].label + '</span><span class="check">✓</span>';
      btn.addEventListener("click", function () { setLang(code); closeModal(); });
      list.appendChild(btn);
    });
  }

  function setLang(code) {
    lang = code;
    t = STRINGS[code];
    ls("pdd:lang", code);
    $("#lang-flag").textContent = LANGS[code].flag;
    dayNum = todayDayNum();
    target = wordForDay(code, dayNum);
    loadState();
    buildBoard();
    renderSubmitted();
    renderCurrent();
    paintKeyboard();
    applyStrings();
    buildLangList();
  }

  // ---------- Teclado físico ----------
  function physicalKey(e) {
    if ($("#overlay").hidden === false) return;
    var k = e.key;
    if (k === "Enter") onKey("ENTER");
    else if (k === "Backspace") onKey("BACK");
    else if (/^[a-zA-Z]$/.test(k)) onKey(k.toUpperCase());
  }

  // ---------- Início ----------
  function init() {
    buildKeyboard();
    var saved = ls("pdd:lang") || "pt-pt";
    if (!LANGS[saved]) saved = "pt-pt";
    setLang(saved);

    $("#btn-help").addEventListener("click", function () { openModal("#modal-help"); });
    $("#btn-stats").addEventListener("click", showStats);
    $("#btn-lang").addEventListener("click", function () { buildLangList(); openModal("#modal-lang"); });
    $("#btn-share").addEventListener("click", share);
    document.querySelectorAll("[data-close]").forEach(function (b) {
      b.addEventListener("click", closeModal);
    });
    $("#overlay").addEventListener("click", function (e) { if (e.target === this) closeModal(); });
    document.addEventListener("keydown", physicalKey);

    // Mostra "como jogar" na primeira visita
    if (!ls("pdd:seen")) { ls("pdd:seen", true); openModal("#modal-help"); }

    // Service worker (offline) — ignora erros em file://
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();
