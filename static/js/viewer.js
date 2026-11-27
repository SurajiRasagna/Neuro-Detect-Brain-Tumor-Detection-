// Result page: original/annotated compare slider, view modes, magnifier lens, confidence gauge.
(function () {
  var viewer = document.querySelector("[data-viewer]");
  if (viewer) {
    var base = viewer.querySelector(".viewer-img");
    var top = viewer.querySelector(".viewer-top");
    var range = viewer.querySelector(".viewer-range");
    var lens = viewer.querySelector(".lens");
    var lensToggle = document.querySelector("[data-lens-toggle]");
    var ZOOM = 2.5;
    var lensOn = false;

    range.addEventListener("input", function () {
      viewer.style.setProperty("--pos", range.value + "%");
    });

    document.querySelectorAll("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        viewer.dataset.mode = btn.dataset.view;
        document.querySelectorAll("[data-view]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
      });
    });

    lensToggle.addEventListener("click", function () {
      lensOn = !lensOn;
      lensToggle.setAttribute("aria-pressed", String(lensOn));
      viewer.classList.toggle("lens-on", lensOn);
      if (!lensOn) lens.style.display = "none";
    });

    // The images use object-fit: contain, so find where the picture actually sits in the box.
    function contentRect() {
      var box = base.getBoundingClientRect();
      var nw = base.naturalWidth || box.width;
      var nh = base.naturalHeight || box.height;
      var scale = Math.min(box.width / nw, box.height / nh);
      var w = nw * scale;
      var h = nh * scale;
      return { left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2, width: w, height: h };
    }

    viewer.addEventListener("pointermove", function (e) {
      if (!lensOn) return;
      var r = contentRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) {
        lens.style.display = "none";
        return;
      }
      var size = lens.offsetWidth || 170;
      var v = viewer.getBoundingClientRect();
      var src = viewer.dataset.mode === "original" ? top.currentSrc || top.src : base.currentSrc || base.src;
      lens.style.display = "block";
      lens.style.left = e.clientX - v.left - size / 2 + "px";
      lens.style.top = e.clientY - v.top - size / 2 + "px";
      lens.style.backgroundImage = 'url("' + src + '")';
      lens.style.backgroundSize = r.width * ZOOM + "px " + r.height * ZOOM + "px";
      lens.style.backgroundPosition = -(x * ZOOM - size / 2) + "px " + -(y * ZOOM - size / 2) + "px";
    });
    viewer.addEventListener("pointerleave", function () {
      lens.style.display = "none";
    });

    // Keyboard: 1/2/3 switch view mode, L toggles the lens (ignored while typing).
    document.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target !== range) return;
      var views = { 1: "compare", 2: "annotated", 3: "original" };
      if (views[e.key]) {
        var btn = document.querySelector('[data-view="' + views[e.key] + '"]');
        if (btn && !btn.disabled) btn.click();
      } else if (e.key === "l" || e.key === "L") {
        lensToggle.click();
      }
    });

    // If the original upload is missing (older records), fall back to annotated-only view.
    top.addEventListener("error", function () {
      viewer.dataset.mode = "annotated";
      document.querySelectorAll("[data-view]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.view === "annotated"));
        if (b.dataset.view !== "annotated") b.disabled = true;
      });
    });
  }

  // Confidence gauge: the server renders the final state; animate into it from empty.
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-gauge] .gauge-fill").forEach(function (fill) {
    if (reduced) return;
    var target = fill.style.strokeDashoffset;
    fill.style.transition = "none";
    fill.style.strokeDashoffset = "263.9";
    fill.getBoundingClientRect();
    fill.style.transition = "";
    requestAnimationFrame(function () {
      fill.style.strokeDashoffset = target;
    });
  });
})();
