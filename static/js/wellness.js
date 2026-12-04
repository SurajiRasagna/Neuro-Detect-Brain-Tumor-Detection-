/* Interactive Brain Health & Wellness dashboard controller */
(function () {
  var bootEl = document.getElementById("wellnessBootstrap");
  if (!bootEl) return;

  var boot = JSON.parse(bootEl.textContent || "{}");
  var state = boot.state || {};
  var tips = boot.tips || [];
  var featuredTip = boot.daily_tip || tips[0];

  var weeklyChart = null;
  var balanceChart = null;
  var habitsOnlyChart = null;

  function refreshIcons() {
    if (window.lucide) window.lucide.createIcons();
  }

  // ---------- Tab / Section navigation ----------
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll("[data-tab]"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));
  var subnavLinks = Array.prototype.slice.call(document.querySelectorAll("[data-wellness-jump]"));

  function activateTab(tabName, updateHash) {
    var exists = panels.some(function (p) { return p.dataset.panel === tabName; });
    if (!exists) tabName = "overview";

    tabButtons.forEach(function (btn) {
      var on = btn.dataset.tab === tabName;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", String(on));
    });
    panels.forEach(function (panel) {
      panel.classList.toggle("hidden", panel.dataset.panel !== tabName);
    });
    subnavLinks.forEach(function (a) {
      a.classList.toggle("active", a.dataset.wellnessJump === tabName);
    });

    if (updateHash) {
      history.replaceState(null, "", "#" + tabName);
    }
    if (tabName === "overview" || tabName === "habits") {
      renderCharts();
    }
    if (tabName === "doctors" && doctorMap && window.google && window.google.maps) {
      window.google.maps.event.trigger(doctorMap, "resize");
    }
    if (tabName === "doctors" && typeof window._ndOsmEnsureMap === "function") {
      window._ndOsmEnsureMap();
    }
    if (tabName === "doctors" && typeof window._ndOsmAutoShowArea === "function") {
      window._ndOsmAutoShowArea();
    }
    refreshIcons();
  }

  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activateTab(btn.dataset.tab, true);
    });
  });

  document.querySelectorAll("[data-jump-tab], [data-wellness-jump]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      var target = el.dataset.jumpTab || el.dataset.wellnessJump;
      if (target) {
        e.preventDefault();
        activateTab(target, true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  var initialHash = (location.hash || "").replace("#", "");
  if (initialHash) activateTab(initialHash, false);

  // ---------- Charts (Chart.js) ----------
  function renderCharts() {
    if (!window.Chart) return;
    var weekly = state.weekly || [];
    var labels = weekly.map(function (d) { return d.label; });
    var habitVals = weekly.map(function (d) { return d.habit_pct; });
    var exMins = weekly.map(function (d) { return d.exercise_minutes; });
    var summary = state.summary || {};

    var weeklyCanvas = document.getElementById("weeklyProgressChart");
    if (weeklyCanvas && !weeklyCanvas.closest(".hidden")) {
      if (weeklyChart) weeklyChart.destroy();
      weeklyChart = new window.Chart(weeklyCanvas, {
        type: "bar",
        data: {
          labels: labels,
          datasets: [
            {
              label: "Habit Completion (%)",
              data: habitVals,
              backgroundColor: "rgba(20, 184, 166, 0.55)",
              borderColor: "#14b8a6",
              borderWidth: 1.5,
              borderRadius: 6,
              yAxisID: "y",
            },
            {
              label: "Exercise (min)",
              data: exMins,
              type: "line",
              borderColor: "#9b7bff",
              backgroundColor: "rgba(155, 123, 255, 0.18)",
              tension: 0.35,
              fill: true,
              pointRadius: 4,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: "#cbd5e1", font: { size: 11, weight: "600" } } },
          },
          scales: {
            x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.05)" } },
            y: {
              min: 0,
              max: 100,
              ticks: { color: "#94a3b8", callback: function (v) { return v + "%"; } },
              grid: { color: "rgba(255,255,255,0.06)" },
            },
            y1: {
              position: "right",
              min: 0,
              suggestedMax: 45,
              ticks: { color: "#c4b5fd", callback: function (v) { return v + "m"; } },
              grid: { drawOnChartArea: false },
            },
          },
        },
      });
    }

    var balanceCanvas = document.getElementById("todayBalanceChart");
    if (balanceCanvas && !balanceCanvas.closest(".hidden")) {
      if (balanceChart) balanceChart.destroy();
      var hPct = Math.round(summary.habit_pct || 0);
      var ePct = summary.exercises_total ? Math.round((summary.exercises_completed / summary.exercises_total) * 100) : 0;
      var wPct = Math.min(100, Math.round(((summary.hydration_glasses || 0) / 8) * 100));
      balanceChart = new window.Chart(balanceCanvas, {
        type: "doughnut",
        data: {
          labels: ["Habits %", "Activities %", "Hydration %"],
          datasets: [
            {
              data: [Math.max(hPct, 2), Math.max(ePct, 2), Math.max(wPct, 2)],
              backgroundColor: ["#14b8a6", "#9b7bff", "#38bdf8"],
              borderColor: "#0b0816",
              borderWidth: 3,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "66%",
          plugins: {
            legend: { position: "bottom", labels: { color: "#cbd5e1", boxWidth: 10, font: { size: 11 } } },
          },
        },
      });
    }

    var habitsCanvas = document.getElementById("habitsOnlyChart");
    if (habitsCanvas && !habitsCanvas.closest(".hidden")) {
      if (habitsOnlyChart) habitsOnlyChart.destroy();
      habitsOnlyChart = new window.Chart(habitsCanvas, {
        type: "line",
        data: {
          labels: labels,
          datasets: [
            {
              label: "Daily Habits (%)",
              data: habitVals,
              borderColor: "#10b981",
              backgroundColor: "rgba(16, 185, 129, 0.16)",
              fill: true,
              tension: 0.35,
              pointRadius: 4,
              pointBackgroundColor: "#34d399",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: "#cbd5e1" } } },
          scales: {
            x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.05)" } },
            y: {
              min: 0,
              max: 100,
              ticks: { color: "#94a3b8", callback: function (v) { return v + "%"; } },
              grid: { color: "rgba(255,255,255,0.06)" },
            },
          },
        },
      });
    }
  }

  // ---------- Sync UI with state ----------
  function syncUI(newState) {
    if (!newState) return;
    state = newState;
    var s = state.summary || {};
    var completedHabits = new Set(state.completed_habits || []);
    var completedExercises = new Set(state.completed_exercises || []);
    var favTips = new Set(state.favorite_tips || []);

    var heroScore = document.getElementById("heroWellnessScore");
    if (heroScore) heroScore.textContent = Math.round(s.wellness_score || 0) + "%";

    var kpiHabits = document.getElementById("kpiHabitsCount");
    if (kpiHabits) kpiHabits.innerHTML = (s.habits_completed || 0) + '<span class="text-xl text-slate-400">/' + (s.habits_total || 9) + "</span>";
    var kpiHabitsBar = document.getElementById("kpiHabitsBar");
    if (kpiHabitsBar) kpiHabitsBar.style.width = (s.habit_pct || 0) + "%";
    var kpiHabitsPct = document.getElementById("kpiHabitsPct");
    if (kpiHabitsPct) kpiHabitsPct.textContent = Math.round(s.habit_pct || 0) + "% completed today";

    var kpiWeeklyAvg = document.getElementById("kpiWeeklyAvg");
    if (kpiWeeklyAvg) kpiWeeklyAvg.innerHTML = Math.round(state.weekly_avg_habit_pct || 0) + '<span class="grad-text">%</span>';

    var kpiEx = document.getElementById("kpiExercisesCount");
    if (kpiEx) kpiEx.innerHTML = (s.exercises_completed || 0) + '<span class="text-xl text-slate-400">/' + (s.exercises_total || 6) + "</span>";
    var kpiExMins = document.getElementById("kpiExerciseMins");
    if (kpiExMins) kpiExMins.textContent = (s.exercise_minutes || 0) + " active mins today · " + (state.weekly_exercise_minutes || 0) + " mins / 7d";

    var kpiHyd = document.getElementById("kpiHydrationCount");
    if (kpiHyd) kpiHyd.innerHTML = (s.hydration_glasses || 0) + '<span class="text-xl text-slate-400">/8</span>';
    var nutHyd = document.getElementById("nutritionHydrationCount");
    if (nutHyd) nutHyd.textContent = (s.hydration_glasses || 0) + " / 8 glasses";

    var exSummary = document.getElementById("exerciseChecklistSummary");
    if (exSummary) exSummary.textContent = (s.exercises_completed || 0) + "/" + (s.exercises_total || 6) + " Done · " + (s.exercise_minutes || 0) + " min";

    var hPct = document.getElementById("habitsPanelPct");
    if (hPct) hPct.textContent = Math.round(s.habit_pct || 0) + "%";
    var hBar = document.getElementById("habitsPanelBar");
    if (hBar) hBar.style.width = (s.habit_pct || 0) + "%";
    var hLbl = document.getElementById("habitsProgressLabel");
    if (hLbl) hLbl.textContent = (s.habits_completed || 0) + " of " + (s.habits_total || 9) + " habits completed today";
    var hWk = document.getElementById("habitsWeeklyLabel");
    if (hWk) hWk.textContent = "7-day average: " + Math.round(state.weekly_avg_habit_pct || 0) + "%";

    document.querySelectorAll("[data-habit-toggle]").forEach(function (btn) {
      var on = completedHabits.has(btn.dataset.habitToggle);
      btn.classList.toggle("done", on);
      btn.setAttribute("aria-pressed", String(on));
    });

    document.querySelectorAll("[data-toggle-exercise]").forEach(function (btn) {
      var key = btn.dataset.toggleExercise;
      var on = completedExercises.has(key);
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("btn-primary", on);
      btn.classList.toggle("btn-ghost", !on);
      var span = btn.querySelector("span");
      if (span) span.textContent = on ? "Completed Today (Undo)" : "Mark Exercise Completed";
      var card = document.querySelector('[data-exercise-card="' + key + '"]');
      if (card) card.classList.toggle("border-emerald-400/45", on);
    });

    syncFavoriteUI(Array.from(favTips));
    renderCharts();
    refreshIcons();
  }

  function syncFavoriteUI(favList) {
    state.favorite_tips = favList;
    var favSet = new Set(favList);
    var badge = document.getElementById("favCountBadge");
    if (badge) badge.textContent = String(favList.length);

    document.querySelectorAll("[data-tip-fav]").forEach(function (btn) {
      var id = btn.dataset.tipFav;
      var on = favSet.has(id);
      btn.setAttribute("aria-pressed", String(on));
      if (btn.id === "favoriteFeaturedTipBtn") {
        var sp = btn.querySelector("span");
        if (sp) sp.textContent = on ? "Saved" : "Save Tip";
      } else {
        btn.classList.toggle("bg-amber-400/20", on);
        btn.classList.toggle("text-amber-300", on);
        btn.classList.toggle("border-amber-400/40", on);
        btn.classList.toggle("bg-white/5", !on);
        btn.classList.toggle("text-slate-400", !on);
      }
    });
    filterTips();
  }

  function postJSON(url, payload) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload || {}),
    }).then(function (r) {
      if (!r.ok) throw new Error("Request failed");
      return r.json();
    });
  }

  // ---------- Habit toggles & reset ----------
  document.querySelectorAll("[data-habit-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.dataset.habitToggle;
      var next = btn.getAttribute("aria-pressed") !== "true";
      postJSON("/api/wellness/habits/toggle", { habit_key: key, completed: next, date: state.date })
        .then(function (res) { if (res.ok) syncUI(res.state); })
        .catch(function () {});
    });
  });

  var resetBtn = document.getElementById("resetHabitsBtn");
  resetBtn && resetBtn.addEventListener("click", function () {
    postJSON("/api/wellness/habits/reset", { date: state.date })
      .then(function (res) { if (res.ok) syncUI(res.state); })
      .catch(function () {});
  });

  // ---------- Exercise toggles & category filter ----------
  document.querySelectorAll("[data-toggle-exercise]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.dataset.toggleExercise;
      var next = btn.getAttribute("aria-pressed") !== "true";
      postJSON("/api/wellness/exercises/toggle", { exercise_key: key, completed: next, date: state.date })
        .then(function (res) { if (res.ok) syncUI(res.state); })
        .catch(function () {});
    });
  });

  document.querySelectorAll("[data-ex-cat]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var chosen = chip.dataset.exCat;
      document.querySelectorAll("[data-ex-cat]").forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      document.querySelectorAll("[data-exercise-card]").forEach(function (card) {
        var show = chosen === "All" || card.dataset.exCategory === chosen;
        card.classList.toggle("hidden", !show);
      });
    });
  });

  // ---------- Hydration buttons ----------
  document.querySelectorAll("[data-hydration-delta]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var delta = parseInt(btn.dataset.hydrationDelta, 10) || 0;
      var current = (state.summary && state.summary.hydration_glasses) || 0;
      var next = Math.max(0, Math.min(20, current + delta));
      postJSON("/api/wellness/hydration", { glasses: next, date: state.date })
        .then(function (res) { if (res.ok) syncUI(res.state); })
        .catch(function () {});
    });
  });

  // ---------- Nutrition search & filters ----------
  var activeFoodCat = "All";
  var activeMealCat = "All";
  var foodSearch = document.getElementById("foodSearch");

  function filterFoods() {
    var q = (foodSearch ? foodSearch.value : "").toLowerCase().trim();
    var shown = 0;
    document.querySelectorAll("[data-food-card]").forEach(function (card) {
      var catOk = activeFoodCat === "All" || card.dataset.cat === activeFoodCat;
      var mealList = (card.dataset.meals || "").split(",");
      var mealOk = activeMealCat === "All" || mealList.indexOf(activeMealCat) > -1;
      var qOk = !q || (card.dataset.search || "").indexOf(q) > -1;
      var visible = catOk && mealOk && qOk;
      card.classList.toggle("hidden", !visible);
      if (visible) shown++;
    });
    var empty = document.getElementById("foodsEmpty");
    if (empty) empty.classList.toggle("hidden", shown > 0);
  }

  document.querySelectorAll("[data-food-cat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeFoodCat = btn.dataset.foodCat;
      document.querySelectorAll("[data-food-cat]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      filterFoods();
    });
  });

  document.querySelectorAll("[data-meal-cat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeMealCat = btn.dataset.mealCat;
      document.querySelectorAll("[data-meal-cat]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      filterFoods();
    });
  });

  foodSearch && foodSearch.addEventListener("input", filterFoods);

  // ---------- Brain Health Tips: rotate, favorite, filter ----------
  var activeTipCat = "All";
  var onlyFavTips = false;
  var tipSearch = document.getElementById("tipSearch");
  var favFilterBtn = document.getElementById("tipFavoritesFilter");

  function filterTips() {
    var q = (tipSearch ? tipSearch.value : "").toLowerCase().trim();
    var favSet = new Set(state.favorite_tips || []);
    var shown = 0;
    document.querySelectorAll("[data-tip-card]").forEach(function (card) {
      var catOk = activeTipCat === "All" || card.dataset.tipCategory === activeTipCat;
      var favOk = !onlyFavTips || favSet.has(card.dataset.tipCard);
      var qOk = !q || (card.dataset.search || "").indexOf(q) > -1;
      var visible = catOk && favOk && qOk;
      card.classList.toggle("hidden", !visible);
      if (visible) shown++;
    });
    var empty = document.getElementById("tipsEmpty");
    if (empty) empty.classList.toggle("hidden", shown > 0);
  }

  document.querySelectorAll("[data-tip-cat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeTipCat = btn.dataset.tipCat;
      document.querySelectorAll("[data-tip-cat]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      filterTips();
    });
  });

  favFilterBtn && favFilterBtn.addEventListener("click", function () {
    onlyFavTips = !onlyFavTips;
    favFilterBtn.setAttribute("aria-pressed", String(onlyFavTips));
    filterTips();
  });

  tipSearch && tipSearch.addEventListener("input", filterTips);

  document.querySelectorAll("[data-tip-fav]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tipId = btn.dataset.tipFav;
      postJSON("/api/wellness/tips/favorite", { tip_id: tipId })
        .then(function (res) { if (res.ok) syncFavoriteUI(res.favorite_tips || []); })
        .catch(function () {});
    });
  });

  var rotateBtn = document.getElementById("rotateTipBtn");
  rotateBtn && rotateBtn.addEventListener("click", function () {
    if (!tips.length) return;
    var pool = tips.filter(function (t) { return !featuredTip || t.id !== featuredTip.id; });
    var pick = pool[Math.floor(Math.random() * pool.length)] || tips[0];
    featuredTip = pick;
    document.getElementById("featuredTipCategory").textContent = pick.category;
    document.getElementById("featuredTipTitle").textContent = pick.title;
    document.getElementById("featuredTipBody").textContent = pick.body;
    var favBtn = document.getElementById("favoriteFeaturedTipBtn");
    if (favBtn) {
      favBtn.dataset.tipFav = pick.id;
      syncFavoriteUI(state.favorite_tips || []);
    }
  });

  // ---------- Myth vs Fact accordions ----------
  function setMythOpen(card, open) {
    card.classList.toggle("open", open);
    var toggle = card.querySelector("[data-myth-toggle]");
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
  }

  document.querySelectorAll("[data-myth-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest("[data-myth-card]");
      if (card) setMythOpen(card, !card.classList.contains("open"));
    });
  });

  document.getElementById("expandAllMyths")?.addEventListener("click", function () {
    document.querySelectorAll("[data-myth-card]").forEach(function (c) { setMythOpen(c, true); });
  });
  document.getElementById("collapseAllMyths")?.addEventListener("click", function () {
    document.querySelectorAll("[data-myth-card]").forEach(function (c) { setMythOpen(c, false); });
  });

  // ---------- Google Places (New) Doctor & Hospital Finder ----------
  var doctorForm = document.getElementById("doctorSearchForm");
  var doctorLocation = document.getElementById("doctorLocation");
  var clearLocationBtn = document.getElementById("clearLocationBtn");
  var useMyLocationBtn = document.getElementById("useMyLocationBtn");
  var geoStatusPill = document.getElementById("geoStatusPill");
  var geoStatusText = document.getElementById("geoStatusText");
  var switchToManualBtn = document.getElementById("switchToManualBtn");
  var doctorSpecialty = document.getElementById("doctorSpecialty");
  var doctorRadius = document.getElementById("doctorRadius");
  var doctorBtn = document.getElementById("doctorSearchBtn");
  var doctorLoading = document.getElementById("doctorLoading");
  var doctorLoadingText = document.getElementById("doctorLoadingText");
  var doctorErrorBox = document.getElementById("doctorErrorBox");
  var doctorStatus = document.getElementById("doctorSearchStatus");
  var doctorWorkspace = document.getElementById("doctorWorkspace");
  var doctorResults = document.getElementById("doctorResults");
  var doctorMapEl = document.getElementById("doctorMap");
  var doctorMapFallback = document.getElementById("doctorMapFallback");
  var doctorMapFallbackReason = document.getElementById("doctorMapFallbackReason");
  var doctorMapBadge = document.getElementById("doctorMapBadge");

  var activeCoords = null; // In-memory only for the current search; never persisted.
  var lastSearchPayload = null;
  var detailsCache = {};
  var doctorMap = null;
  var doctorMarkers = [];
  var originMarker = null;
  var activeInfoWindow = null;

  document.querySelectorAll("[data-prefill-specialty]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (doctorSpecialty) doctorSpecialty.value = btn.dataset.prefillSpecialty;
      document.getElementById("doctorFinderCard")?.scrollIntoView({ behavior: "smooth" });
      if (activeCoords) {
        runDoctorSearch();
      } else {
        doctorLocation?.focus();
      }
    });
  });

  function esc(str) {
    var d = document.createElement("div");
    d.textContent = str == null ? "" : String(str);
    return d.innerHTML;
  }

  function safeHttpUrl(url) {
    if (!url) return null;
    try {
      var u = new URL(String(url));
      return (u.protocol === "https:" || u.protocol === "http:") ? u.href : null;
    } catch (_err) {
      return null;
    }
  }

  function setLoading(show, message) {
    if (!doctorLoading) return;
    doctorLoading.classList.toggle("hidden", !show);
    if (message && doctorLoadingText) doctorLoadingText.textContent = message;
    if (doctorBtn) doctorBtn.disabled = show;
    if (useMyLocationBtn) useMyLocationBtn.disabled = show;
  }

  function showDoctorError(msg) {
    if (!doctorErrorBox) return;
    if (!msg) {
      doctorErrorBox.classList.add("hidden");
      doctorErrorBox.innerHTML = "";
      return;
    }
    doctorErrorBox.classList.remove("hidden");
    doctorErrorBox.innerHTML = '<div class="flex items-start gap-2.5"><i data-lucide="alert-circle" class="mt-0.5 h-4 w-4 shrink-0 text-rose-300"></i><span>' + esc(msg) + "</span></div>";
    refreshIcons();
  }

  function setCoordsMode(coords) {
    activeCoords = coords;
    if (!geoStatusPill) return;
    if (coords) {
      geoStatusPill.classList.remove("hidden");
      if (geoStatusText) {
        geoStatusText.textContent =
          "Using your current location (" +
          coords.lat.toFixed(4) + ", " + coords.lng.toFixed(4) +
          ") with Nearby Search (New). Coordinates are not saved.";
      }
      if (doctorLocation) doctorLocation.value = "";
      if (clearLocationBtn) clearLocationBtn.classList.add("hidden");
    } else {
      geoStatusPill.classList.add("hidden");
    }
  }

  doctorLocation && doctorLocation.addEventListener("input", function () {
    var val = doctorLocation.value.trim();
    if (clearLocationBtn) clearLocationBtn.classList.toggle("hidden", !val);
    if (val && activeCoords) {
      setCoordsMode(null);
    }
  });

  clearLocationBtn && clearLocationBtn.addEventListener("click", function () {
    if (doctorLocation) {
      doctorLocation.value = "";
      doctorLocation.focus();
    }
    clearLocationBtn.classList.add("hidden");
  });

  switchToManualBtn && switchToManualBtn.addEventListener("click", function () {
    setCoordsMode(null);
    doctorLocation?.focus();
  });

  useMyLocationBtn && useMyLocationBtn.addEventListener("click", function () {
    showDoctorError(null);
    if (!navigator.geolocation) {
      showDoctorError("Geolocation is not supported by your browser. Please enter a city, area, or postcode manually.");
      doctorLocation?.focus();
      return;
    }
    if (!window.isSecureContext && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      showDoctorError("Browser location requires HTTPS or localhost. Please enter a city, area, or postcode manually.");
      doctorLocation?.focus();
      return;
    }

    setLoading(true, "Requesting browser location permission…");
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        setCoordsMode({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        runDoctorSearch();
      },
      function (err) {
        setLoading(false);
        var msg = "Unable to retrieve your current location. You can enter a city, area, or postcode manually.";
        if (err && err.code === 1) {
          msg = "Location permission was denied. Please enter your city, area, or postcode manually to search.";
        } else if (err && err.code === 2) {
          msg = "Your device location is currently unavailable. Please enter your city, area, or postcode manually.";
        } else if (err && err.code === 3) {
          msg = "Location request timed out. Please try again or enter your city, area, or postcode manually.";
        }
        showDoctorError(msg);
        doctorLocation?.focus();
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  });

  function clearMapMarkers() {
    doctorMarkers.forEach(function (m) { m.setMap(null); });
    doctorMarkers = [];
    if (originMarker) {
      originMarker.setMap(null);
      originMarker = null;
    }
    if (activeInfoWindow) {
      activeInfoWindow.close();
      activeInfoWindow = null;
    }
  }

  function highlightResultCard(placeId, shouldScroll) {
    document.querySelectorAll(".doctor-card").forEach(function (card) {
      var match = placeId && card.dataset.placeId === placeId;
      card.classList.toggle("is-selected", Boolean(match));
      if (match && shouldScroll) {
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  function focusMarkerByIndex(idx) {
    var entry = doctorMarkers[idx];
    if (!entry || !doctorMap || !window.google || !window.google.maps) return;
    doctorMap.panTo(entry.getPosition());
    if ((doctorMap.getZoom() || 12) < 14) doctorMap.setZoom(14);
    window.google.maps.event.trigger(entry, "click");
  }

  function showMapFallback(reason) {
    if (doctorMapEl) doctorMapEl.classList.add("hidden");
    if (doctorMapFallback) doctorMapFallback.classList.remove("hidden");
    if (doctorMapFallbackReason && reason) doctorMapFallbackReason.textContent = reason;
    if (doctorMapBadge) doctorMapBadge.textContent = "Fallback List Mode";
  }

  function renderMapForResults(payload) {
    var items = (payload && payload.results) || [];
    if (!boot.has_maps_js) {
      showMapFallback("Maps JavaScript API is not configured (optional GOOGLE_MAPS_JS_API_KEY). Use the cards and Google Maps Directions links to open any location.");
      return;
    }
    if (window._ndMapAuthError) {
      showMapFallback("Google Maps JavaScript API could not be authorized for this browser key. Displaying results list and Google Maps Directions links instead.");
      return;
    }
    if (!window._ndMapReady || !window.google || !window.google.maps || !doctorMapEl) {
      showMapFallback("Interactive map is loading or unavailable. All verified results and Google Maps Directions links remain available.");
      return;
    }

    doctorMapEl.classList.remove("hidden");
    if (doctorMapFallback) doctorMapFallback.classList.add("hidden");
    if (doctorMapBadge) doctorMapBadge.textContent = items.length + " marker(s)";

    var gm = window.google.maps;
    if (!doctorMap) {
      doctorMap = new gm.Map(doctorMapEl, {
        zoom: 12,
        center: { lat: 20.5937, lng: 78.9629 },
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
    }

    clearMapMarkers();
    var bounds = new gm.LatLngBounds();
    var hasBounds = false;

    if (payload.origin && payload.origin.lat != null && payload.origin.lng != null) {
      var originPos = { lat: Number(payload.origin.lat), lng: Number(payload.origin.lng) };
      originMarker = new gm.Marker({
        position: originPos,
        map: doctorMap,
        title: "Your Current Location",
        icon: {
          path: gm.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#14b8a6",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
      });
      bounds.extend(originPos);
      hasBounds = true;
    }

    activeInfoWindow = new gm.InfoWindow();

    items.forEach(function (item, idx) {
      if (item.lat == null || item.lng == null) {
        doctorMarkers.push(null);
        return;
      }
      var pos = { lat: Number(item.lat), lng: Number(item.lng) };
      var marker = new gm.Marker({
        position: pos,
        map: doctorMap,
        title: item.name,
        label: {
          text: String(idx + 1),
          color: "#ffffff",
          fontSize: "11px",
          fontWeight: "700",
        },
      });

      marker.addListener("click", function () {
        var dirUrl = safeHttpUrl(item.directions_url);
        var infoHtml =
          '<div style="color:#0f172a;font-family:Montserrat,sans-serif;max-width:240px;line-height:1.45;">' +
            '<strong style="display:block;font-size:13px;margin-bottom:4px;">' + esc(item.name) + "</strong>" +
            (item.primary_type ? '<div style="font-size:11px;color:#0f766e;font-weight:700;margin-bottom:4px;">' + esc(item.primary_type) + "</div>" : "") +
            (item.address ? '<div style="font-size:11px;color:#334155;margin-bottom:6px;">' + esc(item.address) + "</div>" : "") +
            (item.rating != null ? '<div style="font-size:11px;color:#b45309;font-weight:700;margin-bottom:6px;">★ ' + esc(item.rating) + (item.review_count != null ? " (" + esc(item.review_count) + ")" : "") + "</div>" : "") +
            (dirUrl ? '<a href="' + esc(dirUrl) + '" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#2563eb;text-decoration:underline;">Directions in Google Maps ↗</a>' : "") +
          "</div>";
        activeInfoWindow.setContent(infoHtml);
        activeInfoWindow.open(doctorMap, marker);
        highlightResultCard(item.place_id, true);
      });

      doctorMarkers.push(marker);
      bounds.extend(pos);
      hasBounds = true;
    });

    if (hasBounds) {
      doctorMap.fitBounds(bounds, 48);
      if (items.length === 1 && !payload.origin) {
        gm.event.addListenerOnce(doctorMap, "bounds_changed", function () {
          if ((doctorMap.getZoom() || 15) > 15) doctorMap.setZoom(15);
        });
      }
    }
  }

  window.addEventListener("nd:gmaps-ready", function () {
    if (lastSearchPayload && (lastSearchPayload.results || []).length) {
      renderMapForResults(lastSearchPayload);
    }
  });

  window.addEventListener("nd:gmaps-error", function () {
    if (lastSearchPayload && (lastSearchPayload.results || []).length) {
      showMapFallback("Google Maps JavaScript API failed authorization. Showing verified results list and Google Maps Directions links.");
    }
  });

  function renderDetailsIntoSlot(slot, details) {
    if (!slot) return;
    var phoneUrl = details.phone ? "tel:" + details.phone.replace(/[^+\d]/g, "") : null;
    var webUrl = safeHttpUrl(details.website);
    var hoursList = Array.isArray(details.weekday_hours) ? details.weekday_hours : [];

    var phoneHtml = details.phone
      ? '<a class="font-semibold text-teal-300 hover:underline" href="' + esc(phoneUrl) + '">' + esc(details.phone) + "</a>"
      : '<span class="text-slate-500">Not listed by provider</span>';

    var webHtml = webUrl
      ? '<a class="font-semibold text-sky-300 hover:underline break-all" target="_blank" rel="noopener noreferrer" href="' + esc(webUrl) + '">' + esc(webUrl) + "</a>"
      : '<span class="text-slate-500">Not listed by provider</span>';

    var hoursHtml = hoursList.length
      ? '<details class="mt-2"><summary class="cursor-pointer text-[11px] font-semibold text-slate-300 hover:text-white">Weekly Opening Hours</summary><ul class="mt-1.5 space-y-0.5 text-[11px] text-slate-400">' +
          hoursList.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("") +
        "</ul></details>"
      : "";

    slot.innerHTML =
      '<div class="mt-3 space-y-1.5 rounded-xl border border-white/10 bg-black/25 p-3 text-xs">' +
        '<div><b class="text-slate-300">Phone:</b> ' + phoneHtml + "</div>" +
        '<div><b class="text-slate-300">Website:</b> ' + webHtml + "</div>" +
        hoursHtml +
      "</div>";
  }

  function loadPlaceDetails(placeId, btn, slot) {
    if (!placeId || !slot) return;
    if (detailsCache[placeId]) {
      renderDetailsIntoSlot(slot, detailsCache[placeId]);
      if (btn) btn.classList.add("hidden");
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = "Fetching details…";
    }

    fetch("/api/wellness/doctors/details/" + encodeURIComponent(placeId))
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); })
      .then(function (res) {
        var d = res.data || {};
        if (!d.ok) {
          slot.innerHTML = '<p class="mt-2 text-xs text-rose-300">' + esc(d.error || "Unable to fetch contact details.") + "</p>";
          if (btn) {
            btn.disabled = false;
            btn.textContent = "Retry Contact & Hours";
          }
          return;
        }
        detailsCache[placeId] = d;
        renderDetailsIntoSlot(slot, d);
        if (btn) btn.classList.add("hidden");
      })
      .catch(function () {
        slot.innerHTML = '<p class="mt-2 text-xs text-rose-300">Network error while loading Place Details.</p>';
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Retry Contact & Hours";
        }
      });
  }

  function renderDoctorResults(payload) {
    lastSearchPayload = payload;
    var items = (payload && payload.results) || [];

    var modeLabel = payload.search_mode === "nearby_search" ? "Nearby Search (New)" : "Text Search (New)";
    var locLabel = payload.resolved_location ? " · Location: " + esc(payload.resolved_location) : "";
    var radiusLabel = payload.radius_m ? " · Radius: " + (payload.radius_m / 1000) + " km" : "";
    doctorStatus.innerHTML =
      '<span class="text-teal-300 font-semibold">' + items.length + " result(s)</span>" +
      '<span class="text-slate-400"> · ' + esc(modeLabel) + locLabel + radiusLabel + " · Source: " + esc(payload.source) + "</span>" +
      (payload.type_note ? '<p class="mt-1.5 text-[11px] text-amber-200/90">' + esc(payload.type_note) + "</p>" : "");

    if (!items.length) {
      if (doctorWorkspace) doctorWorkspace.classList.add("hidden");
      doctorResults.innerHTML = "";
      showDoctorError(payload.message || "No matching healthcare providers were found for this search.");
      return;
    }

    if (doctorWorkspace) doctorWorkspace.classList.remove("hidden");

    doctorResults.innerHTML = items.map(function (it, idx) {
      var openBadge = "";
      if (it.open_now === true) {
        openBadge = '<span class="pill text-[10px] border-emerald-400/35 bg-emerald-400/10 text-emerald-200">Open Now</span>';
      } else if (it.open_now === false) {
        openBadge = '<span class="pill text-[10px] border-rose-400/35 bg-rose-400/10 text-rose-200">Closed Now</span>';
      }

      var ratingHtml = "";
      if (it.rating != null) {
        ratingHtml =
          '<div class="mt-2 flex items-center gap-1.5 text-xs text-amber-300">' +
            '<span aria-hidden="true">★</span>' +
            "<b>" + esc(Number(it.rating).toFixed(1)) + "</b>" +
            (it.review_count != null ? '<span class="text-slate-400">(' + esc(it.review_count) + " reviews)</span>" : "") +
          "</div>";
      }

      var dirUrl = safeHttpUrl(it.directions_url);
      var mapsUrl = safeHttpUrl(it.google_maps_uri);
      var canMapFocus = boot.has_maps_js && window._ndMapReady && !window._ndMapAuthError && it.lat != null && it.lng != null;

      return (
        '<article class="doctor-card p-5" data-place-id="' + esc(it.place_id || "") + '">' +
          '<div class="flex flex-wrap items-start justify-between gap-2">' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<span class="grid h-6 w-6 place-items-center rounded-full bg-teal-400/20 text-[11px] font-bold text-teal-200">' + (idx + 1) + "</span>" +
              (it.primary_type ? '<span class="pill text-[10px] border-sky-400/30 bg-sky-400/10 text-sky-200">' + esc(it.primary_type) + "</span>" : "") +
              (it.specialty_match ? '<span class="pill text-[10px] border-teal-400/35 bg-teal-400/10 text-teal-200">Keyword Match</span>' : "") +
              openBadge +
            "</div>" +
            (it.distance_km != null ? '<span class="text-xs font-bold text-slate-200">' + esc(it.distance_km) + " km</span>" : "") +
          "</div>" +

          '<h4 class="display mt-3 text-base text-white">' + esc(it.name) + "</h4>" +
          (it.address ? '<p class="mt-1.5 text-xs leading-5 text-slate-300">' + esc(it.address) + "</p>" : '<p class="mt-1.5 text-xs text-slate-500">Address not provided</p>') +
          ratingHtml +
          (it.place_id ? '<p class="mt-2 font-mono text-[10px] text-slate-500 break-all">Place ID: ' + esc(it.place_id) + "</p>" : "") +

          '<div class="doctor-details-slot"></div>' +

          '<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">' +
            (it.place_id
              ? '<button type="button" class="btn btn-dark btn-sm" data-fetch-details="' + esc(it.place_id) + '">Phone, Website &amp; Hours</button>'
              : "") +
            (canMapFocus
              ? '<button type="button" class="btn btn-dark btn-sm" data-focus-marker="' + idx + '">Focus on Map</button>'
              : "") +
            (dirUrl
              ? '<a class="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href="' + esc(dirUrl) + '">Directions ↗</a>'
              : "") +
            (mapsUrl
              ? '<a class="link ml-auto text-xs" target="_blank" rel="noopener noreferrer" href="' + esc(mapsUrl) + '">Google Maps ↗</a>'
              : "") +
          "</div>" +
        "</article>"
      );
    }).join("");

    doctorResults.querySelectorAll("[data-fetch-details]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = btn.closest(".doctor-card");
        var slot = card ? card.querySelector(".doctor-details-slot") : null;
        loadPlaceDetails(btn.dataset.fetchDetails, btn, slot);
      });
    });

    doctorResults.querySelectorAll("[data-focus-marker]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.dataset.focusMarker, 10);
        if (!isNaN(idx)) focusMarkerByIndex(idx);
      });
    });

    renderMapForResults(payload);
    refreshIcons();
  }

  function runDoctorSearch() {
    showDoctorError(null);
    var loc = (doctorLocation ? doctorLocation.value : "").trim();
    var category = (doctorSpecialty ? doctorSpecialty.value : "all") || "all";
    var radius = (doctorRadius ? doctorRadius.value : "10000") || "10000";

    var params = new URLSearchParams();
    params.set("category", category);
    params.set("radius", radius);

    if (activeCoords) {
      params.set("lat", String(activeCoords.lat));
      params.set("lng", String(activeCoords.lng));
    } else {
      if (loc.length < 2) {
        showDoctorError("Please enter a city, area, or postcode, or click \"Use My Current Location\".");
        doctorLocation?.focus();
        return;
      }
      params.set("location", loc);
    }

    setLoading(true, activeCoords ? "Searching nearby providers via Places Nearby Search (New)…" : "Searching providers via Places Text Search (New)…");
    doctorStatus.textContent = "";

    fetch("/api/wellness/doctors/search?" + params.toString())
      .then(function (r) { return r.json().then(function (data) { return { status: r.status, data: data }; }); })
      .then(function (res) {
        var d = res.data || {};
        if (!d.ok) {
          if (doctorWorkspace) doctorWorkspace.classList.add("hidden");
          doctorResults.innerHTML = "";
          showDoctorError(d.error || "Unable to complete Google Places search.");
          return;
        }
        renderDoctorResults(d);
      })
      .catch(function () {
        if (doctorWorkspace) doctorWorkspace.classList.add("hidden");
        doctorResults.innerHTML = "";
        showDoctorError("Network error while contacting the backend doctor search service.");
      })
      .finally(function () {
        setLoading(false);
      });
  }

  doctorForm && doctorForm.addEventListener("submit", function (e) {
    e.preventDefault();
    runDoctorSearch();
  });

  // ---------- OpenStreetMap / Leaflet / Overpass healthcare finder ----------
  var osmForm = document.getElementById("osmDoctorForm");
  var osmLocation = document.getElementById("osmLocation");
  var osmClearBtn = document.getElementById("osmClearBtn");
  var osmGeoBtn = document.getElementById("osmGeoBtn");
  var osmGeoPill = document.getElementById("osmGeoPill");
  var osmGeoText = document.getElementById("osmGeoText");
  var osmManualBtn = document.getElementById("osmManualBtn");
  var osmCategory = document.getElementById("osmCategory");
  var osmRadius = document.getElementById("osmRadius");
  var osmSearchBtn = document.getElementById("osmSearchBtn");
  var osmLoading = document.getElementById("osmLoading");
  var osmLoadingText = document.getElementById("osmLoadingText");
  var osmErrorBox = document.getElementById("osmErrorBox");
  var osmStatus = document.getElementById("osmStatus");
  var osmWorkspace = document.getElementById("osmWorkspace");
  var osmResults = document.getElementById("osmResults");
  var osmMapEl = document.getElementById("osmMap");
  var osmMapBadge = document.getElementById("osmMapBadge");

  var osmMapInstance = null;
  var osmMarkerLayer = null;
  var osmRadiusCircle = null;
  var osmOriginMarker = null;
  var osmMarkers = [];
  var osmActiveCoords = null;
  var osmLastPayload = null;
  var osmSearchLabel = "";
  var osmRequestController = null;
  var osmResponseCache = Object.create(null);
  var OSM_SEARCH_TTL = 5 * 60 * 1000; // Reuse a completed search for 5 minutes.
  var OSM_ATTRIBUTION =
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

  function ensureOsmMap() {
    if (osmMapInstance || !osmMapEl) return osmMapInstance;
    if (!window.L) {
      showOsmError("The map library could not be loaded. Search results and OpenStreetMap directions links still work below.");
      return null;
    }
    osmMapInstance = window.L.map(osmMapEl, {
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true,
    }).setView([20.5937, 78.9629], 4);

    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION,
    }).addTo(osmMapInstance);

    osmMarkerLayer = window.L.layerGroup().addTo(osmMapInstance);
    window.setTimeout(function () {
      if (osmMapInstance) osmMapInstance.invalidateSize();
    }, 150);
    return osmMapInstance;
  }

  window._ndOsmEnsureMap = function () {
    ensureOsmMap();
    if (osmMapInstance) {
      window.setTimeout(function () { osmMapInstance.invalidateSize(); }, 120);
    }
  };

  function setOsmLoading(show, message) {
    if (osmLoading) osmLoading.classList.toggle("hidden", !show);
    if (message && osmLoadingText) osmLoadingText.textContent = message;
    if (osmSearchBtn) osmSearchBtn.disabled = show;
    if (osmGeoBtn) osmGeoBtn.disabled = show;
    if (osmClearBtn) osmClearBtn.disabled = show;
  }

  function showOsmError(msg) {
    if (!osmErrorBox) return;
    if (!msg) {
      osmErrorBox.classList.add("hidden");
      osmErrorBox.innerHTML = "";
      return;
    }
    osmErrorBox.classList.remove("hidden");
    osmErrorBox.innerHTML =
      '<div class="flex items-start gap-2.5"><i data-lucide="alert-circle" class="mt-0.5 h-4 w-4 shrink-0 text-rose-300"></i><span>' +
      esc(msg) +
      "</span></div>";
    refreshIcons();
  }

  function setOsmCoordsMode(coords) {
    osmActiveCoords = coords;
    if (!osmGeoPill) return;
    if (coords) {
      osmGeoPill.classList.remove("hidden");
      if (osmGeoText) {
        osmGeoText.textContent =
          "Using your current location (" +
          coords.lat.toFixed(4) + ", " + coords.lng.toFixed(4) +
          "). Coordinates are not stored.";
      }
      if (osmLocation) osmLocation.value = "";
      if (osmClearBtn) osmClearBtn.classList.add("hidden");
    } else {
      osmGeoPill.classList.add("hidden");
    }
  }

  function safeOsmNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    var n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function osmZoomForRadius(radiusM) {
    if (radiusM <= 2000) return 14;
    if (radiusM <= 5000) return 13;
    if (radiusM <= 10000) return 12;
    return 11;
  }

  function osmDirectionsUrl(item, payload) {
    var originLat = payload && safeOsmNumber(payload.lat);
    var originLng = payload && safeOsmNumber(payload.lng);
    var itemLat = safeOsmNumber(item.lat);
    var itemLng = safeOsmNumber(item.lng);
    if (originLat != null && originLng != null && itemLat != null && itemLng != null) {
      return (
        "https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=" +
        encodeURIComponent(originLat + "," + originLng) + ";" +
        encodeURIComponent(itemLat + "," + itemLng)
      );
    }
    return safeHttpUrl(item.dir_url);
  }

  function osmPopupHtml(item, payload) {
    var dirUrl = osmDirectionsUrl(item, payload);
    var osmUrl = safeHttpUrl(item.osm_url);
    var phone = (item.phone || "").trim();
    var phoneHref = phone ? "tel:" + phone.replace(/[^+\d]/g, "") : null;
    return (
      '<div class="osm-popup">' +
        '<strong class="osm-popup-title">' + esc(item.name) + "</strong>" +
        '<div class="osm-popup-type">' + esc(item.type_label || "Healthcare facility") + "</div>" +
        (item.address ? '<div class="osm-popup-address">' + esc(item.address) + "</div>" : "") +
        (item.dist_km != null ? '<div class="osm-popup-distance">' + esc(item.dist_km) + " km from search point</div>" : "") +
        (phone ? '<div class="osm-popup-phone">☎ <a href="' + esc(phoneHref) + '">' + esc(phone) + "</a></div>" : "") +
        '<div class="osm-popup-links">' +
          (dirUrl ? '<a href="' + esc(dirUrl) + '" target="_blank" rel="noopener noreferrer">Directions ↗</a>' : "") +
          (osmUrl ? '<a href="' + esc(osmUrl) + '" target="_blank" rel="noopener noreferrer">OpenStreetMap ↗</a>' : "") +
        "</div>" +
      "</div>"
    );
  }

  function osmMarkerIcon(index, typeLabel) {
    var kind = "doctor";
    if (/hospital/i.test(typeLabel || "")) kind = "hospital";
    else if (/clinic|centre|center|medical/i.test(typeLabel || "")) kind = "clinic";
    return window.L.divIcon({
      className: "osm-marker-wrap",
      html: '<div class="osm-marker osm-marker-' + kind + '"><span>' + (index + 1) + "</span></div>",
      iconSize: [30, 38],
      iconAnchor: [15, 36],
      popupAnchor: [0, -32],
    });
  }

  function clearOsmMapLayers() {
    osmMarkers = [];
    osmOriginMarker = null;
    if (osmMarkerLayer) osmMarkerLayer.clearLayers();
    if (osmRadiusCircle && osmMapInstance) {
      osmMapInstance.removeLayer(osmRadiusCircle);
      osmRadiusCircle = null;
    }
  }

  function highlightOsmCard(index, shouldScroll) {
    document.querySelectorAll("[data-osm-index]").forEach(function (card) {
      var match = Number(card.dataset.osmIndex) === Number(index);
      card.classList.toggle("is-selected", match);
      if (match && shouldScroll) {
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  function focusOsmMarker(index) {
    var marker = osmMarkers[index];
    if (!marker || !osmMapInstance) return;
    osmMapInstance.setView(marker.getLatLng(), Math.max(osmMapInstance.getZoom() || 0, 15), { animate: true });
    marker.openPopup();
    highlightOsmCard(index, true);
  }

  function renderOsmMap(payload) {
    if (!ensureOsmMap()) return;
    clearOsmMapLayers();

    var items = payload.results || [];
    var originLat = safeOsmNumber(payload.lat);
    var originLng = safeOsmNumber(payload.lng);
    if (originLat == null || originLng == null) return;

    var L = window.L;
    var originLatLng = L.latLng(originLat, originLng);
    var radiusM = safeOsmNumber(payload.radius_m) || 10000;
    var bounds = L.latLngBounds([originLatLng]);
    var hasMarker = false;

    osmRadiusCircle = L.circle(originLatLng, {
      radius: radiusM,
      color: "#14b8a6",
      weight: 1,
      opacity: 0.6,
      dashArray: "5 7",
      fillColor: "#14b8a6",
      fillOpacity: 0.045,
      interactive: false,
    }).addTo(osmMapInstance);

    osmOriginMarker = L.marker(originLatLng, {
      icon: L.divIcon({
        className: "osm-marker-wrap",
        html: '<div class="osm-origin-marker" title="Search location"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
      zIndexOffset: 500,
      keyboard: false,
    })
      .addTo(osmMarkerLayer)
      .bindPopup(
        '<div class="osm-popup"><strong class="osm-popup-title">Search location</strong>' +
          '<div class="osm-popup-address">' + esc(osmSearchLabel || originLat.toFixed(5) + ", " + originLng.toFixed(5)) + "</div></div>"
      );

    items.forEach(function (item, idx) {
      var lat = safeOsmNumber(item.lat);
      var lng = safeOsmNumber(item.lng);
      if (lat == null || lng == null) {
        osmMarkers.push(null);
        return;
      }
      var marker = L.marker([lat, lng], {
        icon: osmMarkerIcon(idx, item.type_label),
        title: item.name,
        riseOnHover: true,
      })
        .addTo(osmMarkerLayer || osmMapInstance)
        .bindPopup(osmPopupHtml(item, payload));

      marker.on("click", function () { highlightOsmCard(idx, true); });
      osmMarkers.push(marker);
      bounds.extend(marker.getLatLng());
      hasMarker = true;
    });

    if (items.length === 0 || !hasMarker) {
      osmMapInstance.setView(originLatLng, osmZoomForRadius(radiusM), { animate: false });
    } else {
      osmMapInstance.fitBounds(bounds, { padding: [34, 34], maxZoom: 15, animate: false });
    }
    window.setTimeout(function () {
      if (osmMapInstance) osmMapInstance.invalidateSize();
    }, 100);

    if (osmMapBadge) {
      osmMapBadge.textContent =
        items.length + " facilit" + (items.length === 1 ? "y" : "ies") +
        " · " + (radiusM / 1000) + " km radius";
    }
  }

  function renderOsmResults(payload) {
    osmLastPayload = payload;
    var items = payload.results || [];
    var radiusKm = (safeOsmNumber(payload.radius_m) || 0) / 1000;
    var label = osmSearchLabel || "selected area";

    if (osmStatus) {
      osmStatus.innerHTML =
        (payload.notice
          ? '<span class="mb-1 block font-semibold text-amber-300">' + esc(payload.notice) + "</span>"
          : "") +
        '<span class="font-semibold text-teal-300">' + items.length + " healthcare location" + (items.length === 1 ? "" : "s") + "</span>" +
        '<span class="text-slate-400"> within ' + esc(radiusKm) + " km · " + esc(label) +
        " · Source: " + esc(payload.source || "OpenStreetMap via Overpass API") + "</span>";
    }

    if (!items.length) {
      if (osmWorkspace) osmWorkspace.classList.remove("hidden");
      if (osmResults) {
        osmResults.innerHTML =
          '<div class="osm-empty">' +
            '<i data-lucide="map-pin-off" class="mx-auto h-8 w-8 text-slate-500"></i>' +
            "<h4>No healthcare facilities found</h4>" +
            "<p>" + esc(payload.message || "No healthcare locations were returned by OpenStreetMap for this area.") + "</p>" +
            '<p class="osm-empty-hint">Try a larger search radius, a different locality, or a nearby city.</p>' +
          "</div>";
      }
      renderOsmMap(payload);
      refreshIcons();
      return;
    }

    if (osmWorkspace) osmWorkspace.classList.remove("hidden");

    if (osmResults) {
      osmResults.innerHTML = items.map(function (item, idx) {
        var dirUrl = osmDirectionsUrl(item, payload);
        var osmUrl = safeHttpUrl(item.osm_url);
        var siteUrl = safeHttpUrl(item.website);
        var phone = (item.phone || "").trim();
        var phoneHref = phone ? "tel:" + phone.replace(/[^+\d]/g, "") : null;

        return (
          '<article class="doctor-card p-5" data-osm-index="' + idx + '" data-osm-id="' + esc(item.osm_id || "") + '">' +
            '<div class="flex flex-wrap items-start justify-between gap-2">' +
              '<div class="flex flex-wrap items-center gap-2">' +
                '<span class="grid h-6 w-6 place-items-center rounded-full bg-teal-400/20 text-[11px] font-bold text-teal-200">' + (idx + 1) + "</span>" +
                '<span class="pill text-[10px] border-sky-400/30 bg-sky-400/10 text-sky-200">' + esc(item.type_label || "Healthcare facility") + "</span>" +
              "</div>" +
              (item.dist_km != null ? '<span class="text-xs font-bold text-slate-200">' + esc(item.dist_km) + " km</span>" : "") +
            "</div>" +
            '<h4 class="display mt-3 text-base text-white">' + esc(item.name) + "</h4>" +
            (item.address
              ? '<p class="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-slate-300"><i data-lucide="map-pin" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500"></i><span>' + esc(item.address) + "</span></p>"
              : '<p class="mt-1.5 text-xs text-slate-500">Address not listed in OpenStreetMap</p>') +
            (phone
              ? '<p class="mt-1.5 text-xs text-slate-300"><b class="text-slate-400">Phone:</b> <a class="text-teal-300 hover:underline" href="' + esc(phoneHref) + '">' + esc(phone) + "</a></p>"
              : "") +
            (siteUrl
              ? '<p class="mt-1.5 break-all text-xs text-slate-300"><b class="text-slate-400">Website:</b> <a class="text-sky-300 hover:underline" target="_blank" rel="noopener noreferrer" href="' + esc(siteUrl) + '">' + esc(siteUrl) + "</a></p>"
              : "") +
            '<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">' +
              '<button type="button" class="btn btn-dark btn-sm" data-osm-focus="' + idx + '">Show on Map</button>' +
              (dirUrl
                ? '<a class="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer" href="' + esc(dirUrl) + '">Directions ↗</a>'
                : "") +
              (osmUrl
                ? '<a class="link ml-auto text-xs" target="_blank" rel="noopener noreferrer" href="' + esc(osmUrl) + '">View on OSM ↗</a>'
                : "") +
            "</div>" +
          "</article>"
        );
      }).join("");

      osmResults.querySelectorAll("[data-osm-focus]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          focusOsmMarker(parseInt(btn.dataset.osmFocus, 10));
        });
      });
    }

    renderOsmMap(payload);
    refreshIcons();
  }

  // ---------- Bundled nearby-area facilities (no live API required) ----------
  var osmAreaSelect = document.getElementById("osmAreaSelect");
  var osmAreaBtn = document.getElementById("osmAreaBtn");
  var osmAreas = [];
  var osmAreaAutoShown = false;
  // Only offer the bundled snapshot when the searched point is reasonably
  // close to a bundled area; otherwise the data would describe a different city.
  var OSM_BUNDLED_FALLBACK_KM = 75;

  function osmDistanceKm(lat1, lng1, lat2, lng2) {
    var toRad = Math.PI / 180;
    var dLat = (lat2 - lat1) * toRad;
    var dLng = (lng2 - lng1) * toRad;
    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function findOsmAreaByCoords(lat, lng) {
    var best = null;
    var bestKm = Infinity;
    osmAreas.forEach(function (area) {
      var areaLat = safeOsmNumber(area.lat);
      var areaLng = safeOsmNumber(area.lng);
      if (areaLat == null || areaLng == null) return;
      var km = osmDistanceKm(lat, lng, areaLat, areaLng);
      if (km < bestKm) {
        bestKm = km;
        best = area;
      }
    });
    return best && bestKm <= OSM_BUNDLED_FALLBACK_KM ? { area: best, distanceKm: bestKm } : null;
  }

  function findOsmAreaByQuery(query) {
    var q = String(query || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!q) return null;
    var exact = null;
    var partial = null;
    osmAreas.some(function (area) {
      var areaName = String(area.area || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      var cityName = String(area.city || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (q === areaName || q === cityName) {
        exact = area;
        return true;
      }
      if (!partial && (q.indexOf(cityName) !== -1 || cityName.indexOf(q) !== -1 ||
          q.indexOf(areaName) !== -1 || areaName.indexOf(q) !== -1)) {
        partial = area;
      }
      return false;
    });
    return exact || partial;
  }

  function osmAreaPayload(area, notice) {
    var results = (area.results || []).map(function (item) {
      return {
        osm_id: item.osm_id,
        name: item.name,
        type_label: item.type_label,
        address: item.address,
        phone: item.phone,
        website: item.website,
        lat: item.lat,
        lng: item.lng,
        dist_km: item.dist_km,
        osm_url: item.osm_url,
      };
    });
    return {
      ok: true,
      count: results.length,
      lat: area.lat,
      lng: area.lng,
      radius_m: area.radius_m || 4000,
      category: "all",
      results: results,
      source: "Bundled OpenStreetMap snapshot",
      message: null,
      notice: notice || null,
    };
  }

  function showOsmArea(areaId, shouldScroll) {
    var area = null;
    osmAreas.some(function (candidate) {
      if (candidate.id === areaId) {
        area = candidate;
        return true;
      }
      return false;
    });
    if (!area) return false;

    if (osmAreaSelect) osmAreaSelect.value = area.id;
    osmSearchLabel = area.area + ", " + area.city;
    showOsmError(null);
    setOsmLoading(false);
    if (osmWorkspace) osmWorkspace.classList.remove("hidden");
    renderOsmResults(osmAreaPayload(area));
    osmAreaAutoShown = true;
    if (shouldScroll && osmWorkspace) {
      osmWorkspace.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    return true;
  }

  // When the live Overpass API is busy/timed out, keep the location feature
  // usable by showing the closest bundled OSM snapshot (clearly labelled).
  function showOsmFallback(lat, lng, query, reason) {
    if (!osmAreas.length) return false;

    var match = null;
    if (lat != null && lng != null) {
      match = findOsmAreaByCoords(lat, lng);
    }
    if (!match) {
      var byQuery = findOsmAreaByQuery(query);
      if (byQuery && (lat == null || lng == null)) match = { area: byQuery, distanceKm: null };
    }
    if (!match) return false;

    var area = match.area;
    var distanceNote = match.distanceKm != null
      ? " (about " + Math.max(1, Math.round(match.distanceKm)) + " km from your search point)"
      : "";
    var notice =
      (reason || "The live Overpass API is temporarily busy") +
      " — showing bundled OpenStreetMap data for " + area.area + ", " + area.city +
      distanceNote + ". Pick another area above or retry for live results.";

    osmSearchLabel = area.area + ", " + area.city;
    showOsmError(null);
    setOsmLoading(false);
    if (osmWorkspace) osmWorkspace.classList.remove("hidden");
    renderOsmResults(osmAreaPayload(area, notice));
    osmAreaAutoShown = true;
    if (osmWorkspace) {
      osmWorkspace.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    return true;
  }

  function populateOsmAreas(data) {
    osmAreas = (data && data.areas) || [];
    if (!osmAreaSelect) return;
    if (!osmAreas.length) {
      osmAreaSelect.innerHTML = '<option value="">No bundled areas available</option>';
      return;
    }

    var groups = {};
    var order = [];
    osmAreas.forEach(function (area) {
      if (!groups[area.city]) {
        groups[area.city] = [];
        order.push(area.city);
      }
      groups[area.city].push(area);
    });

    var html = '<option value="">Choose a nearby area…</option>';
    order.forEach(function (city) {
      html += '<optgroup label="' + esc(city) + '">';
      groups[city].forEach(function (area) {
        html +=
          '<option value="' + esc(area.id) + '">' + esc(area.area) +
          " (" + area.results.length + " facilities)</option>";
      });
      html += "</optgroup>";
    });
    osmAreaSelect.innerHTML = html;
    osmAreaSelect.value = osmAreas[0].id;
    window._ndOsmAutoShowArea();
  }

  window._ndOsmAutoShowArea = function () {
    if (osmAreaAutoShown || osmLastPayload || !osmAreas.length) return;
    var panel = document.getElementById("panel-doctors");
    if (!panel || panel.classList.contains("hidden")) return;
    var id = (osmAreaSelect && osmAreaSelect.value) || osmAreas[0].id;
    showOsmArea(id, false);
  };

  osmAreaSelect && osmAreaSelect.addEventListener("change", function () {
    if (osmAreaSelect.value) showOsmArea(osmAreaSelect.value, true);
  });

  osmAreaBtn && osmAreaBtn.addEventListener("click", function () {
    if (!osmAreaSelect || !osmAreaSelect.value) {
      showOsmError("Choose a nearby area from the list to show its healthcare facilities.");
      return;
    }
    showOsmArea(osmAreaSelect.value, true);
  });

  fetch("/static/data/healthcare_areas.json", { headers: { Accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("area data unavailable");
      return response.json();
    })
    .then(populateOsmAreas)
    .catch(function () {
      if (osmAreaSelect) {
        osmAreaSelect.innerHTML = '<option value="">Nearby area list unavailable</option>';
      }
    });

  function readOsmJson(response) {
    return response.json().catch(function () { return {}; }).then(function (data) {
      return { status: response.status, data: data || {} };
    });
  }

  function runOsmSearch() {
    showOsmError(null);
    ensureOsmMap();

    var query = osmLocation ? osmLocation.value.trim() : "";
    var category = (osmCategory && osmCategory.value) || "all";
    var radius = parseInt((osmRadius && osmRadius.value) || "10000", 10);
    if (!Number.isFinite(radius)) radius = 10000;

    if (!osmActiveCoords && query.length < 2) {
      showOsmError('Please enter a city, area, locality or address (at least 2 characters), or use "Use My Current Location".');
      osmLocation && osmLocation.focus();
      return;
    }

    if (osmRequestController) osmRequestController.abort();
    var controller = new AbortController();
    osmRequestController = controller;
    var timeoutId = window.setTimeout(function () { controller.abort(); }, 115000);

    var coordsPromise;
    var resolvedCoords = osmActiveCoords
      ? { lat: osmActiveCoords.lat, lng: osmActiveCoords.lng }
      : null;
    if (osmActiveCoords) {
      coordsPromise = Promise.resolve({
        lat: osmActiveCoords.lat,
        lng: osmActiveCoords.lng,
        display_name: "Current device location",
      });
    } else {
      setOsmLoading(true, 'Locating "' + query + '" with OpenStreetMap Nominatim…');
      coordsPromise = fetch(
        "/api/wellness/osm/geocode?q=" + encodeURIComponent(query),
        { signal: controller.signal, headers: { Accept: "application/json" } }
      )
        .then(readOsmJson)
        .then(function (res) {
          if (!res.data.ok) {
            var err = new Error(res.data.error || "That location could not be found.");
            err.userMessage = res.data.error || "That location could not be found. Try a different city, area or postcode.";
            throw err;
          }
          return res.data;
        });
    }

    coordsPromise
      .then(function (geo) {
        var lat = safeOsmNumber(geo.lat);
        var lng = safeOsmNumber(geo.lng);
        if (lat == null || lng == null || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          var invalid = new Error("The geocoding service returned invalid coordinates.");
          invalid.userMessage = "The searched location returned invalid coordinates. Please try a different location.";
          throw invalid;
        }

        osmSearchLabel = geo.display_name || query || "selected area";
        if (osmActiveCoords) osmSearchLabel = "Current device location";
        resolvedCoords = { lat: lat, lng: lng };

        var cacheKey = lat.toFixed(4) + "," + lng.toFixed(4) + "|" + radius + "|" + category;
        var cached = osmResponseCache[cacheKey];
        if (cached && Date.now() - cached.ts < OSM_SEARCH_TTL) {
          setOsmLoading(false);
          renderOsmResults(cached.payload);
          return null;
        }

        setOsmLoading(true, "Searching hospitals, clinics and doctors via Overpass API… public servers can take a minute.");
        return fetch(
          "/api/wellness/osm/search?lat=" + encodeURIComponent(lat) +
            "&lng=" + encodeURIComponent(lng) +
            "&radius=" + encodeURIComponent(radius) +
            "&category=" + encodeURIComponent(category),
          { signal: controller.signal, headers: { Accept: "application/json" } }
        )
          .then(readOsmJson)
          .then(function (res) {
            if (!res.data.ok) {
              var err = new Error(res.data.error || "The healthcare search could not be completed.");
              err.userMessage = res.data.error || "The healthcare search could not be completed. Please try again.";
              throw err;
            }
            if (osmWorkspace) osmWorkspace.classList.remove("hidden");
            if (osmMapEl) osmMapEl.classList.remove("hidden");
            renderOsmResults(res.data);
            osmResponseCache[cacheKey] = { ts: Date.now(), payload: res.data };
            return null;
          });
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") {
          if (osmRequestController === controller) {
            var aborted = showOsmFallback(
              resolvedCoords ? resolvedCoords.lat : null,
              resolvedCoords ? resolvedCoords.lng : null,
              query,
              "The live Overpass API timed out or was busy"
            );
            if (!aborted) {
              showOsmError("The search timed out or was cancelled. OpenStreetMap services may be busy — please try again or pick a Nearby Area above.");
            }
          }
          return;
        }
        var reason = (err && (err.userMessage || err.message)) || "Unable to complete the location search.";
        var recovered = showOsmFallback(
          resolvedCoords ? resolvedCoords.lat : null,
          resolvedCoords ? resolvedCoords.lng : null,
          query,
          reason
        );
        if (!recovered) {
          showOsmError(reason + " You can still pick a Nearby Area above for instant bundled results.");
          if (osmStatus) osmStatus.textContent = "";
        }
      })
      .finally(function () {
        window.clearTimeout(timeoutId);
        if (osmRequestController === controller) {
          osmRequestController = null;
          setOsmLoading(false);
        }
      });
  }

  osmForm && osmForm.addEventListener("submit", function (e) {
    e.preventDefault();
    runOsmSearch();
  });

  osmLocation && osmLocation.addEventListener("input", function () {
    var val = osmLocation.value.trim();
    if (osmClearBtn) osmClearBtn.classList.toggle("hidden", !val);
    if (val && osmActiveCoords) setOsmCoordsMode(null);
  });

  osmClearBtn && osmClearBtn.addEventListener("click", function () {
    if (osmLocation) {
      osmLocation.value = "";
      osmLocation.focus();
    }
    setOsmCoordsMode(null);
    osmClearBtn.classList.add("hidden");
    showOsmError(null);
  });

  osmManualBtn && osmManualBtn.addEventListener("click", function () {
    setOsmCoordsMode(null);
    osmLocation && osmLocation.focus();
  });

  osmGeoBtn && osmGeoBtn.addEventListener("click", function () {
    showOsmError(null);
    if (!navigator.geolocation) {
      showOsmError("Geolocation is not supported by this browser. Please enter a city, area or postcode manually.");
      osmLocation && osmLocation.focus();
      return;
    }
    if (!window.isSecureContext && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      showOsmError("Browser location requires HTTPS or localhost. Please enter a city, area or postcode manually.");
      osmLocation && osmLocation.focus();
      return;
    }

    setOsmLoading(true, "Requesting browser location permission…");
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        setOsmCoordsMode({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        osmSearchLabel = "Current device location";
        runOsmSearch();
      },
      function (err) {
        setOsmLoading(false);
        var msg = "Unable to retrieve your current location. Please enter a city, area or postcode manually.";
        if (err && err.code === 1) msg = "Location permission was denied. Please enter a city, area or postcode manually.";
        else if (err && err.code === 2) msg = "Your device location is currently unavailable. Please enter a city, area or postcode manually.";
        else if (err && err.code === 3) msg = "The location request timed out. Please try again or enter a location manually.";
        showOsmError(msg);
        osmLocation && osmLocation.focus();
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  });

  // Specialist guide cards prefill the closest matching OSM category.
  var specialistOsmCategory = {
    neurologist: "neurologist",
    neurosurgeon: "neurosurgeon",
    neuro_oncologist: "neuro_oncologist",
    radiologist: "all",
    general_physician: "doctor",
  };
  document.querySelectorAll("[data-prefill-specialty]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mapped = specialistOsmCategory[btn.dataset.prefillSpecialty];
      if (mapped && osmCategory) osmCategory.value = mapped;
      ensureOsmMap();
      document.getElementById("doctorFinderCard") &&
        document.getElementById("doctorFinderCard").scrollIntoView({ behavior: "smooth" });
      if (osmActiveCoords) runOsmSearch();
      else osmLocation && osmLocation.focus();
    });
  });

  if (osmStatus) osmStatus.setAttribute("aria-live", "polite");
  if (osmResults) osmResults.setAttribute("aria-live", "polite");
  var doctorPanel = document.getElementById("panel-doctors");
  if (doctorPanel && !doctorPanel.classList.contains("hidden")) ensureOsmMap();

  // Initial render
  renderCharts();
  refreshIcons();
})();
