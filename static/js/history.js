// History page: live search, Flagged/Clear filter and sortable columns (all client-side).
(function () {
  var wrap = document.querySelector("[data-history]");
  if (!wrap) return;
  var body = wrap.querySelector("[data-rows]");
  var rows = Array.prototype.slice.call(wrap.querySelectorAll("[data-row]"));
  var search = wrap.querySelector("[data-search]");
  var shown = wrap.querySelector("[data-shown]");
  var none = wrap.querySelector("[data-none]");
  var filter = "all";

  function apply() {
    var q = search ? search.value.toLowerCase().trim() : "";
    var n = 0;
    rows.forEach(function (r) {
      var ok = (!q || r.dataset.name.indexOf(q) > -1) && (filter === "all" || r.dataset.state === filter);
      r.style.display = ok ? "" : "none";
      if (ok) n++;
    });
    if (shown) shown.textContent = n + " of " + rows.length;
    if (none) none.classList.toggle("hidden", n > 0 || !rows.length);
  }

  if (search) search.addEventListener("input", apply);
  wrap.querySelectorAll("[data-filter]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      filter = chip.dataset.filter;
      wrap.querySelectorAll("[data-filter]").forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      apply();
    });
  });

  wrap.querySelectorAll("[data-sort]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var dir = btn.dataset.dir === "desc" ? "asc" : "desc";
      wrap.querySelectorAll("[data-sort]").forEach(function (b) {
        delete b.dataset.dir;
      });
      btn.dataset.dir = dir;
      var key = btn.dataset.sort;
      rows.sort(function (a, b) {
        var x, y;
        if (key === "conf") {
          x = parseFloat(a.dataset.conf);
          y = parseFloat(b.dataset.conf);
        } else {
          x = key === "name" ? a.dataset.name : a.dataset.date;
          y = key === "name" ? b.dataset.name : b.dataset.date;
        }
        return (x < y ? -1 : x > y ? 1 : 0) * (dir === "asc" ? 1 : -1);
      });
      rows.forEach(function (r) {
        body.appendChild(r);
      });
    });
  });

  apply();
})();
