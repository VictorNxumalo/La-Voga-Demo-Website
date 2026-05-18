(function () {
  var MESSAGES = {
    reservation: {
      kicker: "Preview website",
      title: "Reservations not live yet",
      body:
        "You are viewing a demonstration of the La Voga website. Online table requests are not active on this preview — they can be switched on once your team is ready to go ahead. For now, please call us or walk in to Sotho Street.",
      primaryLabel: "Call La Voga"
    },
    contact: {
      kicker: "Preview website",
      title: "Messages not live yet",
      body:
        "This contact form is part of a preview build and does not send messages yet. When the site goes live, enquiries will reach the La Voga team directly. For now, please phone or email us.",
      primaryLabel: "Email La Voga"
    },
    general: {
      kicker: "Preview website",
      title: "Feature coming soon",
      body:
        "This part of the site is shown for demonstration only. Full functionality will be enabled when La Voga is ready to launch the live platform.",
      primaryLabel: "Close"
    }
  };

  function config() {
    return window.LA_VOGA_SITE || {};
  }

  function isDemo() {
    return config().demoMode === true;
  }

  function phoneHref() {
    return "tel:" + (config().phone || "0108254627");
  }

  function emailHref() {
    return "mailto:" + (config().email || "info@lavoga.co.za");
  }

  function ensureModal() {
    if (document.getElementById("demo-modal-overlay")) return;

    var overlay = document.createElement("div");
    overlay.id = "demo-modal-overlay";
    overlay.className = "demo-modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "demo-modal-title");
    overlay.innerHTML =
      '<div class="demo-modal">' +
      '<p class="demo-modal-kicker" id="demo-modal-kicker"></p>' +
      '<h2 id="demo-modal-title" tabindex="-1"></h2>' +
      '<p id="demo-modal-body"></p>' +
      '<div class="demo-modal-actions">' +
      '<a class="primary" id="demo-modal-primary" href="#"></a>' +
      '<button type="button" id="demo-modal-close">Close</button>' +
      "</div></div>";

    document.body.appendChild(overlay);

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeModal();
    });

    document.getElementById("demo-modal-close").addEventListener("click", closeModal);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeModal();
    });
  }

  function closeModal() {
    var overlay = document.getElementById("demo-modal-overlay");
    if (!overlay) return;
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function showModal(kind) {
    ensureModal();
    var copy = MESSAGES[kind] || MESSAGES.general;
    var overlay = document.getElementById("demo-modal-overlay");
    var primary = document.getElementById("demo-modal-primary");

    document.getElementById("demo-modal-kicker").textContent = copy.kicker;
    document.getElementById("demo-modal-title").textContent = copy.title;
    document.getElementById("demo-modal-body").textContent = copy.body;

    primary.style.display = "";
    primary.onclick = null;

    if (kind === "reservation") {
      primary.href = phoneHref();
      primary.textContent = copy.primaryLabel;
    } else if (kind === "contact") {
      primary.href = emailHref();
      primary.textContent = copy.primaryLabel;
    } else {
      primary.href = "#";
      primary.textContent = copy.primaryLabel;
      primary.onclick = function (event) {
        event.preventDefault();
        closeModal();
      };
    }

    overlay.classList.add("is-open");
    document.body.style.overflow = "hidden";
    document.getElementById("demo-modal-title").focus();
  }

  function injectRibbon() {
    if (!isDemo() || document.querySelector(".demo-ribbon")) return;

    var ribbon = document.createElement("div");
    ribbon.className = "demo-ribbon";
    ribbon.setAttribute("role", "status");
    ribbon.innerHTML =
      "<strong>Preview</strong> · Explore the La Voga site — online booking &amp; forms activate at launch";

    document.body.classList.add("demo-active");
    document.body.insertBefore(ribbon, document.body.firstChild);
  }

  function bindDemoTriggers() {
    if (!isDemo()) return;

    document.querySelectorAll("[data-demo-action]").forEach(function (el) {
      el.addEventListener("click", function (event) {
        event.preventDefault();
        showModal(el.getAttribute("data-demo-action") || "general");
      });
    });

    document.querySelectorAll("[data-demo-input]").forEach(function (input) {
      input.addEventListener("focus", function (event) {
        event.preventDefault();
        input.blur();
        showModal("general");
      });
    });

    document.querySelectorAll("form[data-demo-form]").forEach(function (form) {
      form.addEventListener(
        "submit",
        function (event) {
          event.preventDefault();
          event.stopImmediatePropagation();
          showModal(form.getAttribute("data-demo-form") || "general");
        },
        true
      );
    });
  }

  function init() {
    if (!isDemo()) return;
    injectRibbon();
    bindDemoTriggers();
  }

  window.LaVogaDemo = {
    isEnabled: isDemo,
    show: showModal,
    close: closeModal
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
