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

  function initGrid() {
    document.querySelectorAll("[data-latin-grid]").forEach(function (el) {
      if (el.childElementCount) return;
      var letters = (el.getAttribute("data-latin-grid") || "").replace(/\s+/g, "");
      letters.split("").forEach(function (ch) {
        var cell = document.createElement("span");
        cell.textContent = ch;
        el.appendChild(cell);
      });
    });
  }

  function ready() {
    initRails();
    initGrid();
    initBot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready);
  } else {
    ready();
  }
})();
