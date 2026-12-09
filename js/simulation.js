(function () {
  window.MiniSoc = window.MiniSoc || {};

  const FIRST_NAMES_M = ['Mateus','Lucas','Gabriel','Rafael','Henrique','Anderson','Marcos','Rogério','Carlos','Diego','Davi','Luís','Felipe','Gustavo','Antônio','Heitor','Renan','Geraldo','Pedro','João','Bruno','Thiago','Vinícius','Rodrigo','Eduardo','André','Leandro','Fábio','Ricardo','Sérgio','Paulo','Daniel','Marcelo','Alex','Caio','Igor','Murilo','Otávio','Samuel','Vitor'];
  const FIRST_NAMES_F = ['Júlia','Teresa','Sabrina','Antônia','Priscila','Vanessa','Ana','Débora','Fernanda','Sandra','Letícia','Regina','Raquel','Natália','Maria','Beatriz','Camila','Amanda','Larissa','Patrícia','Aline','Juliana','Mariana','Renata','Carla','Sônia','Lúcia','Cláudia','Márcia','Helena','Bianca','Isabela','Tatiana','Elaine','Simone','Rosa','Cristina','Flávia','Mônica','Vitória'];
  const LAST_NAMES = ['Silva','Santos','Oliveira','Souza','Rodrigues','Ferreira','Alves','Pereira','Lima','Gomes','Costa','Ribeiro','Martins','Carvalho','Almeida','Lopes','Soares','Fernandes','Vieira','Barbosa','Rocha','Dias','Nascimento','Macedo','Mendes','Freitas','Cardoso','Ramos','Teixeira','Nunes','Moreira','Batista'];

  const JOBS_POOR = ['Camelô','Operário','Garçom','Auxiliar','Faxineira','Motoboy','Pedreiro','Atendente','Lavrador'];
  const JOBS_MID  = ['Professor','Enfermeira','Comerciante','Técnico','Motorista','Contador','Vendedor','Cozinheiro','Analista'];
  const JOBS_RICH = ['Empresário','Médico','Advogado','Investidor','Engenheiro','Diretor','Juiz'];
  const MONTHS_PT = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
  const ROAD_LINES = [-72, -48, -24, 0, 24, 48, 72];

  const PLACES = {
    plaza:     { x: 0,    z: 0,    name: 'Praça Central' },
    bank:      { x: 0,    z: -3.5, name: 'Banco do Tempo' },
    cityHall:  { x: -12,  z: -12,  name: 'Prefeitura' },
    hospital:  { x: 12,   z: -12,  name: 'Hospital' },
    church:    { x: -12,  z: 12,   name: 'Igreja' },
    market:    { x: 12,   z: 12,   name: 'Mercadinho' },
    school:    { x: -36,  z: 0,    name: 'Escola' },
    factory:   { x: -36,  z: -36,  name: 'Fábricas' },
    farms:     { x: -84,  z: 54,   name: 'Plantações' }
  };

  function createRNG(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function formatBRL(val) {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 1e9) return sign + 'R$ ' + (abs / 1e9).toFixed(2).replace('.', ',') + ' bi';
    if (abs >= 1e6) return sign + 'R$ ' + (abs / 1e6).toFixed(2).replace('.', ',') + ' mi';
    if (abs >= 1e4) return sign + 'R$ ' + Math.round(abs / 1e3).toLocaleString('pt-BR') + ' mil';
    return sign + 'R$ ' + Math.round(abs).toLocaleString('pt-BR');
  }

  function snapToSidewalk(x, z, rng) {
    const rx = ROAD_LINES[Math.floor(rng() * ROAD_LINES.length)];
    const rz = ROAD_LINES[Math.floor(rng() * ROAD_LINES.length)];
    const side = rng() < 0.5 ? 4.3 : -4.3;
    return rng() < 0.5 ? { x: rx + side, z: rz + (rng() * 18 - 9) } : { x: rx + (rng() * 18 - 9), z: rz + side };
  }

  function assignWorkplace(job, rng) {
    const jitter = () => (rng() * 6 - 3);
    const j = (job || '').toLowerCase();
    if (j.includes('estudante') || j.includes('professor')) return { x: PLACES.school.x + jitter(), z: PLACES.school.z + 5.2, place: 'Escola' };
    if (j.includes('médic') || j.includes('medic') || j.includes('enferm')) return { x: PLACES.hospital.x + jitter(), z: PLACES.hospital.z + 5.2, place: 'Hospital' };
    if (j.includes('operár') || j.includes('operar') || j.includes('pedreir') || j.includes('técnic')) return { x: PLACES.factory.x + jitter(), z: PLACES.factory.z + 6.2, place: 'Fábricas' };
    if (j.includes('lavrador') || j.includes('agricult')) return { x: PLACES.farms.x + jitter(), z: PLACES.farms.z + jitter(), place: 'Plantações' };
    if (j.includes('prefeit') || j.includes('advogad') || j.includes('contador') || j.includes('diretor') || j.includes('juiz')) {
      return { x: PLACES.cityHall.x + jitter(), z: PLACES.cityHall.z + 5.2, place: 'Prefeitura' };
    }
    if (j.includes('comerc') || j.includes('mercad') || j.includes('vendedor') || j.includes('padaria') || j.includes('atendente')) {
      return { x: PLACES.market.x + jitter(), z: PLACES.market.z + 5.2, place: 'Comércio / Mercadinho' };
    }
    if (j.includes('camelô') || j.includes('garçom') || j.includes('cozinh') || j.includes('motoboy')) {
      return { x: (rng() * 14 - 7), z: (rng() * 14 - 7), place: 'Praça Central' };
    }
    const p = snapToSidewalk(0, 0, rng);
    return { x: p.x, z: p.z, place: 'Centro Comercial' };
  }

  class CitySimulation {
    constructor(scenarioId, seed, options = {}) {
      this.scenarioId = scenarioId;
      this.seed = seed;
      this.headless = !!options.headless;
      this.isTwin = !!options.isTwin;
      this.customConfig = options.customConfig || null;
      this.rng = createRNG(seed);

      this.startYear = 2026;
      this.totalYears = 10;
      this.year = 2026;
      this.month = 0;
      this.day = 1;
      this.totalDays = 0;
      this.timeOfDay = 8.0;
      this.finished = false;
      this.dayAccumulator = 0;
      this.aiThinkTimer = 0;

      this.citizens = [];
      this.vips = {};
      this.mayorId = null;
      this.economyIndex = 100;
      this.commerceDeltaPct = 0;
      this.unemploymentPct = 8;
      this.avgHappiness = 62;
      this.aliveCount = 1000;
      this.marriagesCount = 0;
      this.birthsCount = 0;
      this.crimesCount = 0;
      this.weather = 'clear'; // 'clear' | 'rain' | 'storm'
      this.weatherTimer = 0;
      this.newspaperHeadline = 'Manhã tranquila no vale da Mini Sociedade';
      this.activeEvents = { pandemia: 0, enchente: 0, greve: 0, crise: 0, copa: 0, protesto: 0, show: 0 };

      this.chronicle = [];
      this.floatingTexts = [];
      this.pendingCutscenes = [];
      this.historySeries = [];
      this.state = {};
      this.twin = null;

      this._initCitizens(1000);
      const scenarios = window.MiniSoc.scenarios;
      if (scenarios && scenarios[scenarioId]) {
        this.scenarioDef = scenarios[scenarioId];
        this.scenarioDef.init(this, options);
      }
    }

    _initCitizens(count) {
      const rng = this.rng;
      const ineq = (this.customConfig && this.customConfig.inequality) || 'brazil';
      const richThresh = ineq === 'extreme' ? 0.95 : (ineq === 'equal' ? 0.85 : 0.92);
      const midThresh  = ineq === 'extreme' ? 0.72 : (ineq === 'equal' ? 0.35 : 0.62);

      for (let i = 0; i < count; i++) {
        const isFemale = rng() < 0.51;
        const first = isFemale ? FIRST_NAMES_F[Math.floor(rng() * FIRST_NAMES_F.length)] : FIRST_NAMES_M[Math.floor(rng() * FIRST_NAMES_M.length)];
        const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];

        const rClass = rng();
        let socialClass = 'poor', salary = 1412 + rng() * 1300, money = 200 + rng() * 1800, debt = rng() < 0.52 ? 1200 + rng() * 9000 : 0;
        let job = JOBS_POOR[Math.floor(rng() * JOBS_POOR.length)], naturalDeathAge = 61 + Math.floor(rng() * 18);

        if (rClass > richThresh) {
          socialClass = 'rich';
          salary = ineq === 'extreme' ? (35000 + rng() * 95000) : (14000 + rng() * 42000);
          money = ineq === 'extreme' ? (800000 + rng() * 5000000) : (120000 + rng() * 900000);
          debt = rng() < 0.15 ? rng() * 15000 : 0;
          job = JOBS_RICH[Math.floor(rng() * JOBS_RICH.length)];
          naturalDeathAge = 78 + Math.floor(rng() * 16);
        } else if (rClass > midThresh) {
          socialClass = 'mid'; salary = 3200 + rng() * 5800; money = 4000 + rng() * 35000;
          debt = rng() < 0.36 ? 2000 + rng() * 14000 : 0; job = JOBS_MID[Math.floor(rng() * JOBS_MID.length)];
          naturalDeathAge = 69 + Math.floor(rng() * 16);
        }

        const ageRoll = rng();
        let age = 18 + Math.floor(rng() * 44);
        if (ageRoll < 0.16) age = 4 + Math.floor(rng() * 14);
        else if (ageRoll > 0.86) age = 62 + Math.floor(rng() * 19);

        if (age < 18) { job = 'Estudante'; salary = 0; money = 0; debt = 0; }
        else if (age >= 65) { job = 'Aposentado'; salary = socialClass === 'rich' ? 8500 : 1800; }
        if (naturalDeathAge <= age + 2) naturalDeathAge = age + 4 + Math.floor(rng() * 10);

        let home;
        if (socialClass === 'rich') home = { x: (rng() < 0.5 ? -24 : 24) + (rng() * 12 - 6), z: (rng() * 24 - 12) };
        else if (socialClass === 'mid') home = snapToSidewalk(0, 0, rng);
        else { const edge = rng() < 0.5 ? 48 : -48; home = { x: edge + (rng() * 24 - 12), z: (rng() * 120 - 60) }; }
        const startPos = snapToSidewalk(home.x, home.z, rng);
        const work = assignWorkplace(job, rng);

        let archId = 9 + Math.floor(rng() * 39);
        if (age < 15) archId = 48 + Math.floor(rng() * 6);
        else if (age >= 64) archId = 54 + Math.floor(rng() * 10);

        this.citizens.push({
          id: i, name: first, fullName: `${first} ${last}`, familyId: Math.floor(i / 3),
          isFemale, age, alive: true, socialClass, job,
          employed: (age >= 18 && age < 65 && rng() > 0.08) || age < 18,
          salary, money, investments: socialClass === 'rich' ? money * 0.6 : 0,
          propertiesOwned: socialClass === 'rich' ? 1 : 0,
          educationLevel: socialClass === 'rich' ? 3 : (socialClass === 'mid' ? 2 : 1),
          debt, loanSharkDebt: 0,
          dirtyName: debt > salary * 3 && debt > 0, happiness: Math.round(48 + rng() * 32),
          naturalDeathAge, effectiveDeathAge: naturalDeathAge, yearsSold: 0, yearsBought: 0, diedEarly: false, isBroker: false,
          lifeGoal: 'survive',

          married: false, partnerId: null, bestFriendId: null, friends: [], children: 0, knowsRumor: false,
          needs: {
            hunger: Math.round(15 + rng() * 35),
            energy: Math.round(65 + rng() * 30),
            health: Math.round(75 + rng() * 25),
            social: Math.round(45 + rng() * 40)
          },
          activity: 'Iniciando o dia',
          goalState: 'wander',
          chatPartnerId: null,
          chatTimer: 0,
          wakeOffset: rng() * 1.4 - 0.7,

          traits: {
            greed: Math.round(rng() * 100), caution: Math.round(rng() * 100), empathy: Math.round(rng() * 100),
            charisma: Math.round(rng() * 100), impulsivity: Math.round(rng() * 100),
            fearOfDeath: Math.round(25 + rng() * 75), religiosity: Math.round(rng() * 100)
          },
          bettingActive: false, everBet: false, betAddicted: false, betAtRisk: false, betRelapses: 0, betCleanMonths: 0,
          betTotalWagered: 0, betNetResult: 0, referredBy: null, isPromoter: false, promoterCommission: 0, promoterReferrals: 0,
          evicted: false, divorced: false,

          x: startPos.x, z: startPos.z,
          homeX: home.x, homeZ: home.z,
          workX: work.x, workZ: work.z, workPlaceName: work.place,
          targetX: work.x, targetZ: work.z,
          speed: 3.1 + rng() * 2.2, waitTimer: rng() * 1.5, facing: rng() < 0.5 ? 1 : -1, animPhase: rng() * 10, celebrateTimer: 0,
          archId, isVip: false, vipTag: null, vipColor: '#f6c453', bubbleIcon: null, bubbleTimer: 0, history: []
        });
      }

      for (let i = 10; i < 360; i += 2) {
        const a = this.citizens[i], b = this.citizens[i + 1];
        if (a && b && a.age >= 23 && b.age >= 22 && Math.abs(a.age - b.age) <= 10 && rng() < 0.55) {
          a.married = true; b.married = true; a.partnerId = b.id; b.partnerId = a.id;
          b.homeX = a.homeX + 1.5; b.homeZ = a.homeZ + 1.5;
          if (rng() < 0.65) { a.children = 1; b.children = 1; }
        }
      }

      const pref = this.citizens[12];
      pref.job = 'Prefeito'; pref.archId = 8; this.mayorId = pref.id;
      const pw = assignWorkplace('Prefeito', rng);
      pref.workX = pw.x; pref.workZ = pw.z; pref.workPlaceName = pw.place;
    }

    getDateLabel() {
      if (this.scenarioId === 'time_travel' || this.scenarioId === 'custom') return `${MONTHS_PT[this.month]} ${this.year}`;
      if (this.totalDays < 365 && (this.scenarioId === 'bets' || this.scenarioId === 'time_bank')) return `DIA ${this.totalDays}`;
      return `ANO ${this.year}`;
    }

    getFullDateStr() { return `${MONTHS_PT[this.month]}/${this.year}`; }

    getClockStr() {
      const h = Math.floor(this.timeOfDay) % 24;
      const m = Math.floor((this.timeOfDay - Math.floor(this.timeOfDay)) * 60);
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    logEvent(text, type = 'info', focusCitizenId = null, opts = {}) {
      if (this.headless) return;
      this.chronicle.unshift({ date: this.getFullDateStr(), day: this.totalDays, text, type, citizenId: focusCitizenId });
      if (this.chronicle.length > 110) this.chronicle.pop();
      if (opts.caption || opts.phone || opts.focus) {
        this.pendingCutscenes.push({
          caption: opts.caption || null, captionSub: opts.captionSub || null, captionColor: opts.captionColor || 'gold',
          phone: opts.phone || null, focusCitizenId, focusPos: opts.focusPos || null, sfx: opts.sfx || null
        });
      }
    }

    spawnFloatText(x, z, text, color = '#ffe14d') {
      if (this.headless) return;
      this.floatingTexts.push({ x, z, text, color, ttl: 2.8, maxTtl: 2.8 });
      if (this.floatingTexts.length > 28) this.floatingTexts.shift();
    }

    setBubble(citizen, icon, duration = 4.0) {
      if (this.headless || !citizen) return;
      citizen.bubbleIcon = icon; citizen.bubbleTimer = duration;
    }

    addCitizenHistory(citizen, msg) {
      if (this.headless || !citizen) return;
      citizen.history.unshift(`${this.getFullDateStr()}: ${msg}`);
      if (citizen.history.length > 18) citizen.history.pop();
    }

    // Acao manual disparada pelo jogador no Inspetor!
    executeCitizenAction(citizenId, action) {
      const c = this.citizens[citizenId];
      if (!c || !c.alive) return;
      if (action === 'work') {
        const bonus = Math.max(150, Math.round(c.salary * 0.25));
        c.money += bonus;
        c.needs.energy = Math.max(5, c.needs.energy - 18);
        c.targetX = c.workX; c.targetZ = c.workZ; c.waitTimer = 0;
        c.activity = `💼 Hora extra (${c.workPlaceName})`;
        this.spawnFloatText(c.x, c.z, `+${formatBRL(bonus)}`, '#4ade80');
        this.addCitizenHistory(c, `Fez hora extra e ganhou +${formatBRL(bonus)}`);
      } else if (action === 'invest') {
        if (c.money >= 200) {
          const amt = Math.round(c.money * 0.5);
          c.money -= amt;
          c.investments += amt;
          this.setBubble(c, 'money', 4);
          this.spawnFloatText(c.x, c.z, `INVESTIU ${formatBRL(amt)}`, '#38bdf8');
          this.addCitizenHistory(c, `Investiu ${formatBRL(amt)} no mercado`);
        }
      } else if (action === 'donate') {
        if (c.money >= 500) {
          const gift = Math.min(c.money, 1000);
          c.money -= gift;
          c.happiness = Math.min(100, c.happiness + 12);
          c.celebrateTimer = 3;
          const poor = this.citizens.filter(x => x.alive && x.socialClass === 'poor');
          if (poor.length) {
            const per = gift / Math.min(10, poor.length);
            for (let i = 0; i < Math.min(10, poor.length); i++) poor[i].money += per;
          }
          this.setBubble(c, 'heart', 5);
          this.spawnFloatText(c.x, c.z, `DOOU ${formatBRL(gift)} ❤️`, '#f45ca8');
          this.addCitizenHistory(c, `Doou ${formatBRL(gift)} para moradores carentes`);
          this.logEvent(`❤️ ${c.fullName} doou ${formatBRL(gift)} para famílias da periferia!`, 'life', c.id);
        }
      } else if (action === 'hospital') {
        c.targetX = PLACES.hospital.x; c.targetZ = PLACES.hospital.z + 5.2; c.waitTimer = 0;
        c.needs.health = Math.min(100, c.needs.health + 45);
        c.activity = '🏥 Indo ao Hospital fazer check-up';
        this.setBubble(c, 'health', 4);
        this.addCitizenHistory(c, 'Foi ao Hospital cuidar da saúde');
      }
    }

    getRankings() {
      const alive = this.citizens.filter(c => c.alive);
      const richest = [...alive].sort((a, b) => (b.money + b.investments) - (a.money + a.investments)).slice(0, 5);
      const indebted = [...alive].sort((a, b) => (b.debt + b.loanSharkDebt) - (a.debt + a.loanSharkDebt)).slice(0, 5);
      return { richest, indebted };
    }

    _decideCitizenGoal(c) {
      const h = this.timeOfDay;
      const isNight = (h >= 22.0 + c.wakeOffset * 0.4) || (h < 6.2 + c.wakeOffset * 0.5);
      const isWorkHours = (h >= 8.0 + c.wakeOffset * 0.4) && (h <= 17.0);
      const isLunchTime = (h >= 12.0) && (h <= 13.4);

      if (c.needs.health < 45) {
        c.goalState = 'hospital';
        c.activity = '🏥 Indo ao Hospital se tratar';
        c.targetX = PLACES.hospital.x + (this.rng() * 4 - 2);
        c.targetZ = PLACES.hospital.z + 5.2;
        return;
      }

      if (isNight || c.needs.energy < 18) {
        c.goalState = 'sleep';
        c.activity = '💤 Descansando em casa';
        c.targetX = c.homeX + (this.rng() * 2 - 1);
        c.targetZ = c.homeZ + (this.rng() * 2 - 1);
        return;
      }

      if (c.needs.hunger > 72 || (isLunchTime && c.needs.hunger > 45)) {
        c.goalState = 'eat';
        if (c.money >= 25 && this.rng() < 0.7) {
          c.activity = '🛒 Comprando comida no Mercadinho';
          c.targetX = PLACES.market.x + (this.rng() * 5 - 2.5);
          c.targetZ = PLACES.market.z + 5.2;
        } else {
          c.activity = '🍽️ Almoçando em casa';
          c.targetX = c.homeX; c.targetZ = c.homeZ;
        }
        return;
      }

      if (isWorkHours && this.activeEvents.pandemia <= 0) {
        if (c.age < 18) {
          c.goalState = 'work';
          c.activity = '🎒 Estudando na Escola';
          c.targetX = PLACES.school.x + (this.rng() * 5 - 2.5);
          c.targetZ = PLACES.school.z + 5.2;
          return;
        }
        if (c.employed && c.job !== 'Aposentado') {
          c.goalState = 'work';
          c.activity = `💼 Trabalhando (${c.workPlaceName})`;
          c.targetX = c.workX + (this.rng() * 4 - 2);
          c.targetZ = c.workZ + (this.rng() * 4 - 2);
          return;
        } else if (!c.employed && c.age < 65 && this.rng() < 0.55) {
          c.goalState = 'job_hunt';
          c.activity = '📄 Procurando emprego no Centro';
          c.targetX = PLACES.cityHall.x + (this.rng() * 6 - 3);
          c.targetZ = PLACES.cityHall.z + 5.5;
          return;
        }
      }

      if (this.activeEvents.pandemia > 0 && this.rng() < 0.78) {
        c.goalState = 'sleep';
        c.activity = '😷 Em quarentena em casa';
        c.targetX = c.homeX; c.targetZ = c.homeZ;
        return;
      }

      if (c.needs.social < 45 || (h >= 17.5 && h < 21.5)) {
        c.goalState = 'social';
        const r = this.rng();
        if ((this.scenarioId === 'time_bank' || this.state.timeBankOpen) && r < 0.14) {
          c.activity = '⏳ Olhando cotação no Banco do Tempo';
          c.targetX = PLACES.bank.x + (this.rng() * 6 - 3);
          c.targetZ = PLACES.bank.z + 4.5;
        } else if (c.traits.religiosity > 65 && r < 0.35) {
          c.activity = '⛪ Visitando a Igreja';
          c.targetX = PLACES.church.x + (this.rng() * 4 - 2);
          c.targetZ = PLACES.church.z + 5.5;
        } else if (c.partnerId !== null && this.citizens[c.partnerId] && r < 0.55) {
          const p = this.citizens[c.partnerId];
          c.activity = `❤️ Passeando com ${p.name}`;
          c.targetX = p.x + (this.rng() * 3 - 1.5);
          c.targetZ = p.z + (this.rng() * 3 - 1.5);
        } else {
          c.activity = '🗣️ Passeando na Praça Central';
          c.targetX = (this.rng() * 14 - 7);
          c.targetZ = (this.rng() * 14 - 7);
        }
        return;
      }

      c.goalState = 'wander';
      c.activity = '🚶 Caminhando pelo bairro';
      const p = snapToSidewalk(c.x, c.z, this.rng);
      if (this.rng() < 0.5) c.targetX = p.x; else c.targetZ = p.z;
    }

    _onArrivedAtGoal(c) {
      if (c.goalState === 'eat') {
        if (c.money >= 25) c.money -= 25;
        c.needs.hunger = Math.max(0, c.needs.hunger - 65);
        c.happiness = Math.min(100, c.happiness + 2);
        c.waitTimer = 1.2 + this.rng() * 1.5;
      } else if (c.goalState === 'hospital') {
        const fee = c.socialClass === 'rich' ? 350 : 60;
        if (c.money >= fee) c.money -= fee;
        c.needs.health = Math.min(100, c.needs.health + 48);
        c.activity = '🩺 Em atendimento no Hospital';
        c.waitTimer = 2.0 + this.rng() * 2.0;
        this.setBubble(c, 'health', 3.5);
      } else if (c.goalState === 'sleep') {
        c.needs.energy = Math.min(100, c.needs.energy + 35);
        c.needs.health = Math.min(100, c.needs.health + 4);
        c.waitTimer = 2.2 + this.rng() * 2.5;
      } else if (c.goalState === 'work') {
        c.needs.energy = Math.max(10, c.needs.energy - 8);
        c.needs.hunger = Math.min(100, c.needs.hunger + 10);
        c.waitTimer = 2.5 + this.rng() * 3.0;
      } else if (c.goalState === 'job_hunt') {
        const hireChance = 0.08 * (this.economyIndex / 100) * (0.6 + c.traits.charisma / 100);
        if (this.rng() < hireChance) {
          c.employed = true;
          c.job = c.educationLevel >= 3 ? JOBS_RICH[Math.floor(this.rng() * JOBS_RICH.length)] : (c.socialClass === 'mid' || c.educationLevel >= 2 ? JOBS_MID[Math.floor(this.rng() * JOBS_MID.length)] : JOBS_POOR[Math.floor(this.rng() * JOBS_POOR.length)]);
          c.salary = c.educationLevel >= 3 ? 11000 : (c.socialClass === 'mid' ? 3400 : 1550);
          const w = assignWorkplace(c.job, this.rng);
          c.workX = w.x; c.workZ = w.z; c.workPlaceName = w.place;
          c.happiness = Math.min(100, c.happiness + 14);
          c.celebrateTimer = 2.5;
          this.setBubble(c, 'money', 4);
          this.addCitizenHistory(c, `Conseguiu emprego como ${c.job}`);
          this.logEvent(`💼 ${c.fullName} conseguiu emprego como ${c.job}!`, 'life', c.id);
        }
        c.waitTimer = 1.8;
      } else {
        c.needs.social = Math.min(100, c.needs.social + 15);
        c.waitTimer = 1.0 + this.rng() * 2.0;
      }
    }

    _processSocialEncounters() {
      if (this.headless) return;
      const grid = new Map();
      const cellSize = 4.0;

      for (let i = 0; i < this.citizens.length; i++) {
        const c = this.citizens[i];
        if (!c.alive || c.goalState === 'sleep' || c.chatTimer > 0) continue;
        const gx = Math.floor(c.x / cellSize), gz = Math.floor(c.z / cellSize);
        const key = (gx << 10) ^ gz;
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [c];
          grid.set(key, bucket);
        } else if (bucket.length < 4) {
          const other = bucket[0];
          if (other && other.id !== c.id && other.chatTimer <= 0 && this.rng() < 0.045) {
            if (Math.hypot(c.x - other.x, c.z - other.z) < 2.3) {
              this._triggerCitizenConversation(c, other);
            }
          }
          bucket.push(c);
        }
      }
    }

    _triggerCitizenConversation(a, b) {
      a.chatTimer = 2.6; b.chatTimer = 2.6;
      a.chatPartnerId = b.id; b.chatPartnerId = a.id;
      a.facing = b.x >= a.x ? 1 : -1; b.facing = a.x >= b.x ? 1 : -1;
      a.needs.social = Math.min(100, a.needs.social + 18);
      b.needs.social = Math.min(100, b.needs.social + 18);

      if (a.knowsRumor && !b.knowsRumor) {
        b.knowsRumor = true; b.activity = `🗣️ Ouvindo novidade de ${a.name}`; this.setBubble(b, 'question', 3);
      } else if (b.knowsRumor && !a.knowsRumor) {
        a.knowsRumor = true; a.activity = `🗣️ Ouvindo novidade de ${b.name}`; this.setBubble(a, 'question', 3);
      } else {
        a.activity = `💬 Conversando com ${b.name}`; b.activity = `💬 Conversando com ${a.name}`; this.setBubble(a, 'chat', 2.8);
      }

      if (!a.friends.includes(b.id) && a.friends.length < 8) a.friends.push(b.id);
      if (!b.friends.includes(a.id) && b.friends.length < 8) b.friends.push(a.id);
      if (a.bestFriendId === null && a.friends.length >= 2) a.bestFriendId = b.id;

      if (a.traits.empathy > 76 && a.money > 2500 && b.money < 120 && b.needs.hunger > 60 && this.rng() < 0.25) {
        a.money -= 200; b.money += 200; b.happiness = Math.min(100, b.happiness + 10);
        this.setBubble(a, 'heart', 3.5);
        this.spawnFloatText(b.x, b.z, '+R$ 200 AMIGO', '#4ade80');
        this.addCitizenHistory(b, `Recebeu R$ 200 de ajuda do amigo ${a.name}`);
      }

      if (a.age >= 20 && b.age >= 20 && Math.abs(a.age - b.age) <= 11 && a.partnerId === null && b.partnerId === null && a.isFemale !== b.isFemale) {
        if (this.rng() < 0.045) {
          a.partnerId = b.id; b.partnerId = a.id; a.married = true; b.married = true;
          b.homeX = a.homeX + 1.2; b.homeZ = a.homeZ + 1.2;
          a.happiness = Math.min(100, a.happiness + 18); b.happiness = Math.min(100, b.happiness + 18);
          a.celebrateTimer = 3.5; b.celebrateTimer = 3.5;
          this.marriagesCount++;
          this.setBubble(a, 'heart', 5); this.setBubble(b, 'heart', 5);
          this.spawnFloatText(a.x, a.z, '💍 CASARAM!', '#f45ca8');
          this.addCitizenHistory(a, `Casou-se com ${b.fullName}`);
          this.addCitizenHistory(b, `Casou-se com ${a.fullName}`);
          this.logEvent(`💍 ${a.fullName} e ${b.fullName} se conheceram na cidade e se casaram!`, 'life', a.id);
        }
      }
    }

    _stepAutonomousCitizensMonthly(isNewYear) {
      // Atualiza clima mensalmente
      if (this.activeEvents.enchente > 0) {
        this.weather = 'storm';
      } else {
        const wRoll = this.rng();
        this.weather = wRoll < 0.14 ? 'rain' : (wRoll < 0.18 ? 'storm' : 'clear');
      }

      for (let i = 0; i < this.citizens.length; i++) {
        const c = this.citizens[i];
        if (!c.alive) continue;

        // Formacao escolar dos jovens aos 18 anos!
        if (isNewYear && c.age === 18 && c.job === 'Estudante') {
          c.educationLevel = this.rng() < 0.55 ? 2 : 3;
          c.employed = true;
          c.job = c.educationLevel === 3 ? JOBS_RICH[Math.floor(this.rng() * JOBS_RICH.length)] : JOBS_MID[Math.floor(this.rng() * JOBS_MID.length)];
          c.salary = c.educationLevel === 3 ? 9500 : 3200;
          const w = assignWorkplace(c.job, this.rng);
          c.workX = w.x; c.workZ = w.z; c.workPlaceName = w.place;
          this.addCitizenHistory(c, `Formou-se na Escola e virou ${c.job}`);
        }

        // Rendimento de investimentos e imoveis passivos
        if (c.investments > 0) {
          const yieldRate = (this.economyIndex / 100) * 0.014;
          c.investments *= (1 + yieldRate);
        }
        if (c.propertiesOwned > 0) {
          c.money += c.propertiesOwned * 1800 * (this.economyIndex / 100);
        }

        // Compra de imoveis e empresas autonomamente
        if (c.money > 180000 && c.propertiesOwned < 5 && c.traits.greed > 50 && this.rng() < 0.08) {
          c.money -= 120000;
          c.propertiesOwned++;
          this.addCitizenHistory(c, `Comprou imóvel #${c.propertiesOwned} para alugar`);
        }

        // Promocao na carreira
        if (c.employed && c.age >= 18 && c.age < 65) {
          if (c.traits.greed > 72 && c.traits.charisma > 65 && this.economyIndex >= 98 && this.rng() < 0.004) {
            c.salary = Math.round(c.salary * 1.22);
            c.happiness = Math.min(100, c.happiness + 8);
            this.addCitizenHistory(c, `Recebeu promoção (${formatBRL(c.salary)}/mês)`);
            if (!this.headless && this.rng() < 0.12) {
              this.logEvent(`📈 ${c.fullName} foi promovido no trabalho (${formatBRL(c.salary)}/mês).`, 'life', c.id);
            }
          }
        }

        // Mobilidade social
        if (c.socialClass === 'poor' && c.money > 45000 && this.rng() < 0.15) {
          c.socialClass = 'mid'; c.money -= 25000;
          const newHome = snapToSidewalk(0, 0, this.rng);
          c.homeX = newHome.x; c.homeZ = newHome.z;
          c.happiness = Math.min(100, c.happiness + 15);
          this.addCitizenHistory(c, 'Comprou casa melhor perto do centro');
          this.logEvent(`🏡 ${c.fullName} melhorou de vida e mudou-se para perto do centro!`, 'life', c.id);
        } else if (c.socialClass === 'mid' && c.money > 350000 && this.rng() < 0.12) {
          c.socialClass = 'rich'; c.money -= 180000;
          c.homeX = (this.rng() < 0.5 ? -20 : 20); c.homeZ = (this.rng() < 0.5 ? -20 : 20);
          this.addCitizenHistory(c, 'Entrou para a elite e comprou mansão no centro');
        }

        // Nascimentos autonomos
        if (isNewYear && c.married && c.isFemale && c.age >= 21 && c.age <= 42 && c.children < 3 && this.rng() < 0.09) {
          const babySlot = this.citizens.find(x => !x.alive && !x.isVip);
          c.children++; this.birthsCount++;
          const partner = c.partnerId !== null ? this.citizens[c.partnerId] : null;
          if (partner) partner.children++;
          this.addCitizenHistory(c, `Teve um filho (${c.children}º filho)`);
          if (babySlot) {
            const bFem = this.rng() < 0.5;
            const bName = bFem ? FIRST_NAMES_F[Math.floor(this.rng() * FIRST_NAMES_F.length)] : FIRST_NAMES_M[Math.floor(this.rng() * FIRST_NAMES_M.length)];
            Object.assign(babySlot, {
              alive: true, name: bName, fullName: `${bName} ${c.fullName.split(' ')[1] || 'Silva'}`,
              isFemale: bFem, age: 0, job: 'Criança', employed: false, salary: 0, money: 0, debt: 0,
              socialClass: c.socialClass, homeX: c.homeX, homeZ: c.homeZ, x: c.homeX, z: c.homeZ,
              archId: 48 + Math.floor(this.rng() * 6), history: [`${this.getFullDateStr()}: Nasceu na família de ${c.name}`]
            });
            this.logEvent(`👶 Nasceu ${babySlot.fullName}, filho(a) de ${c.name}${partner ? ' e ' + partner.name : ''}!`, 'life', c.id);
          }
        }
      }

      // Atualiza manchete automatica da Gazeta da Cidade
      if (this.activeEvents.pandemia > 0) this.newspaperHeadline = '🦠 EMERGÊNCIA: Cidade enfrenta pandemia e comércio reduz ritmo';
      else if (this.activeEvents.enchente > 0) this.newspaperHeadline = '🌊 ALERTA: Rio transborda após tempestade na zona leste';
      else if (this.unemploymentPct > 15) this.newspaperHeadline = `📉 CRISE: Desemprego atinge ${this.unemploymentPct}% dos adultos`;
      else if (this.economyIndex >= 112) this.newspaperHeadline = `🚀 PROSPERIDADE: Economia em alta (${Math.round(this.economyIndex)}%) gera novas vagas`;
      else this.newspaperHeadline = `🏙️ COTIDIANO: ${this.marriagesCount} casamentos e ${this.birthsCount} nascimentos registrados`;
    }

    updateVisualMovement(dt, simSpeed) {
      const moveScale = Math.min(2.4, 0.75 + Math.log10(simSpeed + 1) * 0.75);
      const isStrike = this.activeEvents.greve > 0;
      const isProtest = this.activeEvents.protesto > 0;
      const isShow = this.activeEvents.show > 0;

      const hoursPerSec = simSpeed === 1 ? 1.0 : (simSpeed === 5 ? 3.2 : (simSpeed === 20 ? 8.0 : 16.0));
      this.timeOfDay = (this.timeOfDay + hoursPerSec * dt) % 24;

      const needTick = dt * (simSpeed === 1 ? 0.55 : 1.3);
      for (let i = 0; i < this.citizens.length; i++) {
        const c = this.citizens[i];
        if (!c.alive) continue;
        c.needs.hunger = Math.min(100, c.needs.hunger + needTick * 1.4);
        c.needs.energy = Math.max(0, c.needs.energy - needTick * 1.1);
        c.needs.social = Math.max(0, c.needs.social - needTick * 0.8);
        if (this.activeEvents.pandemia > 0 && this.rng() < 0.0005) c.needs.health = Math.max(20, c.needs.health - 15);
      }

      this.aiThinkTimer -= dt;
      if (this.aiThinkTimer <= 0) {
        this.aiThinkTimer = 0.65;
        this._processSocialEncounters();
      }

      for (let i = 0; i < this.citizens.length; i++) {
        const c = this.citizens[i];
        if (!c.alive) continue;

        if (c.bubbleTimer > 0) c.bubbleTimer -= dt;
        if (c.celebrateTimer > 0) c.celebrateTimer -= dt;
        if (c.chatTimer > 0) { c.chatTimer -= dt; continue; }

        if (c.waitTimer > 0) {
          c.waitTimer -= dt;
          if (c.waitTimer <= 0) this._decideCitizenGoal(c);
          continue;
        }

        const dx = c.targetX - c.x, dz = c.targetZ - c.z, dist = Math.hypot(dx, dz);
        if (dist < 0.85) {
          if (isProtest && (c.id % 5 === 0)) {
            c.activity = '📢 Protestando na Praça';
            c.targetX = this.rng() * 14 - 7; c.targetZ = this.rng() * 14 - 7; c.waitTimer = 0.6;
          } else if (isShow && (c.id % 4 === 0)) {
            c.activity = '🎵 Curtindo o Show na Praça';
            c.targetX = this.rng() * 16 - 8; c.targetZ = this.rng() * 16 - 8; c.waitTimer = 0.6;
          } else {
            this._onArrivedAtGoal(c);
          }
        } else {
          const rainMult = this.weather === 'storm' ? 1.25 : 1.0; // andam mais rapido na tempestade!
          const spd = c.speed * moveScale * rainMult * (isStrike ? 0.65 : 1.0);
          const step = Math.min(dist, spd * dt);
          c.x += (dx / dist) * step; c.z += (dz / dist) * step;
          if (Math.abs(dx) > 0.05) c.facing = dx > 0 ? 1 : -1;
          c.animPhase += dt * spd * 2.2;
        }
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        this.floatingTexts[i].ttl -= dt;
        if (this.floatingTexts[i].ttl <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    advanceDays(daysFloat) {
      if (this.finished) return;
      this.dayAccumulator += daysFloat;
      while (this.dayAccumulator >= 1 && !this.finished) {
        this.dayAccumulator -= 1;
        this.stepOneDay();
      }
    }

    stepOneDay() {
      this.totalDays++; this.day++;
      let isNewMonth = false, isNewYear = false;
      if (this.day > 30) {
        this.day = 1; this.month++; isNewMonth = true;
        if (this.month >= 12) { this.month = 0; this.year++; isNewYear = true; }
      }
      if (isNewMonth) {
        for (const k of Object.keys(this.activeEvents)) if (this.activeEvents[k] > 0) this.activeEvents[k]--;
        this._stepAutonomousCitizensMonthly(isNewYear);
      }
      if (this.scenarioDef && this.scenarioDef.stepDay) this.scenarioDef.stepDay(this, isNewMonth, isNewYear);
      if (this.twin && !this.twin.finished) this.twin.stepOneDay();
      if (isNewMonth) this._updateGeneralStats();
      if (this.totalYears > 0 && this.totalDays >= this.totalYears * 360) {
        this.finished = true;
        if (this.scenarioDef && this.scenarioDef.onFinish) this.scenarioDef.onFinish(this);
      }
    }

    _updateGeneralStats() {
      let aliveCount = 0, hapSum = 0, adults = 0, unemployed = 0;
      for (let i = 0; i < this.citizens.length; i++) {
        const c = this.citizens[i];
        if (!c.alive) continue;
        aliveCount++; hapSum += c.happiness;
        if (c.age >= 18 && c.age < 65) { adults++; if (!c.employed) unemployed++; }
      }
      this.aliveCount = aliveCount;
      this.avgHappiness = aliveCount ? Math.round(hapSum / aliveCount) : 50;
      this.unemploymentPct = adults ? Math.round((unemployed / adults) * 100) : 0;
    }

    triggerDirectorEvent(evtId, customParams = null) {
      const alive = this.citizens.filter(c => c.alive);
      if (evtId === 'pandemia') {
        this.activeEvents.pandemia = 10; this.economyIndex = Math.max(55, this.economyIndex - 18); this.commerceDeltaPct -= 8.5;
        for (const c of alive) { c.happiness = Math.max(15, c.happiness - 14); if (c.employed && this.rng() < 0.08) c.employed = false; if (this.rng() < 0.15) this.setBubble(c, 'health', 6); }
        this.logEvent('🦠 OMS declara Pandemia! Escolas e comércios fecham.', 'bad', null, {
          caption: 'PANDEMIA DECLARADA', captionSub: 'Comércio fecha · Economia cai 18%', captionColor: 'red',
          focusPos: { x: 12, z: -12 }, sfx: 'alert',
          phone: { header: 'NOTÍCIAS URGENTES', headerClass: 'red', big: '🦠 PANDEMIA', sub: 'Escolas e comércios fecham em toda a cidade. Fiquem em casa!', btn: 'ENTENDIDO' }
        });
      } else if (evtId === 'enchente') {
        this.activeEvents.enchente = 5; this.weather = 'storm'; let affected = 0;
        for (const c of alive) { if (c.homeX > 28) { affected++; c.money = Math.max(0, c.money - 1800); c.happiness = Math.max(10, c.happiness - 18); this.setBubble(c, 'warn', 6); } }
        this.logEvent(`🌊 Tempestade e enchente! Rio transborda e alaga casas de ${affected} moradores.`, 'bad', null, {
          caption: '🌊 ENCHENTE NO RIO', captionSub: `${Math.max(32, Math.round(affected / 3))} casas alagadas na margem leste`, captionColor: 'cyan',
          focusPos: { x: 48, z: 12 }, sfx: 'alert'
        });
      } else if (evtId === 'greve') {
        this.activeEvents.greve = 4; this.economyIndex = Math.max(60, this.economyIndex - 9);
        for (const c of alive) { c.happiness = Math.max(15, c.happiness - 8); if (this.rng() < 0.12) this.setBubble(c, 'warn', 5); }
        this.logEvent('🚚 Greve dos Caminhoneiros! Falta gasolina e comida nos mercados.', 'bad', null, {
          caption: 'GREVE DOS CAMINHONEIROS', captionSub: 'Trânsito para · Falta gasolina e comida', captionColor: 'red', focusPos: { x: 0, z: 0 }, sfx: 'alert'
        });
      } else if (evtId === 'crise') {
        this.activeEvents.crise = 8; this.economyIndex = Math.max(50, this.economyIndex - 15);
        for (const c of alive) { if (c.employed && c.socialClass !== 'rich' && this.rng() < 0.12) { c.employed = false; c.debt += 1500; this.setBubble(c, 'debt', 5); } c.happiness = Math.max(12, c.happiness - 10); }
        this.logEvent('📉 Crise Econômica atinge a cidade! Desemprego e dívidas sobem.', 'bad', null, {
          caption: '📉 CRISE ECONÔMICA', captionSub: 'Desemprego dispara e famílias se endividam', captionColor: 'red', sfx: 'alert'
        });
      } else if (evtId === 'eleicao') {
        let winner = alive.find(c => c.isPromoter) || alive.reduce((best, c) => (c.age >= 25 && c.traits.charisma > (best ? best.traits.charisma : -1) ? c : best), alive[0]);
        if (winner) {
          this.mayorId = winner.id; winner.job = winner.isPromoter ? 'Prefeito e Divulgador' : 'Prefeito';
          winner.vipTag = `PREFEITO ${winner.name.toUpperCase()}`; winner.isVip = true; winner.celebrateTimer = 4;
          const pct = Math.round(52 + this.rng() * 24); this.setBubble(winner, 'trophy', 7);
          this.logEvent(`🗳️ Eleição! ${winner.fullName} vence com ${pct}% dos votos!`, 'gold', winner.id, {
            caption: `🗳️ ELEIÇÃO: ${pct}% DOS VOTOS`, captionSub: `${winner.fullName} é o novo Prefeito!`, captionColor: 'gold', sfx: 'fanfare'
          });
        }
      } else if (evtId === 'protesto') {
        this.activeEvents.protesto = 4;
        for (let i = 0; i < alive.length; i += 5) { alive[i].targetX = this.rng() * 14 - 7; alive[i].targetZ = this.rng() * 14 - 7; alive[i].waitTimer = 0; this.setBubble(alive[i], 'protest', 6); }
        this.logEvent('📢 Grande protesto toma conta da Praça Central!', 'bad', null, {
          caption: '📢 PROTESTO NA PRAÇA', captionSub: 'Moradores se reúnem exigindo mudanças', captionColor: 'red', focusPos: { x: 0, z: 0 }, sfx: 'alert'
        });
      } else if (evtId === 'ubi') {
        for (const c of alive) { if (c.age >= 18) { c.money += 1500; c.debt = Math.max(0, c.debt - 600); c.happiness = Math.min(100, c.happiness + 12); if (this.rng() < 0.25) { c.celebrateTimer = 3; this.setBubble(c, 'money', 4); } } }
        this.economyIndex = Math.min(135, this.economyIndex + 10); this.commerceDeltaPct += 4.2;
        this.logEvent('💰 Renda Básica ativada! +R$ 1.500 para todos os adultos.', 'good', null, {
          caption: '💰 +R$ 1.500 PRA TODOS', captionSub: 'Renda Básica aquece o comércio local!', captionColor: 'green', focusPos: { x: 0, z: 0 }, sfx: 'coin'
        });
      } else if (evtId === 'copa') {
        this.activeEvents.copa = 3;
        for (const c of alive) { c.happiness = Math.min(100, c.happiness + 9); if (this.rng() < 0.14) this.setBubble(c, 'trophy', 5); }
        if (this.state.betsAllowed) this.state.betPromoBoost = 3;
        this.logEvent('⚽ Copa do Mundo! Cidade em festa e propaganda em todo intervalo.', 'gold', null, {
          caption: '⚽ COPA DO MUNDO', captionSub: this.state.betsAllowed ? 'Propaganda de bets em todo jogo!' : 'Cidade inteira parada para assistir!', captionColor: 'gold', sfx: 'fanfare'
        });
      } else if (evtId === 'toggle_bets') {
        this.state.betsAllowed = !this.state.betsAllowed; const on = this.state.betsAllowed;
        this.logEvent(on ? '🎰 Apostas online (Bets) foram LIBERADAS!' : '🚫 Apostas online (Bets) foram PROIBIDAS!', on ? 'pink' : 'good', null, {
          caption: on ? '🎰 BETS LIBERADAS' : '🚫 BETS PROIBIDAS', captionSub: on ? 'Bônus de R$ 500 aparece no celular de todos' : 'Apps de apostas bloqueados', captionColor: on ? 'red' : 'green', sfx: on ? 'alert' : 'fanfare'
        });
      } else if (evtId === 'toggle_timebank') {
        this.state.timeBankOpen = !this.state.timeBankOpen; const on = this.state.timeBankOpen;
        this.logEvent(on ? '⏳ Banco do Tempo ABERTO na Praça Central!' : '🔒 Banco do Tempo FECHADO!', 'gold', null, {
          caption: on ? '⏳ BANCO DO TEMPO ABERTO' : '🔒 BANCO DO TEMPO FECHADO', captionSub: on ? 'Moradores podem comprar e vender anos de vida' : 'Negociações suspensas', captionColor: 'gold', focusPos: { x: 0, z: -3.5 }, sfx: 'fanfare'
        });
      } else if (evtId === 'show_praca') {
        this.activeEvents.show = 3;
        for (let i = 0; i < alive.length; i += 4) { alive[i].targetX = this.rng() * 16 - 8; alive[i].targetZ = this.rng() * 16 - 8; alive[i].waitTimer = 0; alive[i].happiness = Math.min(100, alive[i].happiness + 14); alive[i].celebrateTimer = 3.5; this.setBubble(alive[i], 'music', 5); }
        this.logEvent('🎵 Show gratuito lota a Praça Central!', 'good', null, {
          caption: '🎵 SHOW NA PRAÇA', captionSub: 'Centenas de moradores celebram no centro', captionColor: 'cyan', focusPos: { x: 0, z: 0 }, sfx: 'fanfare'
        });
      } else if (evtId === 'boom_btc') {
        for (const c of alive) { if (c.investments > 0) { c.investments *= 1.8; if (this.rng() < 0.35) this.setBubble(c, 'money', 5); } }
        if (this.state.btcPrice) this.state.btcPrice *= 1.8;
        this.economyIndex = Math.min(150, this.economyIndex + 8);
        this.logEvent('₿ Boom nos Investimentos! Ativos saltam +80% em um mês.', 'gold', null, {
          caption: '🚀 INVESTIMENTOS +80%', captionSub: 'Investidores comemoram lucro recorde!', captionColor: 'green', sfx: 'coin',
          phone: { header: '📈 CORRETORA', headerClass: 'green', big: '+80,0% 🚀', sub: 'Alta histórica nos investimentos!', btn: 'VER CARTEIRA' }
        });
      } else if (evtId === 'custom' && customParams) {
        const name = (customParams.name || 'Evento Especial').trim();
        const econ = Number(customParams.econ || 0), happy = Number(customParams.happy || 0), health = Number(customParams.health || 0);
        this.economyIndex = Math.max(30, Math.min(160, this.economyIndex + econ));
        this.commerceDeltaPct += econ * 0.25;
        for (const c of alive) {
          c.happiness = Math.max(5, Math.min(100, c.happiness + happy));
          c.money = Math.max(0, c.money + econ * 35);
          if (health > 0 && this.rng() < health / 400) { c.effectiveDeathAge -= 1; this.setBubble(c, 'health', 5); }
          else if (happy > 5 && this.rng() < 0.2) { this.setBubble(c, 'heart', 4); c.celebrateTimer = 2.5; }
          else if (happy < -5 && this.rng() < 0.2) this.setBubble(c, 'warn', 4);
        }
        this.logEvent(`⚡ ${name} (Economia ${econ >= 0 ? '+' : ''}${econ}%, Humor ${happy >= 0 ? '+' : ''}${happy})`, econ < 0 ? 'bad' : 'gold', null, {
          caption: `⚡ ${name.toUpperCase()}`, captionSub: `Economia ${econ >= 0 ? '+' : ''}${econ}% · Felicidade ${happy >= 0 ? '+' : ''}${happy}`, captionColor: econ < 0 ? 'red' : 'gold', sfx: econ < 0 ? 'alert' : 'fanfare',
          phone: { header: 'NOTÍCIA URGENTE', headerClass: econ < 0 ? 'red' : 'blue', big: name, sub: 'Os 1.000 moradores já sentem os efeitos na cidade.', btn: 'ACOMPANHAR' }
        });
      }
      this._updateGeneralStats();
    }

    static runMonteCarlo10(scenarioId, baseSeed, customConfig = null) {
      const runs = [];
      for (let i = 0; i < 10; i++) {
        const s = new CitySimulation(scenarioId, baseSeed + i * 137 + 17, { headless: true, customConfig });
        const maxDays = (s.totalYears > 0 ? s.totalYears : 10) * 360;
        while (!s.finished && s.totalDays < maxDays) s.stepOneDay();
        if (s.scenarioDef && s.scenarioDef.getSummary) runs.push(s.scenarioDef.getSummary(s));
      }
      return runs;
    }
  }

  window.MiniSoc.sim = { CitySimulation, createRNG, formatBRL, ROAD_LINES, MONTHS_PT, PLACES, assignWorkplace };
})();
