// UI depth effects: 3D tilt cards ([data-tilt]) and scroll reveal ([data-reveal]).
// Independent of Three.js so these keep working if the CDN is unreachable.
(function () {
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!reduced && finePointer) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var max = parseFloat(el.dataset.tilt) || 8;
      el.classList.add("tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--rx", ((0.5 - y) * max).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((x - 0.5) * max).toFixed(2) + "deg");
        el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        el.classList.add("tilt-active");
      });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
        el.classList.remove("tilt-active");
      });
    });
  }

  var reveal = document.querySelectorAll("[data-reveal]");
  if (!reduced && reveal.length && "IntersectionObserver" in window) {
    document.documentElement.classList.add("fx-reveal");
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveal.forEach(function (el, i) {
      el.style.transitionDelay = (el.dataset.reveal || (i % 4) * 80) + "ms";
      io.observe(el);
    });
  }

  // Count-up numbers ([data-count]); the server-rendered value stays if JS or motion is off.
  var counters = document.querySelectorAll("[data-count]");
  if (!reduced && counters.length && "IntersectionObserver" in window) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        var el = entry.target;
        var end = parseInt(el.textContent, 10);
        if (!(end > 0)) return;
        var start = performance.now();
        (function tick(now) {
          var p = Math.min(1, (now - start) / 900);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        })(start);
      });
    });
    counters.forEach(function (el) {
      countIO.observe(el);
    });
  }

  // Toasts: dismiss on click, auto-hide after a few seconds (errors stay longer).
  document.querySelectorAll(".toast").forEach(function (toast, i) {
    function close() {
      toast.classList.add("toast-out");
      setTimeout(function () {
        toast.remove();
      }, 300);
    }
    toast.querySelector(".toast-x").addEventListener("click", close);
    setTimeout(close, (toast.classList.contains("toast-error") ? 9000 : 5000) + i * 400);
  });
})();
