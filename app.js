// StudyEarth · 地球探索者 — 升级版核心交互、双互动课堂、14 题测验与 4 款多关卡地理游戏引擎

(() => {
  const DATA = window.STUDYEARTH_DATA;
  const STORAGE_KEY = "studyearth_progress_v1";

  const defaultState = {
    xp: 0,
    completedLessons: [],
    quizBest: null,
    wrongIds: [],
    spotterBest: 0,
    landformBest: 0,
    pinBest: null,
    commanderBest: 0
  };

  let state = loadState();
  let activeTrails = { trailA: false, trailB: false };
  let selectedFeatureId = "peak";
  let selectedFlightId = DATA.flightRoutes[0].id;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      return { ...defaultState, ...JSON.parse(raw) };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    renderHeaderAndHeroStats();
    renderRoadmap();
    updateLessonMarkBtns();
  }

  function addXp(amount) {
    state.xp += amount;
    saveState();
  }

  function getRank(xp) {
    let current = DATA.ranks[0];
    for (const r of DATA.ranks) {
      if (xp >= r.minXp) current = r;
    }
    return current;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function renderHeaderAndHeroStats() {
    const rank = getRank(state.xp);
    document.getElementById("rankBadge").textContent = rank.badge;
    document.getElementById("rankTitle").textContent = rank.title;
    document.getElementById("xpDisplay").textContent = `${state.xp} XP`;

    const totalItems = DATA.roadmap.reduce((sum, s) => sum + s.items.length, 0);
    document.getElementById("heroCompletedCount").textContent = `${state.completedLessons.length} / ${totalItems}`;
    document.getElementById("heroQuizBest").textContent =
      state.quizBest === null ? "未挑战" : `${state.quizBest} / ${DATA.quizQuestions.length}`;
    document.getElementById("heroPinBest").textContent =
      state.pinBest === null ? "未挑战" : `${state.pinBest} 分`;
    document.getElementById("wrongCount").textContent = String(state.wrongIds.length);
  }

  /* ==================== 顶部导航与课堂/游戏切换 ==================== */
  function switchTab(tabName) {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const match = panel.dataset.panel === tabName;
      panel.hidden = !match;
      panel.classList.toggle("is-active", match);
    });
  }

  function switchLesson(lessonId) {
    document.querySelectorAll("[data-lesson]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.lesson === lessonId);
    });
    document.getElementById("lesson-1-1").hidden = lessonId !== "1.1";
    document.getElementById("lesson-1-2").hidden = lessonId !== "1.2";
  }

  function switchGame(gameId) {
    document.querySelectorAll("[data-game]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.game === gameId);
    });
    document.querySelectorAll(".game-pane").forEach((pane) => {
      const match = pane.id === `game-${gameId}`;
      pane.hidden = !match;
      pane.classList.toggle("is-active", match);
    });
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.jumpTab);
      const panel = document.querySelector(`[data-panel="${btn.dataset.jumpTab}"]`);
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.querySelectorAll("[data-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => switchLesson(btn.dataset.lesson));
  });

  document.querySelectorAll("[data-game]").forEach((btn) => {
    btn.addEventListener("click", () => switchGame(btn.dataset.game));
  });

  /* ==================== 原生设置对话框 & 3 态主题控制 ==================== */
  const settingsDialog = document.getElementById("settingsDialog");
  const openSettingsBtn = document.getElementById("openSettingsBtn");
  const themeMeta = document.querySelector('meta[name="color-scheme"]');
  const systemThemeHint = document.getElementById("systemThemeHint");
  const mediaDark = window.matchMedia("(prefers-color-scheme: dark)");

  function updateSystemHint() {
    if (systemThemeHint) {
      systemThemeHint.textContent = mediaDark.matches ? "（当前系统：深色）" : "（当前系统：浅色）";
    }
  }

  function syncThemeRadios() {
    let stored = null;
    try {
      stored = localStorage.getItem("color-scheme");
    } catch (_) {}
    const current = stored === "light" || stored === "dark" ? stored : "system";
    document.querySelectorAll('input[name="themeChoice"]').forEach((radio) => {
      radio.checked = radio.value === current;
    });
    themeMeta.content = stored ?? "light dark";
    updateSystemHint();
  }

  document.querySelectorAll('input[name="themeChoice"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const val = radio.value;
      try {
        if (val === "system") {
          localStorage.removeItem("color-scheme");
        } else {
          localStorage.setItem("color-scheme", val);
        }
      } catch (_) {}
      themeMeta.content = val === "system" ? "light dark" : val;
    });
  });

  window.addEventListener("storage", (e) => {
    if (e.key === "color-scheme") syncThemeRadios();
  });
  mediaDark.addEventListener("change", updateSystemHint);

  openSettingsBtn.addEventListener("click", () => {
    syncThemeRadios();
    settingsDialog.showModal();
  });

  settingsDialog.addEventListener("close", () => {
    settingsDialog.returnValue = "";
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    settingsDialog.addEventListener("pointerdown", (e) => {
      pressedOutside = outside(e, settingsDialog);
    });
    settingsDialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e, settingsDialog)) settingsDialog.close();
    });
  }

  document.getElementById("resetProgressBtn").addEventListener("click", () => {
    state = { ...defaultState };
    saveState();
    initQuiz("all");
    initSpotterGame("level1");
    initLandformGame();
    initPinpointGame("global");
    initCommanderGame();
    settingsDialog.close();
  });

  /* ==================== 课堂 1.1: 等高线实验室 ==================== */
  function renderProfileSvg(seriesList, highlightIndex = null) {
    const svg = document.getElementById("profileSvg");
    const W = 360;
    const H = 145;
    const padL = 34;
    const padR = 14;
    const padT = 16;
    const padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minElev = 80;
    const maxElev = 580;

    const toY = (v) => padT + plotH - ((v - minElev) / (maxElev - minElev)) * plotH;

    let grid = "";
    [100, 300, 500].forEach((m) => {
      const y = toY(m);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="3 3"/>`;
      grid += `<text x="${padL - 5}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6">${m}m</text>`;
    });

    let shapes = "";
    seriesList.forEach((s) => {
      const pts = s.values.map((v, i) => {
        const x = padL + (i / (s.values.length - 1)) * plotW;
        return [x, toY(v)];
      });
      const lineD = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
      const areaD = `${lineD} L ${pts[pts.length - 1][0].toFixed(1)} ${H - padB} L ${pts[0][0].toFixed(1)} ${H - padB} Z`;

      if (seriesList.length === 1) {
        shapes += `<path d="${areaD}" fill="${s.color}" fill-opacity="0.18"/>`;
      }
      shapes += `<path d="${lineD}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${s.dashed ? 'stroke-dasharray="6 4"' : ""}/>`;

      if (highlightIndex !== null && pts[highlightIndex]) {
        const [hx, hy] = pts[highlightIndex];
        shapes += `<circle cx="${hx}" cy="${hy}" r="6" fill="${s.color}" stroke="#FFFFFF" stroke-width="2"/>`;
      }
    });

    svg.innerHTML = `${grid}${shapes}<text x="${W / 2}" y="${H - 4}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.6">水平距离剖面 →</text>`;
  }

  function selectFeature(id) {
    selectedFeatureId = id;
    const f = DATA.contourFeatures[id];
    if (!f) return;

    document.querySelectorAll("#contourLabSvg .hotspot").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.feature === id);
    });
    document.querySelectorAll("[data-feature-btn]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.featureBtn === id);
    });

    document.getElementById("featureMnemonic").textContent = f.mnemonic;
    document.getElementById("featureElevation").textContent = f.elevation;
    document.getElementById("featureTitle").textContent = f.name;
    document.getElementById("featureEn").textContent = f.en;
    document.getElementById("featureSummary").textContent = f.summary;
    document.getElementById("featureTip").textContent = f.travelTip;
    document.getElementById("featureExample").textContent = f.example;

    if (!activeTrails.trailA && !activeTrails.trailB) {
      document.getElementById("profileNote").textContent = f.mnemonic;
      renderProfileSvg([{ values: f.profile, color: f.color }], f.highlightIndex);
    }
  }

  function renderTrailComparison() {
    const aOn = activeTrails.trailA;
    const bOn = activeTrails.trailB;
    document.getElementById("svgTrailA").hidden = !aOn;
    document.getElementById("svgTrailB").hidden = !bOn;
    document.getElementById("toggleTrailABtn").classList.toggle("is-active", aOn);
    document.getElementById("toggleTrailBBtn").classList.toggle("is-active", bOn);

    if (!aOn && !bOn) {
      selectFeature(selectedFeatureId);
      return;
    }

    document.querySelectorAll("#contourLabSvg .hotspot").forEach((el) => el.classList.remove("is-selected"));
    document.querySelectorAll("[data-feature-btn]").forEach((btn) => btn.classList.remove("is-active"));

    const series = [];
    if (aOn) series.push({ values: DATA.trails.trailA.profile, color: DATA.trails.trailA.color, dashed: true });
    if (bOn) series.push({ values: DATA.trails.trailB.profile, color: DATA.trails.trailB.color, dashed: false });

    const activeTrail = aOn && !bOn ? DATA.trails.trailA : !aOn && bOn ? DATA.trails.trailB : null;
    if (activeTrail) {
      document.getElementById("featureMnemonic").textContent = activeTrail.badge;
      document.getElementById("featureElevation").textContent = `${activeTrail.distance} · ${activeTrail.ascent}`;
      document.getElementById("featureTitle").textContent = activeTrail.name;
      document.getElementById("featureEn").textContent = activeTrail.difficulty;
      document.getElementById("featureSummary").textContent = activeTrail.desc;
      document.getElementById("featureTip").textContent = aOn
        ? "短距离大爬升对膝盖和心肺要求极高，建议携带登山杖并控制配速，不建议带老人小孩尝试。"
        : "盘山缓坡利用“之”字形走法拉长水平距离来换取平缓坡度，非常适合家庭出游和边走边拍照。";
      document.getElementById("featureExample").textContent = aOn
        ? "华山千尺幢 / 泰山十八盘（密等高线直攀）"
        : "阿尔卑斯观景盘山步道 / 多数景区无障碍缓坡道";
      document.getElementById("profileNote").textContent = `${activeTrail.distance} 爬升曲线`;
    } else {
      document.getElementById("featureMnemonic").textContent = "疏缓密陡 · 双线对比";
      document.getElementById("featureElevation").textContent = "同为 +420m 爬升";
      document.getElementById("featureTitle").textContent = "路线 A (2km 陡) vs 路线 B (4.2km 缓)";
      document.getElementById("featureEn").textContent = "红虚线快速拉升，青绿线平缓爬坡";
      document.getElementById("featureSummary").textContent =
        "两者终点高度相同，但红虚线在极短水平距离内剧烈抬升（密等高线），青绿线用更长盘山距离把坡度摊平（疏等高线）。";
      document.getElementById("featureTip").textContent =
        "规划徒步路线时，“水平公里数”会骗人！务必把距离和累计爬升放在一起看，等高线越疏越轻松。";
      document.getElementById("featureExample").textContent = "同一座山常同时存在「索道/盘山公路（疏）」与「野路冲顶线（密）」";
      document.getElementById("profileNote").textContent = "红虚线=A陡坡 / 绿实线=B缓坡";
    }
    renderProfileSvg(series);
  }

  document.querySelectorAll("#contourLabSvg .hotspot").forEach((el) => {
    const activate = () => {
      activeTrails.trailA = false;
      activeTrails.trailB = false;
      renderTrailComparison();
      selectFeature(el.dataset.feature);
    };
    el.addEventListener("click", activate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  document.querySelectorAll("[data-feature-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTrails.trailA = false;
      activeTrails.trailB = false;
      renderTrailComparison();
      selectFeature(btn.dataset.featureBtn);
    });
  });

  document.getElementById("toggleTrailABtn").addEventListener("click", () => {
    activeTrails.trailA = !activeTrails.trailA;
    renderTrailComparison();
  });

  document.getElementById("toggleTrailBBtn").addEventListener("click", () => {
    activeTrails.trailB = !activeTrails.trailB;
    renderTrailComparison();
  });

  const scaleSlider = document.getElementById("scaleSlider");
  function renderScalePreset() {
    const p = DATA.scalePresets[Number(scaleSlider.value)] || DATA.scalePresets[0];
    document.getElementById("scaleLabel").textContent = p.label;
    document.getElementById("scaleTag").textContent = p.tag;
    document.getElementById("scaleEq").textContent = p.cmEquals;
    document.getElementById("scaleSee").textContent = p.see;
    document.getElementById("scaleUse").textContent = p.useCase;
  }
  scaleSlider.addEventListener("input", renderScalePreset);

  const markLesson1Btn = document.getElementById("markLesson1Btn");
  const markLesson2Btn = document.getElementById("markLesson2Btn");

  function updateLessonMarkBtns() {
    const d1 = state.completedLessons.includes("1.1");
    markLesson1Btn.textContent = d1 ? "✅ 已掌握 1.1（点击可取消）" : "☑️ 标记 1.1 已掌握 (+40 XP)";
    const d2 = state.completedLessons.includes("1.2");
    markLesson2Btn.textContent = d2 ? "✅ 已掌握 1.2（点击可取消）" : "☑️ 标记 1.2 已掌握 (+40 XP)";
  }

  markLesson1Btn.addEventListener("click", () => toggleLessonDone("1.1", 40));
  markLesson2Btn.addEventListener("click", () => toggleLessonDone("1.2", 40));

  function toggleLessonDone(id, xp) {
    const idx = state.completedLessons.indexOf(id);
    if (idx === -1) {
      state.completedLessons.push(id);
      state.xp += xp;
    } else {
      state.completedLessons.splice(idx, 1);
      state.xp = Math.max(0, state.xp - xp);
    }
    saveState();
  }

  /* ==================== 课堂 1.2: 大圆航线与时区实验室 ==================== */
  function lonLatToSvg(lon, lat) {
    return [((lon + 180) / 360) * 1000, ((90 - lat) / 180) * 500];
  }

  // 真实球面 SLERP 计算大圆航线点（自动处理跨越 ±180° 日期变更线分段）
  function computeGreatCirclePaths(from, to, steps = 48) {
    const toRad = (d) => (d * Math.PI) / 180;
    const toDeg = (r) => (r * 180) / Math.PI;
    const toVec = (lat, lon) => {
      const la = toRad(lat);
      const lo = toRad(lon);
      return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
    };
    const v1 = toVec(from.lat, from.lon);
    const v2 = toVec(to.lat, to.lon);
    const dot = Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
    const omega = Math.acos(dot);
    const sinO = Math.sin(omega) || 1;

    const segments = [[]];
    let prevLon = null;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w1 = Math.sin((1 - t) * omega) / sinO;
      const w2 = Math.sin(t * omega) / sinO;
      const x = w1 * v1[0] + w2 * v2[0];
      const y = w1 * v1[1] + w2 * v2[1];
      const z = w1 * v1[2] + w2 * v2[2];
      const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
      const lon = toDeg(Math.atan2(y, x));
      if (prevLon !== null && Math.abs(lon - prevLon) > 180) {
        segments.push([]);
      }
      segments[segments.length - 1].push(lonLatToSvg(lon, lat));
      prevLon = lon;
    }
    return segments
      .filter((seg) => seg.length > 1)
      .map((seg) => seg.map(([x, y], idx) => `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" "));
  }

  function initFlightLab() {
    // 复用世界地图底图，避免重复维护轮廓
    const baseSvg = document.getElementById("worldMapSvg");
    const flightSvg = document.getElementById("flightLabSvg");
    flightSvg.innerHTML = baseSvg.innerHTML.replace('id="pinOverlay"', 'id="flightOverlay"');

    const pillWrap = document.getElementById("flightRouteBtns");
    pillWrap.innerHTML = "";
    DATA.flightRoutes.forEach((route) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn";
      btn.dataset.flightId = route.id;
      btn.textContent = `✈️ ${route.name.split("（")[0]}`;
      btn.addEventListener("click", () => selectFlightRoute(route.id));
      pillWrap.appendChild(btn);
    });

    document.getElementById("depHourSlider").addEventListener("input", updateFlightClocks);
    selectFlightRoute(selectedFlightId);
  }

  function selectFlightRoute(id) {
    selectedFlightId = id;
    const r = DATA.flightRoutes.find((item) => item.id === id) || DATA.flightRoutes[0];
    document.querySelectorAll("[data-flight-id]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.flightId === r.id);
    });

    const savedKm = r.flatLineKm - r.greatCircleKm;
    document.getElementById("flightMapTitle").textContent = r.name;
    document.getElementById("flightSavingBadge").textContent = `大圆弧线省下约 ${savedKm.toLocaleString()} km`;
    document.getElementById("flightDistanceStat").textContent = `${r.greatCircleKm.toLocaleString()} km`;
    document.getElementById("flightInsight").textContent = r.insight;
    document.getElementById("flightTip").textContent = r.travelTip;
    document.getElementById("flightJetNote").textContent = r.jetStreamNote;

    // 耗时柱条
    const maxH = 16;
    document.getElementById("jetOutBar").style.width = `${Math.min(100, (r.outboundHours / maxH) * 100)}%`;
    document.getElementById("jetRetBar").style.width = `${Math.min(100, (r.returnHours / maxH) * 100)}%`;
    document.getElementById("jetOutVal").textContent = `${r.outboundHours}h`;
    document.getElementById("jetRetVal").textContent = `${r.returnHours}h`;

    // 绘制大圆弧线与平面直线
    const [fx, fy] = lonLatToSvg(r.from.lon, r.from.lat);
    const [tx, ty] = lonLatToSvg(r.to.lon, r.to.lat);
    const arcPaths = computeGreatCirclePaths(r.from, r.to)
      .map((d) => `<path d="${d}" fill="none" stroke="#C85A32" stroke-width="3.6" stroke-linecap="round"/>`)
      .join("");

    document.getElementById("flightOverlay").innerHTML = `
      <line x1="${fx.toFixed(1)}" y1="${fy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"
            stroke="#526270" stroke-width="2" stroke-dasharray="6 6" opacity="0.72"/>
      ${arcPaths}
      <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="7" fill="#1B6B68" stroke="#FFFFFF" stroke-width="2.2"/>
      <text x="${Math.min(890, fx + 10).toFixed(1)}" y="${Math.max(20, fy - 8).toFixed(1)}"
            font-size="12" font-weight="800" fill="#18242E" stroke="#FFFFFF" stroke-width="3" paint-order="stroke">${r.from.name}</text>
      <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="7" fill="#C85A32" stroke="#FFFFFF" stroke-width="2.2"/>
      <text x="${Math.min(890, tx + 10).toFixed(1)}" y="${Math.max(20, ty - 8).toFixed(1)}"
            font-size="12" font-weight="800" fill="#18242E" stroke="#FFFFFF" stroke-width="3" paint-order="stroke">${r.to.name}</text>
    `;

    updateFlightClocks();
  }

  function updateFlightClocks() {
    const r = DATA.flightRoutes.find((item) => item.id === selectedFlightId) || DATA.flightRoutes[0];
    const depHour = Number(document.getElementById("depHourSlider").value);
    const pad = (n) => String(n).padStart(2, "0");

    const fmtUtc = (u) => `UTC${u >= 0 ? `+${u}` : u}`;
    document.getElementById("tzFromCity").textContent = `${r.from.name.split(" ")[0]} (${fmtUtc(r.from.utc)})`;
    document.getElementById("tzToCity").textContent = `${r.to.name.split(" ")[0]} (${fmtUtc(r.to.utc)})`;
    document.getElementById("tzFromTime").textContent = `${pad(depHour)}:00`;
    document.getElementById("tzDurationBadge").textContent = `${r.outboundHours}h`;

    const totalMins = Math.round((depHour + r.outboundHours + (r.to.utc - r.from.utc)) * 60);
    const dayShift = Math.floor(totalMins / 1440);
    const remMins = ((totalMins % 1440) + 1440) % 1440;
    const arrH = Math.floor(remMins / 60);
    const arrM = remMins % 60;

    const shiftText = dayShift === 0 ? "当地时间 · 同一天落地！" : dayShift > 0 ? `当地时间 · 次日 (+${dayShift}天)` : `当地时间 · 前一天 (${dayShift}天)`;
    document.getElementById("tzToTime").textContent = `${pad(arrH)}:${pad(arrM)}`;
    document.getElementById("tzDayShift").textContent = shiftText;
  }

  /* ==================== 游戏 1：地形雷达大挑战（双关卡地图！） ==================== */
  let currentSpotterLevel = "level1";
  let spotterDeck = [];
  let spotterIdx = 0;
  let spotterScore = 0;
  let spotterCombo = 0;
  let spotterLocked = false;

  const LEVEL2_ISLAND_SVG = `
    <defs>
      <radialGradient id="s2Ocean" cx="50%" cy="50%" r="70%">
        <stop offset="0%" stop-color="#CBE7F2"/><stop offset="100%" stop-color="#9ACCE0"/>
      </radialGradient>
      <radialGradient id="s2Lake" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#1E8BB8"/><stop offset="100%" stop-color="#125575"/>
      </radialGradient>
    </defs>
    <rect width="640" height="430" rx="16" fill="url(#s2Ocean)"/>
    <text x="24" y="34" font-size="12" font-weight="700" fill="#184C66">🌊 火山海岛半岛地形图 (等高距 100m)</text>
    <!-- 海岸线 0m (陆地底色) -->
    <path d="M 78 240 C 78 138, 162 72, 290 66 C 430 60, 560 112, 574 222 C 584 304, 520 368, 412 362 C 332 358, 286 382, 198 370 C 118 358, 78 308, 78 240 Z"
          class="map-paper" stroke="#4D8CA8" stroke-width="2.5"/>
    <!-- 100m：西北海湾极其稀疏，南岸急剧贴海重合 -->
    <path d="M 118 245 C 122 152, 182 104, 295 98 C 415 92, 522 135, 535 225 C 544 295, 495 348, 405 352 C 335 355, 292 346, 232 332 C 174 318, 115 292, 118 245 Z"
          class="contour-line contour-100"/>
    <text x="142" y="138" class="contour-val">100m</text>
    <!-- 200m：左上突出成山脊，下中凹入成溪谷，南岸贴近 100m -->
    <path d="M 148 210 C 172 158, 215 128, 300 124 C 402 120, 498 156, 512 228 C 522 288, 478 338, 400 344 C 350 348, 315 290, 292 276 C 272 292, 238 320, 194 302 C 154 286, 134 242, 148 210 Z"
          class="contour-line contour-200"/>
    <!-- 300m & 400m（南岸海蚀悬崖多线重叠！） -->
    <path d="M 206 218 C 212 162, 260 144, 330 144 C 412 144, 480 175, 494 232 C 504 286, 466 332, 398 338 C 354 342, 326 270, 296 254 C 266 266, 200 264, 206 218 Z"
          class="contour-line contour-300"/>
    <!-- 中央火山口湖（外高 400m，内低 310m） -->
    <ellipse cx="290" cy="206" rx="52" ry="42" class="contour-line contour-400"/>
    <ellipse cx="290" cy="206" rx="34" ry="26" class="contour-line contour-basin-rim" stroke-dasharray="4 3"/>
    <ellipse cx="290" cy="206" rx="22" ry="16" fill="url(#s2Lake)"/>
    <text x="290" y="210" text-anchor="middle" font-size="10" font-weight="700" fill="#FFFFFF">310m</text>
    <!-- 东侧火山主峰 680m（外低内高） -->
    <ellipse cx="436" cy="222" rx="46" ry="38" class="contour-line contour-400"/>
    <ellipse cx="436" cy="222" rx="26" ry="20" class="contour-line contour-500"/>
    <polygon points="436,214 442,226 430,226" fill="#C85A32"/>
    <text x="436" y="239" text-anchor="middle" class="contour-peak-label">680m</text>
    <!-- 南岸海蚀悬崖红线 -->
    <path d="M 384 344 C 425 344, 468 334, 496 312" fill="none" stroke="#D64545" stroke-width="4.2" stroke-linecap="round"/>
    <!-- 入海山谷溪流 -->
    <path d="M 292 222 C 294 260, 298 308, 304 374" fill="none" stroke="#1E88B5" stroke-width="4" stroke-linecap="round"/>
    <!-- 西北熔岩山脊虚线 -->
    <path d="M 244 198 C 204 188, 168 186, 134 196" fill="none" stroke="#C59B43" stroke-width="2.5" stroke-dasharray="6 4"/>
    <!-- 6 个隐藏雷达点 -->
    <g class="hotspot" data-feature="crater" tabindex="0" role="button"><circle cx="290" cy="186" r="19" class="hotspot-pulse"/><circle cx="290" cy="186" r="12" class="hotspot-dot" style="--dot:#C85A32"/><text x="290" y="190" text-anchor="middle" class="hotspot-num">A</text></g>
    <g class="hotspot" data-feature="island_peak" tabindex="0" role="button"><circle cx="436" cy="202" r="19" class="hotspot-pulse"/><circle cx="436" cy="202" r="12" class="hotspot-dot" style="--dot:#C85A32"/><text x="436" y="206" text-anchor="middle" class="hotspot-num">B</text></g>
    <g class="hotspot" data-feature="sea_cliff" tabindex="0" role="button"><circle cx="445" cy="336" r="19" class="hotspot-pulse"/><circle cx="445" cy="336" r="12" class="hotspot-dot" style="--dot:#C85A32"/><text x="445" y="340" text-anchor="middle" class="hotspot-num">C</text></g>
    <g class="hotspot" data-feature="gentle_bay" tabindex="0" role="button"><circle cx="116" cy="306" r="19" class="hotspot-pulse"/><circle cx="116" cy="306" r="12" class="hotspot-dot" style="--dot:#C85A32"/><text x="116" y="310" text-anchor="middle" class="hotspot-num">D</text></g>
    <g class="hotspot" data-feature="lava_ridge" tabindex="0" role="button"><circle cx="152" cy="196" r="19" class="hotspot-pulse"/><circle cx="152" cy="196" r="12" class="hotspot-dot" style="--dot:#C85A32"/><text x="152" y="200" text-anchor="middle" class="hotspot-num">E</text></g>
    <g class="hotspot" data-feature="creek_valley" tabindex="0" role="button"><circle cx="298" cy="296" r="19" class="hotspot-pulse"/><circle cx="298" cy="296" r="12" class="hotspot-dot" style="--dot:#C85A32"/><text x="298" y="300" text-anchor="middle" class="hotspot-num">F</text></g>
  `;

  function buildSpotterMap(levelId) {
    const dstSvg = document.getElementById("spotterSvg");
    if (levelId === "level2") {
      dstSvg.innerHTML = LEVEL2_ISLAND_SVG;
    } else {
      const srcSvg = document.getElementById("contourLabSvg");
      dstSvg.innerHTML = srcSvg.innerHTML
        .replaceAll('id="waterGrad"', 'id="spotterWaterGrad"')
        .replaceAll("url(#waterGrad)", "url(#spotterWaterGrad)")
        .replaceAll('id="lakeGrad"', 'id="spotterLakeGrad"')
        .replaceAll("url(#lakeGrad)", "url(#spotterLakeGrad)")
        .replaceAll('id="gridPattern"', 'id="spotterGridPattern"')
        .replaceAll("url(#gridPattern)", "url(#spotterGridPattern)");
      dstSvg.querySelectorAll(".trail-layer, .hotspot-tag").forEach((el) => el.remove());
      const letters = ["A", "B", "C", "D", "E", "F"];
      dstSvg.querySelectorAll(".hotspot").forEach((el, idx) => {
        el.classList.remove("is-selected");
        const numEl = el.querySelector(".hotspot-num");
        if (numEl) numEl.textContent = letters[idx] || "?";
      });
    }

    dstSvg.querySelectorAll(".hotspot").forEach((el) => {
      const dot = el.querySelector(".hotspot-dot");
      if (dot) dot.style.setProperty("--dot", "#C85A32");
      el.addEventListener("click", () => handleSpotterGuess(el.dataset.feature, el));
    });
  }

  function initSpotterGame(levelId = currentSpotterLevel) {
    currentSpotterLevel = levelId;
    document.querySelectorAll("[data-spotter-level]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.spotterLevel === levelId);
    });
    const lvl = DATA.spotterLevels[levelId];
    document.getElementById("spotterLevelTag").textContent = lvl.name;
    buildSpotterMap(levelId);
    spotterDeck = shuffle(lvl.challenges);
    spotterIdx = 0;
    spotterScore = 0;
    spotterCombo = 0;
    spotterLocked = false;
    renderSpotterTurn();
  }

  function getSpotterFeatureInfo(featureId) {
    if (currentSpotterLevel === "level2") {
      return DATA.spotterLevels.level2.infoMap[featureId];
    }
    return DATA.contourFeatures[featureId];
  }

  function renderSpotterTurn() {
    const c = spotterDeck[spotterIdx];
    spotterLocked = false;
    document.getElementById("spotterScore").textContent = String(spotterScore);
    document.getElementById("spotterCombo").textContent = `${spotterCombo}🔥`;
    document.getElementById("spotterProgress").textContent = `${spotterIdx + 1} / ${spotterDeck.length}`;
    document.getElementById("spotterPrompt").textContent = c.prompt;
    document.getElementById("spotterHint").textContent = DATA.spotterLevels[currentSpotterLevel].subtitle;
    const fb = document.getElementById("spotterFeedback");
    fb.className = "feedback-box";
    fb.innerHTML = `<strong>🎯 寻找目标中...</strong><p>观察等高线疏密、弯曲方向（凸低为脊 / 凸高为谷）与闭合数值，点击正确字母点！</p>`;
    document.getElementById("spotterNextBtn").hidden = true;

    document.querySelectorAll("#spotterSvg .hotspot-dot").forEach((dot) => {
      dot.style.setProperty("--dot", "#C85A32");
    });
  }

  function handleSpotterGuess(featureId, el) {
    if (spotterLocked) return;
    const c = spotterDeck[spotterIdx];
    const fb = document.getElementById("spotterFeedback");
    const dot = el.querySelector(".hotspot-dot");

    if (featureId === c.target) {
      spotterLocked = true;
      spotterCombo += 1;
      const pts = 100 + (spotterCombo - 1) * 25;
      spotterScore += pts;
      if (dot) dot.style.setProperty("--dot", "#1E7B4F");
      const info = getSpotterFeatureInfo(featureId);
      fb.className = "feedback-box is-success";
      fb.innerHTML = `<strong>✅ 精准命中！+${pts} 分（连击 ×${spotterCombo}）</strong><p>这里正是<strong>${info.name}</strong>（${info.mnemonic}）。${info.travelTip}</p>`;
      document.getElementById("spotterScore").textContent = String(spotterScore);
      document.getElementById("spotterCombo").textContent = `${spotterCombo}🔥`;
      addXp(15);

      const nextBtn = document.getElementById("spotterNextBtn");
      nextBtn.hidden = false;
      nextBtn.textContent = spotterIdx < spotterDeck.length - 1 ? "下一题 →" : "查看本关总成绩 🏆";
    } else {
      spotterCombo = 0;
      document.getElementById("spotterCombo").textContent = "0🔥";
      if (dot) dot.style.setProperty("--dot", "#8A97A3");
      const wrongInfo = getSpotterFeatureInfo(featureId);
      fb.className = "feedback-box is-error";
      fb.innerHTML = `<strong>❌ 这里其实是「${wrongInfo.name}」</strong><p>💡 小提示：${c.hint} 再点一次试试！</p>`;
    }
  }

  document.querySelectorAll("[data-spotter-level]").forEach((btn) => {
    btn.addEventListener("click", () => initSpotterGame(btn.dataset.spotterLevel));
  });

  document.getElementById("spotterNextBtn").addEventListener("click", () => {
    if (spotterIdx < spotterDeck.length - 1) {
      spotterIdx += 1;
      renderSpotterTurn();
    } else {
      if (spotterScore > state.spotterBest) {
        state.spotterBest = spotterScore;
        saveState();
      }
      const fb = document.getElementById("spotterFeedback");
      fb.className = "feedback-box is-success";
      fb.innerHTML = `<strong>🏆 通关 ${DATA.spotterLevels[currentSpotterLevel].name}！</strong><p>本局总得分 <strong>${spotterScore} 分</strong>（历史最高 ${state.spotterBest} 分）。快切换另一张地图关卡继续挑战！</p>`;
      document.getElementById("spotterNextBtn").hidden = true;
    }
  });
  document.getElementById("spotterRestartBtn").addEventListener("click", () => initSpotterGame(currentSpotterLevel));

  /* ==================== 游戏 2：看图识地貌 & 选最佳旅行季（8 张风景卡） ==================== */
  let landformIdx = 0;
  let landformScore = 0;

  function initLandformGame() {
    landformIdx = 0;
    landformScore = 0;
    renderLandformCard();
  }

  function renderLandformCard() {
    const card = DATA.landformCards[landformIdx];
    document.getElementById("landformCardTitle").textContent = card.title;
    document.getElementById("landformScore").textContent = String(landformScore);
    document.getElementById("landformStep").textContent = `${landformIdx + 1} / ${DATA.landformCards.length}`;

    const img = document.getElementById("landformImg");
    img.src = `./${card.image}`;
    img.alt = `${card.title} 自然地貌风景图`;
    document.getElementById("landformCaption").textContent = "🔍 破译两关后揭晓真实地标";

    document.getElementById("landformQ1").textContent = card.q1;
    const q1Wrap = document.getElementById("landformQ1Options");
    q1Wrap.innerHTML = "";
    card.q1Options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleLandformQ1(i, btn, q1Wrap, card));
      q1Wrap.appendChild(btn);
    });

    document.getElementById("landformQ2Block").hidden = true;
    document.getElementById("landformRevealBox").hidden = true;
    document.getElementById("landformNextBtn").hidden = true;
  }

  function handleLandformQ1(chosen, btn, wrap, card) {
    wrap.querySelectorAll("button").forEach((b, idx) => {
      b.disabled = true;
      if (idx === card.q1Correct) b.classList.add("is-correct");
    });
    if (chosen === card.q1Correct) {
      landformScore += 100;
      addXp(15);
    } else {
      btn.classList.add("is-wrong");
    }
    document.getElementById("landformScore").textContent = String(landformScore);

    const q2Block = document.getElementById("landformQ2Block");
    q2Block.hidden = false;
    document.getElementById("landformQ2").textContent = card.q2;
    const q2Wrap = document.getElementById("landformQ2Options");
    q2Wrap.innerHTML = "";
    card.q2Options.forEach((opt, i) => {
      const b2 = document.createElement("button");
      b2.type = "button";
      b2.className = "option-btn";
      b2.textContent = opt;
      b2.addEventListener("click", () => handleLandformQ2(i, b2, q2Wrap, card));
      q2Wrap.appendChild(b2);
    });
  }

  function handleLandformQ2(chosen, btn, wrap, card) {
    wrap.querySelectorAll("button").forEach((b, idx) => {
      b.disabled = true;
      if (idx === card.q2Correct) b.classList.add("is-correct");
    });
    if (chosen === card.q2Correct) {
      landformScore += 100;
      addXp(15);
    } else {
      btn.classList.add("is-wrong");
    }
    document.getElementById("landformScore").textContent = String(landformScore);

    document.getElementById("landformCaption").textContent = `📍 ${card.revealName} · ${card.location}`;
    const reveal = document.getElementById("landformRevealBox");
    reveal.hidden = false;
    reveal.className = "feedback-box is-success";
    reveal.innerHTML = `<strong>🌍 答案揭晓：${card.revealName}（${card.location}）</strong><p>${card.takeaway}</p>`;

    const nextBtn = document.getElementById("landformNextBtn");
    nextBtn.hidden = false;
    nextBtn.textContent = landformIdx < DATA.landformCards.length - 1 ? "下一张风景卡 →" : "完成全部 8 张地貌卡 🏆";
  }

  document.getElementById("landformNextBtn").addEventListener("click", () => {
    if (landformIdx < DATA.landformCards.length - 1) {
      landformIdx += 1;
      renderLandformCard();
    } else {
      if (landformScore > state.landformBest) {
        state.landformBest = landformScore;
        saveState();
      }
      const reveal = document.getElementById("landformRevealBox");
      reveal.innerHTML = `<strong>🏆 全部 8 张世界地貌卡通关！</strong><p>本轮得分 <strong>${landformScore} / ${DATA.landformCards.length * 200}</strong>。你已经解锁了全球主流自然风景的“出厂说明书”！</p>`;
      document.getElementById("landformNextBtn").hidden = true;
    }
  });
  document.getElementById("landformRestartBtn").addEventListener("click", initLandformGame);

  /* ==================== 游戏 3：世界地图锚点定位赛（3 大主题包） ==================== */
  let currentPinPack = "global";
  let pinDeck = [];
  let pinIdx = 0;
  let pinScore = 0;
  let pinLocked = false;

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(a)));
  }

  function initPinpointGame(packId = currentPinPack) {
    currentPinPack = packId;
    document.querySelectorAll("[data-pin-pack]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.pinPack === packId);
    });
    const pack = DATA.pinPacks[packId];
    document.getElementById("pinPackTag").textContent = pack.name;
    pinDeck = shuffle(pack.pins).slice(0, 5);
    pinIdx = 0;
    pinScore = 0;
    renderPinRound();
  }

  function renderPinRound() {
    pinLocked = false;
    const target = pinDeck[pinIdx];
    document.getElementById("pinTargetName").textContent = `📍 目标地标：${target.name}`;
    document.getElementById("pinTargetClue").textContent = `线索：${target.clue}`;
    document.getElementById("pinScore").textContent = String(pinScore);
    document.getElementById("pinRound").textContent = `${pinIdx + 1} / ${pinDeck.length}`;
    document.getElementById("pinOverlay").innerHTML = "";
    document.getElementById("pinNextBtn").hidden = true;

    const fb = document.getElementById("pinFeedback");
    fb.className = "feedback-box";
    fb.innerHTML = `<strong>👆 点击世界地图放下图钉</strong><p>${DATA.pinPacks[currentPinPack].desc} — 善用赤道、回归线与大陆轮廓定位！</p>`;
  }

  document.querySelectorAll("[data-pin-pack]").forEach((btn) => {
    btn.addEventListener("click", () => initPinpointGame(btn.dataset.pinPack));
  });

  document.getElementById("worldMapSvg").addEventListener("click", (e) => {
    if (pinLocked) return;
    pinLocked = true;

    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
    const clickX = Math.max(0, Math.min(1000, svgP.x));
    const clickY = Math.max(0, Math.min(500, svgP.y));

    const guessLon = (clickX / 1000) * 360 - 180;
    const guessLat = 90 - (clickY / 500) * 180;

    const target = pinDeck[pinIdx];
    const [tx, ty] = lonLatToSvg(target.lon, target.lat);
    const distKm = haversineKm(guessLat, guessLon, target.lat, target.lon);
    const roundPts = Math.round(1000 * Math.exp(-distKm / 1800));
    pinScore += roundPts;
    document.getElementById("pinScore").textContent = String(pinScore);

    document.getElementById("pinOverlay").innerHTML = `
      <line x1="${clickX.toFixed(1)}" y1="${clickY.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"
            stroke="#C85A32" stroke-width="2.6" stroke-dasharray="6 4"/>
      <circle cx="${clickX.toFixed(1)}" cy="${clickY.toFixed(1)}" r="7" fill="#C85A32" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="15" fill="#1B6B68" fill-opacity="0.24"/>
      <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="7" fill="#1B6B68" stroke="#FFFFFF" stroke-width="2"/>
      <text x="${Math.min(860, tx + 12).toFixed(1)}" y="${Math.max(22, ty - 8).toFixed(1)}"
            font-size="13" font-weight="800" fill="#18242E" stroke="#FFFFFF" stroke-width="3" paint-order="stroke">${target.name}</text>
    `;

    const verdict = distKm < 450 ? "神级精准！🎯" : distKm < 1200 ? "非常接近！👏" : distKm < 2800 ? "大方向不错 👍" : "跨洲啦，记住这个锚点！🧭";
    const fb = document.getElementById("pinFeedback");
    fb.className = distKm < 1200 ? "feedback-box is-success" : "feedback-box";
    fb.innerHTML = `<strong>${verdict} 误差约 ${distKm.toLocaleString()} km · 本轮 +${roundPts} 分</strong><p>🌍 地理冷知识：${target.fact}</p>`;
    addXp(Math.max(10, Math.round(roundPts / 40)));

    const nextBtn = document.getElementById("pinNextBtn");
    nextBtn.hidden = false;
    nextBtn.textContent = pinIdx < pinDeck.length - 1 ? "下一座地标 →" : "结算 5 轮总分 🏆";
  });

  document.getElementById("pinNextBtn").addEventListener("click", () => {
    if (pinIdx < pinDeck.length - 1) {
      pinIdx += 1;
      renderPinRound();
    } else {
      if (state.pinBest === null || pinScore > state.pinBest) {
        state.pinBest = pinScore;
        saveState();
      }
      const fb = document.getElementById("pinFeedback");
      fb.className = "feedback-box is-success";
      fb.innerHTML = `<strong>🏆 5 轮定位赛完成！</strong><p>本轮得分：<strong>${pinScore} / 5,000</strong>（历史最高：${state.pinBest} 分）。试试切换「中国地理骨架」或「世界海峡奇观」主题包！</p>`;
      document.getElementById("pinNextBtn").hidden = true;
    }
  });
  document.getElementById("pinRestartBtn").addEventListener("click", () => initPinpointGame(currentPinPack));

  /* ==================== 游戏 4：✈️ 气候选季与时差指挥官 ==================== */
  let cmdDeck = [];
  let cmdIdx = 0;
  let cmdScore = 0;
  let cmdStreak = 0;

  function initCommanderGame() {
    cmdDeck = shuffle(DATA.commanderScenarios);
    cmdIdx = 0;
    cmdScore = 0;
    cmdStreak = 0;
    renderCommanderRound();
  }

  function renderCommanderRound() {
    const s = cmdDeck[cmdIdx];
    document.getElementById("cmdBadge").textContent = s.badge;
    document.getElementById("cmdTitle").textContent = s.title;
    document.getElementById("cmdMonth").textContent = s.month;
    document.getElementById("cmdWeatherLabel").textContent = `${s.climateVisual.label}：`;
    document.getElementById("cmdTemp").textContent = s.climateVisual.temp;
    document.getElementById("cmdRain").textContent = s.climateVisual.rain;
    document.getElementById("cmdScore").textContent = String(cmdScore);
    document.getElementById("cmdStreak").textContent = `${cmdStreak}🔥`;
    document.getElementById("cmdStep").textContent = `${cmdIdx + 1} / ${cmdDeck.length}`;

    const fb = document.getElementById("cmdFeedback");
    fb.hidden = true;
    document.getElementById("cmdNextBtn").hidden = true;

    const wrap = document.getElementById("cmdChoices");
    wrap.innerHTML = "";
    const shuffledChoices = shuffle(s.choices);
    shuffledChoices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-choice-card";
      btn.innerHTML = `<strong>${choice.title}</strong><span>${choice.sub}</span>`;
      btn.addEventListener("click", () => {
        wrap.querySelectorAll("button").forEach((b, i) => {
          b.disabled = true;
          if (shuffledChoices[i].ok) b.classList.add("is-correct");
        });
        if (choice.ok) {
          cmdStreak += 1;
          const pts = 100 + (cmdStreak - 1) * 20;
          cmdScore += pts;
          addXp(20);
          fb.className = "feedback-box is-success";
          fb.innerHTML = `<strong>✅ 指挥满分！+${pts} 分（连胜 ×${cmdStreak}）</strong><p>${s.explanation}</p>`;
        } else {
          cmdStreak = 0;
          btn.classList.add("is-wrong");
          fb.className = "feedback-box is-error";
          fb.innerHTML = `<strong>❌ 这次踩坑啦！看懂背后的地理机制：</strong><p>${s.explanation}</p>`;
        }
        fb.hidden = false;
        document.getElementById("cmdScore").textContent = String(cmdScore);
        document.getElementById("cmdStreak").textContent = `${cmdStreak}🔥`;

        const nextBtn = document.getElementById("cmdNextBtn");
        nextBtn.hidden = false;
        nextBtn.textContent = cmdIdx < cmdDeck.length - 1 ? "下一个决策任务 →" : "查看指挥官评级 🏆";
      });
      wrap.appendChild(btn);
    });
  }

  document.getElementById("cmdNextBtn").addEventListener("click", () => {
    if (cmdIdx < cmdDeck.length - 1) {
      cmdIdx += 1;
      renderCommanderRound();
    } else {
      if (cmdScore > state.commanderBest) {
        state.commanderBest = cmdScore;
        saveState();
      }
      const fb = document.getElementById("cmdFeedback");
      fb.className = "feedback-box is-success";
      fb.innerHTML = `<strong>🏆 8 关旅行指挥官挑战完成！</strong><p>本局得分 <strong>${cmdScore} 分</strong>（历史最高：${state.commanderBest} 分）。现在选全球旅行季节和算时差都难不倒你了！</p>`;
      document.getElementById("cmdNextBtn").hidden = true;
    }
  });
  document.getElementById("cmdRestartBtn").addEventListener("click", initCommanderGame);

  /* ==================== TAB 3: 14 题场景测试（分类 + 错题复盘） ==================== */
  let quizFilter = "all";
  let quizList = [];
  let quizIdx = 0;
  let quizScore = 0;

  function initQuiz(filter = "all") {
    quizFilter = filter;
    document.querySelectorAll("[data-quiz-filter]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.quizFilter === filter);
    });

    if (filter === "wrong") {
      quizList = DATA.quizQuestions.filter((q) => state.wrongIds.includes(q.id));
    } else if (filter === "all") {
      quizList = [...DATA.quizQuestions];
    } else {
      quizList = DATA.quizQuestions.filter((q) => q.category === filter);
    }
    quizIdx = 0;
    quizScore = 0;
    renderQuizQuestion();
  }

  document.querySelectorAll("[data-quiz-filter]").forEach((btn) => {
    btn.addEventListener("click", () => initQuiz(btn.dataset.quizFilter));
  });

  function renderQuizQuestion() {
    const box = document.getElementById("quizContainer");
    if (quizList.length === 0) {
      box.innerHTML = `
        <h3>🎉 当前没有待复盘的错题！</h3>
        <p class="muted">你的错题本非常干净，可以切回「全部 14 题」刷分，或者去游乐场挑战新关卡。</p>
        <button type="button" class="btn btn-primary" id="backToAllQuiz">挑战全部 14 题</button>
      `;
      document.getElementById("backToAllQuiz").addEventListener("click", () => initQuiz("all"));
      return;
    }

    const q = quizList[quizIdx];
    box.innerHTML = `
      <div class="quiz-meta">
        <span class="pill-tag">${q.tag}</span>
        <span>第 ${quizIdx + 1} / ${quizList.length} 题 · 本轮答对 ${quizScore} 题</span>
      </div>
      <h3 class="quiz-question-title">${q.question}</h3>
      <div class="option-list" id="quizOptions"></div>
      <div class="quiz-explanation" id="quizExplain" hidden></div>
      <div class="quiz-footer">
        <span class="muted">选定答案后立即展示因果链解析</span>
        <button type="button" class="btn btn-primary" id="quizNextBtn" hidden>
          ${quizIdx < quizList.length - 1 ? "下一题 →" : "查看测试报告 🏆"}
        </button>
      </div>
    `;

    const optWrap = document.getElementById("quizOptions");
    q.options.forEach((text, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.textContent = `${String.fromCharCode(65 + i)}. ${text}`;
      btn.addEventListener("click", () => {
        optWrap.querySelectorAll("button").forEach((b, idx) => {
          b.disabled = true;
          if (idx === q.correct) b.classList.add("is-correct");
        });

        const isRight = i === q.correct;
        if (isRight) {
          quizScore += 1;
          addXp(20);
          state.wrongIds = state.wrongIds.filter((wid) => wid !== q.id);
        } else {
          btn.classList.add("is-wrong");
          if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
        }
        saveState();

        const exp = document.getElementById("quizExplain");
        exp.hidden = false;
        exp.innerHTML = `
          <strong>${isRight ? "✅ 回答正确！+20 XP" : "❌ 差一点，已加入错题本"}</strong>
          <p><strong>因果推导：</strong>${q.causal}</p>
          <p><strong>✈️ 旅行锦囊：</strong>${q.travelTip}</p>
        `;
        document.getElementById("quizNextBtn").hidden = false;
      });
      optWrap.appendChild(btn);
    });

    document.getElementById("quizNextBtn").addEventListener("click", () => {
      if (quizIdx < quizList.length - 1) {
        quizIdx += 1;
        renderQuizQuestion();
      } else {
        if (quizFilter === "all" && (state.quizBest === null || quizScore > state.quizBest)) {
          state.quizBest = quizScore;
          saveState();
        }
        const rate = Math.round((quizScore / quizList.length) * 100);
        box.innerHTML = `
          <span class="pill-tag">测试完成</span>
          <h3>🏆 本次成绩：${quizScore} / ${quizList.length}（正确率 ${rate}%）</h3>
          <p class="muted">${
            rate >= 85
              ? "太棒了！你已经掌握了地理的因果推导思维，可以继续解锁后续阶段或在游乐场冲击高分！"
              : "非常好的开始！建议切到「只看错题」把没做对的因果链再过一遍，记忆会立刻翻倍。"
          }</p>
          <div class="game-actions">
            <button type="button" class="btn btn-primary" id="retryQuizAll">再测一次</button>
            <button type="button" class="btn btn-outline" id="goGamesBtn">去玩 4 款地理游戏 🎮</button>
          </div>
        `;
        document.getElementById("retryQuizAll").addEventListener("click", () => initQuiz(quizFilter));
        document.getElementById("goGamesBtn").addEventListener("click", () => switchTab("games"));
      }
    });
  }

  /* ==================== TAB 4: 全面升级联动学习路线 ==================== */
  function renderRoadmap() {
    const grid = document.getElementById("roadmapGrid");
    const total = DATA.roadmap.reduce((sum, s) => sum + s.items.length, 0);
    const done = state.completedLessons.length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    document.getElementById("roadmapBarFill").style.width = `${pct}%`;
    document.getElementById("roadmapProgressText").textContent = `已完成 ${done}/${total}（${pct}%）`;

    grid.innerHTML = "";
    DATA.roadmap.forEach((stage) => {
      const card = document.createElement("article");
      card.className = "card stage-card";
      card.innerHTML = `
        <span class="pill-tag">${stage.stage} · ${stage.weeks}</span>
        <h3>${stage.title}</h3>
        <p class="stage-superpower">✈️ 解锁能力：${stage.superpower}</p>
        <ul class="checklist"></ul>
      `;
      const ul = card.querySelector(".checklist");
      stage.items.forEach((item) => {
        const isDone = state.completedLessons.includes(item.id);
        const li = document.createElement("li");
        li.className = `checklist-item ${isDone ? "is-done" : ""}`;

        li.innerHTML = `
          <div class="checklist-row">
            <label>
              <input type="checkbox" ${isDone ? "checked" : ""}>
              <span>${item.title}</span>
            </label>
            <span class="xp-tag">+${item.xp} XP</span>
          </div>
          <p class="checklist-question">💡 ${item.question}</p>
          <div class="checklist-actions"></div>
        `;

        li.querySelector("input").addEventListener("change", () => toggleLessonDone(item.id, item.xp));

        const actionsWrap = li.querySelector(".checklist-actions");
        if (item.lessonId) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "inline-jump-btn";
          btn.textContent = `📖 进入 ${item.lessonId} 互动课堂 →`;
          btn.addEventListener("click", () => {
            switchTab("lesson");
            switchLesson(item.lessonId);
            document.getElementById("panel-lesson").scrollIntoView({ behavior: "smooth" });
          });
          actionsWrap.appendChild(btn);
        }
        if (item.gameLink) {
          const gbtn = document.createElement("button");
          gbtn.type = "button";
          gbtn.className = "inline-jump-btn is-game";
          gbtn.textContent = `${item.gameLink.label} →`;
          gbtn.addEventListener("click", () => {
            switchTab("games");
            switchGame(item.gameLink.game);
            if (item.gameLink.pack) initPinpointGame(item.gameLink.pack);
            document.getElementById("panel-games").scrollIntoView({ behavior: "smooth" });
          });
          actionsWrap.appendChild(gbtn);
        }
        if (item.quizFilter) {
          const qbtn = document.createElement("button");
          qbtn.type = "button";
          qbtn.className = "inline-jump-btn";
          qbtn.textContent = "🧪 刷对应专题题 →";
          qbtn.addEventListener("click", () => {
            switchTab("quiz");
            initQuiz(item.quizFilter);
            document.getElementById("panel-quiz").scrollIntoView({ behavior: "smooth" });
          });
          actionsWrap.appendChild(qbtn);
        }

        ul.appendChild(li);
      });
      grid.appendChild(card);
    });
  }

  /* ==================== 初始化启动 ==================== */
  syncThemeRadios();
  renderHeaderAndHeroStats();
  selectFeature("peak");
  renderScalePreset();
  updateLessonMarkBtns();
  initFlightLab();
  initSpotterGame("level1");
  initLandformGame();
  initPinpointGame("global");
  initCommanderGame();
  initQuiz("all");
  renderRoadmap();
})();
