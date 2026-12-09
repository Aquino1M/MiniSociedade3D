(function () {
  const { CitySimulation, formatBRL, PRESET_GOAL_TEXTS, parseLifeGoal, evaluateCitizenGoal } = window.MiniSoc.sim;
  const { City3DRenderer } = window.MiniSoc;
  const audio = window.MiniSoc.audio;

  window.MiniSoc.logs = window.MiniSoc.logs || [];
  function logEvent(level, message, details = null) {
    const entry = { timestamp: new Date().toISOString(), level, message, details };
    window.MiniSoc.logs.push(entry);
    if (window.MiniSoc.logs.length > 500) window.MiniSoc.logs.shift();
    const prefix = `[MiniSoc][${entry.timestamp}][${level}] ${message}`;
    if (level === 'ERROR') console.error(prefix, details || '');
    else if (level === 'WARN') console.warn(prefix, details || '');
    else console.log(prefix, details || '');

    if (window.location && window.location.protocol.startsWith('http')) {
      try {
        fetch('/api/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
          keepalive: true
        }).catch(() => {});
      } catch (e) {}
    }
  }
  window.MiniSoc.logEvent = logEvent;

  window.addEventListener('error', (e) => {
    logEvent('ERROR', `Erro JS: ${e.message}`, { file: e.filename, line: e.lineno, col: e.colno });
  });
  window.addEventListener('unhandledrejection', (e) => {
    logEvent('ERROR', 'Promise rejeitada sem tratamento', { reason: String(e.reason) });
  });

  let sim = null, viewingTwin = false, renderer3d = null, paused = false, simSpeed = 1;
  let selectedCitizenId = null, companyModalCitizenId = null, lastRankingHtml = '', vipCycleIdx = 0, lastHudTime = 0, captionTimer = null, phoneTimer = null, summaryShownForSim = false;
  let chronicleFilter = 'all';
  let rightTab = 'main'; // 'main' | 'top'
  let lastCustomConfig = null;
  let creatorArchId = 0;
  let creatorChapters = [
    { year: 2027, month: 5, caption: 'PRIMEIRO GRANDE SALTO!', desc: 'O negócio ganha clientes na cidade inteira e o lucro dispara.', effect: 'char_bonus_100k' },
    { year: 2030, month: 2, caption: 'CRISE GLOBAL ATINGE A CIDADE', desc: 'Uma crise econômica testa a resiliência de todos os moradores.', effect: 'crise' }
  ];
  let lastTime = performance.now();
  const $ = id => document.getElementById(id);

  function init() {
    logEvent('INFO', 'Inicializando Mini Sociedade 3D', {
      readyState: document.readyState,
      threeLoaded: typeof THREE !== 'undefined'
    });

    // Vincular UI primeiro para garantir que os botoes funcionem mesmo se o 3D falhar
    try {
      bindUI();
      initCustomCreatorUI();
      logEvent('INFO', 'Eventos de UI vinculados com sucesso');
    } catch (err) {
      logEvent('ERROR', 'Falha ao vincular eventos de UI', { error: err.message, stack: err.stack });
    }

    try {
      renderer3d = new City3DRenderer($('canvas-3d'), $('canvas-overlay'));
      renderer3d.onCanvasClick = (x, y) => {
        const activeSim = getActiveSim();
        if (!activeSim) return;
        const picked = renderer3d.pickCitizenAt(activeSim, x, y);
        if (picked) { audio.playClick(); openInspector(picked.id); }
      };
      renderer3d.onMouseMoveHover = (x, y, isDragging) => {
        const tt = $('hover-tooltip');
        const activeSim = getActiveSim();
        if (isDragging || !activeSim || !$('scenario-modal').classList.contains('hidden') || !$('custom-creator-modal').classList.contains('hidden')) {
          tt.classList.add('hidden');
          return;
        }
        const picked = renderer3d.pickCitizenAt(activeSim, x, y);
        if (picked) {
          $('ht-name').textContent = picked.fullName;
          $('ht-sub').textContent = `${picked.age} anos · ${picked.job} · ${formatBRL(picked.money + picked.investments)}`;
          $('ht-act').textContent = picked.activity || '🚶 Caminhando';
          tt.style.left = Math.min(window.innerWidth - 210, x) + 'px';
          tt.style.top = Math.min(window.innerHeight - 80, y) + 'px';
          tt.classList.remove('hidden');
        } else {
          tt.classList.add('hidden');
        }
      };
      logEvent('INFO', 'Renderizador 3D inicializado');
    } catch (err) {
      renderer3d = null;
      logEvent('ERROR', 'Falha ao inicializar City3DRenderer (WebGL/Three.js)', { error: err.message, stack: err.stack });
    }

    startScenario('time_travel', 2026, false);
    paused = true;
    updatePlayBtn();
    requestAnimationFrame(loop);
  }

  function getActiveSim() { return (!sim) ? null : ((viewingTwin && sim.twin) ? sim.twin : sim); }

  function startScenario(scenarioId, seed, hideModal = true, customConfig = null) {
    logEvent('INFO', `Iniciando cenario: ${scenarioId}`, { seed, hideModal });
    try {
      viewingTwin = false; summaryShownForSim = false; selectedCitizenId = null; companyModalCitizenId = null; lastRankingHtml = ''; closeInspector();
      $('summary-modal').classList.add('hidden'); $('company-modal').classList.add('hidden'); $('events-drawer').classList.add('hidden'); $('hud-twin-indicator').classList.add('hidden');
      if (customConfig) lastCustomConfig = customConfig;

      const effCustomCfg = customConfig || (scenarioId === 'custom' ? lastCustomConfig : null);
      sim = new CitySimulation(scenarioId, Number(seed) || 2026, { customConfig: effCustomCfg });
      $('hud-scenario-badge').textContent = (scenarioId === 'custom' && sim.customConfig && sim.customConfig.title)
        ? sim.customConfig.title.toUpperCase().slice(0, 26)
        : (sim.scenarioDef ? sim.scenarioDef.badge : scenarioId.toUpperCase());

      const twinBtn = $('btn-twin-toggle');
      if (sim.twin) { twinBtn.classList.remove('hidden'); twinBtn.classList.remove('active'); }
      else twinBtn.classList.add('hidden');

      const defView = (sim.scenarioDef && sim.scenarioDef.defaultView) || '3d';
      if (renderer3d) {
        renderer3d.setViewMode(defView);
        renderer3d.resetOverview();
      }
      $('btn-view-mode').textContent = defView === 'iso' ? '📐 Iso' : '🧊 3D';
      setSpeed((scenarioId === 'time_bank' || scenarioId === 'ai_government') ? 20 : 5);

      const lockBtn = $('btn-lock-hero');
      const hero = (sim.vips && (sim.vips.hero || sim.vips.mateus)) || null;
      const shouldAutoLock = !!hero && (!!customConfig || ['custom', 'secret_prophet', 'knows_simulation', 'pyramid_scheme', 'time_travel', 'one_knows_meteor', 'one_knows_cure', 'one_knows_lottery', 'one_knows_water'].includes(scenarioId));
      if (hero) {
        lockBtn.classList.remove('hidden');
        lockBtn.classList.toggle('active', shouldAutoLock);
        lockBtn.textContent = `${shouldAutoLock ? '📌' : '🔓'} ${hero.name.slice(0, 10)}`;
      } else {
        lockBtn.classList.add('hidden');
        lockBtn.classList.remove('active');
      }

      if (hideModal) {
        $('scenario-modal').classList.add('hidden');
        $('custom-creator-modal').classList.add('hidden');
        paused = false;
        updatePlayBtn();
        // Trava camera e abre inspetor fixo no personagem criado ou protagonista principal!
        if (shouldAutoLock && renderer3d) {
          renderer3d.lockOnCitizen(hero, 26);
          openInspector(hero.id);
        }
      }
      refreshHUD(); refreshChronicle();
      logEvent('INFO', `Cenario ${scenarioId} pronto`, { citizens: sim.citizens.length });
    } catch (err) {
      logEvent('ERROR', `Erro ao iniciar cenario ${scenarioId}`, { error: err.message, stack: err.stack });
    }
  }

  function setSpeed(spd) { simSpeed = spd; document.querySelectorAll('.speed-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === spd)); }
  function updatePlayBtn() { const btn = $('btn-play-pause'); btn.textContent = paused ? '▶ Continuar' : '⏸ Pausar'; btn.classList.toggle('accent', paused); }

  function showImpactCaption(text, sub, color = 'gold') {
    if (!$('chk-captions').checked) return;
    const box = $('impact-caption'), tEl = $('impact-caption-text'), sEl = $('impact-caption-sub');
    tEl.textContent = text; tEl.className = color || 'gold';
    sEl.textContent = sub || ''; sEl.style.display = sub ? 'inline-block' : 'none';
    box.classList.remove('hidden'); box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    clearTimeout(captionTimer); captionTimer = setTimeout(() => box.classList.add('hidden'), 3400);
  }

  function showPhonePopup(phone) {
    if (!$('chk-phone').checked || !phone) return;
    const pop = $('phone-popup'), hdr = $('phone-header');
    hdr.textContent = phone.header || 'NOTIFICAÇÃO'; hdr.className = 'phone-header ' + (phone.headerClass || '');
    $('phone-content').innerHTML = `<div class="phone-big">${phone.big || ''}</div><div class="phone-sub">${phone.sub || ''}</div>`;
    $('phone-action-btn').textContent = phone.btn || 'OK';
    pop.classList.remove('hidden'); audio.playPhone();
    clearTimeout(phoneTimer); phoneTimer = setTimeout(() => pop.classList.add('hidden'), 3800);
  }

  function processCutscenes(activeSim) {
    if (!activeSim || activeSim.pendingCutscenes.length === 0) return;
    const cut = activeSim.pendingCutscenes.shift();
    if (activeSim.pendingCutscenes.length > 2) activeSim.pendingCutscenes.length = 0;
    if (cut.sfx === 'coin') audio.playCoin(); else if (cut.sfx === 'alert') audio.playAlert(); else if (cut.sfx === 'fanfare') audio.playFanfare(); else if (cut.sfx === 'pop') audio.playPop(); else if (cut.sfx === 'phone') audio.playPhone();
    if (cut.caption) showImpactCaption(cut.caption, cut.captionSub, cut.captionColor);
    if (cut.phone) showPhonePopup(cut.phone);
    if (renderer3d && renderer3d.autoCam && !renderer3d.isDragging && !renderer3d.lockFollow) {
      if (cut.focusCitizenId !== null && cut.focusCitizenId !== undefined) { const c = activeSim.citizens[cut.focusCitizenId]; if (c && c.alive) renderer3d.focusOn(c.x, c.z, 36); }
      else if (cut.focusPos) renderer3d.focusOn(cut.focusPos.x, cut.focusPos.z, 46);
    }
  }

  function refreshHUD() {
    const activeSim = getActiveSim(); if (!activeSim || !activeSim.scenarioDef) return;
    const hud = activeSim.scenarioDef.getHUD(activeSim);
    $('hud-date-main').textContent = hud.dateMain; $('hud-date-sub').textContent = hud.dateSub;
    $('hud-pop-badge').textContent = `${(activeSim.aliveCount || 1000).toLocaleString('pt-BR')} moradores`;

    const h = activeSim.timeOfDay;
    const icon = (h >= 6 && h < 17) ? '☀️' : ((h >= 17 && h < 19.5) ? '🌅' : '🌙');
    $('hud-clock-badge').textContent = `${icon} ${activeSim.getClockStr()}`;
    const wMap = { clear: 'Limpo', rain: '🌧️ Chuva', storm: '⛈️ Tempestade' };
    $('hud-weather-badge').textContent = wMap[activeSim.weather] || 'Limpo';
    $('hud-newspaper').textContent = `📰 GAZETA: ${activeSim.newspaperHeadline}`;

    if (rightTab === 'main') {
      $('hud-right-title').textContent = hud.rightTitle;
      $('hud-right-rows').classList.remove('hidden');
      $('hud-right-ranking').classList.add('hidden');
      $('hud-right-rows').innerHTML = hud.rightRows.map(r => r.badge
        ? `<div class="r-badge ${r.cls || 'law'}">${r.badge}</div>`
        : `<div class="r-row"><div class="r-label"><span class="r-swatch" style="background:${r.color || '#94a3b8'}"></span>${r.label}</div><div class="r-val">${r.val}</div></div>`
      ).join('');
    } else {
      $('hud-right-title').textContent = 'RANKING · TOP 5';
      $('hud-right-rows').classList.add('hidden');
      $('hud-right-ranking').classList.remove('hidden');
      const { richest, indebted } = activeSim.getRankings();
      const richRows = richest.map((c, idx) => {
        const hasBiz = !!activeSim.getCitizenCompanyInfo(c.id);
        return `
        <div class="r-row clickable" data-rank-cid="${c.id}">
          <div class="r-label"><span class="r-swatch" style="background:#f6c453"></span>#${idx + 1} ${c.name} (${c.age})${hasBiz ? ' 🏢' : ''}</div>
          <div class="r-val" style="color:#4ade80">${formatBRL(c.money + c.investments)}</div>
        </div>`;
      }).join('');
      const debtRows = indebted.filter(c => (c.debt + c.loanSharkDebt) > 0).map((c, idx) => `
        <div class="r-row clickable" data-rank-cid="${c.id}">
          <div class="r-label"><span class="r-swatch" style="background:#ff5c6c"></span>#${idx + 1} ${c.name} (${c.age})</div>
          <div class="r-val" style="color:#ff5c6c">-${formatBRL(c.debt + c.loanSharkDebt)}</div>
        </div>`).join('');
      const nextHtml = `<div class="rank-section-hdr">💰 Mais Ricos</div>${richRows}`
        + (debtRows ? `<div class="rank-section-hdr">💸 Mais Endividados</div>${debtRows}` : '');
      if (nextHtml !== lastRankingHtml) {
        lastRankingHtml = nextHtml;
        $('hud-right-ranking').innerHTML = nextHtml;
      }
    }

    $('hud-bottom-left').innerHTML = hud.kpis.map(k => `<div class="kpi-card"><div class="kpi-title">${k.title}</div><div class="kpi-value ${k.cls || ''}">${k.val}</div><div class="kpi-sub">${k.sub || ''}</div></div>`).join('');
    drawLiveSparkline(activeSim.historySeries);
    drawMinimap(activeSim);
    if (selectedCitizenId !== null) renderInspectorData(activeSim, selectedCitizenId);
    if (companyModalCitizenId !== null && !$('company-modal').classList.contains('hidden')) {
      renderCompanyModal(activeSim, companyModalCitizenId);
    }
  }

  function drawLiveSparkline(series) {
    const c = $('live-sparkline'); if (!c) return;
    const ctx = c.getContext('2d'), W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (!series || series.length < 2) return;
    const slice = series.slice(-48);
    const maxV = Math.max(1, ...slice.map(s => s.primary));
    const minV = Math.min(...slice.map(s => s.primary));
    const span = Math.max(1, maxV - minV);
    ctx.beginPath();
    slice.forEach((pt, i) => {
      const x = (i / (slice.length - 1)) * W;
      const y = H - 4 - ((pt.primary - minV) / span) * (H - 8);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawMinimap(activeSim) {
    const c = $('minimap-canvas'); if (!c) return;
    const ctx = c.getContext('2d'), W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);

    // Fundo gramado (ou seco na seca) + rio leste
    const waterPct = (activeSim.state && activeSim.state.waterPct !== undefined) ? activeSim.state.waterPct : 100;
    const impacted = !!(activeSim.state && activeSim.state.impacted);
    ctx.fillStyle = impacted ? '#4a3b2c' : (waterPct < 35 ? '#8f7d4d' : '#4f8247');
    ctx.fillRect(0, 0, W, H);
    const riverW = Math.max(0.01, (waterPct / 100)) * W * 0.14;
    if (riverW > 1) { ctx.fillStyle = '#2e8bc0'; ctx.fillRect(W - riverW, 0, riverW, H); }

    // Ruas principais
    ctx.strokeStyle = '#3b424c'; ctx.lineWidth = 2;
    for (const r of [-48, -24, 0, 24, 48]) {
      const sx = ((r + 95) / 190) * W;
      const sy = ((r + 95) / 190) * H;
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W * 0.86, sy); ctx.stroke();
    }

    // Agua da enchente invadindo o minimapa em tempo real!
    if (activeSim.activeEvents && activeSim.activeEvents.enchente > 0) {
      const edgeX = (activeSim.state && activeSim.state.floodEdgeX !== undefined) ? activeSim.state.floodEdgeX : 18;
      const fx = Math.max(0, ((edgeX + 95) / 190) * W);
      ctx.fillStyle = 'rgba(27, 108, 168, 0.78)';
      ctx.fillRect(fx, 0, W - fx, H);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(fx, 0, 2.5, H);
    }
    if (impacted) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.beginPath(); ctx.arc(W * 0.5, H * 0.5, W * 0.15, 0, Math.PI * 2); ctx.fill();
    }

    // Pontos dos 1.000 moradores
    for (let i = 0; i < activeSim.citizens.length; i++) {
      const p = activeSim.citizens[i];
      if (!p.alive) continue;
      const mx = ((p.x + 95) / 190) * W;
      const my = ((p.z + 95) / 190) * H;
      if (p.isVip || p.id === selectedCitizenId) {
        ctx.fillStyle = '#ffe14d';
        ctx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      } else {
        ctx.fillStyle = p.socialClass === 'rich' ? '#38bdf8' : (p.betAddicted ? '#ff5c6c' : '#e2e8f0');
        ctx.fillRect(mx, my, 1.8, 1.8);
      }
    }

    // Retangulo da camera atual
    if (!renderer3d) return;
    const cx = ((renderer3d.target.x + 95) / 190) * W;
    const cy = ((renderer3d.target.z + 95) / 190) * H;
    const boxW = Math.max(12, (renderer3d.distance / 190) * W * 0.7);
    const boxH = Math.max(10, (renderer3d.distance / 190) * H * 0.7);
    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
  }

  function refreshChronicle() {
    const activeSim = getActiveSim(); if (!activeSim) return;
    const list = $('chronicle-list');
    const filtered = chronicleFilter === 'life' ? activeSim.chronicle.filter(e => e.type === 'life') : activeSim.chronicle;
    list.innerHTML = filtered.slice(0, 32).map(e => `<div class="chron-item ${e.type || 'info'}" data-cid="${e.citizenId !== null ? e.citizenId : ''}"><span class="chron-date">${e.date}</span>${e.text}</div>`).join('')
      || `<div style="font-size:11px;color:#94a3b8;padding:8px">Aguardando eventos nesta categoria...</div>`;
    list.querySelectorAll('.chron-item').forEach(el => el.addEventListener('click', () => {
      if (el.dataset.cid !== '') { openInspector(Number(el.dataset.cid)); const c = activeSim.citizens[Number(el.dataset.cid)]; if (c) renderer3d.focusOn(c.x, c.z, 30); }
    }));
  }

  function openInspector(id) {
    const s = getActiveSim(); if (!s) return;
    selectedCitizenId = id;
    if (renderer3d) renderer3d.followCitizenId = id;
    $('citizen-inspector').classList.remove('hidden');
    renderInspectorData(s, id);
  }
  function closeInspector() {
    selectedCitizenId = null;
    if (renderer3d && !renderer3d.lockFollow) renderer3d.followCitizenId = null;
    $('citizen-inspector').classList.add('hidden');
  }

  function renderInspectorData(activeSim, id) {
    const c = activeSim.citizens[id]; if (!c) return;
    $('insp-name').textContent = c.fullName + (c.alive ? '' : ' †');
    const homeText = c.houseLost ? '⛺ Desabrigado pela enchente' : (c.homeAddress ? `🏠 ${c.homeAddress}` : '🏠 Morador da cidade');
    const stratText = c.strategyLabel ? ` · 🧠 ${c.strategyLabel}` : '';
    $('insp-meta').textContent = `${c.age} anos · ${c.job} · ${c.socialClass === 'rich' ? 'Rico' : (c.socialClass === 'mid' ? 'Classe Média' : 'Periferia')}`;
    $('insp-activity').textContent = `${c.activity || '🚶 Caminhando pela cidade'} (${homeText}${stratText})`;
    window.MiniSoc.sprites.drawPortrait($('inspector-avatar'), c.archId);

    const compBtn = $('btn-view-company');
    const compInfo = activeSim.getCitizenCompanyInfo(id);
    if (compInfo) {
      compBtn.classList.remove('hidden', 'warn', 'bad');
      if (compInfo.statusCls === 'warn') compBtn.classList.add('warn');
      else if (compInfo.statusCls === 'bad') compBtn.classList.add('bad');
      compBtn.innerHTML = `<span>🏢 Ver Empresa: ${compInfo.name}</span><small>${compInfo.statusText}</small>`;
    } else {
      compBtn.classList.add('hidden');
    }

    const extra = activeSim.scenarioId === 'time_bank'
      ? `<div class="insp-stat-pill"><span>Expectativa</span><b>${c.effectiveDeathAge} anos</b></div><div class="insp-stat-pill"><span>Anos +/-</span><b>+${c.yearsBought} / -${c.yearsSold}</b></div>`
      : `<div class="insp-stat-pill"><span>Dívida</span><b style="color:${c.debt > 0 ? '#ff5c6c' : '#3ddc84'}">${formatBRL(c.debt + c.loanSharkDebt)}</b></div><div class="insp-stat-pill"><span>Felicidade</span><b>${c.happiness}/100</b></div>`;
    $('insp-stats').innerHTML = `<div class="insp-stat-pill"><span>Dinheiro</span><b style="color:#4ade80">${formatBRL(c.money + c.investments)}</b></div><div class="insp-stat-pill"><span>Salário/mês</span><b>${formatBRL(c.salary)}</b></div>${extra}`;

    const gp = c.goalProfile || parseLifeGoal(c.lifeGoalText || '', c.lifeGoal || 'survive');
    const ev = evaluateCitizenGoal(activeSim, c);
    const focusVal = Math.round(c.goalFocus ?? 82);
    $('insp-goal-pct').textContent = `${ev.progress}% · 🎯 Foco ${focusVal}%`;
    $('insp-goal-fill').style.width = `${ev.progress}%`;
    $('insp-goal-step').textContent = `Passo: ${ev.nextStep}`;
    $('insp-goal-tags').textContent = gp.tags.slice(0, 3).join(' · ');
    const goalInput = $('insp-goal-input');
    if (document.activeElement !== goalInput) {
      goalInput.value = c.lifeGoalText || gp.rawText;
    }
    const focusSel = $('insp-focus-select');
    if (document.activeElement !== focusSel) {
      focusSel.value = c.goalFocusMode || 'balanced';
    }

    const needsList = [
      ['Fome', Math.round(c.needs.hunger), c.needs.hunger > 70 ? '#ff5c6c' : '#f6c453'],
      ['Energia', Math.round(c.needs.energy), c.needs.energy < 25 ? '#ff5c6c' : '#3ddc84'],
      ['Saúde', Math.round(c.needs.health), c.needs.health < 45 ? '#ff5c6c' : '#38bdf8'],
      ['Social', Math.round(c.needs.social), '#f45ca8']
    ];
    $('insp-needs').innerHTML = needsList.map(([lbl, val, col]) => `
      <div class="need-item">
        <div class="need-top"><span>${lbl}</span><b>${val}%</b></div>
        <div class="need-bar"><div class="need-fill" style="width:${val}%;background:${col}"></div></div>
      </div>
    `).join('');

    const rels = [];
    const homeChip = c.houseLost ? '⛺ Sem casa' : (c.ownsHome ? (c.homeUpgraded ? '🏡 Casa Mobiliada' : '🏡 Casa própria') : '🏠 Aluguel');
    rels.push(`<span class="rel-chip">${homeChip}</span>`);
    if (c.vehicle === 'luxury_car') rels.push('<span class="rel-chip" style="border-color:#f6c453;color:#f6c453">🏎️ Carro de Luxo</span>');
    else if (c.vehicle === 'car') rels.push('<span class="rel-chip" style="border-color:#38bdf8;color:#38bdf8">🚗 Carro</span>');
    else if (c.vehicle === 'moto') rels.push('<span class="rel-chip" style="border-color:#38bdf8;color:#38bdf8">🏍️ Moto</span>');
    if (c.hasHealthPlan) rels.push('<span class="rel-chip">🏥 Plano Saúde</span>');
    if ((c.lastMonthlyCost || 0) > 0) rels.push(`<span class="rel-chip" style="border-color:#f45ca8;color:#f45ca8">💸 Gastos/mês ${formatBRL(c.lastMonthlyCost)}</span>`);
    if (c.partnerId !== null && activeSim.citizens[c.partnerId]) { const p = activeSim.citizens[c.partnerId]; rels.push(`<span class="rel-chip" data-jump="${p.id}">💍 ${p.name}</span>`); }
    if (c.parentIds && c.parentIds.length) {
      c.parentIds.slice(0, 2).forEach((pid, idx) => {
        const par = activeSim.citizens[pid];
        if (par) rels.push(`<span class="rel-chip" data-jump="${par.id}">${idx === 0 ? '👨' : '👩'} ${par.name}</span>`);
      });
    }
    if (c.childrenIds && c.childrenIds.length) {
      c.childrenIds.slice(0, 2).forEach(kidId => {
        const kid = activeSim.citizens[kidId];
        if (kid) rels.push(`<span class="rel-chip" data-jump="${kid.id}">👶 ${kid.name}</span>`);
      });
    } else if (c.children > 0) {
      rels.push(`<span class="rel-chip">👶 ${c.children} filho(s)</span>`);
    }
    if (c.bestFriendId !== null && activeSim.citizens[c.bestFriendId]) { const bf = activeSim.citizens[c.bestFriendId]; rels.push(`<span class="rel-chip" data-jump="${bf.id}">🤝 ${bf.name}</span>`); }
    if (c.propertiesOwned > 0) rels.push(`<span class="rel-chip">🏢 ${c.propertiesOwned} imóvel(is)</span>`);
    if ((c.waterStock || 0) > 0) rels.push(`<span class="rel-chip" style="border-color:#38bdf8;color:#38bdf8">🛢️ ${Math.round(c.waterStock)} galões água</span>`);
    if (c.friends.length > 0) rels.push(`<span class="rel-chip">👥 ${c.friends.length} amigos</span>`);
    if (c.rumorStance === 'believer') rels.push(`<span class="rel-chip" style="border-color:#3ddc84;color:#4ade80">✅ Acredita no alerta</span>`);
    else if (c.rumorStance === 'doubter') rels.push(`<span class="rel-chip" style="border-color:#f6c453;color:#f6c453">🤨 Duvida (Cético)</span>`);
    else if (c.rumorStance === 'disinformer') rels.push(`<span class="rel-chip" style="border-color:#ff5c6c;color:#ff5c6c">🤡 Espalha mentiras</span>`);
    $('insp-relations').innerHTML = rels.join('');
    $('insp-relations').querySelectorAll('[data-jump]').forEach(el => {
      el.addEventListener('click', () => {
        const jid = Number(el.dataset.jump);
        openInspector(jid);
        const target = activeSim.citizens[jid];
        if (target) renderer3d.focusOn(target.x, target.z, 26);
      });
    });

    const traits = [['Ganância', c.traits.greed, '#f6c453'], ['Cautela', c.traits.caution, '#4da3ff'], ['Empatia', c.traits.empathy, '#3ddc84'], ['Impulsiv.', c.traits.impulsivity, '#f45ca8']];
    $('insp-traits').innerHTML = traits.map(([l, v, col]) => `<div class="trait-row"><span>${l}</span><div class="trait-bar"><div class="trait-fill" style="width:${v}%;background:${col}"></div></div></div>`).join('');
    $('insp-history').innerHTML = c.history.length ? c.history.map(h => `<div>• ${h}</div>`).join('') : `<div style="opacity:.6">Local de trabalho: ${c.workPlaceName} · ${c.betAddicted ? 'Viciado em apostas' : (c.dirtyName ? 'Nome sujo' : 'Vida estável')}</div>`;
  }

  function openCompanyModal(citizenId) {
    const s = getActiveSim();
    if (!s) return;
    const info = s.getCitizenCompanyInfo(citizenId);
    if (!info) return;
    companyModalCitizenId = citizenId;
    $('comp-feedback').classList.add('hidden');
    renderCompanyModal(s, citizenId);
    $('company-modal').classList.remove('hidden');
    logEvent('INFO', `Abrindo painel da empresa: ${info.name}`, { ownerId: citizenId, status: info.statusText, users: info.users });
    audio.playPop();
  }

  function renderCompanyModal(activeSim, citizenId) {
    const info = activeSim.getCitizenCompanyInfo(citizenId);
    if (!info) { $('company-modal').classList.add('hidden'); companyModalCitizenId = null; return; }

    const alignLabel = info.alignment === 'evil' ? ' · ☠️ IA Sombria' : (info.isAI ? ' · ✨ IA Positiva' : '');
    $('comp-sector-badge').textContent = `🏢 ${info.sector.toUpperCase()} · ${info.tierName.toUpperCase()}${alignLabel}`;
    $('comp-name').textContent = info.name;
    $('comp-owner-meta').textContent = `Fundador(a): ${info.ownerName} · Desde ${info.foundedYear} · Valor de mercado: ${formatBRL(info.valuation)}`;

    const pill = $('comp-status-pill');
    pill.textContent = info.statusText;
    pill.className = `comp-status-pill ${info.statusCls}`;

    const riskText = info.bankrupt ? 'Falida' : (info.healthScore <= 30 ? 'Alto Risco de Falência' : (info.healthScore <= 55 ? 'Risco Moderado' : 'Risco Baixo'));
    $('comp-health-label').textContent = `${info.healthScore}/100 · ${riskText}`;
    $('comp-health-fill').style.width = `${info.healthScore}%`;

    const profitColor = info.monthlyProfit >= 0 ? '#3ddc84' : '#ff5c6c';
    const profitSign = info.monthlyProfit >= 0 ? '+' : '';
    $('comp-kpis').innerHTML = [
      { lbl: 'USUÁRIOS / CLIENTES', val: `${info.users}`, sub: `${info.userSharePct}% da cidade usando`, color: '#38bdf8' },
      { lbl: 'RECEITA / MÊS', val: formatBRL(info.monthlyRev), sub: `Nível ${info.level}/5 (${info.tierName})`, color: '#4ade80' },
      { lbl: 'DESPESAS / MÊS', val: formatBRL(info.monthlyExpenses), sub: `Folha + operação/servidores`, color: '#f6c453' },
      { lbl: 'LUCRO LÍQUIDO / MÊS', val: `${profitSign}${formatBRL(info.monthlyProfit)}`, sub: info.monthlyProfit < 0 ? 'Operando no prejuízo!' : 'Saldo operacional positivo', color: profitColor },
      { lbl: 'IMÓVEIS & SEDES', val: `${info.totalProperties}`, sub: `${info.companyProperties} da empresa · ${info.ownerProperties} do dono`, color: '#eab308' },
      { lbl: 'CAIXA & REPUTAÇÃO', val: formatBRL(info.cashReserve), sub: `Reputação/Confiança: ${info.reputation}%`, color: info.reputation < 35 ? '#ff5c6c' : '#a78bfa' }
    ].map(k => `<div class="sum-kpi"><div class="sk-lbl">${k.lbl}</div><div class="sk-val" style="color:${k.color};font-size:17px">${k.val}</div><div class="sk-sub">${k.sub}</div></div>`).join('');

    $('comp-emp-count').textContent = String(info.employees.length);
    const empList = $('comp-emp-list');
    empList.innerHTML = info.employees.length
      ? info.employees.map(emp => `
          <div class="comp-emp-row" data-emp-id="${emp.id}">
            <div><b>${emp.fullName}</b><br><small>${emp.job} · ${emp.age} anos</small></div>
            <div style="color:#4ade80;font-weight:800">${formatBRL(emp.salary)}/mês</div>
          </div>`).join('')
      : `<div style="opacity:.65;padding:6px">Nenhum funcionário contratado ainda. Use "Contratar Funcionário" abaixo ou deixe a empresa crescer!</div>`;

    const histList = $('comp-history-list');
    histList.innerHTML = info.history.length
      ? info.history.map(h => `<div>• ${h}</div>`).join('')
      : `<div style="opacity:.65;padding:6px">Sem registros recentes ainda.</div>`;
  }

  // =========================================================================
  // ESTUDIO DE NARRATIVA PERSONALIZADA (CUSTOM CREATOR)
  // =========================================================================
  function initCustomCreatorUI() {
    const updateAvatarPreview = () => {
      $('cc-look-label').textContent = `Visual #${creatorArchId + 1}`;
      window.MiniSoc.sprites.drawPortrait($('cc-avatar-preview'), creatorArchId);
    };
    updateAvatarPreview();

    $('cc-prev-look').addEventListener('click', () => { creatorArchId = (creatorArchId + 63) % 64; updateAvatarPreview(); audio.playClick(); });
    $('cc-next-look').addEventListener('click', () => { creatorArchId = (creatorArchId + 1) % 64; updateAvatarPreview(); audio.playClick(); });

    const renderChapters = () => {
      const list = $('chapters-list');
      if (!creatorChapters.length) {
        list.innerHTML = `<div style="font-size:11px;color:#94a3b8;padding:6px">Nenhum capítulo programado ainda — a simulação rodará 100% autônoma!</div>`;
        return;
      }
      const mNames = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
      list.innerHTML = creatorChapters.map((ch, idx) => `
        <div class="chapter-card">
          <div>
            <b>${mNames[ch.month]}/${ch.year} · ${ch.caption || 'Evento'}</b>
            <span>${ch.desc || ''}</span>
          </div>
          <button type="button" class="icon-mini" data-del-ch="${idx}">✕</button>
        </div>
      `).join('');
      list.querySelectorAll('[data-del-ch]').forEach(btn => {
        btn.addEventListener('click', () => { creatorChapters.splice(Number(btn.dataset.delCh), 1); renderChapters(); });
      });
    };
    renderChapters();

    $('btn-add-chapter').addEventListener('click', () => {
      const yr = Number($('ch-year').value) || (Number($('cc-start-year').value) + 1);
      const mo = Number($('ch-month').value) || 0;
      const cap = ($('ch-caption').value || 'NOVO CAPÍTULO').trim();
      const desc = ($('ch-desc').value || cap).trim();
      const eff = $('ch-effect').value;
      creatorChapters.push({ year: yr, month: mo, caption: cap, desc, effect: eff });
      creatorChapters.sort((a, b) => (a.year * 12 + a.month) - (b.year * 12 + b.month));
      $('ch-caption').value = '';
      $('ch-desc').value = '';
      renderChapters();
      audio.playPop();
    });

    $('btn-clear-chapters').addEventListener('click', () => { creatorChapters = []; renderChapters(); });

    const updateGoalPreview = () => {
      const txt = $('cc-char-goal-text').value;
      const preset = $('cc-char-goal').value;
      const parsed = parseLifeGoal(txt, preset);
      const box = $('cc-goal-ai-preview');
      box.innerHTML = `<span>🧠 IA entendeu:</span>` + parsed.tags.map(t => `<span class="goal-tag">${t}</span>`).join('');
    };
    $('cc-char-goal').addEventListener('change', e => {
      const val = e.target.value;
      if (val === 'custom') {
        $('cc-char-goal-text').focus();
        $('cc-char-goal-text').select();
      } else if (PRESET_GOAL_TEXTS[val]) {
        $('cc-char-goal-text').value = PRESET_GOAL_TEXTS[val];
      }
      updateGoalPreview();
    });
    $('cc-char-goal-text').addEventListener('input', () => {
      const preset = $('cc-char-goal').value;
      if (preset !== 'custom' && $('cc-char-goal-text').value.trim() !== (PRESET_GOAL_TEXTS[preset] || '')) {
        $('cc-char-goal').value = 'custom';
      }
      updateGoalPreview();
    });
    updateGoalPreview();

    ['greed', 'caution', 'empathy', 'charisma'].forEach(k => {
      const slider = $(`cc-t-${k}`);
      const lbl = $(`cc-v-${k}`);
      if (slider && lbl) {
        const sync = () => { lbl.textContent = slider.value; };
        slider.addEventListener('input', sync);
        sync();
      }
    });

    const collectCustomConfig = () => ({
      targetScenario: $('cc-target-scenario').value || 'custom',
      title: $('cc-title').value || 'Minha Narrativa',
      startYear: Number($('cc-start-year').value) || 2026,
      duration: Number($('cc-duration').value),
      economy: Number($('cc-economy').value) || 100,
      inequality: $('cc-inequality').value,
      aiWorldOn: $('cc-ai-world-on').checked,
      aiStance: $('cc-ai-stance').value,
      betsOn: $('cc-bets-on').checked,
      bankOn: $('cc-bank-on').checked,
      char: {
        name: $('cc-char-name').value || 'Lucas Andrade',
        age: Number($('cc-char-age').value) || 25,
        gender: $('cc-char-gender').value,
        archId: creatorArchId,
        job: $('cc-char-job').value || 'Empreendedor',
        workplace: $('cc-char-workplace').value,
        money: Number($('cc-char-money').value) || 0,
        debt: Number($('cc-char-debt').value) || 0,
        salary: Number($('cc-char-salary').value) || 0,
        socialClass: $('cc-char-class').value,
        goal: $('cc-char-goal').value,
        goalText: $('cc-char-goal-text').value.trim(),
        focusMode: $('cc-goal-focus-mode').value,
        traits: {
          greed: Number($('cc-t-greed').value),
          caution: Number($('cc-t-caution').value),
          empathy: Number($('cc-t-empathy').value),
          charisma: Number($('cc-t-charisma').value)
        }
      },
      chapters: [...creatorChapters]
    });

    $('btn-export-story').addEventListener('click', () => {
      const cfg = collectCustomConfig();
      const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'MinhaNarrativa_MiniSociedade.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

          const applyConfigToForm = (cfg) => {
            $('cc-target-scenario').value = cfg.targetScenario || 'custom';
            $('cc-title').value = cfg.title || '';
            $('cc-start-year').value = cfg.startYear || 2026;
            $('cc-duration').value = String(cfg.duration ?? 10);
            $('cc-economy').value = cfg.economy || 100;
            $('cc-inequality').value = cfg.inequality || 'brazil';
            $('cc-ai-world-on').checked = !!cfg.aiWorldOn;
            $('cc-ai-stance').value = cfg.aiStance || 'auto';
            $('cc-bets-on').checked = !!cfg.betsOn;
            $('cc-bank-on').checked = !!cfg.bankOn;
            if (cfg.char) {
              $('cc-char-name').value = cfg.char.name || '';
              $('cc-char-age').value = cfg.char.age || 25;
              $('cc-char-gender').value = cfg.char.gender || 'M';
              creatorArchId = Number(cfg.char.archId) || 0;
              updateAvatarPreview();
              $('cc-char-job').value = cfg.char.job || '';
              $('cc-char-workplace').value = cfg.char.workplace || 'plaza';
              $('cc-char-money').value = cfg.char.money ?? 2500;
              $('cc-char-debt').value = cfg.char.debt ?? 0;
              $('cc-char-salary').value = cfg.char.salary ?? 2800;
              $('cc-char-class').value = cfg.char.socialClass || 'mid';
              $('cc-char-goal').value = cfg.char.goal || 'rich';
              $('cc-char-goal-text').value = cfg.char.goalText || PRESET_GOAL_TEXTS[cfg.char.goal] || '';
              $('cc-goal-focus-mode').value = cfg.char.focusMode || 'strict';
              if (cfg.char.traits) {
                ['greed', 'caution', 'empathy', 'charisma'].forEach(k => {
                  if (cfg.char.traits[k] !== undefined) {
                    $(`cc-t-${k}`).value = cfg.char.traits[k];
                    $(`cc-v-${k}`).textContent = cfg.char.traits[k];
                  }
                });
              }
              updateGoalPreview();
            }
            creatorChapters = Array.isArray(cfg.chapters) ? cfg.chapters : [];
            renderChapters();
          };

          $('preset-el-gato').addEventListener('click', () => {
            applyConfigToForm({
              title: 'El Gato cria o El Hero no Mundo das IAs',
              startYear: 2026, duration: 10, economy: 100, inequality: 'brazil',
              aiWorldOn: true, aiStance: 'good', betsOn: false, bankOn: false,
              char: {
                name: 'El Gato JR', age: 17, gender: 'M', archId: 6,
                job: 'Streamer', workplace: 'plaza', money: 600, debt: 0, salary: 1000,
                socialClass: 'mid', goal: 'custom',
                goalText: 'Usar IAs para criar a empresa de jogos El Hero e SaaS legal, faturar R$ 1 milhão sem bets',
                focusMode: 'strict',
                traits: { greed: 90, caution: 35, empathy: 68, charisma: 95 }
              },
              chapters: [
                { year: 2026, month: 6, caption: 'PROTÓTIPO DO EL HERO COM IA!', desc: 'El Gato JR usa ferramentas de IA nas lives para montar a primeira demo jogável do El Hero.', effect: 'char_fame' },
                { year: 2027, month: 4, caption: 'BOOM DE IAs DO BEM!', desc: 'A cidade adota jogos e SaaS feitos com IA e o estúdio explode em jogadores.', effect: 'ai_good_boom' },
                { year: 2029, month: 8, caption: 'ONDA DE IAs SOMBRIAS NA CIDADE!', desc: 'Concorrentes lançam apps viciantes e deepfakes — El Gato decide manter a ética ou lucrar no caos.', effect: 'ai_dark_wave' }
              ]
            });
            audio.playPop();
            logEvent('INFO', 'Preset carregado: El Gato JR (Mundo das IAs)');
          });

          $('preset-ai-saas').addEventListener('click', () => {
            applyConfigToForm({
              title: 'Mundo das IAs: Startup SaaS do Bem',
              startYear: 2026, duration: 10, economy: 100, inequality: 'brazil',
              aiWorldOn: true, aiStance: 'good', betsOn: false, bankOn: false,
              char: {
                name: 'Sofia Tech', age: 23, gender: 'F', archId: 14,
                job: 'Fundador de SaaS', workplace: 'home', money: 1500, debt: 0, salary: 2200,
                socialClass: 'mid', goal: 'ai_startup',
                goalText: 'Usar IAs para criar um SaaS útil que ajude a cidade e faturar R$ 1 milhão',
                focusMode: 'strict',
                traits: { greed: 65, caution: 60, empathy: 85, charisma: 78 }
              },
              chapters: [
                { year: 2027, month: 2, caption: 'PRIMEIRO SAAS DE IA LANÇADO!', desc: 'O SaaS automatiza pequenos comércios e gera novos empregos na cidade.', effect: 'ai_good_boom' }
              ]
            });
            audio.playPop();
            logEvent('INFO', 'Preset carregado: Startup SaaS com IA');
          });

          $('preset-ai-evil').addEventListener('click', () => {
            applyConfigToForm({
              title: 'Mundo das IAs: Império Sombrio',
              startYear: 2026, duration: 10, economy: 100, inequality: 'extreme',
              aiWorldOn: true, aiStance: 'evil', betsOn: true, bankOn: false,
              char: {
                name: 'Viktor Zero', age: 26, gender: 'M', archId: 22,
                job: 'Programador', workplace: 'plaza', money: 2000, debt: 0, salary: 3500,
                socialClass: 'mid', goal: 'ai_evil',
                goalText: 'Usar IAs sombrias para criar apps viciantes e lucrar R$ 2 milhões dominando a cidade',
                focusMode: 'strict',
                traits: { greed: 98, caution: 25, empathy: 12, charisma: 82 }
              },
              chapters: [
                { year: 2027, month: 5, caption: 'ONDA DE IAs SOMBRIAS!', desc: 'Automação agressiva e deepfakes espalham demissões e lucros recordes.', effect: 'ai_dark_wave' }
              ]
            });
            audio.playPop();
            logEvent('INFO', 'Preset carregado: Império IA Sombria');
          });

    $('btn-import-story').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          applyConfigToForm(JSON.parse(reader.result));
          audio.playFanfare();
        } catch (err) {
          logEvent('ERROR', 'Falha ao importar roteiro JSON', { error: err.message });
        }
      };
      reader.readAsText(file);
    });

    const openCreator = (targetScenario = null) => {
      logEvent('INFO', 'Abrindo criador de narrativa personalizada', { targetScenario });
      paused = true; updatePlayBtn();
      if (typeof targetScenario === 'string' && targetScenario) {
        $('cc-target-scenario').value = targetScenario;
        const scGoals = window.MiniSoc.scenarioGoals || {};
        if (scGoals[targetScenario]) {
          $('cc-char-goal').value = 'custom';
          $('cc-char-goal-text').value = scGoals[targetScenario];
          updateGoalPreview();
        }
      }
      $('scenario-modal').classList.add('hidden');
      $('custom-creator-modal').classList.remove('hidden');
    };
    $('cc-target-scenario').addEventListener('change', (e) => {
      const scGoals = window.MiniSoc.scenarioGoals || {};
      if (scGoals[e.target.value]) {
        $('cc-char-goal').value = 'custom';
        $('cc-char-goal-text').value = scGoals[e.target.value];
        updateGoalPreview();
      }
    });
    $('btn-open-custom-creator').addEventListener('click', () => openCreator('custom'));
    $('btn-custom-open-hud').addEventListener('click', () => openCreator());
    document.querySelectorAll('.sc-custom-hero-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.playClick();
        openCreator(btn.dataset.heroScenario || 'custom');
      });
    });
    $('btn-close-creator').addEventListener('click', () => {
      $('custom-creator-modal').classList.add('hidden');
      $('scenario-modal').classList.remove('hidden');
    });

    $('btn-launch-custom').addEventListener('click', () => {
      logEvent('INFO', 'Botao Iniciar Minha Narrativa clicado');
      const cfg = collectCustomConfig();
      const seed = Number($('input-seed').value) || 2026;
      const targetSc = cfg.targetScenario || 'custom';
      audio.playFanfare();
      startScenario(targetSc, seed, true, cfg);
    });
  }

  function showSummaryModal(summary, monteCarloRuns = null) {
    paused = true; updatePlayBtn(); audio.playFanfare();
    $('summary-subtitle').textContent = monteCarloRuns ? `MÉDIA DE 10 SIMULAÇÕES INDEPENDENTES · ${sim.scenarioDef.badge}` : summary.subtitle;
    $('summary-headline').textContent = summary.headline;
    let kpis = summary.kpis, metaLine = '';
    if (monteCarloRuns && sim.scenarioDef.aggregateMonteCarlo) { const agg = sim.scenarioDef.aggregateMonteCarlo(monteCarloRuns); kpis = agg.kpis; metaLine = agg.metaLine; }
    $('summary-meta-line').textContent = metaLine;
    $('summary-kpis').innerHTML = kpis.map(k => `<div class="sum-kpi"><div class="sk-lbl">${k.lbl}</div><div class="sk-val" style="color:${k.color || '#fff'}">${k.val}</div><div class="sk-sub">${k.sub || ''}</div></div>`).join('');
    const compBox = $('summary-comparison');
    if (summary.comparison && !monteCarloRuns) {
      compBox.classList.remove('hidden');
      compBox.innerHTML = `<table class="comp-table"><thead><tr><th>Indicador (10 anos)</th><th>${summary.comparison.colA}</th><th>${summary.comparison.colB}</th></tr></thead><tbody>${summary.comparison.rows.map(r => `<tr><td>${r.metric}</td><td class="${r.aBad ? 'bad' : ''}">${r.a}</td><td class="good">${r.b}</td></tr>`).join('')}</tbody></table>`;
    } else compBox.classList.add('hidden');
    $('summary-notes').textContent = summary.notes || '';
    drawSummaryChart(summary.series || [], summary.chartLabel || '', summary.chartColor || '#f6c453');
    $('summary-modal').classList.remove('hidden');
  }

  function drawSummaryChart(series, title, color) {
    const c = $('summary-chart'), ctx = c.getContext('2d'), W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#94a3b8'; ctx.font = '700 11px "Segoe UI", sans-serif'; ctx.fillText(title, 12, 16);
    if (!series || series.length < 2) { ctx.fillStyle = '#64748b'; ctx.fillText('Simule mais meses para gerar a curva histórica.', 12, H / 2); return; }
    const padL = 64, padR = 16, padT = 28, padB = 26, plotW = W - padL - padR, plotH = H - padT - padB;
    const maxVal = Math.max(1, ...series.map(s => s.primary));
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.font = '600 10px "Segoe UI", sans-serif'; ctx.fillStyle = '#94a3b8';
    for (let g = 0; g <= 3; g++) {
      const y = padT + (plotH * g) / 3; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      const v = maxVal * (1 - g / 3); ctx.fillText(v > 1000 ? formatBRL(v) : Math.round(v), 6, y + 3);
    }
    ctx.beginPath();
    series.forEach((pt, idx) => { const x = padL + (idx / (series.length - 1)) * plotW, y = padT + plotH - (pt.primary / maxVal) * plotH; if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.lineTo(padL + plotW, padT + plotH); ctx.lineTo(padL, padT + plotH); ctx.closePath();
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH); grad.addColorStop(0, color + '55'); grad.addColorStop(1, color + '05'); ctx.fillStyle = grad; ctx.fill();
    ctx.fillStyle = '#cbd5e1'; ctx.fillText(series[0].label, padL, H - 8);
    const lastLbl = series[series.length - 1].label; ctx.fillText(lastLbl, W - padR - ctx.measureText(lastLbl).width, H - 8);
  }

  function exportReportJSON() {
    if (!sim) return;
    const blob = new Blob([JSON.stringify({ scenario: sim.scenarioId, seed: sim.seed, finalDate: sim.getFullDateStr(), totalDays: sim.totalDays, marriages: sim.marriagesCount, births: sim.birthsCount, summary: sim.scenarioDef.getSummary(sim), chronicle: sim.chronicle }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `MiniSociedade_${sim.scenarioId}_seed${sim.seed}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function captureScreenshotPNG() {
    if (!renderer3d) return;
    const a = document.createElement('a');
    a.href = renderer3d.canvas.toDataURL('image/png');
    a.download = `MiniSociedade_3D_${sim ? sim.getFullDateStr().replace('/', '-') : 'print'}.png`;
    a.click();
    audio.playPop();
  }

  function bindUI() {
    document.querySelectorAll('.cat-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const cat = tab.dataset.cat || 'all';
        document.querySelectorAll('.cat-tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.sc-card').forEach(card => {
          card.classList.toggle('hidden', cat !== 'all' && card.dataset.cat !== cat);
        });
        audio.playClick();
      });
    });

    document.querySelectorAll('.sc-card').forEach(card => card.addEventListener('click', (e) => {
      if (e.target.closest('.sc-custom-hero-btn')) return;
      logEvent('INFO', `Cartao de cenario clicado: ${card.dataset.scenario}`);
      audio.playClick();
      startScenario(card.dataset.scenario, Number($('input-seed').value) || 2026, true);
    }));
    $('btn-random-seed').addEventListener('click', () => { $('input-seed').value = Math.floor(1000 + Math.random() * 90000); audio.playClick(); });
    $('btn-menu').addEventListener('click', () => { paused = true; updatePlayBtn(); $('scenario-modal').classList.remove('hidden'); });
    const togglePlayPause = () => {
      if (paused && sim && sim.finished) {
        sim.continueEndless();
        refreshChronicle();
      }
      paused = !paused;
      updatePlayBtn();
      audio.playClick();
    };
    $('btn-play-pause').addEventListener('click', togglePlayPause);
    document.querySelectorAll('.speed-btn').forEach(btn => btn.addEventListener('click', () => { setSpeed(Number(btn.dataset.speed)); audio.playClick(); }));
    $('btn-view-mode').addEventListener('click', () => { if (!renderer3d) return; const n = renderer3d.viewMode === '3d' ? 'iso' : '3d'; renderer3d.setViewMode(n); $('btn-view-mode').textContent = n === 'iso' ? '📐 Iso' : '🧊 3D'; audio.playClick(); });
    $('btn-daynight').addEventListener('click', () => { if (!renderer3d) return; renderer3d.dayNightEnabled = !renderer3d.dayNightEnabled; $('btn-daynight').classList.toggle('active', renderer3d.dayNightEnabled); audio.playClick(); });
    $('btn-auto-cam').addEventListener('click', () => { if (!renderer3d) return; renderer3d.autoCam = !renderer3d.autoCam; $('btn-auto-cam').classList.toggle('active', renderer3d.autoCam); audio.playClick(); });
    $('btn-lock-hero').addEventListener('click', () => {
      const s = getActiveSim();
      const hero = s && s.vips && (s.vips.hero || s.vips.mateus);
      if (!hero || !renderer3d) return;
      if (renderer3d.lockFollow && renderer3d.followCitizenId === hero.id) {
        renderer3d.lockFollow = false;
        renderer3d.followCitizenId = null;
        $('btn-lock-hero').classList.remove('active');
        $('btn-lock-hero').textContent = `🔓 ${hero.name.slice(0, 10)}`;
      } else {
        renderer3d.lockOnCitizen(hero, 26);
        openInspector(hero.id);
        $('btn-lock-hero').classList.add('active');
        $('btn-lock-hero').textContent = `📌 ${hero.name.slice(0, 10)}`;
      }
      audio.playClick();
    });
    $('btn-cam-overview').addEventListener('click', () => {
      if (!renderer3d) return;
      renderer3d.resetOverview();
      $('btn-lock-hero').classList.remove('active');
      audio.playClick();
    });
    $('btn-twin-toggle').addEventListener('click', () => { if (!sim || !sim.twin) return; viewingTwin = !viewingTwin; $('btn-twin-toggle').classList.toggle('active', viewingTwin); $('hud-twin-indicator').classList.toggle('hidden', !viewingTwin); refreshHUD(); refreshChronicle(); audio.playPop(); });
    $('btn-events-drawer').addEventListener('click', () => { $('events-drawer').classList.toggle('hidden'); audio.playClick(); });
    $('btn-close-events').addEventListener('click', () => $('events-drawer').classList.add('hidden'));
    document.querySelectorAll('.evt-btn').forEach(btn => btn.addEventListener('click', () => { const s = getActiveSim(); if (!s) return; s.triggerDirectorEvent(btn.dataset.evt); refreshHUD(); refreshChronicle(); }));
    ['econ', 'happy', 'health'].forEach(k => $(`custom-evt-${k}`).addEventListener('input', e => { const v = Number(e.target.value); $(`val-${k}`).textContent = (v > 0 && k !== 'health' ? '+' : '') + v; }));
    $('btn-trigger-custom').addEventListener('click', () => { const s = getActiveSim(); if (!s) return; s.triggerDirectorEvent('custom', { name: $('custom-evt-name').value || 'Evento Especial', econ: $('custom-evt-econ').value, happy: $('custom-evt-happy').value, health: $('custom-evt-health').value }); $('custom-evt-name').value = ''; refreshHUD(); refreshChronicle(); });
    const trigger10x = () => { if (!sim) return; showSummaryModal(sim.scenarioDef.getSummary(sim), CitySimulation.runMonteCarlo10(sim.scenarioId, sim.seed, sim.customConfig)); };
    $('btn-run-10x').addEventListener('click', trigger10x); $('btn-summary-10x').addEventListener('click', trigger10x);
    $('btn-summary-export').addEventListener('click', exportReportJSON);
    $('btn-summary-restart').addEventListener('click', () => { const ns = Math.floor(1000 + Math.random() * 90000); $('input-seed').value = ns; startScenario(sim.scenarioId, ns, true, sim.customConfig); });
    const continueFromSummary = () => {
      $('summary-modal').classList.add('hidden');
      if (sim && sim.finished) {
        sim.continueEndless();
        refreshChronicle();
      }
      paused = false;
      updatePlayBtn();
    };
    $('btn-summary-close').addEventListener('click', continueFromSummary);
    $('btn-summary-menu').addEventListener('click', () => { $('summary-modal').classList.add('hidden'); $('scenario-modal').classList.remove('hidden'); });
    const toggleCinema = () => { const on = document.body.classList.toggle('cinema-mode'); $('cinema-hint').classList.toggle('hidden', !on); if (on) setTimeout(() => $('cinema-hint').classList.add('hidden'), 3200); };
    $('btn-cinema').addEventListener('click', toggleCinema);
    const toggleAspect = () => { $('vertical-frame-mask').classList.toggle('hidden'); $('btn-aspect').classList.toggle('active'); };
    $('btn-aspect').addEventListener('click', toggleAspect);
    $('btn-screenshot').addEventListener('click', captureScreenshotPNG);
    $('btn-music').addEventListener('click', () => { const on = audio.toggleMusic(); $('btn-music').classList.toggle('active', on); });
    $('btn-mute').addEventListener('click', () => { $('btn-mute').textContent = audio.toggleMute() ? '🔇' : '🔊'; });

    // Tabs Painel Direito (Geral vs Top 5) + delegacao de clique no ranking
    $('tab-right-main').addEventListener('click', (e) => {
      e.stopPropagation();
      rightTab = 'main';
      $('tab-right-main').classList.add('active');
      $('tab-right-top').classList.remove('active');
      $('hud-top-right').scrollTop = 0;
      audio.playClick();
      refreshHUD();
    });
    $('tab-right-top').addEventListener('click', (e) => {
      e.stopPropagation();
      rightTab = 'top';
      lastRankingHtml = '';
      $('tab-right-top').classList.add('active');
      $('tab-right-main').classList.remove('active');
      $('hud-top-right').scrollTop = 0;
      audio.playClick();
      logEvent('INFO', 'Aba Top 5 aberta no painel direito');
      refreshHUD();
    });
    $('hud-right-ranking').addEventListener('click', (e) => {
      const row = e.target.closest('[data-rank-cid]');
      if (!row) return;
      const activeSim = getActiveSim();
      if (!activeSim) return;
      const cid = Number(row.dataset.rankCid);
      const c = activeSim.citizens[cid];
      if (!c) return;
      openInspector(cid);
      if (renderer3d) renderer3d.lockOnCitizen(c, 26);
      const hero = activeSim.vips && activeSim.vips.hero;
      if (hero && cid !== hero.id) {
        $('btn-lock-hero').classList.remove('active');
        $('btn-lock-hero').textContent = `🔓 ${hero.name.slice(0, 10)}`;
      }
      audio.playClick();
    });

    // Modal da Empresa (Ver Empresa + Funcionarios + Acoes)
    $('btn-view-company').addEventListener('click', () => {
      if (selectedCitizenId !== null) openCompanyModal(selectedCitizenId);
    });
    $('btn-close-company').addEventListener('click', () => {
      $('company-modal').classList.add('hidden');
      companyModalCitizenId = null;
    });
    $('company-modal').addEventListener('click', (e) => {
      if (e.target === $('company-modal')) {
        $('company-modal').classList.add('hidden');
        companyModalCitizenId = null;
      }
    });
    $('comp-emp-list').addEventListener('click', (e) => {
      const row = e.target.closest('[data-emp-id]');
      if (!row) return;
      const s = getActiveSim();
      const eid = Number(row.dataset.empId);
      if (!s || !s.citizens[eid]) return;
      $('company-modal').classList.add('hidden');
      companyModalCitizenId = null;
      openInspector(eid);
      if (renderer3d) renderer3d.lockOnCitizen(s.citizens[eid], 24);
      audio.playClick();
    });
    document.querySelectorAll('[data-comp-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = getActiveSim();
        if (!s || companyModalCitizenId === null) return;
        const res = s.executeCompanyAction(companyModalCitizenId, btn.dataset.compAct);
        const fb = $('comp-feedback');
        fb.textContent = res.msg;
        fb.classList.remove('hidden');
        if (res.ok) audio.playCoin(); else audio.playAlert();
        renderCompanyModal(s, companyModalCitizenId);
        refreshHUD();
        refreshChronicle();
      });
    });

    // Minimapa clique & Heatmap
    $('minimap-canvas').addEventListener('click', e => {
      if (!renderer3d) return;
      const rect = e.target.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      renderer3d.lockFollow = false;
      renderer3d.followCitizenId = null;
      $('btn-lock-hero').classList.remove('active');
      renderer3d.focusOn(nx * 190 - 95, ny * 190 - 95, Math.min(60, renderer3d.distance));
      audio.playClick();
    });
    const cycleHeat = () => {
      const m = renderer3d.cycleHeatmap();
      const labels = { normal: '🔥 Normal', wealth: '💰 Riqueza', happiness: '😊 Humor', debt: '💸 Dívida', health: '🏥 Saúde' };
      $('btn-heatmap').textContent = labels[m] || m;
      $('btn-heatmap').classList.toggle('active', m !== 'normal');
    };
    $('btn-heatmap').addEventListener('click', cycleHeat);

    // Filtros Cronica
    $('btn-filter-all').addEventListener('click', () => { chronicleFilter = 'all'; $('btn-filter-all').classList.add('active'); $('btn-filter-life').classList.remove('active'); refreshChronicle(); });
    $('btn-filter-life').addEventListener('click', () => { chronicleFilter = 'life'; $('btn-filter-life').classList.add('active'); $('btn-filter-all').classList.remove('active'); refreshChronicle(); });

    // Inspetor & Busca & Acoes Manuais
    $('btn-close-inspector').addEventListener('click', closeInspector);
    $('insp-search-input').addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      const s = getActiveSim();
      if (!q || !s) return;
      const found = s.citizens.find(c => c.alive && (c.fullName.toLowerCase().includes(q) || c.job.toLowerCase().includes(q)));
      if (found) {
        selectedCitizenId = found.id;
        if (renderer3d) renderer3d.followCitizenId = found.id;
        renderInspectorData(s, found.id);
      }
    });
    $('insp-search-input').addEventListener('keydown', e => {
      if (e.key === 'Enter' && selectedCitizenId !== null && renderer3d) {
        const s = getActiveSim();
        const c = s && s.citizens[selectedCitizenId];
        if (c) renderer3d.focusOn(c.x, c.z, 26);
      }
    });

    const saveCitizenGoal = () => {
      const s = getActiveSim();
      if (!s || selectedCitizenId === null) return;
      const txt = $('insp-goal-input').value.trim();
      const focusMode = $('insp-focus-select').value;
      const profile = s.setCitizenGoal(selectedCitizenId, txt, 'custom', focusMode);
      if (profile) {
        logEvent('INFO', `Objetivo editado em jogo para cidadao #${selectedCitizenId}`, { goal: profile.rawText, intents: profile.intents, focusMode });
        $('insp-goal-input').blur();
        audio.playPop();
        refreshHUD();
        refreshChronicle();
      }
    };
    $('btn-save-citizen-goal').addEventListener('click', saveCitizenGoal);
    $('insp-goal-input').addEventListener('keydown', e => { if (e.key === 'Enter') saveCitizenGoal(); });
    $('insp-focus-select').addEventListener('change', saveCitizenGoal);

    document.querySelectorAll('.act-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = getActiveSim();
        if (!s || selectedCitizenId === null) return;
        s.executeCitizenAction(selectedCitizenId, btn.dataset.act);
        refreshHUD(); refreshChronicle(); audio.playCoin();
      });
    });
    $('btn-follow-citizen').addEventListener('click', () => {
      const s = getActiveSim();
      if (selectedCitizenId !== null && s && s.citizens[selectedCitizenId] && renderer3d) {
        renderer3d.lockOnCitizen(s.citizens[selectedCitizenId], 24);
        audio.playClick();
      }
    });
    $('btn-random-citizen').addEventListener('click', () => {
      const s = getActiveSim(); if (!s) return;
      const alive = s.citizens.filter(c => c.alive);
      if (!alive.length) return;
      openInspector(alive[Math.floor(Math.random() * alive.length)].id);
      if (renderer3d) renderer3d.desiredDistance = 26; audio.playClick();
    });
    $('btn-focus-next-vip').addEventListener('click', () => { const s = getActiveSim(); if (!s) return; const vips = s.citizens.filter(c => c.isVip && c.alive); if (!vips.length) return; vipCycleIdx = (vipCycleIdx + 1) % vips.length; openInspector(vips[vipCycleIdx].id); if (renderer3d) renderer3d.desiredDistance = 28; });
    $('btn-toggle-chronicle').addEventListener('click', () => { const ch = $('hud-chronicle'); ch.classList.toggle('collapsed'); $('btn-toggle-chronicle').textContent = ch.classList.contains('collapsed') ? '+' : '–'; });
    $('phone-popup').addEventListener('click', () => $('phone-popup').classList.add('hidden'));

    // Bloqueia atalhos de salvar/copiar fonte (Ctrl+S, Cmd+S, Ctrl+U) e menu de contexto fora de inputs
    document.addEventListener('contextmenu', e => {
      if (!(e.target instanceof Element && e.target.closest('input, textarea'))) e.preventDefault();
    });

    window.addEventListener('keydown', e => {
      const k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'u' || e.code === 'KeyS' || e.code === 'KeyU')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === 'Escape') {
        $('company-modal').classList.add('hidden');
        if (!$('summary-modal').classList.contains('hidden')) continueFromSummary();
        $('events-drawer').classList.add('hidden');
        if (!$('custom-creator-modal').classList.contains('hidden')) {
          $('custom-creator-modal').classList.add('hidden');
          if (!sim) $('scenario-modal').classList.remove('hidden');
        }
        return;
      }
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlayPause(); }
      else if (e.code === 'KeyH') toggleCinema();
      else if (e.code === 'KeyC' && renderer3d) { renderer3d.autoCam = !renderer3d.autoCam; $('btn-auto-cam').classList.toggle('active', renderer3d.autoCam); }
      else if (e.code === 'KeyV' && renderer3d) { const n = renderer3d.viewMode === '3d' ? 'iso' : '3d'; renderer3d.setViewMode(n); $('btn-view-mode').textContent = n === 'iso' ? '📐 Iso' : '🧊 3D'; }
      else if (e.code === 'KeyM' && renderer3d) cycleHeat();
      else if (e.code === 'KeyP') captureScreenshotPNG();
      else if (e.code === 'Digit9') toggleAspect();
    }, { capture: true });
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const activeSim = getActiveSim();
    if (sim && !paused) {
      const daysPerSec = simSpeed * (sim.scenarioId === 'time_bank' ? 9.5 : 3.2);
      const prevLen = activeSim.chronicle.length;
      sim.advanceDays(daysPerSec * dt);
      activeSim.updateVisualMovement(dt, simSpeed);
      processCutscenes(activeSim);
      if (activeSim.chronicle.length !== prevLen) refreshChronicle();
      if (sim.finished && !summaryShownForSim) { summaryShownForSim = true; showSummaryModal(sim.scenarioDef.getSummary(sim)); }
    } else if (activeSim) {
      for (let i = activeSim.floatingTexts.length - 1; i >= 0; i--) { activeSim.floatingTexts[i].ttl -= dt; if (activeSim.floatingTexts[i].ttl <= 0) activeSim.floatingTexts.splice(i, 1); }
    }
    if (now - lastHudTime > 150) { lastHudTime = now; refreshHUD(); }
    if (renderer3d) renderer3d.render(activeSim, dt, paused);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
