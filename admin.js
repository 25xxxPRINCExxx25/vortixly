/* ============================================================
   Vortixly site admin.
   Edits window.VX_CONTENT (content.js) and saves it either to
   api/save.php on the server, or as a downloaded file when the
   site is opened from disk.
   ============================================================ */
(function () {
  "use strict";
  var ORIGINAL = window.VX_CONTENT || {};
  var MAP = window.VX_MAP || [];
  var HASH = window.VX_ADMIN_HASH || null;
  var state = JSON.parse(JSON.stringify(ORIGINAL));
  var dirty = false;
  var password = "";
  var env = { mode: "unknown", php: "", writable: null };

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  function log(msg, kind) {
    var box = $("admLog");
    var line = el("div", kind || "", "");
    line.textContent = msg;
    box.insertBefore(line, box.firstChild);
  }
  function updateState() {
    var box = $("admState");
    if (!box || !PAGES.length) return;
    var n = MAP.filter(function (m) { return m.kind === "text" || m.kind === "html"; }).length;
    var l = MAP.filter(function (m) { return m.kind === "href" || m.kind === "src"; }).length;
    box.textContent = PAGES.length + " pages · " + n + " texts · " + l + " links and images · " +
      state.services.length + " services · " + (state.videos || []).length +
      ((state.videos || []).length === 1 ? " video" : " videos");
  }
  function setDirty(v) {
    dirty = v;
    var b = $("admSave");
    if (b) b.textContent = v ? "Save changes ●" : "Save changes";
  }

  /* ---------- environment ---------- */
  function detectEnv() {
    return fetch("api/ping.php", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) {
          env.mode = "php";
          env.php = j.php || "";
          env.writable = j.writable;
          return;
        }
        throw new Error("no php");
      })
      .catch(function () {
        env.mode = location.protocol === "file:" ? "disk" : "static";
      });
  }

  function renderEnv() {
    var box = $("admEnv");
    box.className = "adm__env " + (env.mode === "php" ? "adm__env--php" : "adm__env--dl");
    if (env.mode === "php") {
      box.innerHTML = "<b>Saving to the server.</b> This site is running PHP, so “Save changes” writes " +
        "<code>content.js</code> on the server" +
        (env.writable === false ? " — but the file is <b>not writable</b> yet. Set content.js to 644 in hPanel &gt; File Manager, then try again." : ".") +
        " Every page picks the change up on the next load.";
      $("admSaveHint").textContent = "Saving writes content.js on this server. No download, no upload, no token.";
    } else if (env.mode === "disk") {
      box.innerHTML = "<b>Saving to a file.</b> This page is open from a folder on disk, so there is no server to write to. " +
        "“Save changes” downloads a new <code>content.js</code>; upload it into the site folder, replacing the old one. " +
        "On Hostinger (with PHP) it saves by itself.";
      $("admSaveHint").textContent = "Saving downloads content.js. Put it in the site folder, replacing the old file.";
    } else {
      box.innerHTML = "<b>Saving to a file.</b> This server is not running PHP, so the panel cannot write to the site. " +
        "“Save changes” downloads a new <code>content.js</code>; upload it with your host's file manager. " +
        "On Hostinger (which runs PHP) the panel saves directly.";
      $("admSaveHint").textContent = "Saving downloads content.js. Upload it to the site folder, replacing the old file.";
    }
    $("admLimits").textContent =
      "Works here: every text on every page, every link, every image and video path, the order and visibility of the homepage sections, " +
      "the service list that feeds the 3D section and the services page, the contact details, and where enquiries are sent. " +
      "Does not work here: layout, colours, animations and the shape of the 3D books are in the code, not in this panel; a brand new page " +
      "needs a new .html file in the folder before it can be edited; and uploading an image only works when the site runs PHP.";
    var m = $("admFormHint");
    if (m) {
      var mode = state.site.formMode;
      m.textContent = mode === "endpoint"
        ? "The form POSTs JSON to that URL. The service must allow browser requests from this domain."
        : mode === "email"
          ? "The form opens the visitor's email app, addressed to the destination email above."
          : "The form opens WhatsApp to the number above, with the message filled in.";
    }
  }

  /* ---------- login ---------- */
  function hexToBuf(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }
  function bufToHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function verifyLocal(pass) {
    if (!HASH || !window.crypto || !crypto.subtle) return Promise.resolve(false);
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(pass), { name: "PBKDF2" }, false, ["deriveBits"])
      .then(function (key) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", salt: hexToBuf(HASH.salt), iterations: HASH.iter, hash: "SHA-256" },
          key, 256);
      })
      .then(function (bits) { return bufToHex(bits) === HASH.hash; });
  }
  function unlock(pass) {
    var done = function (ok, note) {
      if (!ok) {
        $("admLoginLog").textContent = note || "That password did not match.";
        return;
      }
      password = pass;
      $("admGate").hidden = true;
      $("admApp").hidden = false;
      renderEnv();
      boot();
    };
    if (env.mode === "php") {
      fetch("api/login.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pass })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) {
          if (j.default_password) {
            setTimeout(function () {
              log("You are still using the default password. Change it at admin/set-password.php before the site goes public.", "err");
            }, 300);
          }
          done(true);
        } else done(false, (j && j.error) || "That password did not match.");
      }).catch(function () { done(false, "Could not reach the server. Try again."); });
      return;
    }
    verifyLocal(pass).then(function (ok) {
      if (!ok) { done(false, "That password did not match the hash in admin/auth.js."); return; }
      done(true);
      log("Opened offline: the password was checked against admin/auth.js.", "ok");
    });
  }

  /* ---------- site ---------- */
  function renderSite() {
    var fields = document.querySelectorAll("[data-site]");
    for (var i = 0; i < fields.length; i++) {
      var k = fields[i].getAttribute("data-site");
      fields[i].value = state.site[k] == null ? "" : state.site[k];
      fields[i].addEventListener("input", function () {
        var key = this.getAttribute("data-site");
        state.site[key] = this.value;
        setDirty(true);
        if (key === "formMode") renderEnv();
      });
    }
  }

  /* ---------- homepage order ---------- */
  function renderHome() {
    var box = $("admSections");
    box.innerHTML = "";
    var list = state.home.sections;
    list.forEach(function (s, i) {
      var row = el("div", "adm__row");
      row.appendChild(el("strong", null, s.label || s.id));
      row.appendChild(el("span", "sp"));
      var up = el("button", "adm__btn adm__btn--icon", "↑");
      up.type = "button"; up.title = "Move up";
      up.onclick = function () { if (i > 0) { list.splice(i - 1, 0, list.splice(i, 1)[0]); setDirty(true); renderHome(); } };
      var down = el("button", "adm__btn adm__btn--icon", "↓");
      down.type = "button"; down.title = "Move down";
      down.onclick = function () { if (i < list.length - 1) { list.splice(i + 1, 0, list.splice(i, 1)[0]); setDirty(true); renderHome(); } };
      var sw = el("label", "adm__sw");
      var cb = el("input"); cb.type = "checkbox"; cb.checked = s.visible !== false;
      cb.onchange = function () { s.visible = cb.checked; setDirty(true); };
      sw.appendChild(cb);
      sw.appendChild(document.createTextNode(" show"));
      row.appendChild(up); row.appendChild(down); row.appendChild(sw);
      box.appendChild(row);
    });
  }

  /* ---------- services ---------- */
  function serviceForm(s, i) {
    var d = el("details", "adm__svc");
    var sum = el("summary", null, "");
    sum.textContent = (i + 1) + ". " + (s.t || "Untitled service");
    d.appendChild(sum);
    var body = el("div", "adm__svc__body");

    function field(label, key, value, tag, placeholder) {
      var f = el("div", "adm__field");
      var l = el("label", null, ""); l.textContent = label;
      var input = el(tag || "input");
      if (tag === "textarea") input.rows = 3;
      input.value = value == null ? "" : value;
      if (placeholder) input.placeholder = placeholder;
      input.oninput = function () { s[key] = input.value; setDirty(true); if (key === "t") sum.textContent = (i + 1) + ". " + input.value; };
      f.appendChild(l); f.appendChild(input);
      body.appendChild(f);
      return input;
    }
    function listField(label, key, joiner, placeholder) {
      var f = el("div", "adm__field");
      var l = el("label", null, ""); l.textContent = label;
      var ta = el("textarea"); ta.rows = 4;
      var val = s[key];
      ta.value = Array.isArray(val)
        ? val.map(function (x) { return Array.isArray(x) ? x.join(" | ") : x; }).join("\n")
        : "";
      if (placeholder) ta.placeholder = placeholder;
      ta.oninput = function () {
        var lines = ta.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
        s[key] = lines.map(function (x) {
          if (joiner === "|") {
            var p = x.split("|");
            return [p[0].trim(), (p[1] || "").trim()];
          }
          return x;
        });
        setDirty(true);
      };
      f.appendChild(l); f.appendChild(ta);
      body.appendChild(f);
      return ta;
    }

    field("Title (shown on the book and the card)", "t", s.t);
    field("Page slug (service-<slug>.html)", "slug", s.slug, "input", "crm");
    field("Category label", "l", s.l);
    field("Short tag", "tag", s.tag);
    field("Key result (book front)", "kr", s.kr);
    field("Platform line (book front)", "plat", s.plat);
    var two = el("div", "adm__two");
    body.appendChild(two);
    var save = body;
    var clientField = field("Client description", "client", s.client);
    field("Timeline", "time", s.time);
    field("Summary (card text)", "sum", s.sum, "textarea");
    field("Brief (longer intro)", "brief", s.brief, "textarea");
    listField("What it includes (one per line)", "built");
    listField("Numbers (value | label, one per line)", "res", "|");
    listField("Stack (one per line)", "stack");
    field("Closing line", "close", s.close, "textarea");

    var actions = el("div", "adm__actions");
    var up = el("button", "adm__btn adm__btn--icon", "↑"); up.type = "button";
    up.onclick = function () { if (i > 0) { state.services.splice(i - 1, 0, state.services.splice(i, 1)[0]); setDirty(true); renderServices(); } };
    var down = el("button", "adm__btn adm__btn--icon", "↓"); down.type = "button";
    down.onclick = function () { if (i < state.services.length - 1) { state.services.splice(i + 1, 0, state.services.splice(i, 1)[0]); setDirty(true); renderServices(); } };
    var del = el("button", "adm__btn", "Remove"); del.type = "button";
    del.onclick = function () {
      if (!confirm("Remove “" + (s.t || "this service") + "” from the list? Its page file stays on the server.")) return;
      state.services.splice(i, 1); setDirty(true); renderServices();
    };
    var vis = el("label", "adm__sw");
    var cb = el("input"); cb.type = "checkbox"; cb.checked = s.visible !== false;
    cb.onchange = function () { s.visible = cb.checked; setDirty(true); };
    vis.appendChild(cb); vis.appendChild(document.createTextNode(" show on site"));
    actions.appendChild(up); actions.appendChild(down); actions.appendChild(del); actions.appendChild(vis);
    body.appendChild(actions);
    d.appendChild(body);
    return d;
  }
  function renderServices() {
    var box = $("admServices");
    box.innerHTML = "";
    state.services.forEach(function (s, i) { box.appendChild(serviceForm(s, i)); });
    updateState();
  }

  /* ---------- video gallery ---------- */
  function pickFile(accept, onPick) {
    var picker = document.createElement("input");
    picker.type = "file";
    picker.accept = accept;
    picker.style.display = "none";
    picker.onchange = function () {
      var f = picker.files[0];
      if (f) onPick(f);
    };
    document.body.appendChild(picker);
    picker.click();
    setTimeout(function () { picker.remove(); }, 60000);
  }
  function upload(file, done) {
    if (env.mode !== "php") {
      log("Uploading needs the site to run PHP (Hostinger). Opened from disk, put the file in assets/uploads yourself and type its path.", "err");
      return;
    }
    var limit = 64 * 1024 * 1024;
    if (file.size > limit) { log("That file is over 64 MB. Compress it first.", "err"); return; }
    log("Uploading " + file.name + "…");
    var reader = new FileReader();
    reader.onload = function () {
      fetch("api/upload.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password, name: file.name, data: reader.result })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) { log("Uploaded " + j.path + ". Save changes to publish it.", "ok"); done(j.path); }
        else log((j && j.error) || "Upload failed.", "err");
      }).catch(function () { log("Upload failed: no answer from api/upload.php.", "err"); });
    };
    reader.readAsDataURL(file);
  }
  function videoForm(v, i) {
    var d = el("details", "adm__svc");
    var sum = el("summary");
    sum.textContent = (i + 1) + ". " + (v.title || "Untitled video") + (v.visible === false ? "  (hidden)" : "");
    d.appendChild(sum);
    var body = el("div", "adm__svc__body");

    function field(label, key, placeholder) {
      var f = el("div", "adm__field");
      var l = el("label"); l.textContent = label;
      var input = el("input");
      input.value = v[key] == null ? "" : v[key];
      input.placeholder = placeholder || "";
      input.oninput = function () {
        v[key] = input.value;
        setDirty(true);
        if (key === "title") sum.textContent = (i + 1) + ". " + input.value + (v.visible === false ? "  (hidden)" : "");
      };
      f.appendChild(l); f.appendChild(input);
      body.appendChild(f);
      return input;
    }

    field("Title", "title", "Product explainer");
    field("Short label under the title", "meta", "2026 · 60s · explainer");
    var src = field("Video file path or URL", "src", "assets/uploads/my-video.mp4 or https://…");
    var poster = field("Poster image path or URL", "poster", "assets/uploads/poster.jpg");

    var row = el("div", "adm__actions");
    if (env.mode === "php") {
      var upVid = el("button", "adm__btn", "Upload the video"); upVid.type = "button";
      upVid.onclick = function () {
        pickFile("video/*", function (f) {
          upload(f, function (path) { src.value = path; v.src = path; setDirty(true); });
        });
      };
      var upPoster = el("button", "adm__btn", "Upload the poster"); upPoster.type = "button";
      upPoster.onclick = function () {
        pickFile("image/*", function (f) {
          upload(f, function (path) { poster.value = path; v.poster = path; setDirty(true); });
        });
      };
      row.appendChild(upVid); row.appendChild(upPoster);
    } else {
      var note = el("span", "adm__state", "");
      note.textContent = "Upload needs PHP; type the path instead.";
      row.appendChild(note);
    }
    body.appendChild(row);

    var actions = el("div", "adm__actions");
    var up = el("button", "adm__btn adm__btn--icon", "↑"); up.type = "button";
    up.onclick = function () { if (i > 0) { state.videos.splice(i - 1, 0, state.videos.splice(i, 1)[0]); setDirty(true); renderVideos(); } };
    var down = el("button", "adm__btn adm__btn--icon", "↓"); down.type = "button";
    down.onclick = function () { if (i < state.videos.length - 1) { state.videos.splice(i + 1, 0, state.videos.splice(i, 1)[0]); setDirty(true); renderVideos(); } };
    var del = el("button", "adm__btn", "Remove"); del.type = "button";
    del.onclick = function () {
      if (!confirm("Remove “" + (v.title || "this video") + "” from the gallery? The file itself stays on the server.")) return;
      state.videos.splice(i, 1); setDirty(true); renderVideos();
    };
    var vis = el("label", "adm__sw");
    var cb = el("input"); cb.type = "checkbox"; cb.checked = v.visible !== false;
    cb.onchange = function () {
      v.visible = cb.checked;
      sum.textContent = (i + 1) + ". " + (v.title || "Untitled video") + (cb.checked ? "" : "  (hidden)");
      setDirty(true);
    };
    vis.appendChild(cb); vis.appendChild(document.createTextNode(" show on site"));
    actions.appendChild(up); actions.appendChild(down); actions.appendChild(del); actions.appendChild(vis);
    body.appendChild(actions);
    d.appendChild(body);
    return d;
  }
  function renderVideos() {
    var box = $("admVideos");
    box.innerHTML = "";
    if (!state.videos.length) {
      var p = el("p", "hint", "");
      p.textContent = "No videos yet. The 2D Videos & Animation page shows a short note saying the gallery is filled from here, so nothing looks broken on the site.";
      box.appendChild(p);
      return;
    }
    state.videos.forEach(function (v, i) { box.appendChild(videoForm(v, i)); });
    updateState();
  }

  /* ---------- page text ---------- */
  var PAGES = [];
  function collectPages() {
    var seen = {};
    MAP.forEach(function (m) { if (!seen[m.page]) { seen[m.page] = true; PAGES.push(m.page); } });
    var order = ["index.html","about.html","services.html","work.html","contact.html",
                 "privacy.html","terms.html","404.html"];
    PAGES.sort(function (a, b) {
      var ia = order.indexOf(a), ib = order.indexOf(b);
      if (ia < 0) ia = 99; if (ib < 0) ib = 99;
      return ia - ib || a.localeCompare(b);
    });
  }
  function pageLabel(p) {
    if (p === "index.html") return "Home";
    if (p === "404.html") return "404 page";
    return p.replace(".html", "").replace("service-", "Service: ").replace(/-/g, " ");
  }
  function renderContent() {
    var page = $("admPage").value;
    var q = ($("admSearch").value || "").toLowerCase();
    var box = $("admItems");
    box.innerHTML = "";
    var items = MAP.filter(function (m) {
      return m.page === page && (m.kind === "text" || m.kind === "html") &&
        (!q || (m.label || "").toLowerCase().indexOf(q) >= 0 ||
         String(state.copy[m.key] || "").toLowerCase().indexOf(q) >= 0);
    });
    $("admCount").textContent = items.length + " items on this page" + (q ? " matching “" + q + "”" : "");
    var group = null, frag = document.createDocumentFragment();
    items.forEach(function (m) {
      if (m.group !== group) {
        group = m.group;
        if (group) frag.appendChild(el("p", "adm__sub", "")).textContent = group;
        if (group) { var s = frag.lastChild; s.textContent = group; }
      }
      var wrap = el("div", "adm__item");
      var lab = el("label", null, "");
      lab.textContent = (m.kind === "html" ? "HTML · " : "") + (m.label || m.key);
      var input = m.kind === "html" ? el("textarea") : el("input");
      if (m.kind === "html") input.rows = 2;
      input.value = state.copy[m.key] == null ? "" : state.copy[m.key];
      input.oninput = function () { state.copy[m.key] = input.value; setDirty(true); };
      var k = el("span", "k", ""); k.textContent = m.key;
      wrap.appendChild(lab); wrap.appendChild(input); wrap.appendChild(k);
      frag.appendChild(wrap);
    });
    box.appendChild(frag);
  }

  /* ---------- links & images ---------- */
  function renderLinks() {
    var page = $("admLinkPage").value;
    var q = ($("admLinkSearch").value || "").toLowerCase();
    var box = $("admLinkItems");
    box.innerHTML = "";
    var items = MAP.filter(function (m) {
      return m.page === page && (m.kind === "href" || m.kind === "src") &&
        (!q || (m.label || "").toLowerCase().indexOf(q) >= 0 ||
         String(state.attr[m.key] || "").toLowerCase().indexOf(q) >= 0);
    });
    $("admLinkCount").textContent = items.length + " links and images on this page";
    var frag = document.createDocumentFragment();
    items.forEach(function (m) {
      var wrap = el("div", "adm__item");
      var lab = el("label", null, "");
      lab.textContent = (m.kind === "href" ? "Link · " : "Image · ") + (m.label || m.key);
      var input = el("input");
      input.value = state.attr[m.key] == null ? "" : state.attr[m.key];
      input.oninput = function () { state.attr[m.key] = input.value; setDirty(true); };
      var k = el("span", "k", ""); k.textContent = m.key;
      wrap.appendChild(lab); wrap.appendChild(input); wrap.appendChild(k);
      if (m.kind === "src" && env.mode === "php") {
        var up = el("button", "adm__btn", "Upload a new file");
        up.type = "button";
        var picker = el("input"); picker.type = "file"; picker.accept = "image/*"; picker.style.display = "none";
        up.onclick = function () { picker.click(); };
        picker.onchange = function () {
          var f = picker.files[0];
          if (!f) return;
          if (f.size > 4 * 1024 * 1024) { log("That file is over 4 MB. Resize it first.", "err"); return; }
          var reader = new FileReader();
          reader.onload = function () {
            fetch("api/upload.php", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ password: password, name: f.name, data: reader.result })
            }).then(function (r) { return r.json(); }).then(function (j) {
              if (j && j.ok) {
                input.value = j.path; state.attr[m.key] = j.path; setDirty(true);
                log("Uploaded " + j.path + ". Save changes to publish it.", "ok");
              } else log((j && j.error) || "Upload failed.", "err");
            }).catch(function () { log("Upload failed: no answer from api/upload.php.", "err"); });
          };
          reader.readAsDataURL(f);
        };
        wrap.appendChild(up); wrap.appendChild(picker);
      }
      frag.appendChild(wrap);
    });
    box.appendChild(frag);
  }

  /* ---------- save ---------- */
  function jsText() {
    return "/* Vortixly content. Edited by admin.html. Every page reads this file. */\nwindow.VX_CONTENT = " +
      JSON.stringify(state, null, 1) + ";\n";
  }
  function save() {
    var text = jsText();
    if (env.mode === "php") {
      log("Saving to the server…");
      fetch("api/save.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password, content: text })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) {
          setDirty(false);
          log("Saved on the server at " + (j.time || new Date().toLocaleTimeString()) + " (" + Math.round(j.bytes / 1024) + " KB). Reload any page to see it; if your browser cached the old file, hard-refresh once.", "ok");
        } else {
          log((j && j.error) || "The server refused the save.", "err");
        }
      }).catch(function () { log("No answer from api/save.php. Check that the api folder uploaded and PHP is on.", "err"); });
      return;
    }
    var blob = new Blob([text], { type: "application/javascript" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "content.js";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    setDirty(false);
    log("Downloaded content.js. Upload it into the site folder, replacing the old one. Nothing has changed on the site until you do.", "ok");
  }

  /* ---------- boot ---------- */
  function boot() {
    collectPages();
    var pageSel = $("admPage"), linkSel = $("admLinkPage");
    PAGES.forEach(function (p) {
      var o1 = el("option"); o1.value = p; o1.textContent = pageLabel(p); pageSel.appendChild(o1);
      var o2 = el("option"); o2.value = p; o2.textContent = pageLabel(p); linkSel.appendChild(o2);
    });
    renderSite();
    renderHome();
    renderServices();
    state.videos = state.videos || [];
    renderVideos();
    renderContent();
    renderLinks();

    pageSel.onchange = renderContent;
    $("admSearch").oninput = renderContent;
    linkSel.onchange = renderLinks;
    $("admLinkSearch").oninput = renderLinks;
    $("admSave").onclick = save;
    $("admDownload").onclick = function () {
      var blob = new Blob([jsText()], { type: "application/javascript" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "content.js";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      log("Downloaded content.js.", "ok");
    };
    $("admRevert").onclick = function () {
      if (!confirm("Throw away the changes in this tab and reload the saved content?")) return;
      state = JSON.parse(JSON.stringify(ORIGINAL));
      setDirty(false);
      renderSite(); renderHome(); renderServices(); renderVideos(); renderContent(); renderLinks();
      log("Back to the saved content.", "ok");
    };
    $("admAddVideo").onclick = function () {
      state.videos.push({ title: "New video", src: "", poster: "", meta: "", visible: true });
      setDirty(true);
      renderVideos();
    };
    $("admAddService").onclick = function () {
      state.services.push({
        t: "New service", slug: "new-service", l: "Service", tag: "", kr: "", plat: "",
        client: "", time: "", sum: "", brief: "", built: [], res: [], stack: [], close: "", visible: true
      });
      setDirty(true);
      renderServices();
    };

    var n = (MAP.filter(function (m) { return m.kind === "text" || m.kind === "html"; })).length;
    var l = (MAP.filter(function (m) { return m.kind === "href" || m.kind === "src"; })).length;
    updateState();
  }

  function start() {
    detectEnv().then(function () {
      $("admGate").hidden = false;
      $("admLogin").onclick = function () { unlock($("admPass").value); };
      $("admPass").addEventListener("keydown", function (e) {
        if (e.key === "Enter") unlock($("admPass").value);
      });
      var tabs = document.querySelectorAll(".adm__tab");
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].onclick = function () {
          var name = this.getAttribute("data-tab");
          for (var j = 0; j < tabs.length; j++) tabs[j].setAttribute("aria-selected", String(tabs[j] === this));
          var panels = document.querySelectorAll(".adm__panel");
          for (var k = 0; k < panels.length; k++) panels[k].classList.toggle("is-on", panels[k].id === "panel-" + name);
        };
      }
      var theme = document.querySelector(".vx-theme");
      if (theme) theme.onclick = function () {
        var root = document.documentElement;
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("vx-theme", next); } catch (e) {}
      };
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
