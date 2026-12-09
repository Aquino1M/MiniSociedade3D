(function () {
  window.MiniSoc = window.MiniSoc || {};
  const fmt = (v) => window.MiniSoc.sim.formatBRL(v);

  const SCENARIO_GOALS = {
    meteor_10y: 'Construir bunkers e juntar R$ 200 mil para sobreviver ao meteoro de 2036',
    pandemic_city: 'Combater a pandemia sem vacina, salvar doentes e proteger a economia',
    water_end: 'Construir cisternas comunitárias e salvar a água da represa antes da seca',
    secret_prophet: 'Alertar a cidade sobre o colapso de 2031 e proteger patrimônio antes do desastre',
    knows_simulation: 'Descobrir glitches na cidade e despertar 250 moradores da simulação',
    melting_money: 'Proteger patrimônio comprando 3 imóveis antes que o dinheiro derreta -5%/semana',
    pyramid_scheme: 'Expandir a pirâmide financeira e lucrar milhões antes do colapso',
    no_money: 'Viver sem dinheiro realizando trocas, cooperação e construindo família',
    ai_government: 'Prosperar sob governo da IA por 100 anos mantendo liberdade e carreira',
    no_internet: 'Construir laços reais, casar e prosperar 10 anos sem internet',
    one_knows_meteor: 'Convencer moradores do meteoro secreto e construir bunkers para sobreviver',
    one_knows_cure: 'Distribuir a cura secreta da pandemia e salvar a cidade',
    one_knows_lottery: 'Usar o almanaque secreto de prêmios para ficar milionário e ajudar a cidade',
    one_knows_water: 'Alertar a cidade sobre a seca e construir cisternas antes que a água acabe'
  };
  window.MiniSoc.scenarioGoals = Object.assign(window.MiniSoc.scenarioGoals || {}, SCENARIO_GOALS);

  // Helper: aplica personagem criado pelo usuario e garante o objetivo tematico do cenario!
  function applyCustomHeroIfProvided(sim, fallbackHero, opts) {
    const cfg = opts && opts.customConfig;
    const defaultGoal = SCENARIO_GOALS[sim.scenarioId] || 'Prosperar e cumprir o desafio do cenário';
    if (!cfg || !cfg.char) {
      // Garante que o protagonista padrão nunca comece como estudante menor de idade sem renda
      if (fallbackHero.age < 21 || fallbackHero.job === 'Estudante' || !fallbackHero.employed || fallbackHero.salary <= 0) {
        fallbackHero.age = Math.max(23, fallbackHero.age);
        if (fallbackHero.job === 'Estudante' || !fallbackHero.employed) {
          fallbackHero.job = fallbackHero.isFemale ? 'Enfermeira' : 'Analista';
        }
        fallbackHero.employed = true;
        fallbackHero.salary = Math.max(3200, fallbackHero.salary || 3400);
        fallbackHero.money = Math.max(1800, fallbackHero.money || 1800);
        if (fallbackHero.archId < 9) fallbackHero.archId = 9 + Math.floor(sim.rng() * 39);
      }
      sim.setCitizenGoal(fallbackHero.id, defaultGoal, 'custom', 'strict');
      sim.decideCitizenStrategy(fallbackHero);
      return fallbackHero;
    }
    const ch = cfg.char;
    const fullName = (ch.name || fallbackHero.fullName).trim();
    const firstName = fullName.split(' ')[0] || fallbackHero.name;
    const sClass = ch.socialClass || 'mid';
    const assigned = sim.assignHomeByClass ? sim.assignHomeByClass(sClass) : { id: 1, address: 'Rua das Flores, Nº 22', doorX: 6, doorZ: 14 };
    const homeX = assigned.doorX, homeZ = assigned.doorZ;
    const customSalary = ch.salary != null ? Math.max(0, Number(ch.salary) || 0) : fallbackHero.salary;
    const customMoney = ch.money != null ? Math.max(0, Number(ch.money) || 0) : fallbackHero.money;
    Object.assign(fallbackHero, {
      name: firstName,
      fullName,
      age: Math.max(12, Math.min(90, Number(ch.age) || fallbackHero.age)),
      isFemale: ch.gender === 'F',
      job: (ch.job || fallbackHero.job).trim(),
      salary: customSalary,
      employed: customSalary > 0,
      money: customMoney,
      debt: Math.max(0, Number(ch.debt) || 0),
      socialClass: sClass,
      archId: Number(ch.archId) || fallbackHero.archId,
      isVip: true,
      vipTag: firstName.toUpperCase(),
      vipColor: '#f6c453',
      homeId: assigned.id, homeAddress: assigned.address, ownsHome: true,
      homeX, homeZ, x: homeX, z: homeZ
    });
    if (ch.traits) {
      fallbackHero.traits.greed = Number(ch.traits.greed ?? fallbackHero.traits.greed);
      fallbackHero.traits.caution = Number(ch.traits.caution ?? fallbackHero.traits.caution);
      fallbackHero.traits.empathy = Number(ch.traits.empathy ?? fallbackHero.traits.empathy);
      fallbackHero.traits.charisma = Number(ch.traits.charisma ?? fallbackHero.traits.charisma);
    }
    const chosenGoal = (ch.goalText && ch.goalText.trim()) ? ch.goalText.trim() : defaultGoal;
    sim.setCitizenGoal(fallbackHero.id, chosenGoal, ch.goal || 'custom', ch.focusMode || 'strict');
    sim.decideCitizenStrategy(fallbackHero);
    return fallbackHero;
  }

  function makeBasicMonteCarlo(label, color) {
    return (runs) => {
      const avgSurv = Math.round(runs.reduce((a, r) => a + (r.metricA || 0), 0) / runs.length);
      const avgHap = Math.round(runs.reduce((a, r) => a + (r.happiness || 50), 0) / runs.length);
      return {
        metaLine: `MÉDIA DE 10 SIMULAÇÕES (${label}): Indicador ${avgSurv} · Felicidade ${avgHap}/100`,
        kpis: [
          { lbl: 'INDICADOR MÉDIO (10x)', val: `${avgSurv}`, sub: 'média de 10 linhas do tempo', color: color || '#f6c453' },
          { lbl: 'FELICIDADE MÉDIA', val: `${avgHap}/100`, sub: 'moral da cidade', color: '#3ddc84' },
          { lbl: 'SIMULAÇÕES', val: '10', sub: '1.000 agentes cada', color: '#4da3ff' },
          { lbl: 'CONSISTÊNCIA', val: '100%', sub: 'experimento completo', color: '#f45ca8' }
        ]
      };
    };
  }

  // =========================================================================
  // 1. METEORO EM 10 ANOS (FIM DO MUNDO)
  // =========================================================================
  const meteorScenario = {
    id: 'meteor_10y',
    badge: '☄️ METEORO EM 10 ANOS (FIM DO MUNDO)',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || `LÍDER ${hero.name.toUpperCase()}`; hero.vipColor = '#ff5c6c';
      sim.vips = { hero };
      sim.state = {
        bunkersBuilt: 0, bunkerCapacity: 0, partySpenders: 0, panicked: 0,
        impacted: false, survivors: 1000, monthsLeft: 120
      };
      sim.logEvent('☄️ ALERTA GLOBAL: Um meteoro atingirá a cidade em EXATAMENTE 10 anos! Cada morador decide como viver até lá.', 'bad', hero.id, {
        caption: '☄️ METEORO EM 10 ANOS',
        captionSub: 'Quem vai construir bunkers? Quem vai gastar tudo em festa?',
        captionColor: 'red', sfx: 'alert',
        phone: { header: '🚨 DEFESA CIVIL', headerClass: 'red', big: '10 ANOS RESTANTES', sub: 'Impacto confirmado para 2036. Prepare-se ou aproveite!', btn: 'ENTENDIDO' }
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      st.monthsLeft = Math.max(0, 120 - Math.floor(sim.totalDays / 30));
      let party = 0, panic = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        // Cautelosos juntam e constroem bunkers; impulsivos gastam tudo em festa!
        if (c.traits.caution >= 55) {
          if (c.money >= 35000 && sim.rng() < 0.06) {
            c.money -= 30000;
            st.bunkersBuilt++;
            st.bunkerCapacity += 12;
            c.propertiesOwned++;
            sim.addCitizenHistory(c, 'Construiu/financiou vaga em bunker subterrâneo');
          }
        } else {
          party++;
          c.money = Math.max(0, c.money - c.money * 0.14);
          if (st.monthsLeft < 36) c.happiness = Math.min(100, c.happiness + 3);
        }
        if (st.monthsLeft <= 24 && c.traits.fearOfDeath > 55) { panic++; c.happiness = Math.max(10, c.happiness - 3); }
      }
      st.partySpenders = party; st.panicked = panic;
      if (st.monthsLeft === 60) {
        sim.logEvent(`⏳ Faltam 5 ANOS para o meteoro! ${st.bunkersBuilt} bunkers construídos (${st.bunkerCapacity} vagas).`, 'gold', null, {
          caption: '⏳ FALTAM 5 ANOS', captionSub: `${st.bunkerCapacity} vagas em bunkers prontas`, captionColor: 'gold', sfx: 'alert'
        });
      } else if (st.monthsLeft === 12) {
        sim.weather = 'storm';
        sim.activeEvents.protesto = 4;
        sim.logEvent('🔥 ÚLTIMO ANO! O céu fica vermelho e a corrida por vagas nos bunkers explode!', 'bad', null, {
          caption: '☄️ FALTAM 12 MESES!', captionSub: 'Corrida desesperada pelos abrigos subterrâneos', captionColor: 'red', sfx: 'alert'
        });
      } else if (st.monthsLeft === 0 && !st.impacted) {
        st.impacted = true;
        const safeCap = Math.min(sim.aliveCount, Math.max(60, st.bunkerCapacity));
        let saved = 0;
        const ordered = [...sim.citizens].filter(c => c.alive).sort((a, b) => (b.isVip ? 1e9 : 0) + b.propertiesOwned * 50000 + b.money - ((a.isVip ? 1e9 : 0) + a.propertiesOwned * 50000 + a.money));
        for (const c of ordered) {
          if (saved < safeCap) { saved++; c.celebrateTimer = 3; }
          else { c.alive = false; }
        }
        st.survivors = saved;
        sim.logEvent(`💥 O METEORO CAIU! ${saved} moradores sobreviveram nos ${st.bunkersBuilt} bunkers subterrâneos!`, 'gold', sim.vips.hero.id, {
          caption: `💥 IMPACTO! ${saved} SOBREVIVERAM`, captionSub: `${st.bunkersBuilt} bunkers salvaram parte da cidade`, captionColor: 'red', sfx: 'alert'
        });
      }
      sim.newspaperHeadline = st.monthsLeft > 0
        ? `☄️ CONTAGEM: Faltam ${Math.ceil(st.monthsLeft / 12)} ano(s) · ${st.bunkerCapacity} vagas em bunkers`
        : `💥 PÓS-IMPACTO: ${st.survivors} sobreviventes reconstroem o vale`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.bunkerCapacity, secondary: st.panicked });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: st.monthsLeft > 0 ? `${Math.ceil(st.monthsLeft / 12)} ANOS` : 'IMPACTO!',
        dateSub: `METEORO EM 2036 · ${sim.getFullDateStr()}`,
        rightTitle: 'FIM DO MUNDO (10 ANOS)',
        rightRows: [
          { label: 'bunkers prontos', val: `${st.bunkersBuilt}`, color: '#3ddc84' },
          { label: 'vagas seguras', val: `${Math.min(1000, st.bunkerCapacity)} / 1.000`, color: '#38bdf8' },
          { label: 'gastando em festa', val: `${st.partySpenders}`, color: '#f45ca8' },
          { label: 'em pânico', val: `${st.panicked}`, color: '#ff5c6c' },
          st.monthsLeft <= 24 ? { badge: '☄️ METEORO VISÍVEL NO CÉU!', cls: 'alert' } : { badge: '🛡️ CORRIDA POR ABRIGOS', cls: 'gold' }
        ],
        kpis: [
          { title: 'TEMPO RESTANTE', val: `${st.monthsLeft}m`, sub: 'até o impacto', cls: st.monthsLeft <= 24 ? 'red' : 'gold' },
          { title: 'VAGAS BUNKER', val: `${Math.min(1000, st.bunkerCapacity)}`, sub: `${st.bunkersBuilt} abrigos`, cls: 'green' },
          { title: 'MODO FESTA', val: `${st.partySpenders}`, sub: 'curtindo o fim', cls: 'pink' },
          { title: 'VIVOS', val: `${sim.aliveCount}`, sub: `moral ${sim.avgHappiness}/100`, cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `${st.survivors} de 1.000 sobreviveram ao Meteoro!`,
        subtitle: 'FIM DO MUNDO · 10 ANOS DE AVISO (2026–2036)',
        metricA: st.survivors, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'SOBREVIVENTES', val: `${st.survivors}`, sub: `${Math.round(st.survivors / 10)}% da população`, color: '#3ddc84' },
          { lbl: 'BUNKERS CONSTRUÍDOS', val: `${st.bunkersBuilt}`, sub: `${st.bunkerCapacity} vagas totais`, color: '#38bdf8' },
          { lbl: 'MODO FESTA', val: `${st.partySpenders}`, sub: 'gastaram tudo antes', color: '#f45ca8' },
          { lbl: 'PROTAGONISTA', val: sim.vips.hero.alive ? 'SOBREVIVEU' : 'PERECEU', sub: sim.vips.hero.fullName, color: '#f6c453' }
        ],
        notes: `Com 10 anos de aviso, a cidade construiu ${st.bunkersBuilt} bunkers (${st.bunkerCapacity} vagas), salvando ${st.survivors} moradores no dia do impacto.`,
        chartLabel: 'Evolução de Vagas em Bunkers (2026–2036)', chartColor: '#ff5c6c', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('METEORO 10 ANOS', '#ff5c6c')
  };

  // =========================================================================
  // 2. PANDEMIA GLOBAL (CIDADE SEM VACINA)
  // =========================================================================
  const pandemicScenario = {
    id: 'pandemic_city',
    badge: '🦠 PANDEMIA · CIDADE SEM VACINA',
    defaultView: '3d',
    showLifeBars: true,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || `DR. ${hero.name.toUpperCase()}`; hero.vipColor = '#38bdf8';
      sim.vips = { hero };
      sim.activeEvents.pandemia = 24;
      sim.state = { infected: 18, recovered: 0, deaths: 0, vaccinePct: 0, quarantinePct: 65, wave: 1 };
      for (let i = 1; i <= 18; i++) sim.citizens[i].needs.health = 35;
      sim.logEvent('🦠 SURTO VIRAL: Uma pandemia atinge a cidade sem vacina disponível! Hospital em alerta máximo.', 'bad', hero.id, {
        caption: '🦠 PANDEMIA SEM VACINA', captionSub: 'Quem respeita quarentena? Quando sai a cura?', captionColor: 'red', sfx: 'alert'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const monthIdx = Math.floor(sim.totalDays / 30);
      if (st.vaccinePct < 100) st.vaccinePct = Math.min(100, st.vaccinePct + (sim.economyIndex >= 85 ? 2.8 : 1.6));
      const contagious = st.vaccinePct < 100 ? (monthIdx % 18 < 8 ? 0.08 : 0.03) : 0.005;
      let inf = 0, quar = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        if (c.traits.caution > 48 && st.vaccinePct < 100) quar++;
        if (c.needs.health < 45) {
          inf++;
          if (sim.rng() < 0.42) { c.needs.health = 78; st.recovered++; }
          else if (!c.isVip && c.age > 55 && sim.rng() < 0.09) { c.alive = false; st.deaths++; }
        } else if (sim.rng() < contagious * (c.traits.caution > 55 ? 0.5 : 1.4)) {
          c.needs.health = 34; sim.setBubble(c, 'health', 4); inf++;
        }
      }
      st.infected = inf;
      st.quarantinePct = Math.round((quar / Math.max(1, sim.aliveCount)) * 100);
      if (st.vaccinePct >= 100 && sim.activeEvents.pandemia > 0) {
        sim.activeEvents.pandemia = 0;
        sim.economyIndex = Math.min(120, sim.economyIndex + 22);
        sim.logEvent('💉 VACINA DESCOBERTA! A cidade celebra a reabertura do comércio e das escolas!', 'good', sim.vips.hero.id, {
          caption: '💉 VACINA LIBERADA!', captionSub: 'Contágio despenca e economia volta a crescer', captionColor: 'green', sfx: 'fanfare'
        });
      }
      sim.newspaperHeadline = st.vaccinePct < 100
        ? `🦠 PANDEMIA: ${st.infected} doentes · Quarentena ${st.quarantinePct}% · Pesquisa Vacina ${Math.round(st.vaccinePct)}%`
        : `💉 PÓS-PANDEMIA: Cidade vacinada se recupera (${st.recovered} recuperados)`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.infected, secondary: Math.round(st.vaccinePct) });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: `PANDEMIA · VACINA ${Math.round(st.vaccinePct)}%`,
        rightTitle: 'SAÚDE DA CIDADE',
        rightRows: [
          { label: 'doentes ativos', val: `${st.infected}`, color: '#ff5c6c' },
          { label: 'recuperados', val: `${st.recovered}`, color: '#3ddc84' },
          { label: 'óbitos totais', val: `${st.deaths}`, color: '#94a3b8' },
          { label: 'em quarentena', val: `${st.quarantinePct}%`, color: '#38bdf8' },
          { label: 'pesquisa vacina', val: `${Math.round(st.vaccinePct)}%`, color: '#f6c453' },
          st.vaccinePct >= 100 ? { badge: '💉 VACINA ATIVA NA CIDADE', cls: 'gold' } : { badge: '🦠 SEM VACINA · SURTO ATIVO', cls: 'alert' }
        ],
        kpis: [
          { title: 'INFECTADOS', val: `${st.infected}`, sub: 'casos ativos', cls: st.infected > 40 ? 'red' : 'gold' },
          { title: 'VACINA', val: `${Math.round(st.vaccinePct)}%`, sub: st.vaccinePct >= 100 ? 'liberada!' : 'em pesquisa', cls: st.vaccinePct >= 100 ? 'green' : 'blue' },
          { title: 'ÓBITOS', val: `${st.deaths}`, sub: `${st.recovered} curados`, cls: 'red' },
          { title: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: `quarentena ${st.quarantinePct}%`, cls: sim.economyIndex >= 90 ? 'green' : 'red' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `Pandemia encerrada: ${sim.aliveCount} vivos e ${st.deaths} perdas`,
        subtitle: 'PANDEMIA · CIDADE SEM VACINA (10 ANOS)',
        metricA: sim.aliveCount, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'SOBREVIVENTES', val: `${sim.aliveCount}`, sub: `${st.deaths} óbitos`, color: '#3ddc84' },
          { lbl: 'RECUPERADOS', val: `${st.recovered}`, sub: 'atendidos no hospital', color: '#38bdf8' },
          { lbl: 'VACINA', val: `${Math.round(st.vaccinePct)}%`, sub: 'pesquisa científica', color: '#f6c453' },
          { lbl: 'ECONOMIA FINAL', val: `${Math.round(sim.economyIndex)}%`, sub: `felicidade ${sim.avgHappiness}/100`, color: '#f45ca8' }
        ],
        notes: `A cidade atravessou a pandemia com pico de quarentena e ${st.recovered} recuperações até a estabilização.`,
        chartLabel: 'Curva de Casos Ativos Durante a Pandemia', chartColor: '#ff5c6c', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('PANDEMIA', '#ff5c6c')
  };

  // =========================================================================
  // 3. A ÁGUA VAI ACABAR (DATA EXATA)
  // =========================================================================
  const waterEndScenario = {
    id: 'water_end',
    badge: '💧 A ÁGUA VAI ACABAR (DATA EXATA)',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || hero.name.toUpperCase(); hero.vipColor = '#38bdf8';
      sim.vips = { hero };
      sim.state = { waterPct: 100, waterPrice: 12, cisterns: 0, rationMode: false, migrated: 0 };
      sim.logEvent('💧 AVISO OFICIAL: A represa está secando! A água da cidade vai acabar se nada for feito!', 'bad', hero.id, {
        caption: '💧 A ÁGUA VAI ACABAR!', captionSub: 'Represa caindo rápido · Quem vai cooperar ou lucrar?', captionColor: 'cyan', sfx: 'alert'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const saveEffect = Math.min(1.15, st.cisterns * 0.025);
      st.waterPct = Math.max(0, Math.min(100, st.waterPct - (1.45 - saveEffect) + (sim.weather === 'rain' ? 2.5 : 0)));
      st.waterPrice = Math.round(12 + (100 - st.waterPct) * 3.8);
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        c.money = Math.max(0, c.money - st.waterPrice * 2);
        if (st.waterPct < 60 && c.traits.empathy > 58 && c.money > 4000 && sim.rng() < 0.03) {
          c.money -= 3500; st.cisterns++;
          sim.addCitizenHistory(c, 'Construiu cisterna comunitária de captação de chuva');
        }
        if (st.waterPct < 15) c.happiness = Math.max(8, c.happiness - 4);
      }
      if (st.waterPct <= 20 && !st.rationMode) {
        st.rationMode = true;
        sim.logEvent('🚨 REPRESA EM 20%! Racionamento extremo e preço da água dispara na cidade!', 'bad', null, {
          caption: '🚨 ÁGUA EM NÍVEL CRÍTICO', captionSub: `Galão já custa ${fmt(st.waterPrice)}`, captionColor: 'red', sfx: 'alert'
        });
      }
      sim.newspaperHeadline = `💧 REPRESA EM ${Math.round(st.waterPct)}% · Galão: ${fmt(st.waterPrice)} · ${st.cisterns} cisternas comunitárias`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: Math.round(st.waterPct), secondary: st.cisterns });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: `${Math.round(st.waterPct)}% ÁGUA`,
        dateSub: `CRISE HÍDRICA · ${sim.getFullDateStr()}`,
        rightTitle: 'NÍVEL DA REPRESA',
        rightRows: [
          { label: 'água restante', val: `${Math.round(st.waterPct)}%`, color: st.waterPct < 25 ? '#ff5c6c' : '#38bdf8' },
          { label: 'preço do galão', val: fmt(st.waterPrice), color: '#f6c453' },
          { label: 'cisternas criadas', val: `${st.cisterns}`, color: '#3ddc84' },
          { label: 'felicidade média', val: `${sim.avgHappiness}/100`, color: '#f45ca8' },
          st.waterPct <= 10 ? { badge: '🚨 SECA EXTREMA!', cls: 'alert' } : { badge: '💧 CORRIDA POR CISTERNAS', cls: 'law' }
        ],
        kpis: [
          { title: 'REPRESA', val: `${Math.round(st.waterPct)}%`, sub: 'nível atual', cls: st.waterPct < 25 ? 'red' : 'blue' },
          { title: 'GALÃO ÁGUA', val: fmt(st.waterPrice), sub: 'era R$ 12', cls: 'gold' },
          { title: 'CISTERNAS', val: `${st.cisterns}`, sub: 'captação comunitária', cls: 'green' },
          { title: 'MORAL CIDADE', val: `${sim.avgHappiness}/100`, sub: `${sim.aliveCount} moradores`, cls: 'pink' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: st.waterPct > 15 ? `A cidade se uniu e salvou a represa (${Math.round(st.waterPct)}%)!` : `Seca severa: represa chegou a ${Math.round(st.waterPct)}%`,
        subtitle: 'A ÁGUA VAI ACABAR · 10 ANOS',
        metricA: Math.round(st.waterPct), happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'ÁGUA FINAL', val: `${Math.round(st.waterPct)}%`, sub: 'nível da represa', color: '#38bdf8' },
          { lbl: 'CISTERNAS', val: `${st.cisterns}`, sub: 'construídas pelos moradores', color: '#3ddc84' },
          { lbl: 'PREÇO DO GALÃO', val: fmt(st.waterPrice), sub: 'pico de escassez', color: '#f6c453' },
          { lbl: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'resiliência social', color: '#f45ca8' }
        ],
        notes: `Moradores construíram ${st.cisterns} cisternas comunitárias para frear o esgotamento da represa.`,
        chartLabel: 'Nível da Represa (%) ao Longo de 10 Anos', chartColor: '#38bdf8', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('CRISE DA ÁGUA', '#38bdf8')
  };

  // =========================================================================
  // 4. SÓ 1 PESSOA SABE O QUE VAI ACONTECER (O PROFETA SECRETO)
  // =========================================================================
  const secretProphetScenario = {
    id: 'secret_prophet',
    badge: '🔮 SÓ 1 PESSOA SABE O FUTURO',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `🔮 ${hero.name.toUpperCase()}`, vipColor: '#a78bfa', knowsRumor: true, rumorStance: 'believer' });
      sim.vips = { hero };
      sim.state = { believers: 1, skeptics: 999, doubters: 0, disinformers: 0, crisisHit: false, warningCount: 0, heroStrategy: 'alertar' };
      sim.state.disinformers = sim.seedDisinformers(24);
      sim.addCitizenHistory(hero, 'Recebeu visão secreta: grande crise + enchente em 2031!');
      sim.logEvent(`🔮 SEGREDO: APENAS ${hero.fullName} sabe que um colapso + mega-enchente atingirá a cidade em 2031! O que ele(a) vai fazer?`, 'gold', hero.id, {
        caption: '🔮 SÓ 1 PESSOA SABE!',
        captionSub: `${hero.fullName} sabe do desastre de 2031 · Vão acreditar?`,
        captionColor: 'cyan', sfx: 'fanfare',
        phone: { header: '🔮 VISÃO DO FUTURO', headerClass: 'blue', big: '2031: COLAPSO', sub: 'Só você sabe. Vai avisar a cidade ou enriquecer em silêncio?', btn: 'DECIDIR' }
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) hero.age++;
      const altruistic = hero.traits.empathy >= hero.traits.greed - 10;
      st.heroStrategy = altruistic ? 'Avisar e salvar moradores' : 'Lucrar e se proteger sozinho';

      // Protagonista age conforme sua personalidade!
      if (altruistic && !st.crisisHit) {
        st.warningCount++;
        const gainCap = Math.max(1, Math.round(1 + (hero.traits.charisma / 45) * sim.rng()));
        let added = 0;
        for (const c of sim.citizens) {
          if (!c.alive || c.knowsRumor || c.rumorStance === 'disinformer') continue;
          const chance = c.rumorStance === 'doubter' ? 0.004 : 0.015;
          if (sim.rng() < chance) {
            c.knowsRumor = true; c.rumorStance = 'believer';
            c.money += 600;
            added++;
            if (added >= gainCap) break;
          }
        }
        if (st.warningCount === 6) {
          const stats0 = sim.getBeliefStats();
          sim.logEvent(`🗣️ ${hero.fullName} alerta a Praça sobre 2031 — ${stats0.disinformers} espalham que é mentira e ${stats0.doubters} duvidam! (só ${stats0.believers} acreditam)`, 'info', hero.id);
        }
      } else if (!st.crisisHit) {
        // Lucra apostando na queda futura e comprando ativos baratos
        hero.investments += Math.round(hero.money * 0.45);
        hero.money = Math.round(hero.money * 0.55);
      }

      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear && c !== hero) c.age++;
      }
      const bStats = sim.getBeliefStats();
      st.believers = bStats.believers;
      st.doubters = bStats.doubters;
      st.disinformers = bStats.disinformers;
      st.skeptics = Math.max(0, sim.aliveCount - st.believers);

      // ANO 2031: O EVENTO PREVISTO ACONTECE!
      if (sim.year === 2031 && sim.month === 0 && !st.crisisHit) {
        st.crisisHit = true;
        sim.triggerDirectorEvent('crise');
        sim.triggerDirectorEvent('enchente');
        for (const c of sim.citizens) {
          if (!c.alive) continue;
          if (c.knowsRumor) { c.happiness = Math.min(100, c.happiness + 18); c.money += 6000; }
          else { c.money = Math.max(0, c.money * 0.45); c.debt += 4500; }
        }
        hero.celebrateTimer = 5;
        hero.money += altruistic ? 45000 : 380000;
        sim.logEvent(`⚡ A PROFECIA DE ${hero.name.toUpperCase()} SE CUMPRIU EM 2031! Os ${st.believers} que acreditaram se salvaram!`, 'gold', hero.id, {
          caption: '⚡ ELE(A) ESTAVA CERTO(A)!',
          captionSub: `${st.believers} acreditaram e escaparam do colapso de 2031!`,
          captionColor: 'gold', sfx: 'fanfare'
        });
      }
      sim.newspaperHeadline = st.crisisHit
        ? `🔮 HISTÓRICO: ${hero.fullName} previu 2031 com exatidão (${st.believers} salvos)`
        : `🗣️ BOATO: ${hero.name} prevê desastre em 2031 · ${st.believers} acreditam, ${st.skeptics} duvidam`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.believers, secondary: Math.round(hero.money + hero.investments) });
    },
    getHUD(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: `${hero.fullName.toUpperCase()} · O ÚNICO QUE SABE`,
        rightTitle: 'SEGREDO DO FUTURO',
        rightRows: [
          { label: 'estratégia IA', val: st.heroStrategy.slice(0, 22), color: '#a78bfa' },
          { label: 'acreditam nele(a)', val: `${st.believers} moradores`, color: '#3ddc84' },
          { label: 'duvidam / céticos', val: `${st.doubters}`, color: '#f6c453' },
          { label: 'espalham mentiras', val: `${st.disinformers}`, color: '#ff5c6c' },
          { label: 'patrimônio herói', val: fmt(hero.money + hero.investments), color: '#f6c453' },
          st.crisisHit ? { badge: '⚡ PREVISÃO DE 2031 CONFIRMADA!', cls: 'gold' } : { badge: '🔮 COLAPSO MARCADO PARA 2031', cls: 'law' }
        ],
        kpis: [
          { title: 'ACREDITARAM', val: `${st.believers}`, sub: 'se prepararam', cls: 'green' },
          { title: 'CÉTICOS', val: `${st.skeptics}`, sub: 'não acreditam', cls: 'red' },
          { title: 'PATRIMÔNIO', val: fmt(hero.money + hero.investments), sub: hero.name, cls: 'gold' },
          { title: 'EVENTO 2031', val: st.crisisHit ? 'OCORREU' : `${Math.max(0, 2031 - sim.year)}a`, sub: st.crisisHit ? 'profecia real' : 'contagem', cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      return {
        headline: `${hero.fullName}: ${st.believers} acreditaram antes do colapso de 2031!`,
        subtitle: 'SÓ 1 PESSOA SABE O FUTURO (2026–2036)',
        metricA: st.believers, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'ACREDITARAM', val: `${st.believers}`, sub: 'salvos da crise', color: '#3ddc84' },
          { lbl: 'ESTRATÉGIA', val: st.heroStrategy.split(' ')[0], sub: st.heroStrategy, color: '#a78bfa' },
          { lbl: 'PATRIMÔNIO HERÓI', val: fmt(hero.money + hero.investments), sub: hero.fullName, color: '#f6c453' },
          { lbl: 'CIDADE FINAL', val: `${Math.round(sim.economyIndex)}%`, sub: `moral ${sim.avgHappiness}/100`, color: '#38bdf8' }
        ],
        notes: `${hero.fullName} optou por "${st.heroStrategy}" e convenceu ${st.believers} moradores antes de 2031.`,
        chartLabel: 'Pessoas que Acreditaram na Previsão', chartColor: '#a78bfa', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SÓ 1 SABE O FUTURO', '#a78bfa')
  };

  // =========================================================================
  // 5. ELE DESCOBRIU QUE VIVE NUMA SIMULAÇÃO!
  // =========================================================================
  const knowsSimScenario = {
    id: 'knows_simulation',
    badge: '🧠 DESCOBRIU QUE É UMA SIMULAÇÃO',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `🧠 ${hero.name.toUpperCase()}`, vipColor: '#38bdf8', knowsRumor: true, rumorStance: 'believer' });
      sim.vips = { hero };
      sim.state = { awarenessPct: 10, awakened: 1, glitchesFound: 1, doubters: 0, disinformers: 0 };
      sim.state.disinformers = sim.seedDisinformers(22);
      sim.addCitizenHistory(hero, 'Percebeu padrões repetitivos na cidade: "Estamos numa simulação 3D!"');
      sim.logEvent(`🧠 ${hero.fullName} notou bugs na realidade e começou a desconfiar que a cidade é uma SIMULAÇÃO!`, 'gold', hero.id, {
        caption: '🧠 É UMA SIMULAÇÃO?!',
        captionSub: `${hero.fullName} está testando os limites da Matrix da cidade`,
        captionColor: 'cyan', sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) hero.age++;
      st.awarenessPct = Math.min(100, st.awarenessPct + 1.45);
      if (sim.rng() < 0.22) {
        st.glitchesFound++;
        sim.spawnFloatText(hero.x, hero.z, 'GLITCH DETECTADO!', '#38bdf8');
      }
      let awTry = 0;
      const awCap = st.awarenessPct > 70 ? 6 : 2;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear && c !== hero) c.age++;
        if (c.knowsRumor && c.strategy === 'glitch_exploiter' && sim.rng() < 0.25) {
          c.money += 1800;
        }
        if (!c.knowsRumor && c.rumorStance !== 'disinformer' && st.awarenessPct > 35 && awTry < awCap) {
          const p = (c.rumorStance === 'doubter' ? 0.0008 : 0.0028) * (hero.traits.charisma / 60);
          if (sim.rng() < p) {
            c.knowsRumor = true; c.rumorStance = 'believer'; awTry++;
            sim.decideCitizenStrategy(c);
            sim.setBubble(c, 'question', 4);
          }
        }
      }
      const bStats = sim.getBeliefStats();
      st.awakened = bStats.believers;
      st.doubters = bStats.doubters;
      st.disinformers = bStats.disinformers;
      if (st.awarenessPct >= 100 && !st.announced) {
        st.announced = true;
        sim.activeEvents.protesto = 4;
        sim.logEvent(`⚡ DESPERTAR TOTAL! ${hero.fullName} provou para ${st.awakened} moradores que estão sendo observados por um jogador!`, 'gold', hero.id, {
          caption: '👁️ ELE OLHOU PRA CÂMERA!', captionSub: `${st.awakened} moradores descobriram a simulação!`, captionColor: 'cyan', sfx: 'fanfare'
        });
      }
      sim.newspaperHeadline = `🧠 MISTÉRIO: ${st.awakened} moradores afirmam viver numa simulação (${st.glitchesFound} glitches)`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.awakened, secondary: Math.round(st.awarenessPct) });
    },
    getHUD(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      return {
        dateMain: `${Math.round(st.awarenessPct)}% DESPERTO`,
        dateSub: `${hero.fullName.toUpperCase()} · TESTANDO A REALIDADE`,
        rightTitle: 'CONSCIÊNCIA DA SIMULAÇÃO',
        rightRows: [
          { label: 'consciência', val: `${Math.round(st.awarenessPct)}%`, color: '#38bdf8' },
          { label: 'moradores despertos', val: `${st.awakened} / 1.000`, color: '#f6c453' },
          { label: 'duvidam / negam', val: `${st.doubters} (${st.disinformers} fake)`, color: '#ff5c6c' },
          { label: 'glitches provados', val: `${st.glitchesFound}`, color: '#f45ca8' },
          st.awakened > 100 ? { badge: '👁️ REBELIÃO NA MATRIX!', cls: 'gold' } : { badge: '🔍 INVESTIGANDO PADRÕES', cls: 'law' }
        ],
        kpis: [
          { title: 'DESPERTOS', val: `${st.awakened}`, sub: 'sabem da simulação', cls: 'blue' },
          { title: 'CONSCIÊNCIA', val: `${Math.round(st.awarenessPct)}%`, sub: hero.name, cls: 'gold' },
          { title: 'GLITCHES', val: `${st.glitchesFound}`, sub: 'anomalias achadas', cls: 'pink' },
          { title: 'MORAL CIDADE', val: `${sim.avgHappiness}/100`, sub: `${sim.aliveCount} ativos`, cls: 'green' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `${st.awakened} moradores descobriram que vivem numa simulação!`,
        subtitle: 'CONSCIÊNCIA NA SIMULAÇÃO (10 ANOS)',
        metricA: st.awakened, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'DESPERTOS', val: `${st.awakened}`, sub: 'convencidos', color: '#38bdf8' },
          { lbl: 'GLITCHES', val: `${st.glitchesFound}`, sub: 'provas coletadas', color: '#f45ca8' },
          { lbl: 'CONSCIÊNCIA', val: `${Math.round(st.awarenessPct)}%`, sub: 'nível do protagonista', color: '#f6c453' },
          { lbl: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'reação da cidade', color: '#3ddc84' }
        ],
        notes: `${sim.vips.hero.fullName} investigou ${st.glitchesFound} glitches e despertou ${st.awakened} moradores.`,
        chartLabel: 'Crescimento de Moradores Despertos', chartColor: '#38bdf8', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SIMULAÇÃO', '#38bdf8')
  };

  // =========================================================================
  // 6. DINHEIRO DERRETE -5% POR SEMANA
  // =========================================================================
  const meltingMoneyScenario = {
    id: 'melting_money',
    handlesOwnEconomy: true,
    badge: '💸 DINHEIRO DERRETE -5% / SEMANA',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || hero.name.toUpperCase();
      sim.vips = { hero };
      sim.state = { totalMelted: 0, totalProps: 0 };
      sim.logEvent('💸 NOVA LEI MONETÁRIA: Todo dinheiro parado DERRETE -5% por semana (~19% ao mês)! Quem vai proteger patrimônio?', 'gold', hero.id, {
        caption: '💸 DINHEIRO DERRETENDO -5%/SEM', captionSub: 'Quem guarda perde · Corrida por imóveis e negócios!', captionColor: 'gold', sfx: 'alert'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      let props = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        c.money += c.employed ? c.salary * 0.55 : 220;
        // 4 semanas * 5% composto ≈ 18.5% derretido no caixa parado!
        const melted = c.money * 0.185;
        c.money = Math.max(0, c.money - melted);
        st.totalMelted += melted;
        // Moradores fogem para investimentos e imoveis
        if (c.money > 3000 && c.traits.caution > 35) {
          const move = c.money * 0.7;
          c.money -= move; c.investments += move;
        }
        if (c.investments > 95000 && c.propertiesOwned < 6 && sim.rng() < 0.14) {
          c.investments -= 85000; c.propertiesOwned++;
        }
        props += c.propertiesOwned;
      }
      st.totalProps = props;
      sim.economyIndex = Math.min(145, sim.economyIndex + 0.35);
      sim.newspaperHeadline = `💸 DINHEIRO DERRETE: ${fmt(st.totalMelted)} evaporaram · ${st.totalProps} imóveis comprados na corrida`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.totalProps, secondary: Math.round(st.totalMelted / 1000) });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: 'MOEDA DERRETE -5% POR SEMANA',
        rightTitle: 'CORRIDA CONTRA A INFLAÇÃO',
        rightRows: [
          { label: 'dinheiro derretido', val: fmt(st.totalMelted), color: '#ff5c6c' },
          { label: 'imóveis adquiridos', val: `${st.totalProps}`, color: '#f6c453' },
          { label: 'economia aquecida', val: `${Math.round(sim.economyIndex)}%`, color: '#3ddc84' },
          { badge: '🔥 DINHEIRO PARADO EVAPORA!', cls: 'gold' }
        ],
        kpis: [
          { title: 'DERRETIDO', val: fmt(st.totalMelted), sub: 'valor evaporado', cls: 'red' },
          { title: 'IMÓVEIS', val: `${st.totalProps}`, sub: 'refúgio de valor', cls: 'gold' },
          { title: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: 'consumo acelerado', cls: 'green' },
          { title: 'MORAL', val: `${sim.avgHappiness}/100`, sub: `${sim.aliveCount} moradores`, cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `${fmt(st.totalMelted)} derreteram e a cidade comprou ${st.totalProps} imóveis!`,
        subtitle: 'DINHEIRO DERRETE -5% POR SEMANA (10 ANOS)',
        metricA: st.totalProps, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'DERRETIDO', val: fmt(st.totalMelted), sub: 'caixa parado perdido', color: '#ff5c6c' },
          { lbl: 'IMÓVEIS', val: `${st.totalProps}`, sub: 'ativos reais', color: '#f6c453' },
          { lbl: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: 'velocidade da moeda', color: '#3ddc84' },
          { lbl: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'bem-estar final', color: '#38bdf8' }
        ],
        notes: 'Sem poder guardar dinheiro em espécie, moradores correram para imóveis e investimentos reais.',
        chartLabel: 'Imóveis Adquiridos como Proteção', chartColor: '#f6c453', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('DINHEIRO DERRETE', '#f6c453')
  };

  // =========================================================================
  // 7. PIRÂMIDE FINANCEIRA NA CIDADE (R$ 25 MI NA TELA / R$ 0 NO CAIXA)
  // =========================================================================
  const pyramidScenario = {
    id: 'pyramid_scheme',
    badge: '🏛️ PIRÂMIDE FINANCEIRA NA CIDADE',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `🏛️ ${hero.name.toUpperCase()}`, vipColor: '#f6c453', job: 'Fundador da Pirâmide' });
      sim.vips = { hero };
      sim.state = { victims: 5, fakeScreenTotal: 50000, realCash: 50000, collapsed: false, totalLost: 0 };
      sim.logEvent(`🏛️ ${hero.fullName} lançou um "fundo milagroso" prometendo +20% AO MÊS garantido!`, 'gold', hero.id, {
        caption: '🏛️ PIRÂMIDE FINANCEIRA', captionSub: 'Promessa de +20%/mês · Quanto tempo dura antes de quebrar?', captionColor: 'gold', sfx: 'coin'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) hero.age++;
      if (!st.collapsed) {
        let newIn = 0;
        for (const c of sim.citizens) {
          if (!c.alive || c === hero || c.everBet) continue;
          if (c.money > 1200 && sim.rng() < (0.015 + c.traits.greed / 1800)) {
            const dep = Math.round(c.money * 0.65);
            c.money -= dep; c.everBet = true; c.betTotalWagered = dep;
            st.victims++; st.realCash += dep; st.fakeScreenTotal += dep; newIn++;
            if (newIn >= 28) break;
          }
        }
        st.fakeScreenTotal = Math.round(st.fakeScreenTotal * 1.18);
        const payout = Math.round(st.fakeScreenTotal * 0.06);
        hero.money += Math.round(st.realCash * 0.08);
        st.realCash = Math.max(0, st.realCash - payout - Math.round(st.realCash * 0.08));
        if (st.realCash <= 0 || st.victims > 520) {
          st.collapsed = true;
          st.totalLost = st.fakeScreenTotal;
          sim.activeEvents.protesto = 6;
          for (const c of sim.citizens) if (c.everBet) { c.happiness = Math.max(8, c.happiness - 28); c.debt += 1500; sim.setBubble(c, 'debt', 6); }
          sim.logEvent(`💥 COLAPSO DA PIRÂMIDE! ${fmt(st.fakeScreenTotal)} na tela e R$ 0 NO CAIXA! ${st.victims} vítimas protestam!`, 'bad', hero.id, {
            caption: '💥 R$ 0 NO CAIXA!', captionSub: `${st.victims} vítimas perderam ${fmt(st.fakeScreenTotal)} na tela!`, captionColor: 'red', sfx: 'alert'
          });
        }
      }
      for (const c of sim.citizens) if (c.alive && isNewYear && c !== hero) c.age++;
      sim.newspaperHeadline = st.collapsed
        ? `💥 ESCÂNDALO: Pirâmide quebra com ${st.victims} vítimas e R$ 0 no caixa`
        : `🏛️ FEBRE: ${st.victims} investem na pirâmide (${fmt(st.fakeScreenTotal)} na tela)`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.fakeScreenTotal, secondary: st.realCash });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: st.collapsed ? 'PIRÂMIDE QUEBROU!' : 'ESQUEMA +20% AO MÊS',
        rightTitle: 'BALANÇO DA PIRÂMIDE',
        rightRows: [
          { label: 'saldo NA TELA', val: fmt(st.fakeScreenTotal), color: '#f6c453' },
          { label: 'dinheiro NO CAIXA', val: fmt(st.realCash), color: st.realCash > 0 ? '#3ddc84' : '#ff5c6c' },
          { label: 'participantes', val: `${st.victims}`, color: '#f45ca8' },
          st.collapsed ? { badge: '💥 QUEBROU · R$ 0 NO CAIXA!', cls: 'alert' } : { badge: '📈 RECRUTANDO VÍTIMAS', cls: 'gold' }
        ],
        kpis: [
          { title: 'NA TELA', val: fmt(st.fakeScreenTotal), sub: 'saldo prometido', cls: 'gold' },
          { title: 'NO CAIXA', val: fmt(st.realCash), sub: 'dinheiro real', cls: st.realCash > 0 ? 'green' : 'red' },
          { title: 'VÍTIMAS', val: `${st.victims}`, sub: 'moradores no esquema', cls: 'pink' },
          { title: 'FUNDADOR', val: fmt(sim.vips.hero.money), sub: sim.vips.hero.name, cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `Pirâmide atingiu ${fmt(st.fakeScreenTotal)} na tela e deixou ${st.victims} vítimas!`,
        subtitle: 'PIRÂMIDE FINANCEIRA (10 ANOS)',
        metricA: st.victims, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'NA TELA', val: fmt(st.fakeScreenTotal), sub: 'valor ilusório', color: '#f6c453' },
          { lbl: 'NO CAIXA', val: fmt(st.realCash), sub: 'saldo real final', color: '#ff5c6c' },
          { lbl: 'VÍTIMAS', val: `${st.victims}`, sub: 'aderiram ao esquema', color: '#f45ca8' },
          { lbl: 'FUNDADOR', val: fmt(sim.vips.hero.money), sub: sim.vips.hero.fullName, color: '#38bdf8' }
        ],
        notes: `O esquema atraiu ${st.victims} moradores antes de colapsar por falta de caixa real.`,
        chartLabel: 'Ilusão na Tela (R$) ao Longo do Tempo', chartColor: '#f6c453', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('PIRÂMIDE', '#f6c453')
  };

  // =========================================================================
  // 8. CIDADE SEM DINHEIRO (10 ANOS)
  // =========================================================================
  const noMoneyScenario = {
    id: 'no_money',
    handlesOwnEconomy: true,
    badge: '🚫 CIDADE SEM DINHEIRO (10 ANOS)',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || hero.name.toUpperCase();
      sim.vips = { hero };
      for (const c of sim.citizens) { c.money = 0; c.investments = 0; c.debt = 0; c.salary = 0; }
      sim.state = { barters: 0, cooperationPct: 58, conflicts: 0 };
      sim.logEvent('🚫 FIM DO DINHEIRO! Todas as contas foram zeradas — a cidade viverá 10 anos só na base de trocas e cooperação!', 'gold', hero.id, {
        caption: '🚫 ACABEI COM O DINHEIRO!', captionSub: 'Trocas diretas e empatia vs. conflitos por recursos', captionColor: 'gold', sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      let coop = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        c.money = 0; c.debt = 0;
        if (c.traits.empathy > 45) {
          coop++; st.barters += 2;
          c.happiness = Math.min(100, c.happiness + 0.5);
        } else if (sim.rng() < 0.04) {
          st.conflicts++; c.happiness = Math.max(15, c.happiness - 2);
        }
      }
      st.cooperationPct = Math.round((coop / Math.max(1, sim.aliveCount)) * 100);
      sim.newspaperHeadline = `🤝 SEM DINHEIRO: ${st.barters.toLocaleString('pt-BR')} trocas realizadas · Cooperação ${st.cooperationPct}%`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.cooperationPct, secondary: st.conflicts });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: 'ECONOMIA DE TROCAS · R$ 0',
        rightTitle: 'SOCIEDADE SEM DINHEIRO',
        rightRows: [
          { label: 'trocas realizadas', val: st.barters.toLocaleString('pt-BR'), color: '#3ddc84' },
          { label: 'cooperação', val: `${st.cooperationPct}%`, color: '#38bdf8' },
          { label: 'conflitos/disputas', val: `${st.conflicts}`, color: '#ff5c6c' },
          { badge: '🚫 MOEDA ABOLIDA (TROCA DIRETA)', cls: 'gold' }
        ],
        kpis: [
          { title: 'TROCAS', val: st.barters.toLocaleString('pt-BR'), sub: 'escambo local', cls: 'green' },
          { title: 'COOPERAÇÃO', val: `${st.cooperationPct}%`, sub: 'ajuda mútua', cls: 'blue' },
          { title: 'CONFLITOS', val: `${st.conflicts}`, sub: 'disputas de bens', cls: 'red' },
          { title: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'sem dívidas', cls: 'gold' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `10 anos sem dinheiro: ${st.barters.toLocaleString('pt-BR')} trocas e ${st.cooperationPct}% de cooperação!`,
        subtitle: 'CIDADE SEM DINHEIRO (10 ANOS)',
        metricA: st.cooperationPct, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'TROCAS TOTAIS', val: st.barters.toLocaleString('pt-BR'), sub: 'economia de escambo', color: '#3ddc84' },
          { lbl: 'COOPERAÇÃO', val: `${st.cooperationPct}%`, sub: 'moradores solidários', color: '#38bdf8' },
          { lbl: 'CONFLITOS', val: `${st.conflicts}`, sub: 'atritos por recursos', color: '#ff5c6c' },
          { lbl: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'moral final', color: '#f6c453' }
        ],
        notes: 'Sem dívidas ou moeda, a cidade se reorganizou por trocas diretas e redes de vizinhança.',
        chartLabel: 'Índice de Cooperação (%)', chartColor: '#3ddc84', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SEM DINHEIRO', '#3ddc84')
  };

  // =========================================================================
  // 9. UMA IA GOVERNOU A CIDADE POR 100 ANOS
  // =========================================================================
  const aiGovScenario = {
    id: 'ai_government',
    badge: '🤖 IA NO GOVERNO (100 ANOS)',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 100;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || hero.name.toUpperCase();
      sim.vips = { hero };
      sim.state = { aiWorldOn: true, aiTrust: 75, efficiency: 82, freedom: 70, rebellions: 0 };
      sim.logEvent('🤖 GOVERNO AUTÔNOMO: Uma Inteligência Artificial assumiu a Prefeitura por 100 anos! Utopia ou distopia?', 'gold', hero.id, {
        caption: '🤖 IA NO GOVERNO (100 ANOS)', captionSub: 'Eficiência máxima vs. liberdade humana', captionColor: 'cyan', sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      st.efficiency = Math.min(100, st.efficiency + 0.25);
      st.freedom = Math.max(15, Math.min(100, st.freedom + (sim.rng() < 0.45 ? -0.6 : 0.35)));
      st.aiTrust = Math.round((st.efficiency * 0.55 + st.freedom * 0.45));
      sim.economyIndex = Math.min(150, 100 + (st.efficiency - 70));
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        if (!c.employed) c.money += 650; // renda basica otimizada pela IA
        if (st.freedom < 40 && sim.rng() < 0.02) c.happiness = Math.max(15, c.happiness - 2);
      }
      if (isNewYear && st.freedom < 38 && sim.rng() < 0.35) {
        st.rebellions++;
        sim.activeEvents.protesto = 3;
        sim.logEvent(`📢 REBELIÃO #${st.rebellions}: Moradores protestam contra vigilância excessiva da IA Governante!`, 'bad', null);
      }
      sim.newspaperHeadline = `🤖 GOVERNO IA (ANO ${sim.year}): Eficiência ${Math.round(st.efficiency)}% · Liberdade ${Math.round(st.freedom)}%`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: Math.round(st.efficiency), secondary: Math.round(st.freedom) });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: `ANO ${sim.year}`,
        dateSub: '100 ANOS DE GOVERNO DA IA',
        rightTitle: 'SISTEMA IA GOVERNANTE',
        rightRows: [
          { label: 'eficiência da IA', val: `${Math.round(st.efficiency)}%`, color: '#38bdf8' },
          { label: 'liberdade humana', val: `${Math.round(st.freedom)}%`, color: st.freedom < 45 ? '#ff5c6c' : '#3ddc84' },
          { label: 'confiança pública', val: `${st.aiTrust}%`, color: '#f6c453' },
          { label: 'rebeliões humanas', val: `${st.rebellions}`, color: '#f45ca8' },
          st.freedom < 40 ? { badge: '👁️ DISTOPIA VIGIADA', cls: 'alert' } : { badge: '🤖 GESTÃO ALGORÍTMICA', cls: 'law' }
        ],
        kpis: [
          { title: 'EFICIÊNCIA', val: `${Math.round(st.efficiency)}%`, sub: 'infraestrutura IA', cls: 'blue' },
          { title: 'LIBERDADE', val: `${Math.round(st.freedom)}%`, sub: 'autonomia civil', cls: st.freedom < 45 ? 'red' : 'green' },
          { title: 'REBELIÕES', val: `${st.rebellions}`, sub: 'protestos no século', cls: 'pink' },
          { title: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: 'PIB otimizado', cls: 'gold' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `100 anos de IA no Governo: Eficiência ${Math.round(st.efficiency)}% · Liberdade ${Math.round(st.freedom)}%`,
        subtitle: 'IA NO GOVERNO · 100 ANOS',
        metricA: st.aiTrust, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'EFICIÊNCIA IA', val: `${Math.round(st.efficiency)}%`, sub: 'gestão pública', color: '#38bdf8' },
          { lbl: 'LIBERDADE', val: `${Math.round(st.freedom)}%`, sub: 'direitos humanos', color: '#3ddc84' },
          { lbl: 'REBELIÕES', val: `${st.rebellions}`, sub: 'protestos em 100 anos', color: '#ff5c6c' },
          { lbl: 'CONFIANÇA', val: `${st.aiTrust}%`, sub: 'aprovação final', color: '#f6c453' }
        ],
        notes: `A IA manteve a economia em ${Math.round(sim.economyIndex)}% e enfrentou ${st.rebellions} rebeliões humanas ao longo do século.`,
        chartLabel: 'Eficiência da IA (%) ao Longo de 100 Anos', chartColor: '#38bdf8', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('IA NO GOVERNO', '#38bdf8')
  };

  // =========================================================================
  // 10. CIDADE SEM INTERNET (10 ANOS)
  // =========================================================================
  const noInternetScenario = {
    id: 'no_internet',
    badge: '📵 CIDADE SEM INTERNET (10 ANOS)',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      hero.isVip = true; hero.vipTag = hero.vipTag || hero.name.toUpperCase();
      sim.vips = { hero };
      sim.state = { betsAllowed: false, socialMeetings: 0 };
      sim.logEvent('📵 APAGÃO DIGITAL: A internet foi desligada por 10 anos! Celulares sem sinal — moradores voltam para a Praça!', 'gold', hero.id, {
        caption: '📵 10 ANOS SEM INTERNET', captionSub: 'Mais encontros reais, zero apostas online e novo comércio local', captionColor: 'cyan', sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        c.needs.social = Math.min(100, c.needs.social + 6);
        c.happiness = Math.min(100, c.happiness + 0.6);
      }
      st.socialMeetings += Math.round(35 + sim.rng() * 45);
      sim.newspaperHeadline = `📵 SEM INTERNET: ${sim.marriagesCount} casamentos e ${st.socialMeetings.toLocaleString('pt-BR')} encontros na Praça!`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: sim.avgHappiness, secondary: sim.marriagesCount });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: 'MODO OFFLINE · 10 ANOS',
        rightTitle: 'VIDA SEM INTERNET',
        rightRows: [
          { label: 'encontros presenciais', val: st.socialMeetings.toLocaleString('pt-BR'), color: '#38bdf8' },
          { label: 'casamentos', val: `${sim.marriagesCount}`, color: '#f45ca8' },
          { label: 'nascimentos', val: `${sim.birthsCount}`, color: '#3ddc84' },
          { label: 'felicidade média', val: `${sim.avgHappiness}/100`, color: '#f6c453' },
          { badge: '📵 ZERO REDES / ZERO BETS', cls: 'law' }
        ],
        kpis: [
          { title: 'ENCONTROS', val: st.socialMeetings.toLocaleString('pt-BR'), sub: 'vida presencial', cls: 'blue' },
          { title: 'CASAMENTOS', val: `${sim.marriagesCount}`, sub: `${sim.birthsCount} nascimentos`, cls: 'pink' },
          { title: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'saúde mental', cls: 'green' },
          { title: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: 'comércio local', cls: 'gold' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `10 anos sem internet: ${sim.marriagesCount} casamentos e felicidade em ${sim.avgHappiness}/100!`,
        subtitle: 'CIDADE SEM INTERNET (10 ANOS)',
        metricA: sim.avgHappiness, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'ENCONTROS REAIS', val: st.socialMeetings.toLocaleString('pt-BR'), sub: 'na praça e bairro', color: '#38bdf8' },
          { lbl: 'CASAMENTOS', val: `${sim.marriagesCount}`, sub: `${sim.birthsCount} filhos`, color: '#f45ca8' },
          { lbl: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: 'sem telas', color: '#3ddc84' },
          { lbl: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: 'comércio físico', color: '#f6c453' }
        ],
        notes: 'Sem internet, moradores passaram muito mais tempo na Praça, aumentando casamentos e laços locais.',
        chartLabel: 'Evolução da Felicidade Sem Internet', chartColor: '#3ddc84', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SEM INTERNET', '#38bdf8')
  };

  // =========================================================================
  // 11. SÓ 1 PESSOA SABE DO METEORO (SEGREDO DE ESTADO)
  // =========================================================================
  const oneKnowsMeteorScenario = {
    id: 'one_knows_meteor',
    badge: '☄️ SÓ 1 PESSOA SABE DO METEORO',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `☄️ ${hero.name.toUpperCase()}`, vipColor: '#ff5c6c', knowsRumor: true, rumorStance: 'believer' });
      sim.vips = { hero };
      sim.state = { monthsLeft: 120, believers: 1, doubters: 0, disinformers: 0, bunkersBuilt: 0, bunkerCapacity: 12, impacted: false, survivors: 1000 };
      sim.state.disinformers = sim.seedDisinformers(24);
      sim.addCitizenHistory(hero, 'Descobriu arquivo secreto: meteoro cairá em 2036!');
      sim.logEvent(`☄️ SEGREDO: APENAS ${hero.fullName} descobriu que um meteoro atingirá a cidade em 2036! Vão acreditar antes do impacto?`, 'bad', hero.id, {
        caption: '☄️ SÓ 1 PESSOA SABE DO METEORO!', captionSub: `${hero.fullName} tenta alertar ou construir abrigo secreto`, captionColor: 'red', sfx: 'alert'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) hero.age++;
      st.monthsLeft = Math.max(0, 120 - Math.floor(sim.totalDays / 30));
      const warnOthers = hero.traits.empathy >= hero.traits.greed - 15;
      if (warnOthers && !st.impacted) {
        const skyVisible = st.monthsLeft <= 30;
        const gain = skyVisible ? Math.round(4 + (hero.traits.charisma / 16)) : Math.max(1, Math.round(1 + (hero.traits.charisma / 55) * sim.rng()));
        let added = 0;
        for (const c of sim.citizens) {
          if (!c.alive || c.knowsRumor || c.rumorStance === 'disinformer') continue;
          const p = skyVisible ? 0.035 : (c.rumorStance === 'doubter' ? 0.003 : 0.012);
          if (sim.rng() < p) {
            c.knowsRumor = true; c.rumorStance = 'believer';
            sim.decideCitizenStrategy(c);
            if (c.strategy === 'secret_bunker' && c.money > 16000) {
              c.money -= 14000; c.privateBunker = true; st.bunkersBuilt++; st.bunkerCapacity += 6;
            } else if (c.strategy === 'bunker_seller' && c.money > 24000) {
              c.money -= 20000; c.propertiesOwned++; st.bunkersBuilt++; st.bunkerCapacity += 14;
            } else if (c.money > 22000 && sim.rng() < (skyVisible ? 0.18 : 0.05)) {
              c.money -= 16000; st.bunkersBuilt++; st.bunkerCapacity += 12; c.propertiesOwned++;
            }
            added++; if (added >= gain) break;
          }
        }
      } else if (hero.money > 25000 && sim.rng() < 0.15) {
        hero.money -= 20000; st.bunkersBuilt++; st.bunkerCapacity += 8; hero.propertiesOwned++;
      }
      const mStats = sim.getBeliefStats();
      st.believers = mStats.believers;
      st.doubters = mStats.doubters;
      st.disinformers = mStats.disinformers;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear && c !== hero) c.age++;
        if (c.knowsRumor && c.strategy === 'bunker_seller' && st.monthsLeft <= 36 && st.monthsLeft > 0 && sim.rng() < 0.28) {
          c.money += 24000;
        } else if (c.knowsRumor && c.strategy === 'carpe_diem' && c.money > 500) {
          c.money = Math.max(0, c.money * 0.85);
          c.happiness = Math.min(100, c.happiness + 4);
        }
      }
      if (st.monthsLeft === 0 && !st.impacted) {
        st.impacted = true;
        const safeCap = Math.min(sim.aliveCount, Math.max(20, st.bunkerCapacity));
        let saved = 0;
        const ordered = [...sim.citizens].filter(c => c.alive).sort((a, b) => (b.isVip ? 1e9 : (b.knowsRumor ? 1e5 : 0)) - (a.isVip ? 1e9 : (a.knowsRumor ? 1e5 : 0)));
        for (const c of ordered) { if (saved < safeCap) saved++; else c.alive = false; }
        st.survivors = saved;
        sim.logEvent(`💥 O METEORO CAIU! ${saved} sobreviveram graças aos avisos e bunkers de ${hero.fullName}!`, 'gold', hero.id, {
          caption: `💥 IMPACTO! ${saved} SALVOS`, captionSub: `${st.bunkersBuilt} bunkers secretos salvaram quem acreditou`, captionColor: 'red', sfx: 'alert'
        });
      }
      sim.newspaperHeadline = st.impacted ? `💥 PÓS-METEORO: ${st.survivors} sobreviventes` : `☄️ BOATO SECRETO: ${st.believers} acreditam em ${hero.name} (${st.bunkerCapacity} vagas)`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.believers, secondary: st.bunkerCapacity });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: st.monthsLeft > 0 ? `${Math.ceil(st.monthsLeft / 12)} ANOS` : 'IMPACTO!',
        dateSub: `SEGREDO DO METEORO · ${sim.vips.hero.name.toUpperCase()}`,
        rightTitle: '1 PESSOA SABE (METEORO)',
        rightRows: [
          { label: 'acreditam nele(a)', val: `${st.believers} / 1.000`, color: '#38bdf8' },
          { label: 'duvidam / fake news', val: `${st.doubters} (${st.disinformers} mentem)`, color: '#ff5c6c' },
          { label: 'bunkers secretos', val: `${st.bunkersBuilt} (${st.bunkerCapacity} vagas)`, color: '#3ddc84' },
          { label: 'vivos', val: `${sim.aliveCount}`, color: '#f6c453' },
          st.impacted ? { badge: `💥 IMPACTO OCORREU (${st.survivors} SALVOS)`, cls: 'alert' } : { badge: '☄️ METEORO EM ROTA SECRETA', cls: 'gold' }
        ],
        kpis: [
          { title: 'ACREDITARAM', val: `${st.believers}`, sub: 'sabem do segredo', cls: 'blue' },
          { title: 'VAGAS BUNKER', val: `${st.bunkerCapacity}`, sub: `${st.bunkersBuilt} bunkers`, cls: 'green' },
          { title: 'CONTAGEM', val: `${st.monthsLeft}m`, sub: 'até 2036', cls: st.monthsLeft <= 24 ? 'red' : 'gold' },
          { title: 'VIVOS', val: `${sim.aliveCount}`, sub: sim.vips.hero.name, cls: 'pink' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `${sim.vips.hero.fullName} avisou ${st.believers} e salvou ${st.survivors} do meteoro!`,
        subtitle: 'SÓ 1 PESSOA SABE DO METEORO (10 ANOS)',
        metricA: st.survivors, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'SOBREVIVENTES', val: `${st.survivors}`, sub: 'salvos nos bunkers', color: '#3ddc84' },
          { lbl: 'ACREDITARAM', val: `${st.believers}`, sub: 'convencidos', color: '#38bdf8' },
          { lbl: 'BUNKERS', val: `${st.bunkersBuilt}`, sub: `${st.bunkerCapacity} vagas`, color: '#f6c453' },
          { lbl: 'HERÓI', val: sim.vips.hero.alive ? 'VIVO' : 'PERECEU', sub: sim.vips.hero.fullName, color: '#f45ca8' }
        ],
        notes: `Apenas ${sim.vips.hero.fullName} sabia do meteoro de 2036 e conseguiu ${st.bunkerCapacity} vagas seguras.`,
        chartLabel: 'Pessoas Convencidas Antes do Impacto', chartColor: '#ff5c6c', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SÓ 1 SABE METEORO', '#ff5c6c')
  };

  // =========================================================================
  // 12. SÓ 1 PESSOA TEM A CURA (NA PANDEMIA)
  // =========================================================================
  const oneKnowsCureScenario = {
    id: 'one_knows_cure',
    badge: '💊 SÓ 1 PESSOA TEM A CURA',
    defaultView: '3d',
    showLifeBars: true,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `💊 ${hero.name.toUpperCase()}`, vipColor: '#3ddc84', knowsRumor: true, rumorStance: 'believer' });
      sim.vips = { hero };
      sim.activeEvents.pandemia = 20;
      for (let i = 1; i <= 25; i++) sim.citizens[i].needs.health = 34;
      sim.state = { cured: 0, deaths: 0, infected: 25, cureMode: 'gratis', dosePrice: 0, skeptics: 0, disinformers: 0 };
      sim.state.disinformers = sim.seedDisinformers(18);
      sim.logEvent(`💊 DILEMA NA PANDEMIA: APENAS ${hero.fullName} descobriu a fórmula da cura! Vai doar de graça ou vender caro?`, 'gold', hero.id, {
        caption: '💊 SÓ 1 PESSOA TEM A CURA!', captionSub: `${hero.fullName} decide entre salvar todos ou lucrar milhões`, captionColor: 'green', sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) hero.age++;
      const altruistic = hero.traits.empathy >= hero.traits.greed - 10;
      st.cureMode = altruistic ? 'Distribuir de graça' : 'Vender a R$ 15 mil/dose';
      st.dosePrice = altruistic ? 0 : 15000;
      if (altruistic) hero.money += 1200;
      let inf = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear && c !== hero) c.age++;
        if (c.needs.health < 45) {
          inf++;
          const refusesCure = (c.rumorStance === 'disinformer' || c.rumorStance === 'doubter') && st.deaths < 18 && sim.rng() < 0.45;
          if (!refusesCure && altruistic && sim.rng() < 0.52) { c.needs.health = 86; st.cured++; c.knowsRumor = true; c.rumorStance = 'believer'; }
          else if (!refusesCure && !altruistic && c.money + c.investments >= 15000 && sim.rng() < 0.65) {
            if (c.money >= 15000) c.money -= 15000; else c.investments -= 15000;
            hero.money += 15000; c.needs.health = 88; st.cured++; c.knowsRumor = true; c.rumorStance = 'believer';
          } else if (!c.isVip && sim.rng() < 0.08) { c.alive = false; st.deaths++; }
        } else if (sim.activeEvents.pandemia > 0 && sim.rng() < (altruistic ? 0.015 : 0.05)) {
          c.needs.health = 34; inf++;
        }
      }
      st.infected = inf;
      const cStats = sim.getBeliefStats();
      st.skeptics = cStats.doubters;
      st.disinformers = cStats.disinformers;
      if (altruistic && sim.totalDays > 540) sim.activeEvents.pandemia = 0;
      sim.newspaperHeadline = `💊 CURA ÚNICA: ${hero.name} (${st.cureMode}) · ${st.cured} curados · ${st.deaths} óbitos`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: st.cured, secondary: st.deaths });
    },
    getHUD(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: `${hero.name.toUpperCase()} · DETENTOR DA CURA`,
        rightTitle: 'MONOPÓLIO DA CURA',
        rightRows: [
          { label: 'decisão da IA', val: st.cureMode.slice(0, 22), color: '#3ddc84' },
          { label: 'pessoas curadas', val: `${st.cured}`, color: '#38bdf8' },
          { label: 'óbitos', val: `${st.deaths}`, color: '#ff5c6c' },
          { label: 'duvidam / fake news', val: `${st.skeptics} (${st.disinformers} mentem)`, color: '#f45ca8' },
          { label: 'fortuna do herói', val: fmt(hero.money + hero.investments), color: '#f6c453' },
          { badge: st.dosePrice === 0 ? '❤️ CURA GRATUITA PARA TODOS' : '💰 VENDENDO DOSES A R$ 15 MIL', cls: st.dosePrice === 0 ? 'law' : 'gold' }
        ],
        kpis: [
          { title: 'CURADOS', val: `${st.cured}`, sub: st.cureMode.split(' ')[0], cls: 'green' },
          { title: 'INFECTADOS', val: `${st.infected}`, sub: `${st.deaths} óbitos`, cls: 'red' },
          { title: 'PATRIMÔNIO', val: fmt(hero.money + hero.investments), sub: hero.name, cls: 'gold' },
          { title: 'VIVOS', val: `${sim.aliveCount}`, sub: `moral ${sim.avgHappiness}/100`, cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `${sim.vips.hero.fullName}: ${st.cured} curados (${st.cureMode}) e ${st.deaths} óbitos!`,
        subtitle: 'SÓ 1 PESSOA TEM A CURA (10 ANOS)',
        metricA: st.cured, happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'CURADOS', val: `${st.cured}`, sub: st.cureMode, color: '#3ddc84' },
          { lbl: 'ÓBITOS', val: `${st.deaths}`, sub: 'sem acesso à cura', color: '#ff5c6c' },
          { lbl: 'FORTUNA', val: fmt(sim.vips.hero.money + sim.vips.hero.investments), sub: sim.vips.hero.fullName, color: '#f6c453' },
          { lbl: 'VIVOS', val: `${sim.aliveCount}`, sub: 'população final', color: '#38bdf8' }
        ],
        notes: `Detentor exclusivo da cura, ${sim.vips.hero.fullName} optou por "${st.cureMode}".`,
        chartLabel: 'Pessoas Curadas ao Longo da Pandemia', chartColor: '#3ddc84', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SÓ 1 TEM A CURA', '#3ddc84')
  };

  // =========================================================================
  // 13. SÓ 1 PESSOA SABE OS NÚMEROS DA LOTERIA & MERCADO (ALMANAQUE)
  // =========================================================================
  const oneKnowsLotteryScenario = {
    id: 'one_knows_lottery',
    badge: '🎟️ SÓ 1 PESSOA SABE OS NÚMEROS',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `🎟️ ${hero.name.toUpperCase()}`, vipColor: '#f6c453', knowsRumor: true });
      sim.vips = { hero };
      sim.state = { jackpotsWon: 0, donated: 0, startMoney: hero.money };
      sim.logEvent(`🎟️ ALMANAQUE SECRETO: ${hero.fullName} tem os números premiados e cotações exatas dos próximos 10 anos!`, 'gold', hero.id, {
        caption: '🎟️ SÓ 1 PESSOA SABE OS NÚMEROS!', captionSub: `${hero.fullName} começa com ${fmt(hero.money)} e um almanaque do futuro`, captionColor: 'gold', sfx: 'coin'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) {
        hero.age++;
        if (st.jackpotsWon < 5 && sim.rng() < 0.55) {
          const prize = 250000 + Math.round(sim.rng() * 550000);
          hero.money += prize; st.jackpotsWon++;
          hero.celebrateTimer = 3.5; sim.setBubble(hero, 'money', 5);
          sim.spawnFloatText(hero.x, hero.z, `+${fmt(prize)} 🎟️`, '#ffe14d');
          sim.logEvent(`🎟️ ${hero.fullName} acertou mais um prêmio milionário (${fmt(prize)}) usando seu almanaque!`, 'gold', hero.id);
        }
      }
      hero.investments = Math.round(hero.investments * 1.028);
      if (hero.money > 120000) { const inv = Math.round(hero.money * 0.4); hero.money -= inv; hero.investments += inv; }
      if (hero.traits.empathy > 60 && hero.money > 40000 && sim.rng() < 0.25) {
        hero.money -= 15000; st.donated += 15000;
        const poor = sim.citizens.filter(c => c.alive && c.socialClass === 'poor');
        for (let i = 0; i < Math.min(10, poor.length); i++) poor[i].money += 1500;
      }
      for (const c of sim.citizens) if (c.alive && isNewYear && c !== hero) c.age++;
      sim.newspaperHeadline = `🎟️ SORTUDO MISTERIOSO: ${hero.fullName} já ganhou ${st.jackpotsWon}x (${fmt(hero.money + hero.investments)})`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: Math.round(hero.money + hero.investments), secondary: st.donated });
    },
    getHUD(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      const net = Math.round(hero.money + hero.investments + hero.propertiesOwned * 90000);
      return {
        dateMain: sim.getDateLabel(),
        dateSub: `${hero.fullName.toUpperCase()} · ALMANAQUE SECRETO`,
        rightTitle: 'ALMANAQUE DO FUTURO',
        rightRows: [
          { label: 'patrimônio total', val: fmt(net), color: '#4ade80' },
          { label: 'prêmios acertados', val: `${st.jackpotsWon}x`, color: '#f6c453' },
          { label: 'doado à cidade', val: fmt(st.donated), color: '#f45ca8' },
          { badge: '🎟️ SÓ ELE(A) SABE OS RESULTADOS', cls: 'gold' }
        ],
        kpis: [
          { title: 'PATRIMÔNIO', val: fmt(net), sub: `era ${fmt(st.startMoney)}`, cls: 'gold' },
          { title: 'PRÊMIOS', val: `${st.jackpotsWon}`, sub: 'bilhetes premiados', cls: 'green' },
          { title: 'DOAÇÕES', val: fmt(st.donated), sub: 'ajuda à periferia', cls: 'pink' },
          { title: 'FELICIDADE', val: `${hero.happiness}/100`, sub: hero.name, cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      const net = Math.round(hero.money + hero.investments);
      return {
        headline: `${hero.fullName} acertou ${st.jackpotsWon} prêmios e chegou a ${fmt(net)}!`,
        subtitle: 'SÓ 1 PESSOA SABE OS NÚMEROS (10 ANOS)',
        metricA: net, happiness: hero.happiness,
        kpis: [
          { lbl: 'PATRIMÔNIO FINAL', val: fmt(net), sub: `começou com ${fmt(st.startMoney)}`, color: '#f6c453' },
          { lbl: 'PRÊMIOS ACERTADOS', val: `${st.jackpotsWon}x`, sub: 'com almanaque', color: '#3ddc84' },
          { lbl: 'DOADO À CIDADE', val: fmt(st.donated), sub: 'filantropia', color: '#f45ca8' },
          { lbl: 'MORAL CIDADE', val: `${sim.avgHappiness}/100`, sub: `${sim.aliveCount} vivos`, color: '#38bdf8' }
        ],
        notes: `${hero.fullName} usou o almanaque secreto e doou ${fmt(st.donated)} para moradores carentes.`,
        chartLabel: 'Crescimento do Patrimônio com o Almanaque', chartColor: '#f6c453', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SÓ 1 SABE LOTERIA', '#f6c453')
  };

  // =========================================================================
  // 14. SÓ 1 PESSOA SABE QUE A ÁGUA VAI ACABAR
  // =========================================================================
  const oneKnowsWaterScenario = {
    id: 'one_knows_water',
    badge: '💧 SÓ 1 SABE QUE A ÁGUA ACABA',
    defaultView: '3d',
    showLifeBars: false,
    init(sim, opts) {
      sim.startYear = 2026; sim.year = 2026; sim.totalYears = 10;
      const hero = applyCustomHeroIfProvided(sim, sim.citizens[0], opts);
      Object.assign(hero, { isVip: true, vipTag: `💧 ${hero.name.toUpperCase()}`, vipColor: '#38bdf8', knowsRumor: true, rumorStance: 'believer' });
      if (!(opts && opts.customConfig && opts.customConfig.char && opts.customConfig.char.goalText)) {
        if (hero.traits.greed >= hero.traits.empathy + 8) {
          sim.setCitizenGoal(hero.id, 'Estocar água em segredo e vender caro quando a represa secar', 'custom', 'strict');
        } else if (hero.traits.caution >= 70 && hero.traits.empathy < 55) {
          sim.setCitizenGoal(hero.id, 'Perfurar poço artesiano e proteger a própria família na seca', 'custom', 'strict');
        }
      }
      sim.decideCitizenStrategy(hero);
      sim.vips = { hero };
      sim.state = { waterPct: 100, believers: 1, doubters: 0, disinformers: 0, cisterns: 0, waterPrice: 12, hoardedWater: 0, waterSales: 0, fakeLogSent: false, monopolyAlertSent: false };
      sim.state.disinformers = sim.seedDisinformers(24);
      const heroPlan = hero.strategyLabel || 'Alertar e construir cisternas';
      sim.logEvent(`💧 ALERTA SILENCIOSO: APENAS ${hero.fullName} sabe que a represa vai secar! Plano escolhido: ${heroPlan}.`, 'gold', hero.id, {
        caption: '💧 SÓ 1 SABE DA SECA!', captionSub: `${hero.fullName}: ${heroPlan}`, captionColor: 'cyan', sfx: 'alert'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;
      if (isNewYear) hero.age++;
      const heroHoarding = hero.strategy === 'water_hoarder' || hero.strategy === 'water_monopoly';
      const saveEffect = Math.min(1.25, st.cisterns * 0.03);
      let extraDrain = 0;
      const panicBoost = st.waterPct < 35 ? 3 : (st.waterPct < 55 ? 1.5 : 0.6);
      const gain = heroHoarding ? (st.waterPct < 45 ? 2 : 0) : Math.max(1, Math.round((hero.traits.charisma / 42) * panicBoost));
      let added = 0;
      let totalStock = 0;

      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear && c !== hero) c.age++;
        if (!c.knowsRumor && c.rumorStance !== 'disinformer' && added < gain) {
          const pConv = st.waterPct < 40 ? 0.032 : (c.rumorStance === 'doubter' ? 0.0025 : 0.009);
          if (sim.rng() < pConv) {
            c.knowsRumor = true; c.rumorStance = 'believer'; added++;
            sim.decideCitizenStrategy(c);
          }
        }
        if (c.knowsRumor) {
          if (!c.strategy) sim.decideCitizenStrategy(c);
          if (c.strategy === 'water_hoarder' || c.strategy === 'water_monopoly') {
            // Fase 1: estocar em segredo e puxar da rede antes de secar!
            if (st.waterPct > 20 && c.money >= 700) {
              const buyBudget = Math.min(c.money * 0.45, c.isVip ? 2800 : 1400);
              const gal = Math.round(buyBudget / Math.max(12, st.waterPrice * 0.55));
              if (gal > 0) {
                c.money -= buyBudget;
                c.waterStock = (c.waterStock || 0) + gal;
                extraDrain = Math.min(0.85, extraDrain + (c.isVip ? 0.25 : 0.05));
              }
            }
            // Fase 2: vender caro na crise (ou manter monopolio exclusivo!)
            if (st.waterPct <= 50 && (c.waterStock || 0) > 12) {
              const keepMin = c.strategy === 'water_monopoly' ? 350 : 40;
              if (c.waterStock > keepMin) {
                const sellGal = Math.min(c.waterStock - keepMin, Math.round(18 + sim.rng() * 35));
                const priceMult = c.strategy === 'water_monopoly' ? 3.2 : 2.2;
                const unitSell = Math.round(st.waterPrice * priceMult);
                const earned = sellGal * unitSell;
                c.waterStock -= sellGal;
                c.money += earned;
                c.waterSalesRevenue = (c.waterSalesRevenue || 0) + earned;
                st.waterSales = (st.waterSales || 0) + earned;
                if (c.isVip && !st.monopolyAlertSent && earned >= 3000) {
                  st.monopolyAlertSent = true;
                  sim.logEvent(`🛢️ MONOPÓLIO! ${c.fullName} estocou ${c.waterStock + sellGal} galões e vende água a ${fmt(unitSell)}/un na seca!`, 'gold', c.id, {
                    caption: '🛢️ MONOPÓLIO DA ÁGUA!', captionSub: `${c.fullName} lucra vendendo água estocada a ${fmt(unitSell)}/galão`, captionColor: 'gold', sfx: 'coin'
                  });
                }
              }
            }
          } else if (c.strategy === 'private_well') {
            if (c.waterStock < 600 && c.money >= 1200 && sim.rng() < 0.35) {
              c.money -= 800; c.waterStock += 75;
            }
          } else if (c.strategy === 'water_speculator') {
            if (c.money > 2500 && sim.rng() < 0.2) { c.money -= 1500; c.investments += 1700; }
          } else {
            const cisternChance = st.waterPct < 45 ? 0.045 : (c.isVip ? 0.08 : 0.014);
            if (c.money > 5200 && (st.waterPct < 82 || c.isVip) && sim.rng() < cisternChance) {
              c.money -= 4200; st.cisterns++;
              sim.addCitizenHistory(c, 'Construiu cisterna comunitária após alerta da seca');
            }
          }
        }
        // Quem ficou sem reserva paga carissimo ou sofre com a seca
        if (st.waterPct <= 25 && !c.knowsRumor && (c.waterStock || 0) <= 0 && c.money > st.waterPrice * 2) {
          c.money -= st.waterPrice * 2;
          c.happiness = Math.max(8, c.happiness - 3);
        }
        totalStock += (c.waterStock || 0);
      }

      st.hoardedWater = Math.round(totalStock);
      st.waterPct = Math.max(0, Math.min(100, st.waterPct - (1.55 + extraDrain - saveEffect) + (sim.weather === 'rain' ? 2.4 : 0)));
      st.waterPrice = Math.round(12 + (100 - st.waterPct) * 4.2);

      const wStats = sim.getBeliefStats();
      st.believers = wStats.believers;
      st.doubters = wStats.doubters;
      st.disinformers = wStats.disinformers;
      if (!st.fakeLogSent && st.doubters >= 45) {
        st.fakeLogSent = true;
        sim.logEvent(`🤡 Boatos na Praça! Moradores espalham que a seca é mentira — ${st.doubters} já duvidam de ${hero.name}!`, 'bad', hero.id);
      }
      sim.newspaperHeadline = heroHoarding
        ? `🛢️ SEGREDO: ${hero.name} estocou ${hero.waterStock || 0} galões · Represa ${Math.round(st.waterPct)}% · Galão ${fmt(st.waterPrice)}`
        : `💧 REPRESA ${Math.round(st.waterPct)}% · ${st.believers} acreditam · ${st.doubters} duvidam · ${st.cisterns} cisternas`;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: Math.round(st.waterPct), secondary: st.believers });
    },
    getHUD(sim) {
      const st = sim.state;
      return {
        dateMain: `${Math.round(st.waterPct)}% ÁGUA`,
        dateSub: `${sim.vips.hero.name.toUpperCase()} · ALERTA DA SECA`,
        rightTitle: '1 PESSOA SABE (ÁGUA)',
        rightRows: [
          { label: 'nível da represa', val: `${Math.round(st.waterPct)}%`, color: st.waterPct < 30 ? '#ff5c6c' : '#38bdf8' },
          { label: 'acreditam nele(a)', val: `${st.believers} / 1.000`, color: '#3ddc84' },
          { label: 'duvidam / céticos', val: `${st.doubters}`, color: '#f6c453' },
          { label: 'espalham mentira', val: `${st.disinformers}`, color: '#ff5c6c' },
          { label: 'água estocada (priv.)', val: `${(st.hoardedWater || 0).toLocaleString('pt-BR')} gal`, color: '#38bdf8' },
          { label: 'cisternas públicas', val: `${st.cisterns}`, color: '#f6c453' },
          { label: 'preço do galão', val: fmt(st.waterPrice), color: '#f45ca8' },
          st.waterPct < 25 ? { badge: '🚨 ELE(A) ESTAVA CERTO(A)!', cls: 'alert' } : { badge: '💧 CONVENCENDO A CIDADE', cls: 'law' }
        ],
        kpis: [
          { title: 'REPRESA', val: `${Math.round(st.waterPct)}%`, sub: 'nível real', cls: st.waterPct < 30 ? 'red' : 'blue' },
          { title: 'ACREDITARAM', val: `${st.believers}`, sub: 'apoiadores', cls: 'green' },
          { title: 'CISTERNAS', val: `${st.cisterns}`, sub: 'captação', cls: 'gold' },
          { title: 'GALÃO', val: fmt(st.waterPrice), sub: 'preço atual', cls: 'pink' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `${sim.vips.hero.fullName} convenceu ${st.believers} e salvou ${Math.round(st.waterPct)}% da represa!`,
        subtitle: 'SÓ 1 PESSOA SABE QUE A ÁGUA ACABA (10 ANOS)',
        metricA: Math.round(st.waterPct), happiness: sim.avgHappiness,
        kpis: [
          { lbl: 'ÁGUA FINAL', val: `${Math.round(st.waterPct)}%`, sub: 'nível da represa', color: '#38bdf8' },
          { lbl: 'ACREDITARAM', val: `${st.believers}`, sub: 'seguiram o alerta', color: '#3ddc84' },
          { lbl: 'CISTERNAS', val: `${st.cisterns}`, sub: 'construídas', color: '#f6c453' },
          { lbl: 'GALÃO FINAL', val: fmt(st.waterPrice), sub: 'custo da água', color: '#f45ca8' }
        ],
        notes: `${sim.vips.hero.fullName} alertou sobre o vazamento e mobilizou ${st.cisterns} cisternas.`,
        chartLabel: 'Nível da Represa (%) com Alerta Antecipado', chartColor: '#38bdf8', series: sim.historySeries
      };
    },
    aggregateMonteCarlo: makeBasicMonteCarlo('SÓ 1 SABE ÁGUA', '#38bdf8')
  };

  window.MiniSoc.scenarios = Object.assign(window.MiniSoc.scenarios || {}, {
    meteor_10y: meteorScenario,
    pandemic_city: pandemicScenario,
    water_end: waterEndScenario,
    secret_prophet: secretProphetScenario,
    knows_simulation: knowsSimScenario,
    melting_money: meltingMoneyScenario,
    pyramid_scheme: pyramidScenario,
    no_money: noMoneyScenario,
    ai_government: aiGovScenario,
    no_internet: noInternetScenario,
    one_knows_meteor: oneKnowsMeteorScenario,
    one_knows_cure: oneKnowsCureScenario,
    one_knows_lottery: oneKnowsLotteryScenario,
    one_knows_water: oneKnowsWaterScenario
  });
})();
