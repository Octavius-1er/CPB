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

  var ISSUE_URL = {
    "1": "/page-drapeau/langues/tendances-latines/numero-1.html",
    "2": "/page-drapeau/langues/tendances-latines/numero-2.html"
  };
  var pageCache = {};
  var viewer = null;
  var openToken = 0;
  var viewState = { pages: [], index: 0, turning: false, opener: null };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function textOf(doc, selector) {
    var el = doc.querySelector(selector);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function pagesFromHtml(html, withCover) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var pages = [].slice.call(doc.querySelectorAll("article.latin-article, article.latin-edito")).map(function (article) {
      var heading = article.querySelector("h2");
      return {
        id: article.id || "",
        title: heading ? heading.textContent.replace(/\s+/g, " ").trim() : "Tendances Latines",
        html: article.outerHTML
      };
    });
    if (!withCover || !pages.length) return pages;
    var items = pages.map(function (page, index) {
      return "<li><button type=\"button\" data-latin-goto=\"" + (index + 1) + "\">" + escapeHtml(page.title) + "</button></li>";
    }).join("");
    var cover = {
      id: "couverture",
      title: textOf(doc, ".latin-titleblock h1") || "Tendances Latines",
      html:
        '<article class="latin-article latin-cover">' +
        '<img src="/sites/default/files/latin/laurier.png" alt="">' +
        '<p class="latin-kicker">Le journal de latin du collège Bobée</p>' +
        "<h2>" + escapeHtml(textOf(doc, ".latin-titleblock h1") || "Tendances Latines") + "</h2>" +
        '<p class="latin-journal">' + escapeHtml(textOf(doc, ".latin-journal")) + "</p>" +
        '<p class="latin-tagline">' + escapeHtml(textOf(doc, ".latin-tagline")) + "</p>" +
        "<ol>" + items + "</ol></article>"
    };
    return [cover].concat(pages);
  }

  function loadPages(url, withCover) {
    var key = url + (withCover ? "#cover" : "");
    if (pageCache[key]) return Promise.resolve(pageCache[key]);
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.text();
    }).then(function (html) {
      var pages = pagesFromHtml(html, withCover);
      pageCache[key] = pages;
      return pages;
    });
  }

  function ensureViewer() {
    if (viewer) return viewer;
    var root = document.createElement("div");
    root.className = "latin-lb";
    root.hidden = true;
    root.innerHTML =
      '<div class="latin-lb-overlay" data-latin-close></div>' +
      '<div class="latin-lb-frame" role="dialog" aria-modal="true" aria-labelledby="latin-lb-title" tabindex="-1">' +
      '<div class="latin-lb-stage"><div class="latin-lb-deck"></div></div>' +
      '<div class="latin-lb-bar">' +
      '<button type="button" class="latin-lb-prev" aria-label="Page précédente"></button>' +
      '<button type="button" class="latin-lb-next" aria-label="Page suivante"></button>' +
      '<span class="latin-lb-count"></span>' +
      '<span class="latin-lb-title" id="latin-lb-title"></span>' +
      '<button type="button" class="latin-lb-close" data-latin-close aria-label="Fermer"></button>' +
      "</div></div>";
    document.body.appendChild(root);
    viewer = {
      root: root,
      stage: root.querySelector(".latin-lb-deck"),
      count: root.querySelector(".latin-lb-count"),
      title: root.querySelector(".latin-lb-title"),
      prev: root.querySelector(".latin-lb-prev"),
      next: root.querySelector(".latin-lb-next"),
      frame: root.querySelector(".latin-lb-frame")
    };
    root.addEventListener("click", function (event) {
      if (event.target.closest("[data-latin-close]")) closeViewer();
      var jump = event.target.closest("[data-latin-goto]");
      if (jump) {
        var target = parseInt(jump.getAttribute("data-latin-goto"), 10);
        goTo(target);
      }
    });
    viewer.prev.addEventListener("click", function () { goTo(viewState.index - 1); });
    viewer.next.addEventListener("click", function () { goTo(viewState.index + 1); });
    var touch = null;
    viewer.stage.addEventListener("touchstart", function (event) {
      var point = event.changedTouches[0];
      touch = { x: point.clientX, y: point.clientY };
    }, { passive: true });
    viewer.stage.addEventListener("touchend", function (event) {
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
    var page = viewState.pages[viewState.index];
    viewer.count.textContent = (viewState.index + 1) + " sur " + viewState.pages.length;
    viewer.title.textContent = page ? page.title : "";
    viewer.prev.disabled = viewState.index <= 0;
    viewer.next.disabled = viewState.index >= viewState.pages.length - 1;
  }

  function placePage(index) {
    var page = viewState.pages[index];
    var leaf = document.createElement("div");
    leaf.className = "latin-lb-leaf";
    leaf.innerHTML = page ? page.html : "";
    initGrid(leaf);
    viewer.stage.appendChild(leaf);
    return leaf;
  }

  function showPage(index, direction) {
    if (!viewState.pages.length) return;
    index = Math.max(0, Math.min(viewState.pages.length - 1, index));
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var current = viewer.stage.querySelector(".latin-lb-leaf:not(.turn-next):not(.turn-prev)");
    if (!current || !direction || reduce) {
      viewer.stage.innerHTML = "";
      placePage(index);
      viewState.index = index;
      viewState.turning = false;
      updateBar();
      return;
    }
    if (viewState.turning || index === viewState.index) return;
    viewState.turning = true;
    var incoming = placePage(index);
    if (direction === "prev") incoming.classList.add("is-from-right");
    incoming.classList.add("latin-lb-under");
    viewer.stage.insertBefore(incoming, current);
    current.classList.add(direction === "next" ? "turn-next" : "turn-prev");
    var finished = false;
    function done() {
      if (finished) return;
      finished = true;
      current.remove();
      incoming.classList.remove("latin-lb-under", "is-from-right");
      viewState.index = index;
      viewState.turning = false;
      updateBar();
    }
    current.addEventListener("animationend", done);
    window.setTimeout(done, 900);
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
    viewer.stage.innerHTML = "";
    viewState.pages = [];
    viewState.turning = false;
    document.body.style.overflow = "";
    if (viewState.opener) viewState.opener.focus();
  }

  function openFromTrigger(trigger) {
    var mode = trigger.getAttribute("data-latin-view");
    var issue = trigger.getAttribute("data-latin-issue") || "1";
    var start = trigger.getAttribute("data-latin-start") || "";
    var withCover = mode === "issue" && issue === "1";
    var url = ISSUE_URL[issue] || ISSUE_URL["1"];
    var box = ensureViewer();
    var token = ++openToken;
    viewState.opener = trigger;
    viewState.pages = [];
    viewState.turning = false;
    box.stage.innerHTML = '<div class="latin-lb-leaf"><p class="latin-lb-loading">Ouverture…</p></div>';
    box.count.textContent = "";
    box.title.textContent = "";
    box.root.hidden = false;
    document.body.style.overflow = "hidden";
    box.frame.focus();
    loadPages(url, withCover).then(function (pages) {
      if (token !== openToken) return;
      if (!pages.length) throw new Error("vide");
      viewState.pages = pages;
      viewState.turning = false;
      var index = 0;
      if (mode === "articles" && start) {
        pages.forEach(function (page, i) {
          if (page.id === start) index = i;
        });
      }
      box.stage.innerHTML = "";
      showPage(index);
    }).catch(function () {
      if (token !== openToken) return;
      box.stage.innerHTML = '<div class="latin-lb-leaf"><p class="latin-lb-error">Le document n’a pas pu s’ouvrir.</p></div>';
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
