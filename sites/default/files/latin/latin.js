/* Page Latin : bandeau d'articles + robot aux réponses préparées.
   Pour changer l'icône du personnage, remplacer
   /sites/default/files/latin/personnage.svg
   (le bouton et le chat l'utilisent tous les deux). */
(function () {
  function myFunction() {
    var menu = document.getElementById("block-menubobee");
    if (!menu) return;
    if (menu.style.display === "none" || menu.style.display === "") {
      menu.style.display = "block";
    } else {
      menu.style.display = "none";
    }
  }
  window.myFunction = myFunction;

  /* Questions préparées. Pour en ajouter une : un objet q / a / match. */
  var QA = [
    {
      q: "Combien de journaux sont publiés par an ?",
      a: "Nous publions normalement 2 numéros de Tendances Latines par an !",
      match: [
        "combien de journaux",
        "journaux sont publi",
        "combien de numeros",
        "publie par an",
        "publies par an"
      ]
    },
    {
      q: "Qu'est-ce que Tendances Latines ?",
      a: "Tendances Latines, le journal latiniste du collège, reçoit 2 numéros par an !",
      match: [
        "qu est ce que tendance",
        "c est quoi tendance",
        "journal latiniste",
        "qu est ce que le journal"
      ]
    },
    {
      q: "À partir de quelle classe peut-on faire du latin ?",
      a: "Le latin est une option facultative dès la classe de 5e.",
      match: [
        "quelle classe",
        "a partir de quelle",
        "des la classe de 5",
        "option des la 5",
        "faire du latin"
      ]
    },
    {
      q: "Qui écrit le journal ?",
      a: "Tendances Latines est fait par les élèves de 5e, de 4e et de 3e.",
      match: ["qui ecrit", "qui realise", "qui fait le journal", "qui ecrit le journal"]
    },
    {
      q: "Quand paraît le prochain numéro ?",
      a: "Le n° II, spécial été « Rome en vacances », est prévu pour juin 2027.",
      match: ["prochain numero", "quand parait", "juin 2027", "rome en vacances"]
    },
    {
      q: "D'où vient le mot « tendance » ?",
      a: "« Tendance » vient du latin tendere : « tendre, tirer vers ».",
      match: ["mot tendance", "vient le mot", "tendere", "d ou vient"]
    }
  ];

  var UNKNOWN = "Je réponds seulement aux questions préparées. Choisis-en une dans la liste, ou écris-la puis envoie-la.";

  function norm(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function findAnswer(text) {
    var n = norm(text);
    if (n.length < 3) return null;
    var best = null;
    var bestLen = 0;
    QA.forEach(function (qa) {
      var nq = norm(qa.q);
      if (n === nq || n.indexOf(nq) !== -1) {
        if (nq.length > bestLen) {
          best = qa;
          bestLen = nq.length;
        }
      }
      qa.match.forEach(function (key) {
        if (n.indexOf(key) !== -1 && key.length > bestLen) {
          best = qa;
          bestLen = key.length;
        }
      });
    });
    return best;
  }

  function initRails() {
    document.querySelectorAll("[data-latin-rail]").forEach(function (block) {
      var rail = block.querySelector(".latin-rail");
      var prev = block.querySelector("[data-latin-prev]");
      var next = block.querySelector("[data-latin-next]");
      if (!rail || !prev || !next) return;

      function step() {
        var card = rail.querySelector(".latin-card");
        if (!card) return 280;
        var styles = window.getComputedStyle(rail);
        var gap = parseFloat(styles.columnGap || styles.gap) || 16;
        return card.getBoundingClientRect().width + gap;
      }

      function update() {
        var max = rail.scrollWidth - rail.clientWidth;
        prev.disabled = rail.scrollLeft <= 4;
        next.disabled = rail.scrollLeft >= max - 4;
      }

      prev.addEventListener("click", function () {
        rail.scrollBy({ left: -step(), behavior: "smooth" });
      });
      next.addEventListener("click", function () {
        rail.scrollBy({ left: step(), behavior: "smooth" });
      });
      rail.addEventListener("scroll", update, { passive: true });
      rail.addEventListener("keydown", function (event) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          rail.scrollBy({ left: step(), behavior: "smooth" });
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          rail.scrollBy({ left: -step(), behavior: "smooth" });
        }
      });
      window.addEventListener("resize", update);
      update();
    });
  }

  function initBot() {
    if (document.querySelector(".latin-bot")) return;

    var root = document.createElement("div");
    root.className = "latin-bot";
    root.innerHTML =
      '<p class="latin-bot-hint">Une question ?</p>' +
      '<button type="button" class="latin-bot-btn" aria-expanded="false" aria-controls="latin-bot-panel">' +
      '<img src="/sites/default/files/latin/personnage.svg" alt="Ouvrir la conversation avec le robot latin">' +
      "</button>" +
      '<section class="latin-bot-panel" id="latin-bot-panel" role="dialog" aria-labelledby="latin-bot-title" hidden>' +
      '<div class="latin-bot-head">' +
      '<img src="/sites/default/files/latin/personnage.svg" alt="">' +
      "<div><strong id=\"latin-bot-title\">Robot Latin</strong><span>Questions préparées</span></div>" +
      '<button type="button" class="latin-bot-close" aria-label="Fermer la conversation">×</button>' +
      "</div>" +
      '<div class="latin-bot-log" aria-live="polite"></div>' +
      '<div class="latin-bot-questions"><p>Questions préparées</p></div>' +
      '<form class="latin-send">' +
      '<input type="text" name="question" autocomplete="off" placeholder="Écris une question préparée" aria-label="Ta question">' +
      "<button type=\"submit\">Envoyer</button>" +
      "</form>" +
      "</section>";
    document.body.appendChild(root);

    var btn = root.querySelector(".latin-bot-btn");
    var panel = root.querySelector(".latin-bot-panel");
    var log = root.querySelector(".latin-bot-log");
    var list = root.querySelector(".latin-bot-questions");
    var form = root.querySelector(".latin-send");
    var input = form.querySelector("input");
    var greeted = false;
    var busy = false;

    QA.forEach(function (qa) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "latin-chip";
      chip.textContent = qa.q;
      chip.addEventListener("click", function () {
        ask(qa.q, qa);
      });
      list.appendChild(chip);
    });

    function addMsg(role, text) {
      var row = document.createElement("div");
      row.className = "latin-msg latin-msg-" + role;
      var p = document.createElement("p");
      p.textContent = text;
      row.appendChild(p);
      log.appendChild(row);
      log.scrollTop = log.scrollHeight;
      return row;
    }

    function showTyping() {
      var row = document.createElement("div");
      row.className = "latin-msg latin-msg-bot latin-typing";
      row.innerHTML = "<p><span></span><span></span><span></span></p>";
      log.appendChild(row);
      log.scrollTop = log.scrollHeight;
      return row;
    }

    function ask(text, known) {
      var question = String(text || "").trim();
      if (!question || busy) return;
      var qa = known || findAnswer(question);
      busy = true;
      addMsg("user", qa ? qa.q : question);
      input.value = "";
      var typing = showTyping();
      window.setTimeout(function () {
        typing.remove();
        addMsg("bot", qa ? qa.a : UNKNOWN);
        busy = false;
      }, 550);
    }

    function openPanel() {
      panel.hidden = false;
      root.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      if (!greeted) {
        greeted = true;
        addMsg("bot", "Salve ! Choisis une question préparée, ou écris-la et appuie sur Envoyer. Je te réponds avec la réponse du journal.");
      }
      input.focus();
    }

    function closePanel() {
      panel.hidden = true;
      root.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      btn.focus();
    }

    btn.addEventListener("click", function () {
      if (panel.hidden) openPanel();
      else closePanel();
    });
    root.querySelector(".latin-bot-close").addEventListener("click", closePanel);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      ask(input.value);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) closePanel();
    });
  }

  function initGrid(root) {
    var scope = root || document;
    scope.querySelectorAll("[data-latin-grid]").forEach(function (el) {
      if (el.childElementCount) return;
      var letters = (el.getAttribute("data-latin-grid") || "").replace(/\s+/g, "");
      letters.split("").forEach(function (ch) {
        var cell = document.createElement("span");
        cell.textContent = ch;
        el.appendChild(cell);
      });
    });
  }

  var PAGE_SRC = "/sites/default/files/latin/pages/page-";
  var JOURNAL = [
    { n: 1, label: "Couverture" },
    { n: 2, label: "Édito" },
    { n: 3, label: "Publicité" },
    { n: 4, label: "Pompéi" },
    { n: 5, label: "Mythologie" },
    { n: 6, label: "Publicité" },
    { n: 7, label: "Architecture" },
    { n: 8, label: "Publicité" },
    { n: 9, label: "Le latin dans notre langue" },
    { n: 10, label: "Publicité" },
    { n: 11, label: "Jeux" },
    { n: 12, label: "Corrigés" },
    { n: 13, label: "N° II, juin 2027" }
  ];
  var viewer = null;
  var openToken = 0;
  var viewState = { pages: [], index: 0, turning: false, opener: null };

  function pageSrc(n) {
    return PAGE_SRC + (n < 10 ? "0" : "") + n + ".png";
  }

  function spreadsFrom(pages) {
    var spreads = [];
    for (var i = 0; i < pages.length; i += 2) {
      var pair = pages.slice(i, i + 2);
      var title = pair.length === 2
        ? pair[0].label + " · " + pair[1].label
        : pair[0].label;
      spreads.push({ title: title, pages: pair });
    }
    return spreads;
  }

  function journalSpreads() {
    return spreadsFrom(JOURNAL);
  }

  var flipSound = null;

  function playFlip() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!flipSound) flipSound = new Audio("/sites/default/files/latin/page-turn.wav");
    try {
      flipSound.currentTime = 0;
      var pending = flipSound.play();
      if (pending && pending.catch) pending.catch(function () {});
    } catch (error) {}
  }

  function ensureViewer() {
    if (viewer) return viewer;
    var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var arrowNext = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 L16 12 L9 19" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var root = document.createElement("div");
    root.className = "latin-lb";
    root.hidden = true;
    root.innerHTML =
      '<div class="latin-lb-overlay" data-latin-close></div>' +
      '<div class="latin-lb-stage" role="dialog" aria-modal="true" aria-labelledby="latin-lb-title">' +
      '<div class="latin-lb-deck"><div class="latin-book">' +
      '<div class="latin-sheet latin-left"></div>' +
      '<div class="latin-sheet latin-right"></div>' +
      '<div class="latin-flip"><div class="latin-face latin-front"></div><div class="latin-face latin-back"></div></div>' +
      "</div></div></div>" +
      '<button type="button" class="latin-lb-side latin-lb-prev" aria-label="Deux pages précédentes">' + arrow + "</button>" +
      '<button type="button" class="latin-lb-side latin-lb-next" aria-label="Deux pages suivantes">' + arrowNext + "</button>" +
      '<button type="button" class="latin-lb-close" data-latin-close aria-label="Fermer">×</button>' +
      '<p class="latin-lb-count"></p>' +
      '<p class="latin-lb-title" id="latin-lb-title"></p>';
    document.body.appendChild(root);
    viewer = {
      root: root,
      book: root.querySelector(".latin-book"),
      left: root.querySelector(".latin-left"),
      right: root.querySelector(".latin-right"),
      flip: root.querySelector(".latin-flip"),
      front: root.querySelector(".latin-front"),
      back: root.querySelector(".latin-back"),
      count: root.querySelector(".latin-lb-count"),
      title: root.querySelector(".latin-lb-title"),
      prev: root.querySelector(".latin-lb-prev"),
      next: root.querySelector(".latin-lb-next")
    };
    root.addEventListener("click", function (event) {
      if (event.target.closest("[data-latin-close]")) closeViewer();
    });
    viewer.prev.addEventListener("click", function () { goTo(viewState.index - 1); });
    viewer.next.addEventListener("click", function () { goTo(viewState.index + 1); });
    viewer.left.addEventListener("click", function () { goTo(viewState.index - 1); });
    viewer.right.addEventListener("click", function () { goTo(viewState.index + 1); });
    var touch = null;
    viewer.book.addEventListener("touchstart", function (event) {
      var point = event.changedTouches[0];
      touch = { x: point.clientX, y: point.clientY };
    }, { passive: true });
    viewer.book.addEventListener("touchend", function (event) {
      if (!touch) return;
      var point = event.changedTouches[0];
      var dx = point.clientX - touch.x;
      var dy = point.clientY - touch.y;
      touch = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)) return;
      goTo(viewState.index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    return viewer;
  }

  function updateBar() {
    var spread = viewState.pages[viewState.index];
    var nums = spread ? spread.pages.map(function (page) { return page.n; }) : [];
    var lastSpread = viewState.pages[viewState.pages.length - 1];
    var total = lastSpread ? lastSpread.pages[lastSpread.pages.length - 1].n : nums.length;
    viewer.count.textContent = nums.length ? nums.join(" – ") + " / " + total : "";
    viewer.title.textContent = spread ? spread.title : "";
    viewer.prev.disabled = viewState.index <= 0;
    viewer.next.disabled = viewState.index >= viewState.pages.length - 1;
  }

  function paintFace(el, page) {
    if (!page) {
      el.style.backgroundImage = "";
      el.classList.add("is-empty");
      return;
    }
    el.classList.remove("is-empty");
    el.style.backgroundImage = 'url("' + pageSrc(page.n) + '")';
  }

  function pairOf(index) {
    var spread = viewState.pages[index];
    var pages = spread ? spread.pages : [];
    return { left: pages[0] || null, right: pages[1] || null };
  }

  function showStill(index) {
    var pair = pairOf(index);
    paintFace(viewer.left, pair.left);
    paintFace(viewer.right, pair.right);
    viewer.flip.className = "latin-flip";
    viewState.index = index;
    viewState.turning = false;
    updateBar();
  }

  function showPage(index, direction) {
    if (!viewState.pages.length) return;
    index = Math.max(0, Math.min(viewState.pages.length - 1, index));
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!direction || reduce || !viewer.left.style.backgroundImage) {
      showStill(index);
      return;
    }
    if (viewState.turning || index === viewState.index) return;
    var from = pairOf(viewState.index);
    var to = pairOf(index);
    viewState.turning = true;
    playFlip();
    if (direction === "next") {
      paintFace(viewer.left, from.left);
      paintFace(viewer.right, to.right);
      paintFace(viewer.front, from.right);
      paintFace(viewer.back, to.left);
      viewer.flip.className = "latin-flip is-next";
    } else {
      paintFace(viewer.left, to.left);
      paintFace(viewer.right, from.right);
      paintFace(viewer.front, from.left);
      paintFace(viewer.back, to.right);
      viewer.flip.className = "latin-flip is-prev";
    }
    var finished = false;
    function done() {
      if (finished) return;
      finished = true;
      viewer.flip.removeEventListener("animationend", onEnd);
      showStill(index);
    }
    function onEnd(event) {
      if (event.target !== viewer.flip) return;
      done();
    }
    viewer.flip.addEventListener("animationend", onEnd);
    window.setTimeout(done, 980);
  }

  function goTo(index) {
    if (viewState.turning || index === viewState.index) return;
    if (index < 0 || index >= viewState.pages.length) return;
    showPage(index, index > viewState.index ? "next" : "prev");
  }

  function closeViewer() {
    if (!viewer || viewer.root.hidden) return;
    openToken += 1;
    viewer.root.hidden = true;
    viewer.flip.className = "latin-flip";
    viewState.pages = [];
    viewState.turning = false;
    document.body.style.overflow = "";
    if (viewState.opener) viewState.opener.focus();
  }

  function openFromTrigger(trigger) {
    var mode = trigger.getAttribute("data-latin-view");
    var issue = trigger.getAttribute("data-latin-issue") || "1";
    var startPage = parseInt(trigger.getAttribute("data-latin-page") || "1", 10);
    var box = ensureViewer();
    openToken += 1;
    viewState.opener = trigger;
    viewState.turning = false;
    viewState.pages = mode === "issue" && issue === "2"
      ? spreadsFrom(JOURNAL.filter(function (page) { return page.n === 13; }))
      : journalSpreads();
    var index = 0;
    if (mode === "articles" && startPage) {
      viewState.pages.forEach(function (spread, i) {
        spread.pages.forEach(function (page) {
          if (page.n === startPage) index = i;
        });
      });
    }
    box.root.hidden = false;
    document.body.style.overflow = "hidden";
    box.left.style.backgroundImage = "";
    showStill(index);
    viewState.pages.forEach(function (spread) {
      spread.pages.forEach(function (page) {
        var img = new Image();
        img.src = pageSrc(page.n);
      });
    });
  }

  function initViewer() {
    document.querySelectorAll("[data-latin-view]").forEach(function (trigger) {
      trigger.addEventListener("click", function (event) {
        event.preventDefault();
        openFromTrigger(trigger);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (!viewer || viewer.root.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeViewer();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        goTo(viewState.index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        goTo(viewState.index - 1);
      }
    }, true);
  }

  function ready() {
    initRails();
    initGrid();
    initBot();
    initViewer();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready);
  } else {
    ready();
  }
})();
