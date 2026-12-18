/* ============================================================
   Vortixly site runtime.
   Reads window.VX_CONTENT (content.js) and applies it to every page:
   text, links, images, navigation, contact details, section order,
   the services list, and the enquiry form's destination.
   No build step, no server. Works from a folder on disk and on the
   live site.
   ============================================================ */
(function () {
  "use strict";
  var C = window.VX_CONTENT || {};
  var site = C.site || {};
  var copy = C.copy || {};
  var attrs = C.attr || {};
  var VX = window.VX = window.VX || {};

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  /* *word* becomes the accent word, in the class the element asks for. */
  function rich(s, accClass) {
    var cls = accClass || "acc";
    return esc(s)
      .replace(/\*([^*]+)\*/g, '<span class="' + cls + '">$1</span>')
      .replace(/\n/g, "<br>");
  }
  VX.rich = rich;

  /* ---------- 1. text ---------- */
  function applyCopy() {
    var nodes = document.querySelectorAll("[data-vx]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i], key = el.getAttribute("data-vx");
      var val = copy[key];
      if (val == null || val === "") continue;
      if (el.hasAttribute("data-vx-html")) el.innerHTML = val;
      else el.innerHTML = rich(val, el.getAttribute("data-vx-acc"));
    }
  }

  /* ---------- 2. links and images ---------- */
  function applyAttrs() {
    var hrefs = document.querySelectorAll("[data-vx-href]");
    for (var i = 0; i < hrefs.length; i++) {
      var h = attrs[hrefs[i].getAttribute("data-vx-href")];
      if (h) hrefs[i].setAttribute("href", h);
    }
    var posters = document.querySelectorAll("[data-vx-poster]");
    for (var q = 0; q < posters.length; q++) {
      var pv = attrs[posters[q].getAttribute("data-vx-poster")];
      if (pv) posters[q].setAttribute("poster", pv);
    }
    var srcs = document.querySelectorAll("[data-vx-src]");
    for (var j = 0; j < srcs.length; j++) {
      var s = attrs[srcs[j].getAttribute("data-vx-src")];
      if (!s) continue;
      srcs[j].setAttribute("src", s);
      if (srcs[j].hasAttribute("data-src")) srcs[j].setAttribute("data-src", s);
    }
  }

  /* ---------- 3. navigation ---------- */
  function currentPage() {
    var p = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    return p === "" ? "index.html" : p;
  }
  function applyNav() {
    var nav = C.nav;
    if (!nav || !nav.length) return;
    var page = currentPage();
    var hosts = document.querySelectorAll("[data-vx-nav]");
    for (var i = 0; i < hosts.length; i++) {
      var html = "";
      for (var j = 0; j < nav.length; j++) {
        var it = nav[j];
        var cur = (it.href || "").toLowerCase() === page ? ' aria-current="page"' : "";
        var sub = it.sub && it.sub.length ? ' data-sub="' + j + '"' : "";
        html += '<a href="' + esc(it.href) + '"' + cur + sub + ">" + esc(it.label) + "</a>";
      }
      hosts[i].innerHTML = html;
    }
  }

  /* ---------- 4. footer columns ---------- */
  function applyFooterLinks() {
    var sets = C.links || {};
    var hosts = document.querySelectorAll("[data-vx-links]");
    for (var i = 0; i < hosts.length; i++) {
      var list = sets[hosts[i].getAttribute("data-vx-links")];
      if (!list) continue;
      var html = "";
      for (var j = 0; j < list.length; j++) {
        var it = list[j];
        var ext = /^https?:/i.test(it.href) ? ' target="_blank" rel="noopener"' : "";
        html += '<li><a href="' + esc(it.href) + '"' + ext + ">" + esc(it.label) + "</a></li>";
      }
      hosts[i].innerHTML = html;
    }
  }

  /* ---------- 5. contact details ---------- */
  function applyContact() {
    var email = (site.email || "").trim();
    var phone = (site.phone || "").trim();
    var digits = (site.whatsapp || "").replace(/[^\d]/g, "");
    var wa = digits ? "https://wa.me/" + digits : "";

    var e = document.querySelectorAll("[data-vx-email]");
    for (var i = 0; i < e.length; i++) {
      if (email) {
        e[i].textContent = email;
        if (e[i].tagName === "A") e[i].href = "mailto:" + email;
        e[i].hidden = false;
      } else {
        e[i].hidden = true;
        var row = e[i].closest(".vxcontact__row, li");
        if (row) row.hidden = true;
      }
    }
    var p = document.querySelectorAll("[data-vx-phone]");
    for (var k = 0; k < p.length; k++) {
      if (phone) {
        p[k].textContent = phone;
        if (p[k].tagName === "A") p[k].href = "tel:" + phone.replace(/[^\d+]/g, "");
        p[k].hidden = false;
      } else { p[k].hidden = true; }
    }
    var w = document.querySelectorAll("[data-vx-wa]");
    for (var m = 0; m < w.length; m++) {
      if (wa) { w[m].href = wa; w[m].hidden = false; } else { w[m].hidden = true; }
    }
    var y = document.querySelectorAll("[data-vx-year]");
    for (var n = 0; n < y.length; n++) y[n].textContent = String(new Date().getFullYear());
  }

  /* ---------- 6. section order ---------- */
  function applySections() {
    var conf = (C.home && C.home.sections) || [];
    if (!conf.length) return;
    var groups = {}, order = [], all = document.querySelectorAll("[data-vx-block]");
    for (var i = 0; i < all.length; i++) {
      var id = all[i].getAttribute("data-vx-block");
      if (!groups[id]) { groups[id] = []; order.push(id); }
      groups[id].push(all[i]);
    }
    if (!order.length) return;
    var first = groups[order[0]][0], parent = first.parentNode;
    var marker = document.createComment("vx-order");
    parent.insertBefore(marker, first);
    var anchor = marker;
    for (var j = 0; j < conf.length; j++) {
      var g = groups[conf[j].id];
      if (!g) continue;
      for (var k = 0; k < g.length; k++) {
        g[k].hidden = conf[j].visible === false;
        if (conf[j].visible === false) continue;
        parent.insertBefore(g[k], anchor.nextSibling);
        anchor = g[k];
      }
    }
  }

  /* ---------- 7. services ---------- */
  function applyServices() {
    var list = (C.services || []).filter(function (s) { return s.visible !== false; });
    var hosts = document.querySelectorAll("[data-vx-services]");
    for (var i = 0; i < hosts.length; i++) {
      var mode = hosts[i].getAttribute("data-vx-services") || "cards";
      var html = "";
      for (var j = 0; j < list.length; j++) {
        var s = list[j], n = (j + 1 < 10 ? "0" : "") + (j + 1);
        if (mode === "cards") {
          html += '<a class="vxcard vxcard--link vx-rise" href="' + esc(s.slug ? "service-" + s.slug + ".html" : "#") + '">' +
            '<span class="vxcard__num">' + n + "</span><h3>" + esc(s.t) + "</h3><p>" + esc(s.sum || "") + "</p>" +
            (s.built && s.built.length ? "<ul>" + s.built.slice(0, 4).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
            "</a>";
        } else if (mode === "rows") {
          html += '<li class="vxstep vx-rise"><span class="vxstep__n">' + n + "</span><div><h3>" + esc(s.t) +
            "</h3><p>" + esc(s.brief || s.sum || "") + "</p></div></li>";
        }
      }
      hosts[i].innerHTML = html;
    }
  }

  /* ---------- 7b. video gallery ---------- */
  function renderVideos() {
    var grid = document.querySelector("[data-vx-videos]");
    if (!grid) return;
    var empty = document.querySelector("[data-vx-videos-empty]");
    var list = (C.videos || []).filter(function (v) { return v && v.src && v.visible !== false; });
    if (!list.length) {
      grid.innerHTML = "";
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      html += '<figure class="vxvid__item vxvid__item--' + (v.orient || "landscape") + ' vx-rise">' +
        '<div class="vxvid__frame"><video controls preload="none" playsinline' +
        (v.poster ? ' poster="' + esc(v.poster) + '"' : "") +
        ' src="' + esc(v.src) + '"></video></div>' +
        '<figcaption class="vxvid__cap"><b>' + esc(v.title || "Video") + "</b>" +
        (v.meta ? "<span>" + esc(v.meta) + "</span>" : "") +
        "</figcaption></figure>";
    }
    grid.innerHTML = html;
  }

  /* ---------- 8. enquiry form ---------- */
  function wireForm(form) {
    if (!form || form.__vxWired) return;
    form.__vxWired = true;
    var note = form.querySelector("[data-vx-form-note]");
    var f = {
      name: form.querySelector('[name="name"]'),
      phone: form.querySelector('[name="phone"]'),
      email: form.querySelector('[name="email"]'),
      message: form.querySelector('[name="message"]')
    };
    var mode = (site.formMode || "whatsapp").toLowerCase();
    var endpoint = (site.formEndpoint || "").trim();
    var toEmail = (site.formEmail || site.email || "").trim();
    var digits = (site.whatsapp || "").replace(/[^\d]/g, "");
    if (mode === "endpoint" && !endpoint) mode = digits ? "whatsapp" : "email";
    if (mode === "email" && !toEmail) mode = digits ? "whatsapp" : "endpoint";
    if (mode === "whatsapp" && !digits) mode = toEmail ? "email" : "endpoint";

    function say(msg, kind) {
      if (!note) return;
      note.textContent = msg;
      note.className = "vxform__note" + (kind === "err" ? " is-err" : kind === "ok" ? " vxform__ok" : "");
      note.hidden = false;
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = {}, order = ["name", "phone", "email", "message"], bad = null;
      for (var i = 0; i < order.length; i++) {
        v[order[i]] = f[order[i]] ? (f[order[i]].value || "").trim() : "";
        if (!v[order[i]] && !bad) bad = order[i];
      }
      if (!bad && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) bad = "email";
      if (bad) {
        if (f[bad]) { f[bad].setAttribute("aria-invalid", "true"); f[bad].focus(); }
        say("Please fill in " + (bad === "message" ? "your message" : bad === "email" ? "a valid email" : "your " + bad) + " to send the request.", "err");
        return;
      }
      for (var k in f) if (f[k]) f[k].removeAttribute("aria-invalid");
      var payload = {
        name: v.name, phone: v.phone, email: v.email, message: v.message,
        page: location.pathname, sentAt: new Date().toISOString(), to: toEmail || undefined
      };
      var text = "Name: " + v.name + "\nPhone: " + v.phone + "\nEmail: " + v.email + "\nMessage: " + v.message;

      function whatsapp(why) {
        if (!digits) { say(why + " Please call or message us instead.", "err"); return; }
        var w = window.open("https://wa.me/" + digits + "?text=" + encodeURIComponent(text), "_blank", "noopener");
        if (!w) { say("Pop-up blocked. Open WhatsApp and send us: " + text, "err"); return; }
        say("Thanks, " + v.name + ". Opening WhatsApp with your details.", "ok");
        form.reset();
      }

      if (mode === "endpoint") {
        var btn = form.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          say("Thanks, " + v.name + ". Your request is in. We reply within one working day.", "ok");
          form.reset();
        }).catch(function (err) {
          whatsapp("The form could not reach our server (" + err.message + ").");
        }).then(function () { if (btn) btn.disabled = false; });
        return;
      }
      if (mode === "email") {
        location.href = "mailto:" + toEmail + "?subject=" + encodeURIComponent("Project enquiry from " + v.name) +
          "&body=" + encodeURIComponent(text);
        say("Opening your email app with the request ready to send.", "ok");
        return;
      }
      whatsapp("");
    });
  }

  /* ---------- 9. chrome ---------- */
  function wireChrome() {
    var root = document.documentElement;
    var btns = document.querySelectorAll(".vx-theme");
    function paint(t) {
      for (var j = 0; j < btns.length; j++) {
        btns[j].setAttribute("aria-pressed", String(t === "dark"));
        btns[j].setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
      }
    }
    paint(root.getAttribute("data-theme"));
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("vx-theme", next); } catch (e) {}
        paint(next);
      });
    }
    var burger = document.querySelector("[data-vx-burger]");
    var drawer = document.querySelector("[data-vx-drawer]");
    if (burger && drawer) {
      burger.addEventListener("click", function () {
        var open = drawer.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", String(open));
        document.body.style.overflow = open ? "hidden" : "";
      });
      drawer.addEventListener("click", function (e) {
        if (e.target.tagName === "A") { drawer.classList.remove("is-open"); document.body.style.overflow = ""; }
      });
    }
  }

  /* ---------- 10. lazy video, reveal ---------- */
  function wireMedia() {
    var vids = document.querySelectorAll("video[data-src]");
    if (!vids.length) return;
    function load(v) {
      if (v.getAttribute("src")) return;
      v.setAttribute("src", v.getAttribute("data-src"));
      v.play().catch(function () {});
    }
    if (!("IntersectionObserver" in window)) {
      for (var i = 0; i < vids.length; i++) load(vids[i]);
      return;
    }
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (es[i].isIntersecting) { load(es[i].target); io.unobserve(es[i].target); }
      }
    }, { rootMargin: "200px" });
    for (var j = 0; j < vids.length; j++) io.observe(vids[j]);
  }
  function wireReveal() {
    var els = document.querySelectorAll(".vx-rise");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      for (var i = 0; i < els.length; i++) els[i].classList.add("is-in");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) { entries[j].target.classList.add("is-in"); io.unobserve(entries[j].target); }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    for (var k = 0; k < els.length; k++) io.observe(els[k]);
  }

  /* ---------- 9b. hero: show the poster if the video cannot play ---------- */
  function wireHero() {
    var hero = document.querySelector(".vxhero");
    if (!hero) return;
    var v = hero.querySelector(".vxhero__v");
    function paint() {
      var p = v && v.getAttribute("poster");
      if (p) hero.style.backgroundImage = 'url("' + p + '")';
    }
    paint();
    if (!v) return;
    v.addEventListener("error", function () { v.style.display = "none"; paint(); });
    v.addEventListener("stalled", paint);
    if (v.readyState === 0) paint();
  }

  function init() {
    applyCopy();
    applyAttrs();
    wireHero();
    applyNav();
    applyFooterLinks();
    applyContact();
    applySections();
    applyServices();
    renderVideos();
    var forms = document.querySelectorAll("form[data-vx-form]");
    for (var i = 0; i < forms.length; i++) wireForm(forms[i]);
    wireChrome();
    wireMedia();
    wireReveal();
    document.documentElement.setAttribute("data-vx-ready", "1");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  VX.reinit = init;
  VX.copy = copy;
})();
