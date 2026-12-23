/*
 * Antares — shared site behaviour.
 * Vanilla JS, no build step and no dependencies.
 *
 *   • EN / 繁體中文 switching (text, metadata, options, alt text, placeholders)
 *   • Accessible mega menus, mobile drawer, Escape / outside-click dismissal
 *   • Scroll reveals, soft page transitions and the sticky header state
 *   • Contact form: validation, prefilling, progressive enhancement and reset
 *   • Cookie preference dialog (language and optional analytics preference)
 */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var prefersReduced = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  var state = { lang: docEl.dataset.lang === "zh" ? "zh" : "en" };
  var languageHooks = [];
  var navigating = false;
  var closeAllMegas = function () {};
  var closeMobileMenu = function () {};
  var resetMenus = function () {};

  function isZh() { return state.lang === "zh"; }
  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  function onMediaChange(mql, fn) {
    if (!mql) return;
    if (typeof mql.addEventListener === "function") mql.addEventListener("change", fn);
    else if (typeof mql.addListener === "function") mql.addListener(fn);
  }

  /* ------------------------------------------------------------------------
     Language
     ------------------------------------------------------------------------ */
  function applyLanguage(next, opts) {
    opts = opts || {};
    state.lang = next === "zh" ? "zh" : "en";
    docEl.dataset.lang = state.lang;
    docEl.lang = state.lang === "zh" ? "zh-Hant" : "en";

    var dataNodes = document.querySelectorAll("[data-en][data-zh]");
    for (var i = 0; i < dataNodes.length; i++) {
      var el = dataNodes[i];
      var value = state.lang === "zh" ? el.dataset.zh : el.dataset.en;
      if (el.tagName === "META") {
        el.setAttribute("content", value);
      } else if (el.tagName === "TITLE" || el.tagName === "OPTION") {
        el.textContent = value;
      } else if (el.children.length === 0) {
        el.textContent = value;
      }
    }

    var images = document.querySelectorAll("[data-alt-en][data-alt-zh]");
    for (var j = 0; j < images.length; j++) {
      images[j].alt = state.lang === "zh" ? images[j].dataset.altZh : images[j].dataset.altEn;
    }

    var placeholders = document.querySelectorAll("[data-placeholder-en][data-placeholder-zh]");
    for (var k = 0; k < placeholders.length; k++) {
      placeholders[k].setAttribute(
        "placeholder",
        state.lang === "zh" ? placeholders[k].dataset.placeholderZh : placeholders[k].dataset.placeholderEn
      );
    }

    var buttons = document.querySelectorAll("[data-set-lang]");
    for (var b = 0; b < buttons.length; b++) {
      var btn = buttons[b];
      var active = btn.dataset.setLang === state.lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }

    if (opts.persist !== false) storageSet("antares-lang", state.lang);
    for (var h = 0; h < languageHooks.length; h++) {
      try { languageHooks[h](state.lang); } catch (e) { /* a hook must never break the switch */ }
    }
    try {
      document.dispatchEvent(new CustomEvent("antares:langchange", { detail: { lang: state.lang } }));
    } catch (e) { /* CustomEvent is not available in very old browsers */ }
  }

  function bindLanguageSwitch() {
    document.addEventListener("click", function (e) {
      var target = e.target;
      var btn = target && target.closest ? target.closest("[data-set-lang]") : null;
      if (!btn) return;
      var next = btn.dataset.setLang === "zh" ? "zh" : "en";
      if (next !== state.lang) applyLanguage(next, { persist: true });
    });
  }

  /* ------------------------------------------------------------------------
     Header: mega menus, mobile drawer, sticky background
     ------------------------------------------------------------------------ */
  function updateHeader() {
    var header = document.getElementById("site-header");
    if (!header) return;
    header.classList.toggle("is-scrolled", (window.scrollY || window.pageYOffset || 0) > 24);
  }

  function initHeader() {
    var header = document.getElementById("site-header");
    if (!header) return;

    var megaItems = Array.prototype.slice.call(header.querySelectorAll(".nav-item--mega"));
    var desktopNav = header.querySelector(".desktop-nav");
    var toggle = header.querySelector(".menu-toggle");
    var mobileMenu = document.getElementById("mobile-menu");
    var fineHover = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : { matches: true };
    var activeMega = null;
    var mobileOpen = false;

    function triggerOf(item) { return item.querySelector(".nav-trigger"); }

    function clearItemTimers(item) {
      if (item._openTimer) { window.clearTimeout(item._openTimer); item._openTimer = 0; }
      if (item._closeTimer) { window.clearTimeout(item._closeTimer); item._closeTimer = 0; }
    }

    function closeMega(item, returnFocus) {
      if (!item) return;
      clearItemTimers(item);
      var wasOpen = item.classList.contains("is-open");
      item.classList.remove("is-open");
      item.dataset.hoverOpened = "0";
      var trig = triggerOf(item);
      if (trig) trig.setAttribute("aria-expanded", "false");
      if (activeMega === item) activeMega = null;
      if (!activeMega) header.classList.remove("is-mega-open");
      if (wasOpen && returnFocus && trig) trig.focus();
    }

    function closeAllMegasFn() {
      for (var i = 0; i < megaItems.length; i++) {
        var item = megaItems[i];
        clearItemTimers(item);
        item.classList.remove("is-open");
        item.dataset.hoverOpened = "0";
        var trig = triggerOf(item);
        if (trig) trig.setAttribute("aria-expanded", "false");
      }
      activeMega = null;
      header.classList.remove("is-mega-open");
    }

    function openMega(item, source) {
      if (mobileOpen) return;
      closeAllMegasFn();
      item.classList.add("is-open");
      item.dataset.hoverOpened = source === "hover" ? "1" : "0";
      var trig = triggerOf(item);
      if (trig) trig.setAttribute("aria-expanded", "true");
      activeMega = item;
      header.classList.add("is-mega-open");
    }

    // Desktop triggers: hover (with intent delay) + click + keyboard.
    megaItems.forEach(function (item) {
      var trig = triggerOf(item);
      if (!trig) return;

      trig.addEventListener("click", function () {
        if (item.classList.contains("is-open")) {
          // A hover-open menu keeps open on its first click; the next click closes it.
          if (item.dataset.hoverOpened === "1") {
            item.dataset.hoverOpened = "0";
            return;
          }
          closeMega(item, false);
        } else {
          openMega(item, "click");
        }
      });

      item.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch" || !fineHover.matches) return;
        if (item._closeTimer) { window.clearTimeout(item._closeTimer); item._closeTimer = 0; }
        if (item.classList.contains("is-open") || mobileOpen) return;
        if (item._openTimer) window.clearTimeout(item._openTimer);
        item._openTimer = window.setTimeout(function () {
          item._openTimer = 0;
          if (!item.classList.contains("is-open") && !mobileOpen) openMega(item, "hover");
        }, 85);
      });

      item.addEventListener("pointerleave", function (e) {
        if (e.pointerType === "touch" || !fineHover.matches) return;
        if (item._openTimer) { window.clearTimeout(item._openTimer); item._openTimer = 0; }
        if (item._closeTimer) window.clearTimeout(item._closeTimer);
        item._closeTimer = window.setTimeout(function () {
          item._closeTimer = 0;
          if (item.classList.contains("is-open")) closeMega(item, false);
        }, 150);
      });

      item.addEventListener("focusout", function (e) {
        if (!item.classList.contains("is-open")) return;
        var next = e.relatedTarget;
        if (!next || !item.contains(next)) closeMega(item, false);
      });

      var mega = item.querySelector(".mega");
      if (mega) {
        // A link click is about to leave or close; retract immediately.
        mega.addEventListener("click", function (e) {
          if (e.target && e.target.closest && e.target.closest("a")) closeAllMegasFn();
        });
      }
    });

    // Clicking outside / on the backdrop always dismisses desktop menus.
    document.addEventListener("pointerdown", function (e) {
      if (!activeMega) return;
      if (!header.contains(e.target)) closeAllMegasFn();
    });

    document.addEventListener("focusin", function (e) {
      if (activeMega && !activeMega.contains(e.target)) closeAllMegasFn();
    });

    /* ---------------------------- mobile drawer ---------------------------- */
    var panel = mobileMenu ? mobileMenu.querySelector(".mobile-menu__panel") : null;
    var details = mobileMenu ? Array.prototype.slice.call(mobileMenu.querySelectorAll("details.m-acc")) : [];
    var toggleLabel = toggle ? toggle.getAttribute("aria-label") : "";

    function visibleFocusables() {
      if (!mobileMenu || !panel) return [];
      var nodes = Array.prototype.slice.call(
        panel.querySelectorAll('a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')
      );
      return nodes.filter(function (el) {
        return !el.hidden && el.getClientRects().length > 0;
      });
    }

    function openMobileMenu() {
      if (!mobileMenu || !toggle || mobileOpen) return;
      closeAllMegasFn();
      mobileOpen = true;
      mobileMenu.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu / 關閉選單");
      header.classList.add("is-nav-open");
      document.body.classList.add("is-locked");
      docEl.classList.add("is-locked");
      window.requestAnimationFrame(function () {
        var items = visibleFocusables();
        if (items.length) items[0].focus();
        else if (panel) { panel.setAttribute("tabindex", "-1"); panel.focus(); }
      });
    }

    function closeMobileMenuFn(restoreFocus) {
      if (!mobileMenu || !toggle || !mobileOpen) return;
      mobileOpen = false;
      mobileMenu.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", toggleLabel || "Open menu / 打開選單");
      header.classList.remove("is-nav-open");
      document.body.classList.remove("is-locked");
      docEl.classList.remove("is-locked");
      details.forEach(function (d) { d.open = false; });
      if (restoreFocus) toggle.focus();
    }

    closeAllMegas = closeAllMegasFn;
    closeMobileMenu = closeMobileMenuFn;
    resetMenus = function () {
      closeAllMegasFn();
      if (mobileOpen) closeMobileMenuFn(false);
    };

    if (toggle && mobileMenu) {
      toggle.addEventListener("click", function () {
        if (mobileOpen) closeMobileMenuFn(true);
        else openMobileMenu();
      });

      // Close when clicking the scrim or any link in the drawer.
      mobileMenu.addEventListener("click", function (e) {
        var target = e.target;
        if (target === mobileMenu) {
          closeMobileMenuFn(true);
          return;
        }
        if (target && target.closest && target.closest("[data-nav-close]")) {
          closeMobileMenuFn(true);
          return;
        }
        if (target && target.closest && target.closest("a[href]")) {
          closeMobileMenuFn(false);
        }
      });
    }

    // Desktop backdrop (also carries data-nav-close).
    header.addEventListener("click", function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      if (target.closest("[data-nav-close]")) {
        if (mobileOpen) closeMobileMenuFn(true);
        else closeAllMegasFn();
      }
    });

    // One open section at a time keeps the mobile menu short and predictable.
    details.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) {
          details.forEach(function (other) {
            if (other !== d) other.open = false;
          });
        }
      });
    });

    document.addEventListener("keydown", function (e) {
      if (mobileOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeMobileMenuFn(true);
          return;
        }
        if (e.key === "Tab") {
          var items = [toggle].concat(visibleFocusables());
          var idx = items.indexOf(document.activeElement);
          if (e.shiftKey) {
            if (idx <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
          } else if (idx === -1 || idx === items.length - 1) {
            e.preventDefault(); items[0].focus();
          }
          return;
        }
      }
      if (activeMega && e.key === "Escape") {
        e.preventDefault();
        var current = activeMega;
        var trig = triggerOf(current);
        closeAllMegasFn();
        if (trig) trig.focus();
      }
    });

    // Resize across the desktop/mobile breakpoint: never leave a stale overlay.
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && mobileOpen) closeMobileMenuFn(false);
      if (window.innerWidth <= 960 && activeMega) closeAllMegasFn();
    }, { passive: true });

    // Scroll closes a hover menu before it can sit over content.
    window.addEventListener("scroll", function () {
      updateHeader();
      if (activeMega) closeAllMegasFn();
    }, { passive: true });

    window.addEventListener("blur", function () {
      if (activeMega) closeAllMegasFn();
    });

    // Safety net: a menu should never survive a bfcache restoration.
    window.addEventListener("pageshow", function () {
      resetMenus();
    });

    // Keep the drawer usable on touch devices without relying on :hover.
    if (desktopNav) {
      desktopNav.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    }

    updateHeader();
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  function initReveal() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window) || prefersReduced.matches) {
      nodes.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    docEl.classList.add("reveal-ready");
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });

    nodes.forEach(function (el) {
      if (el.classList.contains("is-visible")) return;
      observer.observe(el);
    });

    // With reduced motion the CSS shows all reveals immediately; make sure
    // the class state also matches if the preference flips while browsing.
    onMediaChange(prefersReduced, function () {
      if (prefersReduced.matches) {
        nodes.forEach(function (el) { el.classList.add("is-visible"); if (observer) observer.unobserve(el); });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Page transitions
     ------------------------------------------------------------------------ */
  function initTransitions() {
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      var target = e.target;
      var link = target && target.closest ? target.closest("a[href]") : null;
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;
      if (link.dataset.noTransition !== undefined) return;

      var raw = link.getAttribute("href");
      if (!raw) return;
      if (raw.charAt(0) === "#") return;
      if (/^(mailto:|tel:|javascript:|blob:|data:)/i.test(raw)) return;

      var url;
      try { url = new URL(link.href, window.location.href); } catch (err) { return; }
      if (url.origin !== window.location.origin) return;
      if (url.protocol !== "http:" && url.protocol !== "https:") return;
      // Same document: let the browser handle anchors (smooth scrolling).
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      if (navigating) { e.preventDefault(); return; }
      navigating = true;
      e.preventDefault();

      if (link.closest("#mobile-menu")) closeMobileMenu(false);
      else closeAllMegas();

      if (prefersReduced.matches) {
        window.location.href = url.href;
        return;
      }

      document.body.classList.add("is-leaving");
      window.setTimeout(function () { window.location.href = url.href; }, 170);
    });

    window.addEventListener("pageshow", function () {
      navigating = false;
      document.body.classList.remove("is-leaving");
      updateHeader();
    });
  }

  /* ------------------------------------------------------------------------
     Cookie preferences (local-only; no analytics is loaded on this build)
     ------------------------------------------------------------------------ */
  function initCookies() {
    var dialog = document.getElementById("cookie-dialog");
    if (!dialog) return;
    var pref = document.getElementById("cookie-analytics");
    var key = "antares-cookie-consent";
    var opener = null;

    function read() {
      var raw = storageGet(key);
      if (!raw) return null;
      try {
        var data = JSON.parse(raw);
        if (data && typeof data === "object" && typeof data.analytics === "boolean") return data;
      } catch (e) { /* ignore malformed values */ }
      return null;
    }
    function persist() {
      var data = { analytics: !!(pref && pref.checked), savedAt: new Date().toISOString() };
      storageSet(key, JSON.stringify(data));
      return data;
    }
    function closeDialog() {
      if (typeof dialog.close === "function") {
        if (dialog.open) dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
    function openDialog(from) {
      opener = from || null;
      if (dialog.open) return;
      if (typeof dialog.showModal === "function") {
        try { dialog.showModal(); return; } catch (e) { /* fall through */ }
      }
      dialog.setAttribute("open", "");
    }
    function dismissWithoutSaving() {
      // Closing the first-run dialog still records the non-invasive default;
      // later edits are only saved when "Save preferences" is used.
      if (!read()) persist();
      closeDialog();
    }

    var saved = read();
    if (saved && pref) pref.checked = !!saved.analytics;

    document.addEventListener("click", function (e) {
      var trigger = e.target && e.target.closest ? e.target.closest("[data-open-cookies]") : null;
      if (trigger) { e.preventDefault(); openDialog(trigger); }
    });

    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) { e.preventDefault(); dismissWithoutSaving(); return; }
      if (e.target.closest("[data-save-cookies]")) {
        e.preventDefault();
        persist();
        closeDialog();
        return;
      }
      if (e.target.closest("[data-close-cookies]")) {
        e.preventDefault();
        dismissWithoutSaving();
      }
    });

    dialog.addEventListener("cancel", function (e) {
      e.preventDefault();
      dismissWithoutSaving();
    });

    dialog.addEventListener("close", function () {
      if (opener && typeof opener.focus === "function") {
        try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Contact form
     ------------------------------------------------------------------------ */
  var FORM_MESSAGES = {
    invalid: {
      en: "Please review the highlighted fields and try again.",
      zh: "請查看標示的欄位後再試一次。"
    },
    failed: {
      en: "We couldn't send your inquiry from this browser. Please try again, or email hello@antares.cloud directly.",
      zh: "目前無法透過此瀏覽器傳送您的需求。請再試一次，或直接寄信至 hello@antares.cloud。"
    }
  };
  var SUBMITTING = { en: "Sending…", zh: "傳送中…" };

  function initForm() {
    var form = document.getElementById("contact-form-el");
    if (!form) return;

    var body = form.querySelector("[data-form-body]");
    var success = form.querySelector("[data-form-success]");
    var successPanels = Array.prototype.slice.call(form.querySelectorAll("[data-success-panel]"));
    var mailtoLink = form.querySelector("[data-mailto-link]");
    var summary = form.querySelector("[data-form-summary]");
    var submitBtn = form.querySelector(".form-submit");
    var labelSpans = Array.prototype.slice.call(form.querySelectorAll(".form-submit__label [data-lang]"));
    var originalLabels = labelSpans.map(function (s) { return s.textContent; });
    var fields = Array.prototype.slice.call(form.querySelectorAll("input, select, textarea"));
    // A static Pages host has no Python API. GitHub Pages and file:// skip the
    // network round-trip; other plain hosts fall through to the same mailto
    // hand-off when their POST answers 404 / 405 / 501.
    var isStaticHost = window.location.protocol === "file:" || /\.github\.io$/i.test(window.location.hostname);
    var touched = {};
    var submitting = false;
    var summaryKind = null;
    var emailRE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var urlInterest = "";
    try { urlInterest = new URLSearchParams(window.location.search).get("interest") || ""; } catch (e) { urlInterest = ""; }

    function fieldByName(name) {
      for (var i = 0; i < fields.length; i++) if (fields[i].name === name) return fields[i];
      return null;
    }
    function errorFor(field) { return field && field.id ? document.getElementById("err-" + field.id) : null; }
    function messageFor(field, rule) {
      var suffix = isZh() ? "zh" : "en";
      return field.getAttribute("data-msg-" + rule + "-" + suffix) || "";
    }
    function clearFieldState(field) {
      if (!field) return;
      field.removeAttribute("aria-invalid");
      var error = errorFor(field);
      if (error) error.textContent = "";
    }
    function clearAllErrors() {
      fields.forEach(clearFieldState);
      touched = {};
      summaryKind = null;
      if (summary) { summary.hidden = true; summary.textContent = ""; }
    }

    function validateField(field) {
      if (!field) return true;
      var invalid = false;
      var rule = "required";
      if (field.type === "checkbox") {
        invalid = !!field.required && !field.checked;
      } else {
        var value = field.type === "email" ? String(field.value || "").trim() : String(field.value || "").trim();
        if (field.required && !value) {
          invalid = true;
        } else if (value && field.type === "email" && !emailRE.test(value)) {
          invalid = true;
          rule = "email";
        }
      }
      var error = errorFor(field);
      if (invalid) {
        field.setAttribute("aria-invalid", "true");
        if (error) error.textContent = messageFor(field, rule) || messageFor(field, "required") || "Please check this field.";
      } else {
        field.removeAttribute("aria-invalid");
        if (error) error.textContent = "";
      }
      return !invalid;
    }

    function firstInvalid() {
      for (var i = 0; i < fields.length; i++) {
        if (fields[i].getAttribute("aria-invalid") === "true") return fields[i];
      }
      return null;
    }

    function renderSummary(kind) {
      summaryKind = kind || null;
      if (!summary) return;
      if (!kind || !FORM_MESSAGES[kind]) {
        summary.hidden = true;
        summary.textContent = "";
        return;
      }
      summary.textContent = FORM_MESSAGES[kind][state.lang];
      summary.hidden = false;
    }

    function setSubmitting(on) {
      submitting = !!on;
      if (submitBtn) submitBtn.disabled = !!on;
      form.setAttribute("aria-busy", on ? "true" : "false");
      labelSpans.forEach(function (span, i) {
        span.textContent = on ? SUBMITTING[span.getAttribute("data-lang")] : originalLabels[i];
      });
    }

    function applyInterestFromUrl() {
      var select = fieldByName("interest");
      if (!select || !urlInterest) return;
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value === urlInterest) { select.value = urlInterest; return; }
      }
    }
    applyInterestFromUrl();

    function selectedLabel(name) {
      var field = fieldByName(name);
      if (!field || field.selectedIndex < 0 || !field.options[field.selectedIndex]) return "";
      return String(field.options[field.selectedIndex].textContent || "").trim();
    }

    function showSuccess(mode) {
      setSubmitting(false);
      successPanels.forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-success-panel") !== mode;
      });
      if (body) body.hidden = true;
      if (success) {
        success.hidden = false;
        success.setAttribute("data-delivery", mode);
        success.focus({ preventScroll: true });
        try { success.scrollIntoView({ behavior: prefersReduced.matches ? "auto" : "smooth", block: "center" }); } catch (err) { success.scrollIntoView(); }
      }
      if (summary) { summary.hidden = true; summary.textContent = ""; summaryKind = null; }
      form.setAttribute("data-sent", mode === "sent" ? "true" : "mailto");
    }

    function buildMailtoHref(payload) {
      var zh = isZh();
      var name = [payload.firstName, payload.lastName].filter(Boolean).join(" ");
      var interest = selectedLabel("interest");
      var gpu = selectedLabel("gpu") || (zh ? "未指定" : "Not specified");
      var workload = payload.message || (zh ? "未填寫" : "Not provided");
      var subject = (zh ? "官網需求諮詢 — " : "Website inquiry — ") + (interest || "Antares");
      var lines = zh
        ? [
            "姓名：" + name,
            "公司：" + payload.company,
            "商務電子郵件：" + payload.email,
            "需求方向：" + interest,
            "GPU 平台：" + gpu,
            "工作負載或專案：\r\n" + workload
          ]
        : [
            "Name: " + name,
            "Company: " + payload.company,
            "Business email: " + payload.email,
            "Interest: " + interest,
            "GPU platform: " + gpu,
            "Workload or project:\r\n" + workload
          ];
      return "mailto:hello@antares.cloud?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\r\n"));
    }

    function openMailtoFallback(payload) {
      var href = buildMailtoHref(payload);
      if (mailtoLink) mailtoLink.href = href;
      showSuccess("mailto");
      // Opening the compose window is an enhancement; the success panel always
      // keeps a visible "Reopen the email" link as the manual fallback.
      if (mailtoLink && typeof mailtoLink.click === "function") {
        try { mailtoLink.click(); } catch (err) { /* the link remains available */ }
      }
    }

    fields.forEach(function (field) {
      var handleChange = function () {
        if (touched[field.name]) validateField(field);
        if (summaryKind === "invalid") {
          var anyInvalid = fields.some(function (f) { return f.getAttribute("aria-invalid") === "true"; });
          if (!anyInvalid) renderSummary(null);
        }
      };
      field.addEventListener("input", handleChange);
      field.addEventListener("change", handleChange);
      field.addEventListener("blur", function () {
        // Gentle blur validation only once a value exists (or after a submit).
        if (touched[field.name]) { validateField(field); return; }
        if (field.type !== "checkbox" && String(field.value || "").trim()) {
          touched[field.name] = true;
          validateField(field);
        }
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitting) return;

      // Normalise text before validating / sending.
      fields.forEach(function (f) {
        if (f.type === "checkbox" || f.tagName === "SELECT") return;
        f.value = String(f.value || "").trim();
      });

      var allValid = true;
      fields.forEach(function (field) {
        touched[field.name] = true;
        if (!validateField(field)) allValid = false;
      });
      if (!allValid) {
        renderSummary("invalid");
        var bad = firstInvalid();
        if (bad) bad.focus();
        return;
      }

      renderSummary(null);
      setSubmitting(true);
      var payload = {};
      new FormData(form).forEach(function (value, k) { payload[k] = value; });
      payload.lang = state.lang;
      payload.page = window.location.pathname + window.location.search;

      if (isStaticHost || !window.fetch) {
        openMailtoFallback(payload);
        return;
      }

      var request;
      try {
        request = window.fetch
          ? window.fetch(form.action || "/api/contact", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              body: JSON.stringify(payload)
            })
          : Promise.reject(new Error("fetch unavailable"));
      } catch (err) {
        request = Promise.reject(err);
      }

      request
        .then(function (response) {
          return response.json()
            .catch(function () { return null; })
            .then(function (data) {
              if (!response.ok || !data || data.ok !== true) {
                var failure = new Error("send-failed");
                failure.httpStatus = response.status;
                throw failure;
              }
              return data;
            });
        })
        .then(function () { showSuccess("sent"); })
        .catch(function (err) {
          var status = err && err.httpStatus;
          if (status === 404 || status === 405 || status === 501 || typeof status !== "number") {
            openMailtoFallback(payload);
            return;
          }
          setSubmitting(false);
          renderSummary("failed");
        });
    });

    if (success) {
      success.addEventListener("click", function (e) {
        var resetBtn = e.target && e.target.closest ? e.target.closest("[data-reset-form]") : null;
        if (!resetBtn) return;
        e.preventDefault();
        form.reset();
        clearAllErrors();
        applyInterestFromUrl();
        success.hidden = true;
        if (body) body.hidden = false;
        form.removeAttribute("data-sent");
        var first = fieldByName("firstName");
        if (first) window.requestAnimationFrame(function () { first.focus(); });
      });
    }

    // Keep dynamic feedback in the currently selected language.
    languageHooks.push(function () {
      Object.keys(touched).forEach(function (name) {
        var field = fieldByName(name);
        if (field) validateField(field);
      });
      if (summaryKind) renderSummary(summaryKind);
      if (submitting) setSubmitting(true);
    });
  }

  /* ------------------------------------------------------------------------
     In-page navigation helpers
     ------------------------------------------------------------------------ */
  function initFaqAccordion() {
    var lists = document.querySelectorAll(".faq-list");
    lists.forEach(function (list) {
      var items = Array.prototype.slice.call(list.querySelectorAll("details.faq-item"));
      if (!items.length) return;
      items.forEach(function (item) {
        item.addEventListener("toggle", function () {
          if (!item.open) return;
          items.forEach(function (other) { if (other !== item && other.open) other.open = false; });
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    state.lang = docEl.dataset.lang === "zh" ? "zh" : "en";
    initHeader();
    initReveal();
    initCookies();
    initForm();
    initFaqAccordion();
    bindLanguageSwitch();
    initTransitions();
    applyLanguage(state.lang, { persist: false });
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) {
        navigating = false;
        document.body.classList.remove("is-leaving");
        updateHeader();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
