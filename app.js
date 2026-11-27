// StudyEarth · 地球探索者 — 核心交互、课程实验、测验与 3 款地理游戏引擎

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
    pinBest: null
  };

  let state = loadState();
  let activeTrails = { trailA: false, trailB: false };
  let selectedFeatureId = "peak";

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
    updateLesson1MarkBtn();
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

  /* ==================== 顶部导航与标签页切换 ==================== */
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

  // Safari 等未支持 closedby="any" 浏览器的规范回退（Modern Web Guidance）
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
    initQuiz();
    initSpotterGame();
    initLandformGame();
    initPinpointGame();
    settingsDialog.close();
  });

  /* ==================== TAB 1: 1.1 等高线实验室 ==================== */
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

  // 比例尺滑块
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

  // 标记 1.1 完成按钮
  const markLesson1Btn = document.getElementById("markLesson1Btn");
  function updateLesson1MarkBtn() {
    const done = state.completedLessons.includes("1.1");
    markLesson1Btn.textContent = done ? "✅ 已掌握 1.1（点击可取消）" : "☑️ 标记本节已掌握 (+40 XP)";
  }
  markLesson1Btn.addEventListener("click", () => toggleLessonDone("1.1", 40));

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

  /* ==================== TAB 2: 地理游乐场（3 款小游戏） ==================== */
  document.querySelectorAll("[data-game]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.game;
      document.querySelectorAll("[data-game]").forEach((b) => b.classList.toggle("is-active", b === btn));
      document.querySelectorAll(".game-pane").forEach((pane) => {
        const match = pane.id === `game-${target}`;
        pane.hidden = !match;
        pane.classList.toggle("is-active", match);
      });
    });
  });

  // --- 游戏 1：地形雷达大挑战 ---
  let spotterDeck = [];
  let spotterIdx = 0;
  let spotterScore = 0;
  let spotterCombo = 0;
  let spotterLocked = false;

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildSpotterMap() {
    const srcSvg = document.getElementById("contourLabSvg");
    const dstSvg = document.getElementById("spotterSvg");
    // 重命名 defs ID，避免与隐藏中的课堂 SVG 发生 url(#id) 冲突导致湖泊/河流渐变丢失
    dstSvg.innerHTML = srcSvg.innerHTML
      .replaceAll('id="waterGrad"', 'id="spotterWaterGrad"')
      .replaceAll('url(#waterGrad)', 'url(#spotterWaterGrad)')
      .replaceAll('id="lakeGrad"', 'id="spotterLakeGrad"')
      .replaceAll('url(#lakeGrad)', 'url(#spotterLakeGrad)')
      .replaceAll('id="gridPattern"', 'id="spotterGridPattern"')
      .replaceAll('url(#gridPattern)', 'url(#spotterGridPattern)');
    // 隐藏路线与地名文字标签，纯靠等高线形状作答！
    dstSvg.querySelectorAll(".trail-layer, .hotspot-tag").forEach((el) => el.remove());
    const letters = ["A", "B", "C", "D", "E", "F"];
    dstSvg.querySelectorAll(".hotspot").forEach((el, idx) => {
      el.classList.remove("is-selected");
      const numEl = el.querySelector(".hotspot-num");
      if (numEl) numEl.textContent = letters[idx] || "?";
      const dot = el.querySelector(".hotspot-dot");
      if (dot) dot.style.setProperty("--dot", "#C85A32");
      el.addEventListener("click", () => handleSpotterGuess(el.dataset.feature, el));
    });
  }

  function initSpotterGame() {
    buildSpotterMap();
    spotterDeck = shuffle(DATA.spotterChallenges);
    spotterIdx = 0;
    spotterScore = 0;
    spotterCombo = 0;
    spotterLocked = false;
    renderSpotterTurn();
  }

  function renderSpotterTurn() {
    const c = spotterDeck[spotterIdx];
    spotterLocked = false;
    document.getElementById("spotterScore").textContent = String(spotterScore);
    document.getElementById("spotterCombo").textContent = `${spotterCombo}🔥`;
    document.getElementById("spotterProgress").textContent = `${spotterIdx + 1} / ${spotterDeck.length}`;
    document.getElementById("spotterPrompt").textContent = c.prompt;
    document.getElementById("spotterHint").textContent = "仔细观察左侧等高线疏密、弯曲方向与闭合数值，点击对应字母雷达点！";
    const fb = document.getElementById("spotterFeedback");
    fb.className = "feedback-box";
    fb.innerHTML = `<strong>🎯 寻找目标中...</strong><p>提示：如果不确定，可以回忆「凸低为脊、凸高为谷、外高内低是盆地、线叠成陡崖」。</p>`;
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
      const info = DATA.contourFeatures[featureId];
      fb.className = "feedback-box is-success";
      fb.innerHTML = `<strong>✅ 精准命中！+${pts} 分（连击 ×${spotterCombo}）</strong><p>这里正是<strong>${info.name}</strong>（${info.mnemonic}）。${info.travelTip}</p>`;
      document.getElementById("spotterScore").textContent = String(spotterScore);
      document.getElementById("spotterCombo").textContent = `${spotterCombo}🔥`;
      addXp(15);

      const nextBtn = document.getElementById("spotterNextBtn");
      nextBtn.hidden = false;
      nextBtn.textContent = spotterIdx < spotterDeck.length - 1 ? "下一题 →" : "查看本局总成绩 🏆";
    } else {
      spotterCombo = 0;
      document.getElementById("spotterCombo").textContent = "0🔥";
      if (dot) dot.style.setProperty("--dot", "#8A97A3");
      const wrongInfo = DATA.contourFeatures[featureId];
      fb.className = "feedback-box is-error";
      fb.innerHTML = `<strong>❌ 这里其实是「${wrongInfo.name}」</strong><p>💡 小提示：${c.hint} 再点一次试试！</p>`;
    }
  }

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
      fb.innerHTML = `<strong>🏆 通关地形雷达大挑战！</strong><p>本局总得分 <strong>${spotterScore} 分</strong>（历史最高 ${state.spotterBest} 分），你已经能独立看懂地形图的核心地貌了！</p>`;
      document.getElementById("spotterNextBtn").hidden = true;
    }
  });
  document.getElementById("spotterRestartBtn").addEventListener("click", initSpotterGame);

  // --- 游戏 2：看图识地貌 & 选最佳旅行季 ---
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

    // 展开第 2 关：选最佳旅行季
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
    nextBtn.textContent = landformIdx < DATA.landformCards.length - 1 ? "下一张风景卡 →" : "完成全部地貌卡 🏆";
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
      reveal.innerHTML = `<strong>🏆 全部 4 张地貌卡通关！</strong><p>本轮得分 <strong>${landformScore} / 800</strong>。下次旅行看到峡湾、峰林、火山湖或彩丘，你一眼就能讲出它的地球故事！</p>`;
      document.getElementById("landformNextBtn").hidden = true;
    }
  });
  document.getElementById("landformRestartBtn").addEventListener("click", initLandformGame);

  // --- 游戏 3：世界地图锚点定位赛 ---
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

  function lonLatToSvg(lon, lat) {
    return [((lon + 180) / 360) * 1000, ((90 - lat) / 180) * 500];
  }

  function initPinpointGame() {
    pinDeck = shuffle(DATA.worldPins).slice(0, 5);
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
    fb.innerHTML = `<strong>👆 点击世界地图放下图钉</strong><p>善用赤道、回归线、北极圈和大陆轮廓来推算位置！</p>`;
  }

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
      <text x="${Math.min(880, tx + 12).toFixed(1)}" y="${Math.max(22, ty - 8).toFixed(1)}"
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
      fb.innerHTML = `<strong>🏆 5 轮环球定位赛完成！</strong><p>你的总分：<strong>${pinScore} / 5,000</strong>（历史最高：${state.pinBest} 分）。多玩两轮，全球骨架和纬线就彻底刻进大脑啦！</p>`;
      document.getElementById("pinNextBtn").hidden = true;
    }
  });
  document.getElementById("pinRestartBtn").addEventListener("click", initPinpointGame);

  /* ==================== TAB 3: 场景测试（含错题复盘） ==================== */
  let quizMode = "all";
  let quizList = [];
  let quizIdx = 0;
  let quizScore = 0;

  function initQuiz(mode = "all") {
    quizMode = mode;
    document.getElementById("quizModeAll").classList.toggle("is-active", mode === "all");
    document.getElementById("quizModeWrong").classList.toggle("is-active", mode === "wrong");

    quizList =
      mode === "wrong"
        ? DATA.quizQuestions.filter((q) => state.wrongIds.includes(q.id))
        : [...DATA.quizQuestions];
    quizIdx = 0;
    quizScore = 0;
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const box = document.getElementById("quizContainer");
    if (quizList.length === 0) {
      box.innerHTML = `
        <h3>🎉 当前没有待复盘的错题！</h3>
        <p class="muted">你的错题本非常干净，可以切回「全部 8 题」重新刷分，或者去游乐场挑战世界地图定位。</p>
        <button type="button" class="btn btn-primary" id="backToAllQuiz">挑战全部 8 题</button>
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
        if (quizMode === "all" && (state.quizBest === null || quizScore > state.quizBest)) {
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
            <button type="button" class="btn btn-outline" id="goGamesBtn">去玩地理游戏 🎮</button>
          </div>
        `;
        document.getElementById("retryQuizAll").addEventListener("click", () => initQuiz("all"));
        document.getElementById("goGamesBtn").addEventListener("click", () => switchTab("games"));
      }
    });
  }

  document.getElementById("quizModeAll").addEventListener("click", () => initQuiz("all"));
  document.getElementById("quizModeWrong").addEventListener("click", () => initQuiz("wrong"));

  /* ==================== TAB 4: 互动学习路线 ==================== */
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
          <label>
            <input type="checkbox" ${isDone ? "checked" : ""}>
            <span>${item.title}</span>
          </label>
          <span class="xp-tag">+${item.xp} XP</span>
        `;
        li.querySelector("input").addEventListener("change", () => toggleLessonDone(item.id, item.xp));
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
  updateLesson1MarkBtn();
  initSpotterGame();
  initLandformGame();
  initPinpointGame();
  initQuiz("all");
  renderRoadmap();
})();
