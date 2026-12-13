/* ==========================================================================
   FITNESS WORLD — MAIN SCRIPT
   Sections: helpers · config binding · WhatsApp + form · UI (menu, header,
   progress) · lightbox · accordion · motion (loader, Lenis, GSAP)
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var animate = hasGSAP && !reduceMotion;
  var lenis = null;

  /* ---------------------------------------------------------------- toast */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 5200);
  }

  /* --------------------------------------------------------- config binding */
  function bindConfig() {
    $("#year").textContent = new Date().getFullYear();

    // Phone
    if (CFG.phoneDisplay && CFG.phoneHref) {
      var pl = $("#phoneLink");
      pl.textContent = CFG.phoneDisplay;
      pl.href = "tel:" + CFG.phoneHref.replace(/[^\d+]/g, "");
      $('[data-contact="phone"]').hidden = false;
      var fp = $("#footPhone");
      fp.innerHTML = "";
      var fa = document.createElement("a");
      fa.href = pl.href; fa.textContent = CFG.phoneDisplay;
      fp.appendChild(fa); fp.hidden = false;
    }
    // Email
    if (CFG.email) {
      var el = $("#emailLink");
      el.textContent = CFG.email;
      el.href = "mailto:" + CFG.email;
      $('[data-contact="email"]').hidden = false;
    }
    // Hours
    if (CFG.openingHours) {
      $("#hoursText").textContent = CFG.openingHours;
      $('[data-contact="hours"]').hidden = false;
    }
    // Directions
    var dir = CFG.directionsUrl ||
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent((CFG.brandName || "Fitness World") + ", " + (CFG.address || ""));
    $("#directionsBtn").href = dir;

    // Map (only a verified embed URL is ever used — never guessed coordinates)
    if (CFG.mapEmbedUrl && /^https:\/\//.test(CFG.mapEmbedUrl)) {
      var frame = $("#mapFrame");
      frame.src = CFG.mapEmbedUrl;
      frame.hidden = false;
      $("#mapEmpty").hidden = true;
    }

    // Social
    var social = $("#social"), labels = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" };
    Object.keys(CFG.social || {}).forEach(function (k) {
      var url = CFG.social[k];
      if (url && /^https:\/\//.test(url)) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = labels[k] || k;
        li.appendChild(a); social.appendChild(li);
      }
    });
    if (!social.children.length) social.hidden = true;

    // Reviews (verified only)
    if (Array.isArray(CFG.reviews) && CFG.reviews.length) {
      var list = $("#reviewsList");
      list.innerHTML = "";
      CFG.reviews.forEach(function (r) {
        if (!r || !r.text) return;
        var art = document.createElement("article"), p = document.createElement("p"), f = document.createElement("footer");
        art.className = "review";
        p.textContent = "“" + r.text + "”";
        f.textContent = (r.name || "Member") + (r.source ? " · " + r.source : "");
        art.appendChild(p); art.appendChild(f); list.appendChild(art);
      });
    }
  }

  /* ------------------------------------------------------ WhatsApp helpers */
  function waNumber() { return (CFG.whatsappNumber || "").replace(/\D/g, ""); }
  function waAvailable() { return waNumber().length >= 8; }
  function openWhatsApp(text) {
    if (!waAvailable()) return false;
    var a = document.createElement("a");
    a.href = "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(text);
    a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    return true;
  }
  var WA_MISSING = "WhatsApp isn’t connected yet — the gym’s number hasn’t been added to js/config.js.";

  function bindWhatsApp() {
    $$("[data-wa]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ok = openWhatsApp(btn.getAttribute("data-wa-text") || "Hi Fitness World!");
        if (!ok) toast(WA_MISSING);
      });
    });
  }

  /* ----------------------------------------------------------------- form */
  function bindForm() {
    var form = $("#enquiryForm"), status = $("#formStatus");

    $$("[data-interest]").forEach(function (a) {
      a.addEventListener("click", function () {
        var sel = $("#fInterest"), val = a.getAttribute("data-interest");
        $$("option", sel).forEach(function (o) { if (o.textContent === val) sel.value = o.value || o.textContent; });
      });
    });

    function setErr(name, msg) {
      var small = $('[data-err="' + name + '"]', form);
      if (!small) return;
      small.textContent = msg || "";
      small.parentNode.classList.toggle("has-error", !!msg);
    }
    function validate() {
      var d = {
        name: form.name.value.trim(), phone: form.phone.value.trim(),
        interest: form.interest.value.trim(), message: form.message.value.trim()
      };
      var ok = true, first = null;
      setErr("name"); setErr("phone"); setErr("interest");
      if (d.name.length < 2) { setErr("name", "Please enter your full name."); ok = false; first = first || form.name; }
      var digits = d.phone.replace(/\D/g, "");
      if (!/^\+?[\d\s\-()]+$/.test(d.phone) || digits.length < 7 || digits.length > 15) {
        setErr("phone", "Enter a valid phone number (7–15 digits)."); ok = false; first = first || form.phone;
      }
      if (!d.interest) { setErr("interest", "Please choose what you’re interested in."); ok = false; first = first || form.interest; }
      if (first) first.focus();
      return ok ? d : null;
    }
    function message(d) {
      return "Hi Fitness World, I'd like to enquire.\n" +
        "Name: " + d.name + "\nPhone: " + d.phone + "\nInterested in: " + d.interest +
        (d.message ? "\nMessage: " + d.message : "");
    }
    function send() {
      status.className = "form__status";
      status.textContent = "";
      var d = validate();
      if (!d) {
        status.className = "form__status is-error";
        status.textContent = "Please fix the highlighted fields.";
        return;
      }
      if (openWhatsApp(message(d))) {
        status.className = "form__status is-ok";
        status.textContent = "Opening WhatsApp — press send there to deliver your enquiry.";
      } else {
        status.className = "form__status is-error";
        status.textContent = "Your enquiry was not sent. " + WA_MISSING;
      }
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); send(); });
    $("#waEnquiry").addEventListener("click", send);
    ["name", "phone", "interest"].forEach(function (n) {
      form[n].addEventListener("input", function () { setErr(n); });
    });
  }

  /* ------------------------------------------------- scrolling & anchors */
  function headerOffset() { return -($("#header").offsetHeight - 1); }
  function scrollToTarget(target, immediate) {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : headerOffset(), duration: immediate ? 0 : 1.4, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else {
      var y = target === 0 ? 0 : target.getBoundingClientRect().top + window.pageYOffset + headerOffset();
      window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }
  function bindAnchors() {
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (id.length < 2) return;
        var t = $(id);
        if (!t) return;
        e.preventDefault();
        var menuOpen = document.body.classList.contains("menu-open");
        if (menuOpen) closeMenu();
        setTimeout(function () {
          scrollToTarget(id === "#home" ? 0 : t);
          history.replaceState(null, "", id);
        }, menuOpen ? 350 : 0);
      });
    });
    $("#toTop").addEventListener("click", function () { scrollToTarget(0); });
  }

  /* -------------------------------------------------------- menu & header */
  var burger = $("#burger"), menu = $("#menu");
  function openMenu() {
    menu.classList.add("is-open"); menu.setAttribute("aria-hidden", "false");
    burger.setAttribute("aria-expanded", "true"); burger.setAttribute("aria-label", "Close menu");
    document.body.classList.add("menu-open");
    if (lenis) lenis.stop();
    var first = $("a", menu); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
  }
  function closeMenu() {
    menu.classList.remove("is-open"); menu.setAttribute("aria-hidden", "true");
    burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("menu-open");
    if (lenis) lenis.start();
  }
  function bindUI() {
    burger.addEventListener("click", function () {
      document.body.classList.contains("menu-open") ? closeMenu() : openMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) { closeMenu(); burger.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1100 && document.body.classList.contains("menu-open")) closeMenu();
    });

    var header = $("#header"), progress = $("#progress"), fab = $("#fab");
    var ticking = false;
    function onScroll() {
      var y = window.pageYOffset, max = document.documentElement.scrollHeight - window.innerHeight;
      header.classList.toggle("is-solid", y > 60);
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
      fab.classList.toggle("is-visible", y > window.innerHeight * 0.6);
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    // Active nav link
    var map = { home: "home", about: "about", facilities: "facilities", training: "training", why: "training",
      membership: "membership", gallery: "gallery", reviews: "gallery", location: "contact", contact: "contact" };
    var links = $$("[data-nav]");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var key = map[en.target.id];
        links.forEach(function (l) { l.classList.toggle("is-active", l.getAttribute("href") === "#" + key); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { io.observe(s); });
  }

  /* ------------------------------------------------------------ lightbox */
  function bindLightbox() {
    var box = $("#lightbox"), img = $("#lbImg"), cap = $("#lbCap");
    var items = $$("[data-lightbox]"), idx = 0, opener = null;

    function show(i) {
      idx = (i + items.length) % items.length;
      var it = items[idx], im = $("img", it);
      img.src = im.currentSrc || im.src;
      img.alt = im.alt;
      cap.textContent = ($("span", it) || {}).textContent || "";
      if (animate) gsap.fromTo(img, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" });
    }
    function open(i, btn) {
      opener = btn; show(i);
      box.hidden = false;
      requestAnimationFrame(function () { box.classList.add("is-open"); });
      document.body.classList.add("lb-open");
      if (lenis) lenis.stop();
      $("#lbClose").focus();
    }
    function close() {
      box.classList.remove("is-open");
      setTimeout(function () { box.hidden = true; }, 350);
      document.body.classList.remove("lb-open");
      if (lenis) lenis.start();
      if (opener) opener.focus();
    }
    items.forEach(function (b, i) { b.addEventListener("click", function () { open(i, b); }); });
    $("#lbClose").addEventListener("click", close);
    $("#lbPrev").addEventListener("click", function () { show(idx - 1); });
    $("#lbNext").addEventListener("click", function () { show(idx + 1); });
    box.addEventListener("click", function (e) { if (e.target === box || e.target.classList.contains("lightbox__fig")) close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "Tab") {
        var f = $$("button", box), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // swipe on touch
    var sx = null;
    box.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  /* ----------------------------------------------------------- accordion */
  function bindAccordion() {
    var rows = $$(".path");
    function setOpen(row, open) {
      var btn = $(".path__btn", row), panel = $(".path__panel", row);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (animate) {
        gsap.to(panel, { height: open ? "auto" : 0, duration: 0.6, ease: "power3.inOut", onComplete: function () { ScrollTrigger.refresh(); } });
      } else {
        panel.style.height = open ? "auto" : "0px";
      }
    }
    rows.forEach(function (row) {
      var btn = $(".path__btn", row), panel = $(".path__panel", row);
      var id = "path-" + Math.random().toString(36).slice(2, 7);
      panel.id = id; btn.setAttribute("aria-controls", id);
      panel.setAttribute("role", "region");
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") !== "true";
        rows.forEach(function (r) { if (r !== row) setOpen(r, false); });
        setOpen(row, open);
      });
    });
  }

  /* -------------------------------------------------------------- motion */
  function splitHeadings() {
    $$("[data-split]").forEach(function (h) {
      var text = h.textContent.trim().replace(/\s+/g, " ");
      h.setAttribute("aria-label", text);
      h.innerHTML = text.split(" ").map(function (w) {
        return '<span class="word" aria-hidden="true"><span class="word__in">' + w + "</span></span>";
      }).join(" ");
    });
  }

  function initLenis() {
    if (typeof window.Lenis === "undefined" || reduceMotion) return;
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function initScrollMotion() {
    gsap.registerPlugin(ScrollTrigger);

    // headings
    $$("[data-split]").forEach(function (h) {
      var words = $$(".word__in", h);
      gsap.set(words, { yPercent: 115 });
      ScrollTrigger.create({
        trigger: h, start: "top 88%", once: true,
        onEnter: function () { gsap.to(words, { yPercent: 0, duration: 1.1, stagger: 0.055, ease: "power4.out" }); }
      });
    });

    // generic reveals (exclude hero)
    var rev = $$("[data-reveal]");
    gsap.set(rev, { opacity: 0, y: 36 });
    ScrollTrigger.batch(rev, {
      start: "top 90%", once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1, stagger: 0.09, ease: "power3.out", clearProps: "transform" }); }
    });

    // image clip reveals
    $$(".reveal-img").forEach(function (box) {
      var img = $("img", box);
      var keep = img && img.hasAttribute("data-parallax-img");
      var endScale = keep ? 1.18 : 1;
      gsap.set(box, { clipPath: "inset(0% 0% 100% 0%)" });
      if (img) gsap.set(img, { scale: endScale + 0.25 });
      ScrollTrigger.create({
        trigger: box, start: "top 90%", once: true,
        onEnter: function () {
          gsap.to(box, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "power4.inOut", clearProps: "clipPath" });
          if (img) gsap.to(img, { scale: endScale, duration: 1.8, ease: "power3.out", onComplete: function () { if (!keep) gsap.set(img, { clearProps: "transform" }); } });
        }
      });
    });

    // parallax
    gsap.to(".hero__media", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    $$("[data-parallax-img]").forEach(function (img) {
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
    });

    // count-up (verified stats only: the 4.0 rating)
    $$("[data-countup]").forEach(function (el) {
      var to = parseFloat(el.getAttribute("data-countup")), dec = parseInt(el.getAttribute("data-decimals") || "0", 10), o = { v: 0 };
      el.textContent = (0).toFixed(dec);
      ScrollTrigger.create({
        trigger: el, start: "top 92%", once: true,
        onEnter: function () { gsap.to(o, { v: to, duration: 1.8, ease: "power2.out", onUpdate: function () { el.textContent = o.v.toFixed(dec); } }); }
      });
    });

    // footer / sections subtle line
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  function heroIntro() {
    var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    tl.to(".hero__media img", { scale: 1, duration: 1.5, ease: "power3.out" }, 0)
      .to(".hero__media", { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power4.inOut" }, 0)
      .to(".hero__eyebrow", { opacity: 1, y: 0, duration: 0.6 }, 0.1)
      .to(".hero__title .line__in", { yPercent: 0, duration: 0.8, stagger: 0.07 }, 0.15)
      .to(".hero__copy,.hero__actions", { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 }, 0.55)
      .to(".scroll-cue", { opacity: 1, duration: 0.6 }, 0.85)
      .to("#header", { opacity: 1, y: 0, duration: 0.6, clearProps: "transform" }, 0.15);
    return tl;
  }

  function prepareHero() {
    gsap.set(".hero__media", { clipPath: "inset(12% 8% 12% 8%)" });
    gsap.set(".hero__media img", { scale: 1.3 });
    gsap.set(".hero__eyebrow,.hero__copy,.hero__actions", { opacity: 0, y: 28 });
    gsap.set(".hero__title .line__in", { yPercent: 115 });
    gsap.set(".scroll-cue", { opacity: 0 });
    gsap.set("#header", { opacity: 0, y: -24 });
  }

  function runLoader(done) {
    var loader = $("#loader"), fired = false;
    var cb = done;
    done = function () { if (!fired) { fired = true; cb(); } };
    function finish() {
      document.body.classList.remove("is-loading");
      loader.remove();
      done();
    }
    if (!animate) {
      finish();
      return;
    }
    var count = $("#loaderCount"), bar = $(".loader__bar i"), o = { v: 0 };
    function upd() { count.textContent = Math.round(o.v); gsap.set(bar, { scaleX: o.v / 100 }); }
    gsap.from(".loader__brand span", { yPercent: 110, duration: 0.45, stagger: 0.06, ease: "power4.out" });
    gsap.to(o, { v: 100, duration: 0.45, ease: "power2.out", onUpdate: upd, onComplete: function () {
      gsap.timeline({ onComplete: finish })
        .to(".loader__inner", { opacity: 0, y: -16, duration: 0.3, ease: "power3.in" })
        .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.5, ease: "power4.inOut" }, "-=0.05");
      done();
    } });
  }

  /* ----------------------------------------------------------------- init */
  function init() {
    bindConfig();
    bindWhatsApp();
    bindForm();
    bindUI();
    bindLightbox();
    bindAccordion();

    // accordion panels start collapsed
    $$(".path__panel").forEach(function (p) { p.style.height = "0px"; });

    if (animate) {
      splitHeadings();
      initLenis();
      initScrollMotion();
      prepareHero();
    }
    bindAnchors();

    runLoader(function () {
      if (animate) heroIntro();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
