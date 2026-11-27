// Neo9 theme interactions: starfield sky, aurora parallax, cursor glow, scroll progress,
// card spotlights, magnetic buttons, split-word headings and a Ctrl/⌘+K command palette.
(function () {
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var root = document.documentElement;

  // ---------- Starfield ----------
  var sky = document.querySelector(".sky");
  var canvas = sky && sky.querySelector(".stars");
  var aurora = sky && sky.querySelector(".aurora");
  var glow = sky && sky.querySelector(".cursor-glow");
  var pointer = { x: innerWidth / 2, y: innerHeight / 2, tx: 0, ty: 0 };

  if (canvas) {
    var ctx = canvas.getContext("2d");
    var stars = [];
    var shooting = null;
    var dpr = Math.min(devicePixelRatio || 1, 2);
    var W = 0;
    var H = 0;

    function build() {
      W = innerWidth;
      H = innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(320, (W * H) / 5200));
      stars = [];
      for (var i = 0; i < n; i++) {
        var depth = Math.random();
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.92,
          r: 0.3 + depth * 1.3,
          d: depth,
          tw: Math.random() * Math.PI * 2,
          sp: 0.6 + Math.random() * 1.8,
          hue: Math.random() < 0.2 ? "225,190,255" : Math.random() < 0.3 ? "180,200,255" : "255,255,255",
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      var ox = (pointer.tx - 0.5) * -22;
      var oy = (pointer.ty - 0.5) * -14;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = reduced ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(s.tw + t * 0.001 * s.sp));
        var x = s.x + ox * s.d;
        var y = s.y + oy * s.d;
        ctx.globalAlpha = a * (0.4 + s.d * 0.6);
        ctx.fillStyle = "rgb(" + s.hue + ")";
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, 6.283);
        ctx.fill();
        if (s.r > 1.35 && a > 0.85) {
          // Neo9-style sparkle cross on the brightest stars.
          ctx.globalAlpha = (a - 0.85) * 3;
          ctx.fillRect(x - s.r * 4, y - 0.4, s.r * 8, 0.8);
          ctx.fillRect(x - 0.4, y - s.r * 4, 0.8, s.r * 8);
        }
      }
      if (!reduced) {
        if (!shooting && Math.random() < 0.004) {
          shooting = { x: Math.random() * W * 0.7 + W * 0.2, y: Math.random() * H * 0.35, life: 0 };
        }
        if (shooting) {
          shooting.life += 1;
          var p = shooting.life / 55;
          var sx = shooting.x - p * 360;
          var sy = shooting.y + p * 150;
          var g = ctx.createLinearGradient(sx, sy, sx + 120, sy - 50);
          g.addColorStop(0, "rgba(255,255,255," + (1 - p) + ")");
          g.addColorStop(1, "rgba(225,76,240,0)");
          ctx.globalAlpha = 1;
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 120, sy - 50);
          ctx.stroke();
          if (p >= 1) shooting = null;
        }
      }
      ctx.globalAlpha = 1;
    }

    var running = false;
    function loop(t) {
      if (!running) return;
      pointer.tx += (pointer.x / W - pointer.tx) * 0.05;
      pointer.ty += (pointer.y / H - pointer.ty) * 0.05;
      draw(t);
      requestAnimationFrame(loop);
    }
    function start() {
      if (running || reduced) return;
      running = true;
      requestAnimationFrame(loop);
    }
    build();
    pointer.tx = 0.5;
    pointer.ty = 0.5;
    draw(0);
    start();
    addEventListener("resize", function () {
      build();
      draw(performance.now());
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) running = false;
      else start();
    });
  }

  // ---------- Pointer: aurora parallax + cursor glow ----------
  if (finePointer && !reduced && sky) {
    var gx = pointer.x;
    var gy = pointer.y;
    addEventListener("pointermove", function (e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      sky.classList.add("sky-live");
      if (aurora) {
        aurora.style.setProperty("--px", ((e.clientX / innerWidth - 0.5) * 40).toFixed(1) + "px");
        aurora.style.setProperty("--py", ((e.clientY / innerHeight - 0.5) * 20).toFixed(1) + "px");
      }
    }, { passive: true });
    (function follow() {
      gx += (pointer.x - gx) * 0.12;
      gy += (pointer.y - gy) * 0.12;
      if (glow) glow.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
      requestAnimationFrame(follow);
    })();
  }

  // ---------- Scroll progress + header state ----------
  var bar = document.querySelector(".scroll-progress");
  var topbar = document.querySelector(".topbar");
  function onScroll() {
    var max = root.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (topbar) topbar.classList.toggle("scrolled", scrollY > 30);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Card spotlight + magnetic buttons ----------
  if (finePointer) {
    document.querySelectorAll(".card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - r.left + "px");
        card.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
    if (!reduced) {
      document.querySelectorAll(".btn").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var r = btn.getBoundingClientRect();
          btn.style.setProperty("--bx", ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px");
          btn.style.setProperty("--by", ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px");
        });
        btn.addEventListener("pointerleave", function () {
          btn.style.setProperty("--bx", "0px");
          btn.style.setProperty("--by", "0px");
        });
      });
    }
  }

  // ---------- Split-word headings ([data-split]) ----------
  if (!reduced) {
    document.querySelectorAll("[data-split]").forEach(function (el) {
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      var i = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType === 1) return walk(child);
          if (child.nodeType !== 3 || !child.textContent.trim()) return;
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
            var outer = document.createElement("span");
            outer.className = "split-w";
            outer.setAttribute("aria-hidden", "true");
            var inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        });
      })(el);
    });
  }

  // ---------- Command palette ----------
  var items = [];
  var seen = {};
  document.querySelectorAll("[data-cmd], .topbar a[href]").forEach(function (a) {
    var href = a.getAttribute("href");
    var label = (a.dataset.cmd || a.textContent).replace(/\s+/g, " ").trim();
    if (!href || !label || seen[href] || a.hasAttribute("data-cmd-skip")) return;
    seen[href] = true;
    items.push({ label: label, href: href, group: a.dataset.cmdGroup || (href.charAt(0) === "#" ? "Section" : "Go to") });
  });
  if (!items.length) return;

  var box = document.createElement("div");
  box.className = "cmdk";
  box.innerHTML =
    '<div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Command palette">' +
    '<input class="cmdk-input" type="text" placeholder="Where to? Type a page or action…" aria-label="Search commands" role="combobox" aria-expanded="true" aria-controls="cmdkList" autocomplete="off">' +
    '<div class="cmdk-list" id="cmdkList" role="listbox"></div></div>';
  document.body.appendChild(box);
  var input = box.querySelector(".cmdk-input");
  var list = box.querySelector(".cmdk-list");
  var shown = [];
  var sel = 0;
  var lastFocus = null;

  function render() {
    var q = input.value.toLowerCase().trim();
    shown = items.filter(function (it) {
      return !q || it.label.toLowerCase().indexOf(q) > -1;
    });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length
      ? shown
          .map(function (it, i) {
            return '<button type="button" class="cmdk-item" role="option" id="cmdk-' + i + '" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span></span><small></small></button>';
          })
          .join("")
      : '<div class="cmdk-empty">No matches</div>';
    list.querySelectorAll(".cmdk-item").forEach(function (b, i) {
      b.querySelector("span").textContent = shown[i].label;
      b.querySelector("small").textContent = shown[i].group;
    });
    input.setAttribute("aria-activedescendant", shown.length ? "cmdk-" + sel : "");
  }
  function open() {
    lastFocus = document.activeElement;
    box.classList.add("open");
    input.value = "";
    sel = 0;
    render();
    input.focus();
  }
  function close() {
    box.classList.remove("open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function go(i) {
    var it = shown[i];
    if (!it) return;
    close();
    location.href = it.href;
  }
  input.addEventListener("input", function () {
    sel = 0;
    render();
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!shown.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length;
      render();
      var cur = list.querySelector('[aria-selected="true"]');
      if (cur) cur.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(sel);
    }
  });
  list.addEventListener("click", function (e) {
    var b = e.target.closest(".cmdk-item");
    if (b) go(+b.dataset.i);
  });
  box.addEventListener("mousedown", function (e) {
    if (e.target === box) close();
  });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      box.classList.contains("open") ? close() : open();
    } else if (e.key === "Escape" && box.classList.contains("open")) {
      close();
    }
  });
  document.querySelectorAll("[data-cmdk-open]").forEach(function (b) {
    b.addEventListener("click", open);
  });
})();
