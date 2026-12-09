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

  const STREET_NAMES_RICH = ['Av. Central', 'Alameda dos Lagos', 'Rua das Palmeiras', 'Praça Nobre'];
  const STREET_NAMES_MID = ['Rua das Flores', 'Av. Brasil', 'Rua do Comércio', 'Alameda Verde'];
  const STREET_NAMES_POOR = ['Rua da Ponte', 'Travessa Esperança', 'Rua da Serra', 'Viela do Sol'];

  const CITY_HOMES = (() => {
    const homes = [];
    const rng = createRNG(998877);
    let hid = 1;
    for (let bx = -60; bx <= 60; bx += 24) {
      for (let bz = -60; bz <= 60; bz += 24) {
        if ((Math.abs(bx) <= 14 && Math.abs(bz) <= 14) || (bx === -36 && bz === -36) || (bx === -36 && bz === 0)) continue;
        const distCenter = Math.hypot(bx, bz);
        const isPeriferia = bx >= 36 || distCenter > 62;
        const isCenter = distCenter < 34;
        const zone = isPeriferia ? 'poor' : (isCenter ? 'rich' : 'mid');
        const streets = zone === 'rich' ? STREET_NAMES_RICH : (zone === 'mid' ? STREET_NAMES_MID : STREET_NAMES_POOR);
        for (const [ox, oz] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) {
          const x = Number((bx + ox + (rng() * 1.2 - 0.6)).toFixed(2));
          const z = Number((bz + oz + (rng() * 1.2 - 0.6)).toFixed(2));
          if (rng() < 0.16) { rng(); continue; } // matches tree placement rng in city3d
          rng(); rng(); rng(); // w, d, h
          if (isCenter || !isPeriferia) { /* consume consistent roof/mat rng */ }
          const street = streets[(hid + Math.abs(bx)) % streets.length];
          const num = 10 + hid * 4;
          homes.push({
            id: hid,
            zone,
            x,
            z,
            doorX: Number((x + (ox < 0 ? -2.2 : 2.2)).toFixed(2)),
            doorZ: Number((z + (oz < 0 ? -2.2 : 2.2)).toFixed(2)),
            address: `${street}, Nº ${num}`
          });
          hid++;
        }
      }
    }
    return homes;
  })();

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

  const PRESET_GOAL_TEXTS = {
    rich: 'Ficar milionário (R$ 1 milhão) investindo e crescendo negócios',
    ai_startup: 'Usar IAs para criar uma empresa de jogos ou SaaS de sucesso e faturar R$ 1 milhão',
    ai_evil: 'Usar IAs sombrias e apps viciantes para lucrar R$ 2 milhões dominando a cidade',
    mayor: 'Virar Prefeito da cidade e liderar a população',
    family: 'Construir família feliz, casar, ter filhos e ajudar moradores',
    survive: 'Quitar todas as dívidas, limpar o nome e viver com estabilidade',
    empire: 'Comprar 4 imóveis/negócios e viver de renda passiva',
    career: 'Crescer na carreira, estudar e alcançar salário de R$ 15 mil/mês'
  };

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function parseBRLFromText(norm) {
    const mMilhao = norm.match(/(\d+(?:[.,]\d+)?)\s*(milh(?:ao|oes)|mi\b|m\b)/);
    if (mMilhao) return Math.round(parseFloat(mMilhao[1].replace(',', '.')) * 1000000);
    const mMil = norm.match(/(\d+(?:[.,]\d+)?)\s*(mil\b|k\b)/);
    if (mMil) return Math.round(parseFloat(mMil[1].replace(',', '.')) * 1000);
    const mBRL = norm.match(/r\$\s*([\d.]+)/) || norm.match(/([\d.]+)\s*reais\b/);
    if (mBRL) {
      const cleaned = Number(mBRL[1].replace(/\./g, ''));
      if (cleaned >= 500) return cleaned;
    }
    const mRaw = norm.match(/\b(\d{4,9})\b/);
    if (mRaw) {
      const cleaned = Number(mRaw[1]);
      if (cleaned >= 500 && (cleaned < 1800 || cleaned > 2500)) return cleaned;
    }
    return null;
  }

  function parseLifeGoal(rawText, fallbackKey = 'rich') {
    const presetText = PRESET_GOAL_TEXTS[fallbackKey] || '';
    const trimmed = String(rawText || '').trim();
    const displayText = trimmed || presetText || 'Evoluir na vida e prosperar na cidade';
    const norm = normalizeText(displayText);

    const intents = [];
    const tags = [];

    const forbidBets = /(sem\s+bet|nao\s+apostar|nunca\s+apostar|longe\s+das?\s+aposta|parar\s+de\s+apostar|sem\s+aposta|largar\s+bet)/.test(norm);
    const wantsBets = !forbidBets && /(aposta|bets?\b|cassino|tigrinho|sorte\s+grande)/.test(norm);
    const wantsDebtFree = /(divida|quitar|nome\s+limpo|limpar\s+nome|vermelho|sem\s+dever|sobreviv|estabil|pagar\s+tudo|sair\s+do\s+buraco)/.test(norm);
    const wantsMayor = !/(governo\s+da\s+ia|sob\s+governo)/.test(norm) && /(prefeit|eleic|politic|govern|presidente|liderar|mandar\s+na\s+cidade|vereador|poder\s+publico)/.test(norm);
    const wantsProperties = /(imove|casa\b|casas\b|mansao|predio|terreno|aluguel|renda\s+passiva|apartamento|construtora)/.test(norm);
    const wantsFamily = /(casar|casamento|familia|filho|esposa|marido|amor|ajudar|doar|caridade|comunidade|feliz|felicidade|amigo|popular|famoso|celebridade)/.test(norm);
    const wantsCareer = /(carreira|promoc|salario|chefe|diretor|estud|formar|faculdade|diploma|profiss|subir\s+de\s+cargo|trabalh|sucesso\s+profissional|medico|advogado|engenheiro|programador)/.test(norm);
    const wantsHealth = /(saude|saudavel|viver\s+muito|longevidade|anos\s+de\s+vida|banco\s+do\s+tempo|esporte|cuidar\s+da\s+vida)/.test(norm);
    const wantsWealth = !/(sem\s+dinheiro)/.test(norm) && /(milion|bilion|rico|riqueza|fortuna|patrimon|juntar|invest|bitcoin|cripto|bolsa|lucro|enriquec|economiz|poupar|negocio|empresa|padaria|loja|comercio|empreend|faturar|dinheiro)/.test(norm);
    const wantsAIStartup = /(jogo|jogos|game|el\s*hero|saas|startup|aplicativo|\bapp\b|software|\bia\b|\bias\b|inteligencia\s+artificial|tecnologia|streamer|stramer|estudio|programar|desenvolv)/.test(norm);
    const wantsAIEvil = /(ruim|mal\b|sombri|golpe|viciar|viciante|manipul|deepfake|destruir|dominar|caos|hackear|explorar|monopolio|demitir|a\s+qualquer\s+custo)/.test(norm);
    const wantsAIGood = !wantsAIEvil && /(legal|bem\b|positivo|util|divertid|etico|educacao|salvar|benefici|referencia|inspirar|inovac|sucesso\s+honesto)/.test(norm);
    const wantsCure = /(cura|remedio|vacina|pandemia|curar|salvar\s+doentes|salvar\s+vidas|distribuir\s+doses)/.test(norm);
    const wantsBunker = /(bunker|abrigo|meteoro|fim\s+do\s+mundo|impacto)/.test(norm);
    const wantsHoardWater = /(estocar|acambarcar|monopol|esconder\s+agua|vender\s+no\s+final|vender\s+caro|vender\s+agua|deixar\s+(?:todos\s+)?sem|so\s+ela|so\s+ele|reservatorio\s+privado)/.test(norm);
    const wantsPrivateWell = /(poco|artesiano|autossuficiente)/.test(norm);
    const wantsCistern = !wantsHoardWater && /(cisterna|represa|agua|seca|racionamento)/.test(norm);
    const wantsProphet = /(futuro|profecia|2031|almanaque|loteria|previs|bilhete)/.test(norm);
    const wantsMatrix = /(simulacao|glitch|matrix|despertar|sistema\s+3d)/.test(norm);
    const wantsPyramid = /(piramide|esquema|milhoes\s+na\s+tela|captar\s+vitimas)/.test(norm);
    const wantsBarter = /(sem\s+dinheiro|escambo|troca\s+direta|cooperacao)/.test(norm);
    const wantsAIGov = /(governo\s+da\s+ia|ia\s+govern|liberdade\s+humana|100\s+anos\s+de\s+ia)/.test(norm);
    const wantsOffline = /(sem\s+internet|offline|encontros\s+reais)/.test(norm);

    const parsedAmount = parseBRLFromText(norm);
    let targetMoney = 0;
    let targetSalary = 0;
    let targetProperties = 0;
    let targetChildren = 0;
    let targetFriends = 0;
    let aiProductKind = 'game';
    if (/(saas|aplicativo|\bapp\b|software|ferramenta)/.test(norm) && !/(jogo|jogos|game|el\s*hero)/.test(norm)) aiProductKind = 'saas';
    let aiProductName = '';
    const mElHero = displayText.match(/el\s*hero/i);
    if (mElHero) aiProductName = 'El Hero';

    if (wantsCure) { intents.push('cure'); tags.push('💊 Cura da Pandemia'); }
    if (wantsBunker) { intents.push('bunker'); tags.push('☄️ Bunkers & Sobrevivência'); }
    if (wantsHoardWater) { intents.push('hoard_water'); tags.push('🛢️ Estocar & Monopolizar Água'); }
    if (wantsPrivateWell) { intents.push('private_well'); tags.push('⛏️ Poço Artesiano Próprio'); }
    if (wantsCistern) { intents.push('cistern'); tags.push('💧 Salvar Água / Cisternas'); }
    if (wantsProphet) { intents.push('prophet'); tags.push('🔮 Previsão / Segredo'); }
    if (wantsMatrix) { intents.push('matrix'); tags.push('🧠 Despertar da Simulação'); }
    if (wantsPyramid) { intents.push('pyramid'); tags.push('🏛️ Esquema / Pirâmide'); }
    if (wantsBarter) { intents.push('barter'); tags.push('🤝 Economia de Trocas'); }
    if (wantsAIGov) { intents.push('ai_gov'); tags.push('🤖 Era IA Governante'); }
    if (wantsOffline) { intents.push('offline'); tags.push('📵 Vida Offline'); }

    if (wantsAIStartup) {
      intents.push('ai_startup');
      if (wantsAIEvil) { intents.push('ai_evil'); tags.push('☠️ IA Sombria'); }
      else if (wantsAIGood) { intents.push('ai_good'); tags.push('✨ IA Positiva'); }
      tags.push(aiProductKind === 'saas' ? '🤖 Empresa SaaS (IA)' : (aiProductName ? `🎮 Jogo ${aiProductName} (IA)` : '🎮 Empresa de Jogos (IA)'));
    } else if (wantsAIEvil) {
      intents.push('ai_startup', 'ai_evil');
      tags.push('☠️ IA Sombria / Caos');
    }

    if (wantsDebtFree) {
      intents.push('debt_free');
      tags.push('🛡️ Quitar Dívidas');
    }
    if (wantsWealth || (parsedAmount && !wantsCareer)) {
      intents.push('wealth');
      if (parsedAmount && parsedAmount >= 1000) targetMoney = parsedAmount;
      else if (/bilion/.test(norm)) targetMoney = 10000000;
      else if (/milion/.test(norm)) targetMoney = 1000000;
      else targetMoney = 250000;
      tags.push(`💰 Meta ${formatBRL(targetMoney)}`);
    }
    if (wantsProperties) {
      intents.push('properties');
      const mProp = norm.match(/(\d+)\s*(?:imove|casa|mans|predio|terreno|loja|negocio)/);
      targetProperties = mProp ? Math.max(1, Math.min(10, Number(mProp[1]))) : 3;
      tags.push(`🏢 ${targetProperties} Imóvel(is)`);
    }
    if (wantsMayor) {
      intents.push('mayor');
      targetFriends = Math.max(targetFriends, 6);
      tags.push('🗳️ Virar Prefeito');
    }
    if (wantsFamily) {
      intents.push('family');
      const mKids = norm.match(/(\d+)\s*filho/);
      const mFriends = norm.match(/(\d+)\s*amigo/);
      if (mKids) targetChildren = Math.max(1, Math.min(5, Number(mKids[1])));
      else if (/(filho|familia)/.test(norm)) targetChildren = 1;
      if (mFriends) targetFriends = Math.max(targetFriends, Math.min(12, Number(mFriends[1])));
      else if (/(amigo|popular|famoso|ajudar|comunidade)/.test(norm)) targetFriends = Math.max(targetFriends, 6);
      tags.push(targetChildren > 0 ? `❤️ Família (${targetChildren} filho${targetChildren > 1 ? 's' : ''})` : '❤️ Família & Social');
    }
    if (wantsCareer) {
      intents.push('career');
      const mSal = norm.match(/salario\s*(?:de|ate|acima\s+de)?\s*(?:r\$\s*)?(\d+(?:[.,]\d+)?)\s*(mil|k)?/);
      if (mSal) targetSalary = Math.round(parseFloat(mSal[1].replace(',', '.')) * (mSal[2] ? 1000 : 1));
      else if (parsedAmount && parsedAmount <= 100000 && /salario/.test(norm)) targetSalary = parsedAmount;
      else targetSalary = 12000;
      tags.push(`📈 Salário ${formatBRL(targetSalary)}/mês`);
    }
    if (wantsHealth) {
      intents.push('health');
      tags.push('🏥 Saúde & Longevidade');
    }
    if (wantsBets) {
      intents.push('bets');
      tags.push('🎰 Arriscar em Bets');
    }
    if (forbidBets) {
      tags.push('🚫 Bloqueio de Bets');
    }

    // Fallback se texto muito abstrato: usa preset ou combinacao equilibrada
    if (intents.length === 0) {
      if (fallbackKey === 'ai_startup') { intents.push('ai_startup', 'ai_good', 'wealth'); targetMoney = 1000000; tags.push('🎮 Empresa IA', '✨ Positiva', '💰 Meta R$ 1,00 mi'); }
      else if (fallbackKey === 'ai_evil') { intents.push('ai_startup', 'ai_evil', 'wealth'); targetMoney = 2000000; tags.push('☠️ IA Sombria', '💰 Meta R$ 2,00 mi'); }
      else if (fallbackKey === 'mayor') { intents.push('mayor'); targetFriends = 6; tags.push('🗳️ Liderança'); }
      else if (fallbackKey === 'family') { intents.push('family'); targetChildren = 1; tags.push('❤️ Família'); }
      else if (fallbackKey === 'survive') { intents.push('debt_free'); tags.push('🛡️ Estabilidade'); }
      else if (fallbackKey === 'empire') { intents.push('properties'); targetProperties = 4; tags.push('🏢 4 Imóveis'); }
      else if (fallbackKey === 'career') { intents.push('career'); targetSalary = 15000; tags.push('📈 Carreira'); }
      else { intents.push('wealth', 'career'); targetMoney = 200000; targetSalary = 8000; tags.push('💰 Prosperidade', '📈 Carreira'); }
    }

    let preferredPlace = 'work';
    if (intents[0] === 'mayor') preferredPlace = 'cityHall';
    else if (intents[0] === 'family') preferredPlace = 'plaza';
    else if (intents[0] === 'health') preferredPlace = 'hospital';
    else if (intents[0] === 'career' && /(estud|faculdade|formar|diploma)/.test(norm)) preferredPlace = 'school';

    return {
      key: fallbackKey || 'custom',
      rawText: displayText,
      intents,
      tags,
      targetMoney,
      targetSalary,
      targetProperties,
      targetChildren,
      targetFriends,
      aiProductKind,
      aiProductName,
      forbidBets: forbidBets || !wantsBets,
      explicitForbidBets: forbidBets,
      wantsBets,
      preferredPlace
    };
  }

  function evaluateCitizenGoal(sim, c) {
    const gp = c.goalProfile || parseLifeGoal(c.lifeGoalText || '', c.lifeGoal || 'survive');
    const netWorth = Math.max(0, Math.round(c.money + c.investments + c.propertiesOwned * 90000 - c.debt - c.loanSharkDebt));
    const subScores = [];
    const pendingSteps = [];

    if (gp.intents.includes('debt_free')) {
      const totalDebt = c.debt + c.loanSharkDebt;
      if ((c.initialGoalDebt || 0) > 0 || totalDebt > 0) {
        const baseDebt = Math.max(totalDebt, c.initialGoalDebt || 5000);
        const score = totalDebt <= 0 ? 1 : Math.max(0, 1 - totalDebt / baseDebt);
        subScores.push(score);
        if (totalDebt > 0) pendingSteps.push(`Quitar dívida restante (${formatBRL(totalDebt)})`);
      } else {
        const reserveScore = Math.min(1, (c.money + c.investments) / 15000) * 0.7 + (c.employed ? 0.3 : 0);
        subScores.push(reserveScore);
        if (reserveScore < 1) pendingSteps.push(`Formar reserva de R$ 15 mil (${formatBRL(c.money + c.investments)})`);
      }
    }
    if (gp.intents.includes('wealth')) {
      const target = Math.max(1000, gp.targetMoney || 250000);
      const score = Math.min(1, netWorth / target);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Acumular ${formatBRL(target)} (${Math.round(score * 100)}%)`);
    }
    if (gp.intents.includes('properties')) {
      const target = Math.max(1, gp.targetProperties || 3);
      const score = Math.min(1, c.propertiesOwned / target);
      subScores.push(score);
      if (c.propertiesOwned < target) pendingSteps.push(`Adquirir imóveis (${c.propertiesOwned}/${target})`);
    }
    if (gp.intents.includes('mayor')) {
      const isMayor = sim && sim.mayorId === c.id;
      const prepScore = Math.min(0.85, (c.traits.charisma / 100) * 0.45 + Math.min(1, c.friends.length / 6) * 0.4);
      subScores.push(isMayor ? 1 : prepScore);
      if (!isMayor) pendingSteps.push(`Construir apoio para Prefeitura (${c.friends.length}/6 aliados, carisma ${Math.round(c.traits.charisma)})`);
    }
    if (gp.intents.includes('family')) {
      const parts = [];
      if (!c.married) { parts.push(0.2); pendingSteps.push('Conhecer parceiro(a) e casar'); }
      else parts.push(1);
      if (gp.targetChildren > 0) {
        parts.push(Math.min(1, c.children / gp.targetChildren));
        if (c.children < gp.targetChildren) pendingSteps.push(`Ter filhos (${c.children}/${gp.targetChildren})`);
      }
      if (gp.targetFriends > 0) {
        parts.push(Math.min(1, c.friends.length / gp.targetFriends));
        if (c.friends.length < gp.targetFriends) pendingSteps.push(`Fazer amigos (${c.friends.length}/${gp.targetFriends})`);
      }
      subScores.push(parts.reduce((a, b) => a + b, 0) / parts.length);
    }
    if (gp.intents.includes('career')) {
      const target = Math.max(3000, gp.targetSalary || 12000);
      const score = c.employed ? Math.min(1, c.salary / target) : 0.1;
      subScores.push(score);
      if (!c.employed) pendingSteps.push('Conseguir emprego na cidade');
      else if (c.salary < target) pendingSteps.push(`Crescer salário até ${formatBRL(target)} (atual ${formatBRL(c.salary)})`);
    }
    if (gp.intents.includes('ai_startup')) {
      const st = c.aiStartup;
      const users = st ? st.users : 0;
      const score = !st ? 0.08 : Math.min(1, (st.level / 5) * 0.45 + Math.min(1, users / 320) * 0.55);
      subScores.push(score);
      if (!st) pendingSteps.push(`Lançar ${gp.aiProductName || (gp.aiProductKind === 'saas' ? 'SaaS' : 'Jogo')} usando IAs`);
      else if (score < 1) pendingSteps.push(`Escalar ${st.name} (${users}/320 usuários · Nv.${st.level})`);
    }
    if (gp.intents.includes('health')) {
      const score = Math.min(1, (c.needs.health / 100) * 0.6 + (c.happiness / 100) * 0.4);
      subScores.push(score);
      if (c.needs.health < 85) pendingSteps.push(`Manter saúde alta (${Math.round(c.needs.health)}%)`);
    }
    if (gp.intents.includes('bets')) {
      const score = c.betNetResult > 20000 ? 1 : Math.min(0.8, Math.max(0.1, (c.betTotalWagered || 0) / 10000));
      subScores.push(score);
      if (score < 1) pendingSteps.push('Buscar lucro alto em apostas');
    }
    if (gp.intents.includes('cure') && sim && sim.state) {
      const cured = sim.state.cured || sim.state.recovered || 0;
      const vac = sim.state.vaccinePct || 0;
      const score = Math.min(1, Math.max(cured / 220, vac / 100));
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Combater pandemia (${cured}/220 curados${vac > 0 ? ` · vacina ${Math.round(vac)}%` : ''})`);
    }
    if (gp.intents.includes('bunker') && sim && sim.state) {
      const cap = sim.state.bunkerCapacity || 0;
      const bel = sim.state.believers || 0;
      const score = sim.state.impacted ? (c.alive ? 1 : 0) : Math.min(0.95, (cap / 350) * 0.6 + (bel / 200) * 0.4);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Garantir vagas em bunkers (${cap}/350)`);
    }
    if (gp.intents.includes('hoard_water') && sim && sim.state) {
      const stock = c.waterStock || 0;
      const rev = c.waterSalesRevenue || 0;
      const score = Math.min(1, (stock / 1200) * 0.55 + (rev / 180000) * 0.45);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Estocar água (${stock} galões) e lucrar na seca (${formatBRL(rev)})`);
    }
    if (gp.intents.includes('private_well')) {
      const stock = c.waterStock || 0;
      const score = Math.min(1, stock / 500);
      subScores.push(score);
      if (stock < 500) pendingSteps.push(`Garantir poço e reserva familiar (${stock}/500 galões)`);
    }
    if (gp.intents.includes('cistern') && sim && sim.state) {
      const cis = sim.state.cisterns || 0;
      const wat = sim.state.waterPct ?? 100;
      const score = Math.min(1, (cis / 40) * 0.6 + (wat / 100) * 0.4);
      subScores.push(score);
      if (cis < 40) pendingSteps.push(`Construir cisternas (${cis}/40 · represa ${Math.round(wat)}%)`);
    }
    if (gp.intents.includes('prophet') && sim && sim.state) {
      if (sim.scenarioId === 'one_knows_lottery') {
        const j = sim.state.jackpotsWon || 0;
        const score = Math.min(1, j / 4);
        subScores.push(score);
        if (j < 4) pendingSteps.push(`Usar almanaque (${j}/4 prêmios milionários)`);
      } else {
        const bel = sim.state.believers || 1;
        const score = sim.state.crisisHit ? 1 : Math.min(0.92, bel / 220);
        subScores.push(score);
        if (score < 1) pendingSteps.push(`Alertar moradores sobre o futuro (${bel}/220 acreditam)`);
      }
    }
    if (gp.intents.includes('matrix') && sim && sim.state) {
      const aw = sim.state.awakened || 1;
      const pct = sim.state.awarenessPct || 0;
      const score = Math.min(1, (aw / 220) * 0.55 + (pct / 100) * 0.45);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Despertar moradores da simulação (${aw}/220 · ${Math.round(pct)}%)`);
    }
    if (gp.intents.includes('pyramid') && sim && sim.state) {
      const vic = sim.state.victims || 0;
      const score = sim.state.collapsed ? 1 : Math.min(0.95, vic / 350);
      subScores.push(score);
      if (!sim.state.collapsed) pendingSteps.push(`Captar participantes (${vic}/350 vítimas)`);
    }
    if (gp.intents.includes('barter') && sim && sim.state) {
      const coop = sim.state.cooperationPct || 50;
      const score = Math.min(1, (coop / 80) * 0.5 + (c.happiness / 100) * 0.5);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Fortalecer trocas e cooperação (${coop}%)`);
    }
    if (gp.intents.includes('ai_gov') && sim && sim.state) {
      const tr = sim.state.aiTrust || 70;
      const score = Math.min(1, (tr / 100) * 0.55 + (c.happiness / 100) * 0.45);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Equilibrar governo da IA (confiança ${Math.round(tr)}%)`);
    }
    if (gp.intents.includes('offline') && sim && sim.state) {
      const score = Math.min(1, (c.friends.length / 7) * 0.5 + (c.happiness / 100) * 0.5);
      subScores.push(score);
      if (score < 1) pendingSteps.push(`Fazer conexões reais (${c.friends.length}/7 amigos)`);
    }

    const avg = subScores.length ? subScores.reduce((a, b) => a + b, 0) / subScores.length : 0;
    const progress = Math.max(0, Math.min(100, Math.round(avg * 100)));
    const nextStep = progress >= 100 ? '🏆 Objetivo concluído! Mantendo conquistas.' : (pendingSteps[0] || 'Focar na rotina diária produtiva');
    return { progress, nextStep, completed: progress >= 100 };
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

        const home = this.assignHomeByClass(socialClass);
        const startPos = snapToSidewalk(home.doorX, home.doorZ, rng);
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
          lifeGoalText: '',
          goalProfile: null,
          goalFocusMode: 'balanced', // 'strict' | 'balanced' | 'free'
          goalFocus: 82,
          goalProgress: 0,
          goalCompleted: false,
          goalCurrentStep: '',
          goalRedirects: 0,
          initialGoalDebt: debt,
          aiStartup: null,

          married: false, partnerId: null, bestFriendId: null, friends: [], children: 0, parentIds: [], childrenIds: [],
          homeId: home.id, homeAddress: home.address, ownsHome: socialClass === 'rich' || (socialClass === 'mid' && rng() < 0.45) || rng() < 0.25,
          homeUpgraded: socialClass === 'rich',
          hasHealthPlan: socialClass === 'rich' || (socialClass === 'mid' && rng() < 0.3),
          vehicle: age >= 20 && i > 0 ? (socialClass === 'rich' ? (rng() < 0.45 ? 'luxury_car' : 'car') : (socialClass === 'mid' && rng() < 0.25 ? (rng() < 0.4 ? 'car' : 'moto') : (rng() < 0.12 ? 'moto' : null))) : null,
          lastMonthlyCost: 0, lastMonthlyNet: 0,
          waterStock: 0, waterSalesRevenue: 0, privateBunker: false, strategy: '', strategyLabel: '',
          knowsRumor: false, rumorStance: 'none', lastRumorDay: -20,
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
          evicted: false, houseLost: false, divorced: false,

          x: startPos.x, z: startPos.z,
          homeX: home.doorX, homeZ: home.doorZ,
          workX: work.x, workZ: work.z, workPlaceName: work.place,
          targetX: work.x, targetZ: work.z,
          speed: 3.1 + rng() * 2.2, waitTimer: rng() * 1.5, facing: rng() < 0.5 ? 1 : -1, animPhase: rng() * 10, celebrateTimer: 0,
          archId, isVip: false, vipTag: null, vipColor: '#f6c453', bubbleIcon: null, bubbleTimer: 0, history: []
        });
      }

      // Forma casais e familias reais morando na MESMA casa da cidade
      const adults = this.citizens.filter(c => c.age >= 22 && c.age <= 62);
      const householdHeads = [];
      for (let i = 2; i + 1 < adults.length && householdHeads.length < 250; i += 2) {
        const a = adults[i], b = adults[i + 1];
        if (a.partnerId !== null || b.partnerId !== null || a.isFemale === b.isFemale) continue;
        if (Math.abs(a.age - b.age) <= 12 && rng() < 0.68) {
          a.married = true; b.married = true; a.partnerId = b.id; b.partnerId = a.id;
          b.familyId = a.familyId;
          b.homeId = a.homeId; b.homeAddress = a.homeAddress; b.homeX = a.homeX; b.homeZ = a.homeZ;
          b.socialClass = a.socialClass; b.ownsHome = a.ownsHome;
          const famLast = a.fullName.split(' ')[1] || 'Silva';
          b.fullName = `${b.name} ${famLast}`;
          this.addCitizenHistory(a, `Casa própria/alugada em ${a.homeAddress} com ${b.name}`);
          householdHeads.push([a, b]);
        }
      }
      // Liga menores de idade e jovens estudantes como filhos reais morando na casa dos pais!
      const kids = this.citizens.filter(c => c.age < 20 && c.id > 0);
      let hhIdx = 0;
      for (const kid of kids) {
        if (!householdHeads.length) break;
        let placed = false;
        for (let tries = 0; tries < 10; tries++) {
          const [p1, p2] = householdHeads[(hhIdx + tries) % householdHeads.length];
          if (p1.childrenIds.length < 3 && Math.min(p1.age, p2.age) - kid.age >= 18) {
            const famLast = p1.fullName.split(' ')[1] || 'Silva';
            kid.familyId = p1.familyId;
            kid.fullName = `${kid.name} ${famLast}`;
            kid.socialClass = p1.socialClass;
            kid.homeId = p1.homeId; kid.homeAddress = p1.homeAddress;
            kid.homeX = p1.homeX; kid.homeZ = p1.homeZ;
            kid.x = p1.homeX; kid.z = p1.homeZ;
            kid.ownsHome = p1.ownsHome;
            kid.parentIds = [p1.id, p2.id];
            p1.childrenIds.push(kid.id); p2.childrenIds.push(kid.id);
            p1.children = p1.childrenIds.length; p2.children = p2.childrenIds.length;
            placed = true;
            break;
          }
        }
        if (placed) hhIdx = (hhIdx + 1) % householdHeads.length;
      }

      const pref = this.citizens[12];
      pref.job = 'Prefeito'; pref.archId = 8; this.mayorId = pref.id;
      const pw = assignWorkplace('Prefeito', rng);
      pref.workX = pw.x; pref.workZ = pw.z; pref.workPlaceName = pw.place;

      // Atribui objetivos e estrategias proprias individuais aos 1.000 cidadaos autonomos
      for (let i = 0; i < this.citizens.length; i++) {
        this._assignRealisticGoal(this.citizens[i]);
        this.decideCitizenStrategy(this.citizens[i]);
      }
    }

    _assignRealisticGoal(c) {
      if (!c || c.age < 15) return;
      let preset = 'career';
      let text = 'Crescer no trabalho e alcançar estabilidade financeira';
      if (c.debt > 1500) {
        preset = 'survive'; text = 'Quitar dívidas, limpar o nome e organizar as contas';
      } else if (c.traits.greed > 68) {
        preset = 'empire'; text = 'Juntar R$ 250 mil e comprar 2 imóveis na cidade';
      } else if (c.traits.charisma > 78 && c.age >= 24) {
        preset = 'mayor'; text = 'Fazer 6 aliados e disputar a Prefeitura da cidade';
      } else if (c.traits.empathy > 66) {
        preset = 'family'; text = 'Construir família, ter filhos e ajudar amigos';
      } else if (c.age < 22) {
        preset = 'career'; text = 'Estudar, conseguir bom emprego e alcançar salário de R$ 6 mil';
      } else {
        preset = 'rich'; text = 'Economizar, investir e juntar R$ 120 mil';
      }
      c.lifeGoal = preset;
      c.lifeGoalText = text;
      c.goalProfile = parseLifeGoal(text, preset);
      c.goalFocusMode = c.traits.caution > 55 ? 'strict' : 'balanced';
      const ev = evaluateCitizenGoal(this, c);
      c.goalProgress = ev.progress;
      c.goalCurrentStep = ev.nextStep;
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

    // Define ou edita o objetivo de vida de qualquer cidadao e reinterpreta via IA
    setCitizenGoal(citizenId, rawText, presetKey = 'custom', focusMode = null) {
      const c = this.citizens[citizenId];
      if (!c) return null;
      const profile = parseLifeGoal(rawText, presetKey);
      c.lifeGoal = presetKey || 'custom';
      c.lifeGoalText = profile.rawText;
      c.goalProfile = profile;
      if (focusMode) c.goalFocusMode = focusMode;
      c.initialGoalDebt = Math.max(c.debt + c.loanSharkDebt, 1000);
      c.goalFocus = Math.max(c.goalFocus || 80, c.goalFocusMode === 'strict' ? 95 : 85);
      c.goalCompleted = false;
      const ev = evaluateCitizenGoal(this, c);
      c.goalProgress = ev.progress;
      c.goalCurrentStep = ev.nextStep;
      this.decideCitizenStrategy(c);
      this.addCitizenHistory(c, `Definiu objetivo: "${profile.rawText}"`);
      if (c.isVip) {
        this.logEvent(`🎯 ${c.fullName} definiu novo objetivo: "${profile.rawText}" (${profile.tags.join(' · ')})`, 'gold', c.id);
      }
      return profile;
    }

    // Acao manual disparada pelo jogador no Inspetor!
    executeCitizenAction(citizenId, action) {
      const c = this.citizens[citizenId];
      if (!c || !c.alive) return;
      if (action === 'refocus') {
        if (!c.goalProfile) this.setCitizenGoal(c.id, c.lifeGoalText || PRESET_GOAL_TEXTS[c.lifeGoal] || '', c.lifeGoal || 'survive');
        c.goalFocus = 100;
        c.goalRedirects = (c.goalRedirects || 0) + 1;
        c.waitTimer = 0;
        const ev = evaluateCitizenGoal(this, c);
        c.goalProgress = ev.progress;
        c.goalCurrentStep = ev.nextStep;
        this._steerCitizenByGoal(c, true);
        this.setBubble(c, 'trophy', 4);
        this.spawnFloatText(c.x, c.z, '🎯 FOCO NO OBJETIVO!', '#f6c453');
        this.addCitizenHistory(c, `Assistente de Foco redirecionou: ${ev.nextStep}`);
        return;
      }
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

      if (this.activeEvents.enchente > 0 && c.x >= ((this.state && this.state.floodEdgeX !== undefined ? this.state.floodEdgeX : 18) - 2)) {
        c.goalState = 'flee_flood';
        c.activity = '🌊 Fugindo da enchente!';
        c.targetX = -34 + (this.rng() * 20 - 10);
        c.targetZ = (this.rng() * 44 - 22);
        return;
      }

      if (c.needs.health < 45) {
        c.goalState = 'hospital';
        c.activity = '🏥 Indo ao Hospital se tratar';
        c.targetX = PLACES.hospital.x + (this.rng() * 4 - 2);
        c.targetZ = PLACES.hospital.z + 5.2;
        return;
      }

      if (isNight || c.needs.energy < 18) {
        c.goalState = 'sleep';
        c.activity = c.houseLost ? '⛺ Abrigo temporário (sem casa)' : '💤 Descansando em casa';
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
        if (c.age < 18 && !c.isVip && c.job === 'Estudante') {
          c.goalState = 'work';
          c.activity = '🎒 Estudando na Escola';
          c.targetX = PLACES.school.x + (this.rng() * 5 - 2.5);
          c.targetZ = PLACES.school.z + 5.2;
          return;
        }
        if (c.goalProfile && c.goalProfile.intents.includes('ai_startup') && c.goalFocusMode !== 'free') {
          const isEvil = c.aiStartup ? c.aiStartup.alignment === 'evil' : c.goalProfile.intents.includes('ai_evil');
          c.goalState = 'goal_ai_build';
          c.activity = isEvil
            ? `☠️ Treinando IA sombria (${c.aiStartup ? c.aiStartup.name : 'Projeto'})`
            : `🤖 Criando ${c.aiStartup ? c.aiStartup.name : (c.goalProfile.aiProductName || 'Jogo/SaaS')} com IA`;
          c.targetX = c.workX + (this.rng() * 4 - 2);
          c.targetZ = c.workZ + (this.rng() * 4 - 2);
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

      if (this.activeEvents.pandemia > 0 && this.rng() < (c.traits.caution > 42 ? 0.85 : 0.35)) {
        c.goalState = 'sleep';
        c.activity = c.traits.caution > 42 ? '😷 Em quarentena em casa' : '🚶 Saindo apesar da pandemia';
        if (c.traits.caution > 42) { c.targetX = c.homeX; c.targetZ = c.homeZ; return; }
      }

      // Chuva forte / tempestade: moradores fora de casa buscam abrigo!
      if ((this.weather === 'storm' || this.weather === 'rain') && this.activeEvents.enchente <= 0 && this.rng() < (this.weather === 'storm' ? 0.72 : 0.35)) {
        c.goalState = 'shelter_rain';
        c.activity = this.weather === 'storm' ? '⛈️ Correndo da tempestade para casa' : '☔ Abrigando-se da chuva';
        c.targetX = c.homeX + (this.rng() * 2 - 1);
        c.targetZ = c.homeZ + (this.rng() * 2 - 1);
        return;
      }

      // Espalhadores de mentiras / fake news circulam na Praca e Mercado sabotando alertas
      if (c.rumorStance === 'disinformer' && this.rng() < 0.24) {
        c.goalState = 'social';
        const lies = ['📢 Espalhando que o alerta é mentira', '🤡 Chamando previsão de Fake News', '🗣️ Rindo do alerta na Praça', '🎙️ Dizendo que está tudo normal'];
        c.activity = lies[Math.floor(this.rng() * lies.length)];
        const spot = this.rng() < 0.65 ? PLACES.plaza : PLACES.market;
        c.targetX = spot.x + (this.rng() * 8 - 4);
        c.targetZ = spot.z + (this.rng() * 6 - 3);
        return;
      }

      // Acoes autonomas guiadas pela estrategia propria de cada cidadao!
      if ((this.scenarioId === 'water_end' || this.scenarioId === 'one_knows_water') && (c.knowsRumor || this.state.waterPct < 60) && this.rng() < 0.28) {
        if (c.strategy === 'water_hoarder' || c.strategy === 'water_monopoly') {
          const selling = (this.state.waterPct ?? 100) <= 48 && (c.waterStock || 0) > 20;
          c.goalState = selling ? 'social' : 'work';
          c.activity = selling ? '💰 Vendendo água estocada a preço alto' : '🛢️ Estocando água em tanques secretos';
          c.targetX = (selling ? PLACES.plaza.x : c.homeX) + (this.rng() * 5 - 2.5);
          c.targetZ = (selling ? PLACES.plaza.z : c.homeZ) + (this.rng() * 5 - 2.5);
          return;
        }
        if (c.strategy === 'private_well') {
          c.goalState = 'rest';
          c.activity = '⛏️ Cuidando de poço artesiano em casa';
          c.targetX = c.homeX + (this.rng() * 3 - 1.5); c.targetZ = c.homeZ + (this.rng() * 3 - 1.5);
          return;
        }
        c.goalState = 'social';
        c.activity = c.knowsRumor ? '🛠️ Mobilizando cisternas na Praça' : (c.rumorStance === 'doubter' ? '🤨 Duvidando da falta de água' : '💧 Buscando galão de água no Mercadinho');
        c.targetX = (c.knowsRumor ? PLACES.plaza.x : PLACES.market.x) + (this.rng() * 6 - 3);
        c.targetZ = (c.knowsRumor ? PLACES.plaza.z : PLACES.market.z + 5.2) + (this.rng() * 4 - 2);
        return;
      }
      if ((this.scenarioId === 'meteor_10y' || this.scenarioId === 'one_knows_meteor' || this.scenarioId === 'secret_prophet') && c.knowsRumor && this.rng() < 0.24) {
        if (c.strategy === 'secret_bunker' || c.strategy === 'bunker_seller') {
          c.goalState = 'work';
          c.activity = c.strategy === 'bunker_seller' ? '🏗️ Vendendo vagas de bunker' : '🛡️ Reforçando abrigo secreto familiar';
          c.targetX = c.homeX + (this.rng() * 4 - 2); c.targetZ = c.homeZ + (this.rng() * 4 - 2);
          return;
        }
        if (c.strategy === 'carpe_diem') {
          c.goalState = 'social';
          c.activity = '🎉 Curtindo festas e viagens antes do fim';
          c.targetX = PLACES.plaza.x + (this.rng() * 10 - 5); c.targetZ = PLACES.plaza.z + (this.rng() * 10 - 5);
          return;
        }
      }
      if ((this.scenarioId === 'meteor_10y' || this.scenarioId === 'one_knows_meteor') && !this.state.impacted && this.rng() < 0.22) {
        c.goalState = c.traits.caution >= 55 ? 'work' : 'social';
        c.activity = c.traits.caution >= 55 ? '🏗️ Trabalhando por vaga no bunker' : '🎉 Aproveitando festa na Praça';
        c.targetX = (c.traits.caution >= 55 ? c.workX : PLACES.plaza.x) + (this.rng() * 8 - 4);
        c.targetZ = (c.traits.caution >= 55 ? c.workZ : PLACES.plaza.z) + (this.rng() * 8 - 4);
        return;
      }
      if (this.scenarioId === 'knows_simulation' && c.knowsRumor && this.rng() < 0.3) {
        c.goalState = 'social';
        c.activity = '👁️ Investigando glitches na Praça';
        c.targetX = PLACES.plaza.x + (this.rng() * 10 - 5);
        c.targetZ = PLACES.plaza.z + (this.rng() * 10 - 5);
        return;
      }

      // Assistente de Foco: guia rotina diaria do cidadao conforme seu Objetivo de Vida personalizado
      if (c.goalProfile && c.goalFocusMode !== 'free' && !c.goalCompleted) {
        const steerChance = c.goalFocusMode === 'strict' ? 0.85 : 0.55;
        if (this.rng() < steerChance && this._steerCitizenByGoal(c, false)) {
          return;
        }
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

    _steerCitizenByGoal(c, forced = false) {
      const gp = c.goalProfile;
      if (!gp) return false;
      const ints = gp.intents;

      // Se precisa de emprego para cumprir meta financeira/carreira/divida
      if (!c.employed && c.age >= 18 && c.age < 65 && (ints.includes('wealth') || ints.includes('debt_free') || ints.includes('career') || ints.includes('properties'))) {
        c.goalState = 'job_hunt';
        c.activity = '🎯 Buscando vaga para cumprir objetivo';
        c.targetX = PLACES.cityHall.x + (this.rng() * 5 - 2.5);
        c.targetZ = PLACES.cityHall.z + 5.5;
        return true;
      }

      if (ints.includes('mayor') && this.mayorId !== c.id) {
        c.goalState = 'goal_campaign';
        const goHall = this.rng() < 0.5;
        c.activity = goHall ? '🗳️ Fazendo articulação na Prefeitura' : '🗳️ Conversando com eleitores na Praça';
        c.targetX = (goHall ? PLACES.cityHall.x : PLACES.plaza.x) + (this.rng() * 8 - 4);
        c.targetZ = (goHall ? PLACES.cityHall.z + 5.2 : PLACES.plaza.z + 2);
        return true;
      }

      if (ints.includes('health') && (c.needs.health < 85 || forced)) {
        c.goalState = 'hospital';
        c.activity = '🏥 Cuidando da saúde (Foco no objetivo)';
        c.targetX = PLACES.hospital.x + (this.rng() * 4 - 2);
        c.targetZ = PLACES.hospital.z + 5.2;
        return true;
      }

      if (ints.includes('family') && (!c.married || c.friends.length < (gp.targetFriends || 4))) {
        c.goalState = 'social';
        c.activity = c.married ? '❤️ Cultivando amizades na Praça' : '❤️ Buscando conexão e família na Praça';
        c.targetX = PLACES.plaza.x + (this.rng() * 12 - 6);
        c.targetZ = PLACES.plaza.z + (this.rng() * 12 - 6);
        return true;
      }

      if (ints.includes('career') && (gp.preferredPlace === 'school' || c.educationLevel < 3) && this.rng() < 0.45) {
        c.goalState = 'goal_study';
        c.activity = '📚 Estudando para subir na carreira';
        c.targetX = PLACES.school.x + (this.rng() * 5 - 2.5);
        c.targetZ = PLACES.school.z + 5.2;
        return true;
      }

      if (ints.includes('ai_startup')) {
        const isEvil = c.aiStartup ? c.aiStartup.alignment === 'evil' : ints.includes('ai_evil');
        c.goalState = 'goal_ai_build';
        const showPlaza = this.rng() < 0.35;
        c.activity = showPlaza
          ? (isEvil ? '☠️ Espalhando app viciante de IA na Praça' : `🎮 Divulgando ${c.aiStartup ? c.aiStartup.name : (gp.aiProductName || 'projeto IA')} na Praça`)
          : (isEvil ? '☠️ Programando IA sombria no QG' : `🤖 Desenvolvendo ${c.aiStartup ? c.aiStartup.name : (gp.aiProductName || 'Jogo/SaaS')} com IA`);
        c.targetX = (showPlaza ? PLACES.plaza.x : c.workX) + (this.rng() * 6 - 3);
        c.targetZ = (showPlaza ? PLACES.plaza.z : c.workZ) + (this.rng() * 6 - 3);
        return true;
      }

      if (ints.includes('cure')) {
        c.goalState = 'hospital';
        c.activity = '💊 Distribuindo/pesquisando cura no Hospital';
        c.targetX = PLACES.hospital.x + (this.rng() * 5 - 2.5);
        c.targetZ = PLACES.hospital.z + 5.2;
        return true;
      }
      if (ints.includes('bunker') || ints.includes('cistern') || ints.includes('prophet') || ints.includes('matrix')) {
        c.goalState = 'social';
        const actMap = {
          bunker: '☄️ Alertando sobre meteoro e bunkers',
          cistern: '💧 Mobilizando cisternas contra a seca',
          prophet: '🔮 Alertando moradores na Praça',
          matrix: '👁️ Testando glitches e despertando cidadãos'
        };
        const hit = ints.find(k => actMap[k]);
        c.activity = actMap[hit];
        c.targetX = PLACES.plaza.x + (this.rng() * 12 - 6);
        c.targetZ = PLACES.plaza.z + (this.rng() * 12 - 6);
        return true;
      }
      if (ints.includes('pyramid')) {
        c.goalState = 'social';
        c.activity = '🏛️ Captando investidores na Praça';
        c.targetX = PLACES.plaza.x + (this.rng() * 10 - 5);
        c.targetZ = PLACES.plaza.z + (this.rng() * 10 - 5);
        return true;
      }
      if (ints.includes('barter') || ints.includes('offline')) {
        c.goalState = 'social';
        c.activity = ints.includes('barter') ? '🤝 Fazendo trocas diretas na Praça' : '📵 Conversando ao vivo na Praça';
        c.targetX = PLACES.plaza.x + (this.rng() * 12 - 6);
        c.targetZ = PLACES.plaza.z + (this.rng() * 12 - 6);
        return true;
      }

      if (ints.includes('wealth') || ints.includes('debt_free') || ints.includes('properties') || ints.includes('career') || ints.includes('ai_gov')) {
        c.goalState = 'goal_hustle';
        c.activity = ints.includes('debt_free')
          ? `🎯 Renda extra p/ quitar dívidas (${c.workPlaceName})`
          : `🎯 Focado no negócio/meta (${c.workPlaceName})`;
        c.targetX = c.workX + (this.rng() * 4 - 2);
        c.targetZ = c.workZ + (this.rng() * 4 - 2);
        return true;
      }
      return false;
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
      } else if (c.goalState === 'goal_ai_build') {
        const devGain = Math.max(60, Math.round(Math.max(c.salary, 1200) * 0.06));
        c.money += devGain;
        if (c.aiStartup) c.aiStartup.hype = Math.min(100, (c.aiStartup.hype || 20) + 3);
        c.needs.energy = Math.max(12, c.needs.energy - 8);
        c.goalFocus = Math.min(100, (c.goalFocus || 85) + 2.5);
        c.waitTimer = 1.9 + this.rng() * 1.8;
      } else if (c.goalState === 'goal_hustle') {
        const extra = Math.max(40, Math.round(Math.max(c.salary, 1500) * 0.045));
        c.money += extra;
        c.needs.energy = Math.max(12, c.needs.energy - 9);
        c.goalFocus = Math.min(100, (c.goalFocus || 80) + 2);
        c.waitTimer = 2.0 + this.rng() * 2.0;
      } else if (c.goalState === 'goal_study') {
        if (c.educationLevel < 3 && this.rng() < 0.14) {
          c.educationLevel++;
          c.salary = Math.round(c.salary * 1.18 + 350);
          this.addCitizenHistory(c, `Concluiu curso de capacitação (Salário ${formatBRL(c.salary)})`);
        }
        c.goalFocus = Math.min(100, (c.goalFocus || 80) + 3);
        c.waitTimer = 2.2 + this.rng() * 2.0;
      } else if (c.goalState === 'goal_campaign') {
        c.traits.charisma = Math.min(100, c.traits.charisma + 0.6);
        c.needs.social = Math.min(100, c.needs.social + 16);
        c.goalFocus = Math.min(100, (c.goalFocus || 80) + 2);
        c.waitTimer = 1.8 + this.rng() * 1.8;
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

      const handledRumor = this._handleRumorConversation(a, b);
      if (!handledRumor) {
        a.activity = `💬 Conversando com ${b.name}`; b.activity = `💬 Conversando com ${a.name}`; this.setBubble(a, 'chat', 2.8);
      }

      if (!a.friends.includes(b.id) && a.friends.length < 8) a.friends.push(b.id);
      if (!b.friends.includes(a.id) && b.friends.length < 8) b.friends.push(a.id);
      if (a.bestFriendId === null && a.friends.length >= 2) a.bestFriendId = b.id;

      // Indicacao real de emprego entre amigos!
      if (a.employed && !b.employed && b.age >= 18 && b.age < 64 && a.traits.empathy > 56 && this.economyIndex >= 75 && this.rng() < 0.08) {
        b.employed = true;
        b.job = b.educationLevel >= 3 ? JOBS_RICH[Math.floor(this.rng() * JOBS_RICH.length)] : JOBS_MID[Math.floor(this.rng() * JOBS_MID.length)];
        b.salary = b.educationLevel >= 3 ? 7500 : 2800;
        const w = assignWorkplace(b.job, this.rng);
        b.workX = w.x; b.workZ = w.z; b.workPlaceName = w.place;
        b.happiness = Math.min(100, b.happiness + 15);
        this.setBubble(b, 'money', 4);
        this.addCitizenHistory(b, `Conseguiu emprego de ${b.job} por indicação de ${a.name}`);
      }

      if (a.traits.empathy > 68 && a.money > 1500 && b.money < 120 && b.needs.hunger > 58 && this.rng() < 0.28) {
        a.money -= 180; b.money += 180; b.needs.hunger = Math.max(20, b.needs.hunger - 30); b.happiness = Math.min(100, b.happiness + 10);
        this.setBubble(a, 'heart', 3.5);
        this.spawnFloatText(b.x, b.z, '+R$ 180 AMIGO', '#4ade80');
        this.addCitizenHistory(b, `Recebeu R$ 180 de ajuda do amigo ${a.name}`);
      }

      if (a.age >= 20 && b.age >= 20 && Math.abs(a.age - b.age) <= 11 && a.partnerId === null && b.partnerId === null && a.isFemale !== b.isFemale) {
        const wantsFam = (a.goalProfile && a.goalProfile.intents.includes('family')) || (b.goalProfile && b.goalProfile.intents.includes('family'));
        const marryChance = wantsFam ? 0.22 : 0.045;
        if (this.rng() < marryChance) {
          a.partnerId = b.id; b.partnerId = a.id; a.married = true; b.married = true;
          b.familyId = a.familyId; b.homeId = a.homeId; b.homeAddress = a.homeAddress; b.ownsHome = a.ownsHome || b.ownsHome;
          b.homeX = a.homeX + 0.8; b.homeZ = a.homeZ + 0.8;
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
          c.money += 800;
          c.archId = 9 + Math.floor(this.rng() * 39);
          const w = assignWorkplace(c.job, this.rng);
          c.workX = w.x; c.workZ = w.z; c.workPlaceName = w.place;
          this.addCitizenHistory(c, `Formou-se na Escola e virou ${c.job}`);
          if (!c.isVip) this._assignRealisticGoal(c);
        }

        // Pagamento mensal real: salario - aluguel/IPTU - comida/contas - transporte/veiculo - saude - lazer/imprevistos
        if (!(this.scenarioDef && this.scenarioDef.handlesOwnEconomy) && this.scenarioId !== 'no_money' && c.age >= 18) {
          const factor = this.economyIndex / 100;
          const gross = c.employed ? c.salary * factor : (c.age >= 65 ? 1450 : 280);
          const pairSplit = c.married ? 0.55 : 1;
          const housingCost = (!c.ownsHome && !c.houseLost)
            ? (c.socialClass === 'rich' ? 2600 : (c.socialClass === 'mid' ? 980 : 460)) * pairSplit
            : (c.socialClass === 'rich' ? 650 : (c.socialClass === 'mid' ? 220 : 90)) * (c.married ? 0.6 : 1);
          const essentials = 340 + Math.min(2200, gross * 0.24) + (c.children || 0) * 260;
          const transportCost = c.vehicle === 'luxury_car' ? 920 : (c.vehicle === 'car' ? 440 : (c.vehicle === 'moto' ? 165 : 120));
          const healthCost = c.hasHealthPlan ? 320 : 0;
          const leisureSpend = gross * (0.08 + (c.traits.impulsivity / 1000) + ((100 - c.traits.caution) / 1200)) * (0.65 + this.rng() * 0.7);
          const totalCost = Math.round(housingCost + essentials + transportCost + healthCost + leisureSpend);
          const net = Math.round(gross - totalCost);
          c.lastMonthlyCost = totalCost;
          c.lastMonthlyNet = net;
          if (net >= 0) {
            c.money += net;
          } else if (c.money >= -net) {
            c.money += net;
          } else {
            const deficit = Math.round(-(c.money + net));
            c.money = 0;
            c.debt += deficit;
          }
          // Amortizacao mensal de divida existente
          if (c.debt > 0 && c.money > 600 && this.rng() < 0.45) {
            const pay = Math.min(c.debt, Math.round(c.money * 0.22));
            c.money -= pay; c.debt -= pay;
            if (c.debt <= 0) c.dirtyName = false;
          }
        }

        // Compras e gastos reais da vida (casa propria, moto, carro, reforma, plano de saude, viagens/lazer)
        const savingForWaterMonopoly = (this.scenarioId === 'one_knows_water' || this.scenarioId === 'water_end')
          && (c.strategy === 'water_hoarder' || c.strategy === 'water_monopoly')
          && ((this.state && this.state.waterPct) ?? 100) > 35
          && c.money < 120000;

        if (c.houseLost && c.money >= 22000 && this.activeEvents.enchente <= 0 && this.rng() < 0.25) {
          c.houseLost = false; c.evicted = false; c.ownsHome = true; c.money -= 18000;
          const nh = this.assignHomeByClass(c.socialClass === 'rich' ? 'rich' : 'mid');
          c.homeId = nh.id; c.homeAddress = nh.address; c.homeX = nh.doorX; c.homeZ = nh.doorZ;
          c.happiness = Math.min(100, c.happiness + 18);
          this.addCitizenHistory(c, `🏡 Reconstruiu a casa própria em ${nh.address}!`);
        } else if (this.scenarioId !== 'no_money' && !savingForWaterMonopoly && c.age >= 19) {
          const homePrice = c.socialClass === 'rich' ? 210000 : (c.socialClass === 'mid' ? 76000 : 38000);
          if (!c.ownsHome && !c.houseLost && c.age >= 21) {
            if (c.money >= homePrice + 4000 && this.rng() < 0.08) {
              c.money -= homePrice; c.ownsHome = true; c.propertiesOwned = Math.max(1, c.propertiesOwned);
              c.happiness = Math.min(100, c.happiness + 16);
              this.addCitizenHistory(c, `🏡 Comprou casa própria em ${c.homeAddress || 'área urbana'} (${formatBRL(homePrice)})!`);
              if (c.isVip) this.logEvent(`🏡 ${c.fullName} comprou sua casa própria em ${c.homeAddress}!`, 'good', c.id);
            } else if (c.employed && c.salary >= 2800 && c.money >= Math.round(homePrice * 0.32) && c.debt < 3000 && this.rng() < 0.045) {
              const down = Math.round(homePrice * 0.3);
              c.money -= down; c.debt += (homePrice - down); c.ownsHome = true; c.propertiesOwned = Math.max(1, c.propertiesOwned);
              c.happiness = Math.min(100, c.happiness + 14);
              this.addCitizenHistory(c, `🏡 Financiou casa própria em ${c.homeAddress} (entrada ${formatBRL(down)})`);
              if (c.isVip) this.logEvent(`🏡 ${c.fullName} financiou a casa própria em ${c.homeAddress}!`, 'good', c.id);
            }
          }
          // Moto (a vista ou financiada)
          if (!c.vehicle && (c.money >= 16500 && this.rng() < 0.075)) {
            c.money -= 13500; c.vehicle = 'moto'; c.speed = Math.min(8.5, c.speed * 1.24); c.happiness = Math.min(100, c.happiness + 10);
            this.addCitizenHistory(c, '🏍️ Comprou uma moto à vista (R$ 13,5 mil)');
            if (c.isVip) this.logEvent(`🏍️ ${c.fullName} comprou uma moto!`, 'life', c.id);
          } else if (!c.vehicle && c.employed && c.salary >= 2500 && c.money >= 5000 && c.debt < 2500 && c.traits.impulsivity > 46 && this.rng() < 0.03) {
            c.money -= 3500; c.debt += 11500; c.vehicle = 'moto'; c.speed = Math.min(8.5, c.speed * 1.24); c.happiness = Math.min(100, c.happiness + 9);
            this.addCitizenHistory(c, '🏍️ Financiou uma moto (entrada R$ 3,5 mil)');
            if (c.isVip) this.logEvent(`🏍️ ${c.fullName} financiou sua primeira moto!`, 'life', c.id);
          }
          // Carro popular ou upgrade da moto
          if ((c.vehicle === null || c.vehicle === 'moto') && c.money >= 56000 && this.rng() < 0.065) {
            const tradeIn = c.vehicle === 'moto' ? 8500 : 0;
            c.money -= (48000 - tradeIn); c.vehicle = 'car'; c.speed = Math.min(9.5, Math.max(c.speed, 4.6) * 1.15); c.happiness = Math.min(100, c.happiness + 14);
            this.addCitizenHistory(c, `🚗 Comprou um carro (${tradeIn ? 'trocou a moto + volta' : 'R$ 48 mil'})`);
            if (c.isVip) this.logEvent(`🚗 ${c.fullName} comprou um carro!`, 'gold', c.id);
          } else if ((c.vehicle === null || c.vehicle === 'moto') && c.employed && c.salary >= 5000 && c.money >= 18000 && c.debt < 6000 && this.rng() < 0.025) {
            const tradeIn = c.vehicle === 'moto' ? 8500 : 0;
            c.money -= (15000 - Math.min(12000, tradeIn)); c.debt += 36000; c.vehicle = 'car'; c.speed = Math.min(9.5, Math.max(c.speed, 4.6) * 1.15); c.happiness = Math.min(100, c.happiness + 12);
            this.addCitizenHistory(c, '🚗 Financiou um carro próprio');
            if (c.isVip) this.logEvent(`🚗 ${c.fullName} financiou um carro!`, 'life', c.id);
          }
          // Carro de luxo para ricos
          if (c.vehicle !== 'luxury_car' && c.money >= 230000 && c.traits.greed >= 42 && this.rng() < 0.07) {
            const tradeIn = c.vehicle === 'car' ? 28000 : (c.vehicle === 'moto' ? 8000 : 0);
            c.money -= (145000 - tradeIn); c.vehicle = 'luxury_car'; c.happiness = Math.min(100, c.happiness + 14);
            this.addCitizenHistory(c, '🏎️ Comprou um carro de luxo!');
            if (c.isVip) this.logEvent(`🏎️ ${c.fullName} comprou um carro de luxo!`, 'gold', c.id);
          }
          // Reforma/mobilia, plano de saude e lazer/viagens reais
          if (c.ownsHome && !c.homeUpgraded && c.money >= 15000 && this.rng() < 0.055) {
            c.money -= 9500; c.homeUpgraded = true; c.happiness = Math.min(100, c.happiness + 9);
            this.addCitizenHistory(c, '🛋️ Mobiliou e reformou a casa (R$ 9,5 mil)');
          }
          if (!c.hasHealthPlan && c.money >= 6500 && (c.traits.caution > 48 || c.age >= 42) && this.rng() < 0.07) {
            c.money -= 650; c.hasHealthPlan = true; c.effectiveDeathAge = Math.min(108, c.effectiveDeathAge + 2);
            this.addCitizenHistory(c, '🏥 Contratou plano de saúde (+2 anos expectativa)');
          }
          if (c.money >= 3600 && this.rng() < (0.045 + c.traits.impulsivity / 1100)) {
            const spend = Math.round(Math.min(c.money * 0.25, 1100 + this.rng() * 3400));
            c.money -= spend;
            c.happiness = Math.min(100, c.happiness + 8);
            const treats = ['✈️ Viajou de férias', '📱 Trocou de celular', '🍽️ Gastou com lazer e compras', '🎁 Comprou presentes para a família'];
            this.addCitizenHistory(c, `${treats[Math.floor(this.rng() * treats.length)]} (-${formatBRL(spend)})`);
          }
          // Vender veiculo se apertar nas dividas
          if (c.debt > 20000 && c.money < 400 && c.vehicle && this.rng() < 0.22) {
            const resale = c.vehicle === 'luxury_car' ? 92000 : (c.vehicle === 'car' ? 31000 : 8500);
            const paid = Math.min(c.debt, resale);
            c.debt -= paid; c.money += (resale - paid);
            c.vehicle = null; c.speed = Math.max(3.1, c.speed * 0.8);
            this.addCitizenHistory(c, `💸 Vendeu veículo por ${formatBRL(resale)} para abater dívidas`);
          }
        }
        // Jovem adulto sai de casa para montar proprio lar; adulto ambicioso estuda curso noturno
        if (isNewYear && c.age >= 23 && c.parentIds && c.parentIds.length > 0 && !c.married && c.money >= 5000 && this.rng() < 0.16) {
          const ownHome = this.assignHomeByClass(c.socialClass);
          c.homeId = ownHome.id; c.homeAddress = ownHome.address; c.homeX = ownHome.doorX; c.homeZ = ownHome.doorZ;
          c.parentIds = [];
          this.addCitizenHistory(c, `🔑 Saiu da casa dos pais e mudou para ${ownHome.address}`);
        }
        if (c.age >= 19 && c.age <= 40 && c.educationLevel < 3 && c.money >= 2000 && c.traits.caution >= 48 && this.scenarioId !== 'no_money' && this.rng() < 0.015) {
          c.money -= 1200; c.educationLevel++;
          c.salary = Math.round(Math.max(2400, c.salary * 1.28));
          c.job = c.educationLevel >= 3 ? JOBS_RICH[Math.floor(this.rng() * JOBS_RICH.length)] : JOBS_MID[Math.floor(this.rng() * JOBS_MID.length)];
          this.addCitizenHistory(c, `📚 Concluiu curso/faculdade e virou ${c.job} (${formatBRL(c.salary)}/mês)`);
        }

        // Apoio mutuo entre casais (divide despesas/dinheiro)
        if (c.married && c.partnerId !== null) {
          const partner = this.citizens[c.partnerId];
          if (partner && partner.alive && c.money > 2000 && partner.money < 150) {
            const share = Math.round(c.money * 0.2);
            c.money -= share; partner.money += share;
          }
        }

        // Pobreza extrema e desespero -> pequeno furto realista ou ajuda da igreja
        if (!c.isVip && c.age >= 18 && !c.employed && c.money < 20 && c.needs.hunger > 75 && this.rng() < 0.04) {
          if (c.traits.caution < 35 && c.traits.empathy < 40) {
            c.money += 180; this.crimesCount++;
            this.addCitizenHistory(c, '🚨 Cometeu pequeno furto por desespero');
          } else {
            c.money += 120; c.needs.hunger = Math.max(25, c.needs.hunger - 40);
            this.addCitizenHistory(c, '⛪ Recebeu cesta básica solidária na Igreja');
          }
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
              familyId: c.familyId, parentIds: partner ? [c.id, partner.id] : [c.id], childrenIds: [],
              isFemale: bFem, age: 0, job: 'Criança', employed: false, salary: 0, money: 0, investments: 0, propertiesOwned: 0, debt: 0, loanSharkDebt: 0,
              married: false, partnerId: null, bestFriendId: null, friends: [], children: 0, houseLost: false, evicted: false, ownsHome: c.ownsHome,
              homeId: c.homeId, homeAddress: c.homeAddress, waterStock: 0, waterSalesRevenue: 0, privateBunker: false, strategy: '', strategyLabel: '',
              vehicle: null, hasHealthPlan: false, homeUpgraded: false, lastMonthlyCost: 0, lastMonthlyNet: 0,
              aiStartup: null, traditionalCompany: null, goalProfile: null, lifeGoalText: '', betAddicted: false, knowsRumor: false, rumorStance: 'none', lastRumorDay: -20,
              socialClass: c.socialClass, homeX: c.homeX, homeZ: c.homeZ, x: c.homeX, z: c.homeZ,
              archId: 48 + Math.floor(this.rng() * 6), history: [`${this.getFullDateStr()}: Nasceu na família de ${c.name} em ${c.homeAddress || 'casa'}`]
            });
            c.childrenIds.push(babySlot.id);
            if (partner && partner.childrenIds) partner.childrenIds.push(babySlot.id);
            this.logEvent(`👶 Nasceu ${babySlot.fullName}, filho(a) de ${c.name}${partner ? ' e ' + partner.name : ''}!`, 'life', c.id);
          }
        }
        // Executa IA de Objetivo Personalizado + Assistente de Foco (protagonista/VIP sempre; cidadaos comuns em ritmo realista)
        if (c.goalProfile && (c.isVip || (i % 4 === this.month % 4))) {
          this._applyGoalMonthlyAI(c, isNewYear);
        }
      }

      // Dinamica mensal de ceticismo vs desinformacao nos cenarios de segredo/alerta
      if (this.state && this.state.disinfoEnabled) {
        this._stepDisinfoMonthly();
      }

      // Enchente continua causando danos enquanto agua invade a cidade
      if (this.activeEvents.enchente > 0) {
        const edgeX = this.state && this.state.floodEdgeX !== undefined ? this.state.floodEdgeX : 18;
        for (const c of this.citizens) {
          if (!c.alive) continue;
          if (c.x >= edgeX) {
            c.needs.health = Math.max(10, c.needs.health - 12);
            c.happiness = Math.max(5, c.happiness - 6);
            if (!c.isVip && c.needs.health < 25 && this.rng() < 0.08) {
              c.alive = false;
              this.state.floodDeaths = (this.state.floodDeaths || 0) + 1;
            }
          }
        }
      } else if (this.state && this.state.floodEdgeX !== undefined && this.state.floodEdgeX < 95) {
        this.state.floodEdgeX = 95;
      }

      // Atualiza manchete automatica da Gazeta da Cidade
      if (this.activeEvents.pandemia > 0) this.newspaperHeadline = '🦠 EMERGÊNCIA: Cidade enfrenta pandemia e comércio reduz ritmo';
      else if (this.activeEvents.enchente > 0) this.newspaperHeadline = `🌊 ENCHENTE: ${this.state.floodHomeless || 0} desabrigados · ${this.state.floodDeaths || 0} vítimas fatais`;
      else if (this.unemploymentPct > 15) this.newspaperHeadline = `📉 CRISE: Desemprego atinge ${this.unemploymentPct}% dos adultos`;
      else if (this.economyIndex >= 112) this.newspaperHeadline = `🚀 PROSPERIDADE: Economia em alta (${Math.round(this.economyIndex)}%) gera novas vagas`;
      else this.newspaperHeadline = `🏙️ COTIDIANO: ${this.marriagesCount} casamentos e ${this.birthsCount} nascimentos registrados`;
    }

    _applyGoalMonthlyAI(c, isNewYear) {
      const gp = c.goalProfile;
      if (!gp || !c.alive) return;
      const mode = c.goalFocusMode || 'balanced';
      const ints = gp.intents;

      // 1. Sistema de Foco e Guardiao Anti-Desvio
      const driftRisk = (c.traits.impulsivity / 100) * (mode === 'strict' ? 3 : (mode === 'balanced' ? 7 : 14));
      c.goalFocus = Math.max(15, Math.min(100, (c.goalFocus ?? 82) - driftRisk + (mode === 'strict' ? 6 : 2)));

      if (mode !== 'free' && c.goalFocus < (mode === 'strict' ? 72 : 48)) {
        c.goalFocus = mode === 'strict' ? 92 : 76;
        c.goalRedirects = (c.goalRedirects || 0) + 1;
        this.addCitizenHistory(c, `🎯 Assistente de Foco corrigiu rota para "${gp.rawText.slice(0, 42)}"`);
      }

      // Bloqueio de apostas fora de foco (apenas se proibido explicitamente ou VIP em foco forte)
      if (this.state && this.state.betsAllowed && (gp.explicitForbidBets || (c.isVip && gp.forbidBets && mode === 'strict')) && mode !== 'free') {
        if (c.bettingActive || c.betAddicted) {
          c.bettingActive = false;
          c.betAddicted = false;
          c.goalRedirects = (c.goalRedirects || 0) + 1;
          this.addCitizenHistory(c, '🚫 Foco bloqueou recaída em apostas para proteger o objetivo');
        }
      }

      const focusMult = 0.65 + (c.goalFocus / 100) * 0.75; // 0.65 .. 1.40

      // 2. Quitar dividas
      if (ints.includes('debt_free') && (c.debt > 0 || c.loanSharkDebt > 0) && c.money > 300) {
        const payRatio = mode === 'strict' ? 0.6 : 0.42;
        let budget = Math.round(c.money * payRatio);
        if (c.loanSharkDebt > 0) {
          const p1 = Math.min(c.loanSharkDebt, budget);
          c.loanSharkDebt -= p1; c.money -= p1; budget -= p1;
        }
        if (c.debt > 0 && budget > 0) {
          const p2 = Math.min(c.debt, budget);
          c.debt -= p2; c.money -= p2;
        }
        if (c.debt <= 0 && c.loanSharkDebt <= 0) {
          c.dirtyName = false;
          c.happiness = Math.min(100, c.happiness + 12);
          this.addCitizenHistory(c, 'Quitou todas as dívidas e limpou o nome!');
          if (c.isVip) this.logEvent(`🛡️ ${c.fullName} quitou todas as dívidas seguindo seu plano de foco!`, 'good', c.id);
        }
      }

      // 3. Riqueza / Negocios / Investimentos (funciona mesmo comecando com pouco dinheiro!)
      if (ints.includes('wealth') || ints.includes('properties')) {
        if (c.money > 1000) {
          const invRate = mode === 'strict' ? 0.42 : 0.28;
          const inv = Math.round((c.money - 500) * invRate);
          if (inv >= 200) {
            c.money -= inv;
            c.investments += inv;
          }
        }
        // Rendimento extra de disciplina/gestao focada no negocio
        if (c.investments > 0 && c.goalFocus >= 65) {
          const smartBonus = (0.008 + (c.traits.greed + c.traits.caution) / 14000) * focusMult * (this.economyIndex / 100);
          c.investments *= (1 + smartBonus);
        }
        // Crescimento de renda/negocio consistente quando focado
        if (c.employed && c.goalFocus >= 70 && this.rng() < 0.09 * focusMult) {
          const raise = Math.max(180, Math.round(c.salary * 0.08));
          c.salary = Math.min(180000, c.salary + raise);
          if (c.isVip && this.rng() < 0.35) {
            this.addCitizenHistory(c, `Expandiu renda com foco no objetivo (${formatBRL(c.salary)}/mês)`);
          }
        }
        // Compra de imoveis/negocios
        const maxProps = Math.max(4, gp.targetProperties || 4);
        const totalLiquid = c.money + c.investments;
        if (totalLiquid > 95000 && c.propertiesOwned < maxProps && this.rng() < (ints.includes('properties') ? 0.24 : 0.1) * focusMult) {
          const cost = 80000;
          if (c.investments >= cost) c.investments -= cost;
          else { const rem = cost - c.investments; c.investments = 0; c.money = Math.max(0, c.money - rem); }
          c.propertiesOwned++;
          this.setBubble(c, 'money', 4);
          this.addCitizenHistory(c, `Adquiriu imóvel/negócio #${c.propertiesOwned} (Foco no objetivo)`);
          if (c.isVip) this.logEvent(`🏢 ${c.fullName} adquiriu imóvel/negócio #${c.propertiesOwned} rumo ao objetivo!`, 'gold', c.id);
        }
      }

      // 4. Carreira / Salario / Promocoes
      if (ints.includes('career')) {
        if (!c.employed && c.age >= 18 && c.age < 65 && this.rng() < 0.35 * focusMult) {
          c.employed = true;
          c.salary = Math.max(c.salary, 2200);
          this.addCitizenHistory(c, `Conseguiu recolocação focada como ${c.job}`);
        } else if (c.employed && c.salary < (gp.targetSalary || 12000) && this.rng() < 0.14 * focusMult) {
          c.salary = Math.round(c.salary * 1.14 + 250);
          c.happiness = Math.min(100, c.happiness + 4);
          this.addCitizenHistory(c, `Subiu na carreira: salário agora é ${formatBRL(c.salary)}/mês`);
          if (c.isVip && this.rng() < 0.4) {
            this.logEvent(`📈 ${c.fullName} foi promovido(a) para ${formatBRL(c.salary)}/mês!`, 'good', c.id);
          }
        }
      }

      // 5. Politica / Virar Prefeito (protagonista VIP disputa; nao-VIP ganha carisma p/ eleicao da cidade)
      if (ints.includes('mayor') && this.mayorId !== c.id) {
        c.traits.charisma = Math.min(100, c.traits.charisma + 0.8 * focusMult);
        if (c.isVip && isNewYear && (this.year - this.startYear) % 2 === 0 && this.year > this.startYear) {
          const winChance = (0.28 + c.traits.charisma / 180 + Math.min(0.25, c.friends.length * 0.03)) * focusMult;
          if (this.rng() < winChance) {
            this.mayorId = c.id;
            c.job = 'Prefeito';
            c.vipTag = `PREFEITO ${c.name.toUpperCase()}`;
            c.isVip = true;
            c.celebrateTimer = 4;
            this.setBubble(c, 'trophy', 6);
            this.addCitizenHistory(c, `Foi eleito Prefeito em ${this.year} seguindo seu objetivo!`);
            this.logEvent(`🗳️ ${c.fullName} venceu as eleições de ${this.year} e virou Prefeito!`, 'gold', c.id, {
              caption: `🗳️ PREFEITO ${c.name.toUpperCase()}!`,
              captionSub: `Cumpriu o objetivo e venceu as eleições de ${this.year}`,
              captionColor: 'gold',
              sfx: 'fanfare'
            });
          }
        }
      }

      // 6. Familia / Comunidade
      if (ints.includes('family')) {
        if (c.money > 2200 && this.rng() < 0.14 * focusMult) {
          c.money -= 400;
          c.happiness = Math.min(100, c.happiness + 5);
          c.traits.empathy = Math.min(100, c.traits.empathy + 1);
        }
        if (isNewYear && c.married && c.children < Math.max(1, gp.targetChildren || 2) && this.rng() < 0.28 * focusMult) {
          c.children++;
          this.birthsCount++;
          const partner = c.partnerId !== null ? this.citizens[c.partnerId] : null;
          if (partner) partner.children = Math.max(partner.children, c.children);
          c.happiness = Math.min(100, c.happiness + 12);
          this.setBubble(c, 'heart', 5);
          this.addCitizenHistory(c, `Teve seu ${c.children}º filho!`);
          if (c.isVip) this.logEvent(`👶 ${c.fullName} realizou o sonho da família e teve o ${c.children}º filho!`, 'life', c.id);
        }
      }

      // 7. Saude & Longevidade
      if (ints.includes('health')) {
        c.needs.health = Math.min(100, c.needs.health + 8 * focusMult);
        if (isNewYear && c.money > 1500 && c.effectiveDeathAge < 105 && this.rng() < 0.35) {
          c.money -= 600;
          c.effectiveDeathAge += 1;
          this.addCitizenHistory(c, 'Investiu em saúde preventiva (+1 ano de expectativa)');
        }
      }

      // 7.5. Mundo das IAs: Empresa de Jogos / SaaS / IA Sombria e impacto na sociedade!
      if (ints.includes('ai_startup') || (this.state && this.state.aiWorldOn && c.isVip && c.aiStartup)) {
        this._applyAIStartupMonthly(c, gp, focusMult, isNewYear);
      }

      // 8. Avalia progresso e celebra conclusao do objetivo!
      const prevCompleted = c.goalCompleted;
      const ev = evaluateCitizenGoal(this, c);
      c.goalProgress = ev.progress;
      c.goalCurrentStep = ev.nextStep;
      c.goalCompleted = ev.completed;

      if (ev.completed && !prevCompleted) {
        c.happiness = Math.min(100, c.happiness + 18);
        c.celebrateTimer = 4.5;
        this.setBubble(c, 'trophy', 5);
        if (c.isVip) this.spawnFloatText(c.x, c.z, '🏆 OBJETIVO CONCLUÍDO!', '#ffe14d');
        this.addCitizenHistory(c, `🏆 Concluiu objetivo de vida: "${gp.rawText}"`);
        if (c.isVip) {
          this.logEvent(`🏆 ${c.fullName} CONCLUIU seu objetivo de vida: "${gp.rawText}"!`, 'gold', c.id, {
            caption: '🏆 OBJETIVO CONCLUÍDO!',
            captionSub: `${c.fullName} alcançou: ${gp.rawText.slice(0, 65)}`,
            captionColor: 'gold',
            sfx: 'fanfare',
            phone: {
              header: '🎯 ASSISTENTE DE FOCO',
              headerClass: 'green',
              big: '100% CONCLUÍDO! 🏆',
              sub: `${c.fullName} cumpriu o objetivo: "${gp.rawText}"`,
              btn: 'COMEMORAR'
            }
          });
        }
      }
    }

    _applyAIStartupMonthly(c, gp, focusMult, isNewYear) {
      if (!this.state) this.state = {};
      if (this.state.aiTrust === undefined) this.state.aiTrust = 65;
      if (this.state.aiAdoption === undefined) this.state.aiAdoption = this.state.aiWorldOn ? 25 : 8;

      const stance = this.state.aiStance || 'auto';
      let alignment = 'good';
      if (gp.intents.includes('ai_evil')) alignment = 'evil';
      else if (gp.intents.includes('ai_good')) alignment = 'good';
      else if (stance === 'evil' || stance === 'good') alignment = stance;
      else alignment = (c.traits.empathy >= c.traits.greed - 15) ? 'good' : 'evil';

      // Fundacao da empresa de Jogos / SaaS com IA
      if (!c.aiStartup) {
        const isSaaS = gp.aiProductKind === 'saas';
        const defaultName = gp.aiProductName
          || (alignment === 'evil' ? `${c.name} DarkAI` : (isSaaS ? `${c.name} SaaS IA` : `${c.name} Games IA`));
        c.aiStartup = {
          name: defaultName,
          kind: isSaaS ? 'saas' : 'game',
          alignment,
          foundedYear: this.year,
          level: 1,
          users: Math.round(14 + c.traits.charisma * 0.4),
          monthlyRev: 1200,
          monthlyExpenses: 650,
          monthlyProfit: 550,
          cashReserve: Math.max(1500, Math.round(c.money * 0.4)),
          companyProperties: 0,
          hype: 35,
          totalRev: 0,
          jobsCreated: 0,
          employeeIds: [],
          lossStreak: 0,
          bankrupt: false,
          history: [`${this.getFullDateStr()}: Empresa fundada com IA (${alignment === 'evil' ? 'IA Sombria' : 'Inovação Positiva'})`]
        };
        c.employed = true;
        c.job = alignment === 'evil' ? `CEO ${defaultName} (IA Sombria)` : `Fundador ${defaultName} (IA)`;
        c.celebrateTimer = 3.5;
        this.setBubble(c, alignment === 'evil' ? 'warn' : 'trophy', 5);
        this.spawnFloatText(c.x, c.z, alignment === 'evil' ? `☠️ LANÇOU ${defaultName}!` : `🤖 LANÇOU ${defaultName}!`, alignment === 'evil' ? '#ff5c6c' : '#38bdf8');
        this.addCitizenHistory(c, `Usou IAs para fundar ${defaultName} (${alignment === 'evil' ? 'IA Sombria' : 'Inovação Positiva'})`);
        if (c.isVip) {
          this.logEvent(
            alignment === 'evil'
              ? `☠️ ${c.fullName} usou IAs sombrias para lançar ${defaultName} visando lucro rápido!`
              : `🤖 ${c.fullName} usou IAs para lançar ${defaultName} (${isSaaS ? 'SaaS' : 'Estúdio de Jogos'})!`,
            alignment === 'evil' ? 'bad' : 'gold', c.id,
            {
              caption: alignment === 'evil' ? `☠️ ${defaultName.toUpperCase()} NO AR` : `🤖 ${defaultName.toUpperCase()} LANÇADO!`,
              captionSub: alignment === 'evil' ? 'IA focada em vício e automação agressiva' : `${c.fullName} usa IAs para conquistar a cidade`,
              captionColor: alignment === 'evil' ? 'red' : 'cyan',
              sfx: alignment === 'evil' ? 'alert' : 'fanfare',
              phone: {
                header: alignment === 'evil' ? '☠️ ALERTA MUNDO DAS IAs' : '🤖 MUNDO DAS IAs',
                headerClass: alignment === 'evil' ? 'red' : 'blue',
                big: defaultName,
                sub: alignment === 'evil' ? 'App de IA viraliza e gera polêmica na cidade!' : 'Novo projeto criado com IA começa a ganhar usuários!',
                btn: 'ACOMPANHAR'
              }
            }
          );
        }
        return;
      }

      const st = c.aiStartup;
      st.alignment = alignment;
      if (!st.employeeIds) st.employeeIds = [];
      if (!st.history) st.history = [];
      if (st.cashReserve === undefined) st.cashReserve = 5000;
      if (st.companyProperties === undefined) st.companyProperties = 0;

      if (st.bankrupt) {
        st.monthlyRev = 0;
        st.monthlyExpenses = 0;
        st.monthlyProfit = 0;
        return;
      }

      const aiBoost = this.state.aiWorldOn ? 1.35 : 1.0;
      const crisisDrag = (this.activeEvents.crise > 0 ? 0.52 : 1.0) * (this.activeEvents.pandemia > 0 ? 0.72 : 1.0);
      const empBoost = 1 + Math.min(0.8, st.employeeIds.length * 0.08);
      const userDelta = Math.round((8 + (c.traits.charisma / 12) + st.level * 5 + (st.hype || 20) * 0.15) * focusMult * aiBoost * empBoost * crisisDrag * (0.75 + this.rng() * 0.6));
      if (this.activeEvents.crise > 0 && this.rng() < 0.35) {
        st.users = Math.max(10, st.users - Math.round(userDelta * 0.5));
      } else {
        st.users = Math.min(980, st.users + userDelta);
      }
      this.state.aiAdoption = Math.min(100, Math.round(this.state.aiAdoption + (this.state.aiWorldOn ? 1.8 : 0.7)));

      // Receita, despesas (folha + servidores IA + sedes) e lucro mensal real
      const revPerUser = st.alignment === 'evil' ? 46 : 32;
      const propIncome = (st.companyProperties || 0) * 3200;
      st.monthlyRev = Math.round(st.users * revPerUser * (this.economyIndex / 100) * crisisDrag * (0.85 + st.level * 0.25) + propIncome);

      const payroll = st.employeeIds.reduce((sum, eid) => {
        const emp = this.citizens[eid];
        return sum + (emp && emp.alive ? (emp.salary || 3500) : 0);
      }, 0);
      const infraCost = Math.round(450 + st.users * 6.5 + st.level * 1200 + (st.companyProperties || 0) * 600);
      st.monthlyExpenses = payroll + infraCost;
      st.monthlyProfit = st.monthlyRev - st.monthlyExpenses;
      st.cashReserve = Math.round(st.cashReserve + st.monthlyProfit * 0.45);
      st.totalRev += st.monthlyRev;

      if (st.monthlyProfit >= 0) {
        st.lossStreak = 0;
        c.money += Math.round(st.monthlyProfit * 0.55);
        c.salary = Math.max(c.salary, Math.round(st.monthlyRev * 0.32));
      } else {
        st.lossStreak = (st.lossStreak || 0) + 1;
        if (st.cashReserve < 0) {
          const cover = Math.min(c.money, Math.abs(st.cashReserve));
          c.money -= cover;
          st.cashReserve += cover;
        }
        if (st.lossStreak === 2) {
          st.history.unshift(`${this.getFullDateStr()}: ⚠️ Empresa em prejuízo (${formatBRL(st.monthlyProfit)}/mês)`);
        }
        if (st.cashReserve <= 0 && st.lossStreak >= 4) {
          st.bankrupt = true;
          st.history.unshift(`${this.getFullDateStr()}: 💀 Empresa entrou em falência após prejuízos seguidos`);
          this.addCitizenHistory(c, `💀 ${st.name} faliu!`);
          if (c.isVip) {
            this.logEvent(`💀 FALÊNCIA! A empresa ${st.name} de ${c.fullName} fechou as portas por falta de caixa!`, 'bad', c.id, {
              caption: `💀 ${st.name.toUpperCase()} FALIU!`,
              captionSub: 'Despesas superaram a receita e o caixa zerou',
              captionColor: 'red',
              sfx: 'alert'
            });
          }
          return;
        }
      }

      // Evolucao de nivel da empresa (1 -> 5)
      const nextThresholds = [0, 60, 140, 260, 420];
      if (st.level < 5 && st.users >= nextThresholds[st.level]) {
        st.level++;
        const tierNames = ['', 'Protótipo IA', 'Beta Viral', 'Startup de Sucesso', 'Estúdio Líder', 'Unicórnio IA'];
        st.history.unshift(`${this.getFullDateStr()}: 🚀 Subiu para ${tierNames[st.level]} (${st.users} usuários)`);
        if (st.history.length > 14) st.history.pop();
        this.addCitizenHistory(c, `${st.name} atingiu nível ${st.level}: ${tierNames[st.level]} (${st.users} usuários)`);
        if (c.isVip) {
          this.logEvent(`🚀 ${st.name} (de ${c.name}) virou ${tierNames[st.level]} com ${st.users} usuários e ${formatBRL(st.monthlyRev)}/mês!`, st.alignment === 'evil' ? 'pink' : 'gold', c.id);
        }
      }

      // Impacto real na sociedade (1.000 cidadaos)
      const alive = this.citizens.filter(x => x.alive && x.id !== c.id);
      if (st.alignment === 'good') {
        this.state.aiTrust = Math.min(100, this.state.aiTrust + 2.2);
        this.economyIndex = Math.min(145, this.economyIndex + 0.6);
        // Moradores se divertem/aprendem e alguns conseguem emprego tech!
        for (let k = 0; k < Math.min(25, alive.length); k++) {
          const p = alive[Math.floor(this.rng() * alive.length)];
          p.happiness = Math.min(100, p.happiness + 2);
          if (!p.employed && p.age >= 18 && p.age < 60 && st.employeeIds.length < 16 && st.monthlyProfit > 4500 && this.rng() < 0.09) {
            p.employed = true;
            p.job = st.kind === 'saas' ? 'Dev IA (SaaS)' : 'Dev de Jogos IA';
            p.salary = Math.max(p.salary, 4200);
            st.jobsCreated++;
            if (!st.employeeIds.includes(p.id)) st.employeeIds.push(p.id);
            st.history.unshift(`${this.getFullDateStr()}: 👥 Contratou ${p.fullName} (${p.job})`);
            if (st.history.length > 14) st.history.pop();
            this.addCitizenHistory(p, `Contratado por ${st.name} (${c.name})`);
          }
        }
        if (this.rng() < 0.35) {
          this.newspaperHeadline = `🎮 MUNDO DAS IAs: ${st.name} de ${c.name} alcança ${st.users} usuários e aquece a cidade!`;
        }
      } else {
        // Caminho sombrio: tira empregos, endivida moradores, derruba confianca e pode gerar multa/protesto!
        this.state.aiTrust = Math.max(0, this.state.aiTrust - 3.8);
        this.economyIndex = Math.max(55, this.economyIndex - 0.5);
        for (let k = 0; k < Math.min(30, alive.length); k++) {
          const p = alive[Math.floor(this.rng() * alive.length)];
          p.happiness = Math.max(10, p.happiness - 3);
          const drain = Math.min(p.money, 140 + Math.round(this.rng() * 180));
          p.money -= drain;
          if (p.money < 100) p.debt += 180;
          if (p.employed && p.socialClass !== 'rich' && this.rng() < 0.025) {
            p.employed = false;
            this.addCitizenHistory(p, `Perdeu emprego para automação de ${st.name}`);
          }
        }
        if (this.state.aiTrust < 30 && this.rng() < 0.22) {
          const fine = Math.round(Math.min(Math.max(st.cashReserve, c.money) * 0.25, 45000));
          st.cashReserve = Math.max(0, st.cashReserve - fine);
          c.money = Math.max(0, c.money - Math.round(fine * 0.4));
          st.history.unshift(`${this.getFullDateStr()}: ⚖️ Multa de ${formatBRL(fine)} por danos sociais`);
          if (st.history.length > 14) st.history.pop();
          this.activeEvents.protesto = Math.max(this.activeEvents.protesto, 2);
          this.addCitizenHistory(c, `⚖️ Multado em ${formatBRL(fine)} por danos sociais da IA`);
          if (c.isVip) {
            this.logEvent(`📢 Revolta na cidade! Prefeitura multou ${st.name} em ${formatBRL(fine)} após queda na confiança das IAs (${Math.round(this.state.aiTrust)}%).`, 'bad', c.id, {
              caption: '⚖️ MULTA POR IA SOMBRIA',
              captionSub: `Protestos na Praça · Confiança na IA caiu para ${Math.round(this.state.aiTrust)}%`,
              captionColor: 'red',
              sfx: 'alert'
            });
          }
        }
        if (this.rng() < 0.35) {
          this.newspaperHeadline = `☠️ POLÊMICA IA: ${st.name} lucra alto mas gera demissões e revolta (Confiança ${Math.round(this.state.aiTrust)}%)`;
        }
      }
    }

    getCitizenCompanyInfo(citizenId) {
      const c = this.citizens[citizenId];
      if (!c) return null;

      // 1. Empresa de IA (Jogos / SaaS / IA Sombria)
      if (c.aiStartup) {
        const st = c.aiStartup;
        const tierNames = ['', 'Protótipo IA', 'Beta Viral', 'Startup de Sucesso', 'Estúdio Líder', 'Unicórnio IA'];
        const employees = (st.employeeIds || []).map(id => this.citizens[id]).filter(e => e && e.alive);
        const totalProps = (st.companyProperties || 0) + (c.propertiesOwned || 0);
        const rev = st.monthlyRev || 0;
        const exp = st.monthlyExpenses || 0;
        const profit = st.monthlyProfit ?? (rev - exp);
        const cash = Math.round(st.cashReserve ?? 0);
        const rep = Math.round(this.state && this.state.aiTrust !== undefined ? this.state.aiTrust : 68);
        const valuation = st.bankrupt ? 0 : Math.max(15000, Math.round(rev * 18 + totalProps * 95000 + Math.max(0, cash)));

        let statusText = '✅ Saudável', statusCls = 'good', healthScore = 78;
        if (st.bankrupt) { statusText = '💀 Falida'; statusCls = 'bad'; healthScore = 0; }
        else if (cash <= 0 && (st.lossStreak || 0) >= 2) { statusText = '🆘 Risco de Falência'; statusCls = 'bad'; healthScore = 18; }
        else if (profit < 0 || (st.alignment === 'evil' && rep < 30)) { statusText = '⚠️ Em Alerta'; statusCls = 'warn'; healthScore = 44; }
        else if (st.level >= 5 && profit > 15000) { statusText = '🦄 Unicórnio em Expansão'; statusCls = 'gold'; healthScore = 98; }
        else if (profit > 5000) { statusText = '🚀 Em Crescimento'; statusCls = 'good'; healthScore = 88; }

        return {
          isAI: true,
          ownerId: c.id,
          ownerName: c.fullName,
          name: st.name,
          sector: st.alignment === 'evil' ? 'Tecnologia / IA Sombria' : (st.kind === 'saas' ? 'Startup SaaS (IA)' : 'Estúdio de Jogos (IA)'),
          alignment: st.alignment,
          foundedYear: st.foundedYear || this.startYear,
          tierName: tierNames[st.level] || 'Startup IA',
          level: st.level,
          users: st.users || 0,
          userSharePct: Math.min(100, Math.round(((st.users || 0) / Math.max(1, this.aliveCount)) * 100)),
          monthlyRev: rev,
          monthlyExpenses: exp,
          monthlyProfit: profit,
          cashReserve: cash,
          valuation,
          companyProperties: st.companyProperties || 0,
          ownerProperties: c.propertiesOwned || 0,
          totalProperties: totalProps,
          employees,
          reputation: rep,
          healthScore,
          statusText,
          statusCls,
          bankrupt: !!st.bankrupt,
          history: st.history || []
        };
      }

      // 2. Empresa tradicional (Empresarios, Donos de Padaria/Comercio, ou donos de imoveis/negocios)
      const isBizOwner = c.propertiesOwned > 0 || /(empres|dono|comerc|diretor|padaria|fundador)/i.test(c.job || '');
      if (!isBizOwner) return null;

      if (!c.traditionalCompany) {
        c.traditionalCompany = {
          name: /padaria/i.test(c.job) ? `Padaria de ${c.name}` : (/comerc/i.test(c.job) ? `Comércio ${c.name}` : `Grupo ${c.fullName.split(' ')[1] || c.name}`),
          foundedYear: this.startYear,
          cashReserve: Math.round(Math.max(2000, c.money * 0.35)),
          companyProperties: 0,
          employeeIds: [],
          bankrupt: false,
          history: [`${this.getFullDateStr()}: Negócio registrado na cidade`]
        };
      }
      const tc = c.traditionalCompany;
      const employees = (tc.employeeIds || []).map(id => this.citizens[id]).filter(e => e && e.alive);
      const totalProps = (tc.companyProperties || 0) + (c.propertiesOwned || 0);
      const factor = this.economyIndex / 100;
      const rev = tc.bankrupt ? 0 : Math.round((c.salary * 1.45 + totalProps * 2800 + employees.length * 4600) * factor);
      const exp = tc.bankrupt ? 0 : Math.round(c.salary * 0.6 + totalProps * 650 + employees.reduce((s, e) => s + (e.salary || 2600), 0));
      const profit = rev - exp;
      const users = Math.min(980, Math.round(18 + totalProps * 26 + employees.length * 14 + c.traits.charisma * 0.5));
      const cash = Math.round(tc.cashReserve);
      const valuation = Math.max(10000, Math.round(rev * 12 + totalProps * 95000 + Math.max(0, cash)));
      const rep = Math.max(20, Math.min(100, Math.round(50 + c.traits.empathy * 0.4 + (this.economyIndex - 95) * 0.5)));

      let statusText = '✅ Saudável', statusCls = 'good', healthScore = 76;
      if (tc.bankrupt) { statusText = '💀 Falida'; statusCls = 'bad'; healthScore = 0; }
      else if (c.debt > rev * 6 || (profit < 0 && cash <= 0)) { statusText = '🆘 Risco de Falência'; statusCls = 'bad'; healthScore = 22; }
      else if (profit < 0 || this.economyIndex < 80) { statusText = '⚠️ Em Alerta'; statusCls = 'warn'; healthScore = 48; }
      else if (totalProps >= 3 && profit > 4000) { statusText = '🚀 Em Expansão'; statusCls = 'gold'; healthScore = 90; }

      return {
        isAI: false,
        ownerId: c.id,
        ownerName: c.fullName,
        name: tc.name,
        sector: c.job || 'Negócio Local',
        alignment: 'neutral',
        foundedYear: tc.foundedYear || this.startYear,
        tierName: totalProps >= 3 ? 'Rede Local' : 'Empresa Local',
        level: Math.min(5, 1 + totalProps),
        users,
        userSharePct: Math.min(100, Math.round((users / Math.max(1, this.aliveCount)) * 100)),
        monthlyRev: rev,
        monthlyExpenses: exp,
        monthlyProfit: profit,
        cashReserve: cash,
        valuation,
        companyProperties: tc.companyProperties || 0,
        ownerProperties: c.propertiesOwned || 0,
        totalProperties: totalProps,
        employees,
        reputation: rep,
        healthScore,
        statusText,
        statusCls,
        bankrupt: !!tc.bankrupt,
        history: tc.history || []
      };
    }

    executeCompanyAction(citizenId, action) {
      const c = this.citizens[citizenId];
      if (!c) return { ok: false, msg: 'Cidadão não encontrado' };
      const info = this.getCitizenCompanyInfo(citizenId);
      if (!info) return { ok: false, msg: 'Este cidadão não possui empresa' };
      const store = c.aiStartup || c.traditionalCompany;
      if (!store.employeeIds) store.employeeIds = [];
      if (!store.history) store.history = [];

      if (action === 'inject') {
        const amt = Math.min(20000, Math.round(c.money * 0.5));
        if (amt < 500) return { ok: false, msg: 'Saldo pessoal insuficiente para injetar capital.' };
        c.money -= amt;
        store.cashReserve = (store.cashReserve || 0) + amt;
        if (store.bankrupt && store.cashReserve >= 5000) {
          store.bankrupt = false;
          store.lossStreak = 0;
          store.history.unshift(`${this.getFullDateStr()}: ♻️ Reaberta com aporte de ${formatBRL(amt)}`);
        } else {
          store.history.unshift(`${this.getFullDateStr()}: 💵 Aporte de ${formatBRL(amt)} no caixa`);
        }
        this.spawnFloatText(c.x, c.z, `+${formatBRL(amt)} CAIXA`, '#4ade80');
        return { ok: true, msg: `Injetado ${formatBRL(amt)} no caixa de ${info.name}!` };
      }

      if (action === 'hire') {
        const candidate = this.citizens.find(p => p.alive && p.id !== c.id && p.age >= 18 && p.age < 62 && !p.employed && p.socialClass !== 'rich' && !store.employeeIds.includes(p.id))
          || this.citizens.find(p => p.alive && p.id !== c.id && p.age >= 18 && p.age < 62 && !p.employed && !store.employeeIds.includes(p.id))
          || this.citizens.find(p => p.alive && p.id !== c.id && p.age >= 18 && p.age < 62 && !p.isVip && p.socialClass !== 'rich' && !store.employeeIds.includes(p.id));
        if (!candidate) return { ok: false, msg: 'Nenhum candidato disponível na cidade.' };
        candidate.employed = true;
        candidate.job = info.isAI ? (info.sector.includes('SaaS') ? 'Dev IA (SaaS)' : 'Dev de Jogos IA') : `Funcionário ${info.name}`;
        candidate.salary = info.isAI ? Math.min(8500, Math.max(2400, Math.round(info.monthlyRev * 0.12))) : 2400;
        candidate.workX = c.workX; candidate.workZ = c.workZ; candidate.workPlaceName = info.name;
        store.employeeIds.push(candidate.id);
        if (store.jobsCreated !== undefined) store.jobsCreated++;
        store.history.unshift(`${this.getFullDateStr()}: 👥 Contratou ${candidate.fullName}`);
        this.addCitizenHistory(candidate, `Contratado por ${info.name} (${c.name})`);
        this.logEvent(`👥 ${info.name} (de ${c.name}) contratou ${candidate.fullName}!`, 'good', c.id);
        return { ok: true, msg: `${candidate.fullName} foi contratado(a) para ${info.name}!` };
      }

      if (action === 'buy_office') {
        const cost = 80000;
        const avail = (store.cashReserve || 0) + c.money;
        if (avail < cost) return { ok: false, msg: `Precisa de ${formatBRL(cost)} (caixa + saldo) para comprar nova sede.` };
        const fromCash = Math.min(store.cashReserve || 0, cost);
        store.cashReserve = (store.cashReserve || 0) - fromCash;
        c.money = Math.max(0, c.money - (cost - fromCash));
        store.companyProperties = (store.companyProperties || 0) + 1;
        store.history.unshift(`${this.getFullDateStr()}: 🏢 Comprou nova sede/imóvel (#${store.companyProperties})`);
        this.addCitizenHistory(c, `Empresa ${info.name} adquiriu sede/imóvel #${store.companyProperties}`);
        this.spawnFloatText(c.x, c.z, '🏢 NOVA SEDE!', '#f6c453');
        return { ok: true, msg: `${info.name} comprou uma nova sede/imóvel!` };
      }
      return { ok: false, msg: 'Ação desconhecida' };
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
        this.aiThinkTimer = simSpeed >= 20 ? 0.3 : 0.55;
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
          const rainMult = (this.weather === 'storm' || this.weather === 'rain') ? 1.25 : 1.0;
          const healthMult = c.needs.health < 45 ? 0.68 : 1.0;
          const spd = c.speed * moveScale * rainMult * healthMult * (isStrike ? 0.65 : 1.0);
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

    continueEndless() {
      this.finished = false;
      this.endlessMode = true;
      this.totalYears = 0;
      if (this.twin) {
        this.twin.finished = false;
        this.twin.endlessMode = true;
        this.twin.totalYears = 0;
      }
      this.logEvent(`♾️ Modo Contínuo ativado em ${this.getFullDateStr()}! A cidade segue evoluindo sem limite de tempo.`, 'gold');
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
        const prevEdge = (this.state.floodEdgeX !== undefined && this.activeEvents.enchente > 0) ? this.state.floodEdgeX : 42;
        const edgeX = Math.max(-18, prevEdge - 24); // Primeira onda invade ate x=18; novas ondas ate x=-18!
        this.activeEvents.enchente = 6;
        this.weather = 'storm';
        this.state.floodEdgeX = edgeX;
        let lostHomes = 0, deaths = 0, affected = 0;

        for (const c of alive) {
          const inZone = c.homeX >= edgeX || c.x >= edgeX;
          if (!inZone) continue;
          affected++;
          const deep = c.x >= edgeX + 10 || c.homeX >= edgeX + 10;
          const drownChance = c.isVip ? 0 : (deep ? (c.age > 55 || c.needs.health < 55 ? 0.26 : 0.14) : 0.05);
          if (this.rng() < drownChance) {
            c.alive = false;
            c.houseLost = true;
            deaths++;
            continue;
          }
          if (!c.houseLost && c.homeX >= edgeX) {
            c.houseLost = true;
            c.evicted = true;
            c.propertiesOwned = Math.max(0, c.propertiesOwned - 1);
            // Move morador desabrigado para abrigo no setor oeste (Escola/Centro alto)
            c.homeX = -36 + (this.rng() * 14 - 7);
            c.homeZ = (this.rng() * 24 - 12);
            lostHomes++;
            this.addCitizenHistory(c, '🌊 Perdeu a casa na enchente e foi para abrigo');
          }
          c.money = Math.max(0, c.money - (deep ? 2800 : 1400));
          c.debt += 1800;
          c.happiness = Math.max(8, c.happiness - 24);
          c.needs.health = Math.max(20, c.needs.health - 18);
          c.targetX = -34 + (this.rng() * 20 - 10);
          c.targetZ = (this.rng() * 42 - 21);
          c.waitTimer = 0;
          c.activity = '🌊 Fugindo da enchente!';
          this.setBubble(c, 'warn', 6);
        }

        this.state.floodDeaths = (this.state.floodDeaths || 0) + deaths;
        this.state.floodHomeless = (this.state.floodHomeless || 0) + lostHomes;
        this.economyIndex = Math.max(45, this.economyIndex - 9);
        this.spawnFloatText(Math.max(12, edgeX + 16), 0, `🌊 ${lostHomes} CASAS PERDIDAS · ${deaths} MORTOS`, '#38bdf8');
        this.logEvent(
          `🌊 ENCHENTE INVADE A CIDADE! Água avançou até X=${edgeX}: ${lostHomes} moradores perderam suas casas e ${deaths} morreram!`,
          'bad', null,
          {
            caption: '🌊 ÁGUA INVADIU A CIDADE!',
            captionSub: `${lostHomes} casas perdidas · ${deaths} mortes · ${affected} atingidos`,
            captionColor: 'cyan',
            focusPos: { x: Math.max(8, edgeX + 16), z: 0 },
            sfx: 'alert',
            phone: {
              header: '🚨 EMERGÊNCIA · ENCHENTE',
              headerClass: 'red',
              big: `${lostHomes} DESABRIGADOS`,
              sub: `Rio transbordou! ${deaths} mortes confirmadas. Moradores fogem para a zona oeste.`,
              btn: 'ACOMPANHAR'
            }
          }
        );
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
      } else if (evtId === 'toggle_ai_world') {
        this.state.aiWorldOn = !this.state.aiWorldOn; const on = this.state.aiWorldOn;
        if (this.state.aiTrust === undefined) this.state.aiTrust = 65;
        this.logEvent(on ? '🤖 Era das IAs ATIVADA na cidade! Moradores podem criar jogos, SaaS e automações.' : '🔒 Uso comercial de IAs foi RESTRITO na cidade!', on ? 'gold' : 'info', null, {
          caption: on ? '🤖 MUNDO DAS IAs ATIVO' : '🔒 IAs RESTRITAS', captionSub: on ? 'Startups de jogos, SaaS e ferramentas de IA ganham força' : 'Regulação freia projetos autônomos de IA', captionColor: on ? 'cyan' : 'gold', sfx: 'fanfare'
        });
      } else if (evtId === 'ai_good_boom') {
        this.state.aiWorldOn = true;
        this.state.aiTrust = Math.min(100, (this.state.aiTrust ?? 65) + 18);
        this.economyIndex = Math.min(150, this.economyIndex + 11);
        for (const c of alive) {
          c.happiness = Math.min(100, c.happiness + 10);
          if (c.aiStartup && c.aiStartup.alignment === 'good') { c.aiStartup.users = Math.min(980, c.aiStartup.users + 75); c.money += 18000; }
          if (!c.employed && c.age >= 18 && c.age < 60 && this.rng() < 0.14) { c.employed = true; c.job = 'Criador com IA'; c.salary = 3800; }
        }
        this.logEvent('✨ Boom de IAs Positivas! Jogos e SaaS criados por moradores geram empregos e renda.', 'good', null, {
          caption: '✨ BOOM DE IAs DO BEM', captionSub: 'Jogos, SaaS e educação com IA elevam economia e felicidade', captionColor: 'green', sfx: 'fanfare'
        });
      } else if (evtId === 'ai_dark_wave') {
        this.state.aiWorldOn = true;
        this.state.aiTrust = Math.max(5, (this.state.aiTrust ?? 65) - 25);
        this.economyIndex = Math.max(50, this.economyIndex - 10);
        for (const c of alive) {
          c.happiness = Math.max(10, c.happiness - 12);
          if (c.aiStartup && c.aiStartup.alignment === 'evil') { c.money += 35000; c.aiStartup.users = Math.min(980, c.aiStartup.users + 90); }
          else if (c.employed && c.socialClass !== 'rich' && this.rng() < 0.09) { c.employed = false; c.debt += 1200; this.setBubble(c, 'warn', 5); }
        }
        this.logEvent('☠️ Onda de IAs Sombrias! Deepfakes e automação predatória causam demissões e pânico.', 'bad', null, {
          caption: '☠️ CRISE DAS IAs SOMBRIAS', captionSub: 'Demissões em massa e apps manipuladores derrubam confiança', captionColor: 'red', sfx: 'alert'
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

    assignHomeByClass(socialClass = 'mid') {
      const targetZone = socialClass === 'rich' ? 'rich' : (socialClass === 'poor' ? 'poor' : 'mid');
      const pool = CITY_HOMES.filter(h => h.zone === targetZone);
      const list = pool.length ? pool : CITY_HOMES;
      return list[Math.floor(this.rng() * list.length)];
    }

    decideCitizenStrategy(c) {
      if (!c) return 'hard_worker';
      const ints = (c.goalProfile && c.goalProfile.intents) || [];
      const sc = this.scenarioId;

      if (sc === 'one_knows_water' || sc === 'water_end') {
        if (ints.includes('hoard_water')) {
          c.strategy = 'water_monopoly';
          c.strategyLabel = 'Monopolizar & Vender Água';
          return c.strategy;
        }
        if (ints.includes('private_well')) {
          c.strategy = 'private_well';
          c.strategyLabel = 'Poço Privado p/ Família';
          return c.strategy;
        }
        if (c.knowsRumor || c.isVip) {
          if (c.traits.greed >= c.traits.empathy + 8) {
            c.strategy = c.traits.greed > 78 && c.traits.empathy < 35 ? 'water_monopoly' : 'water_hoarder';
            c.strategyLabel = c.strategy === 'water_monopoly' ? 'Monopolizar & Vender Água' : 'Estocar Água & Vender na Seca';
          } else if (c.traits.empathy >= c.traits.greed + 10) {
            c.strategy = 'community_cistern';
            c.strategyLabel = 'Alertar & Construir Cisternas';
          } else if (c.traits.caution >= 62) {
            c.strategy = 'private_well';
            c.strategyLabel = 'Poço Privado p/ Família';
          } else if (c.traits.charisma >= 62) {
            c.strategy = 'water_speculator';
            c.strategyLabel = 'Negociar Caminhão-Pipa';
          } else {
            c.strategy = 'community_cistern';
            c.strategyLabel = 'Alertar & Construir Cisternas';
          }
          return c.strategy;
        }
      }

      if (sc === 'one_knows_meteor' || sc === 'meteor_10y' || sc === 'secret_prophet') {
        if (c.knowsRumor || c.isVip) {
          if (c.traits.greed >= 70 && c.traits.empathy < 45) {
            c.strategy = 'bunker_seller';
            c.strategyLabel = 'Vender Vagas / Lucrar na Crise';
          } else if (c.traits.empathy >= c.traits.greed - 10 && ints.includes('prophet')) {
            c.strategy = 'public_prophet';
            c.strategyLabel = 'Alertar Moradores e Salvar Vidas';
          } else if (c.traits.impulsivity > 68 && c.traits.caution < 45) {
            c.strategy = 'carpe_diem';
            c.strategyLabel = 'Curtir Tudo Antes do Fim';
          } else if (c.traits.caution >= 55) {
            c.strategy = 'secret_bunker';
            c.strategyLabel = 'Abrigo Privado em Silêncio';
          } else {
            c.strategy = 'crisis_investor';
            c.strategyLabel = 'Proteger Patrimônio na Crise';
          }
          return c.strategy;
        }
      }

      if (sc === 'knows_simulation' && (c.knowsRumor || c.isVip)) {
        if (c.traits.greed > 65) { c.strategy = 'glitch_exploiter'; c.strategyLabel = 'Explorar Glitches p/ Enriquecer'; }
        else { c.strategy = 'awakener'; c.strategyLabel = 'Despertar Cidade da Matrix'; }
        return c.strategy;
      }

      // Estrategias gerais ("mil meios de viver")
      if (ints.includes('ai_startup')) { c.strategy = 'ai_founder'; c.strategyLabel = 'Startup / Jogos com IA'; }
      else if (c.traits.greed > 68) { c.strategy = 'real_estate_baron'; c.strategyLabel = 'Investidor Imobiliário'; }
      else if (c.traits.charisma > 70) { c.strategy = 'small_biz'; c.strategyLabel = 'Empreendedor Local'; }
      else if (c.educationLevel < 3 && c.age < 36) { c.strategy = 'night_scholar'; c.strategyLabel = 'Estudar & Crescer na Carreira'; }
      else if (c.traits.empathy > 68) { c.strategy = 'community_leader'; c.strategyLabel = 'Família & Comunidade'; }
      else { c.strategy = 'hard_worker'; c.strategyLabel = 'Carreira & Reserva Própria'; }
      return c.strategy;
    }

    seedDisinformers(count = 20) {
      if (!this.state) this.state = {};
      this.state.disinfoEnabled = true;
      for (const c of this.citizens) {
        if (!c.alive) continue;
        if (c.knowsRumor) c.rumorStance = 'believer';
        else c.rumorStance = 'none';
      }
      const candidates = this.citizens
        .filter(c => c.alive && !c.isVip && !c.knowsRumor && c.age >= 18)
        .sort((a, b) => ((b.traits.charisma + b.traits.greed - b.traits.empathy) - (a.traits.charisma + a.traits.greed - a.traits.empathy)));
      let seeded = 0;
      const leaders = [];
      for (const c of candidates) {
        if (seeded >= count) break;
        c.rumorStance = 'disinformer';
        c.knowsRumor = false;
        this.addCitizenHistory(c, '🤡 Passou a espalhar que o alerta na cidade é mentira / fake news');
        if (leaders.length < 3) leaders.push(c.fullName);
        seeded++;
      }
      this.state.disinfoLeaders = leaders;
      return seeded;
    }

    getBeliefStats() {
      let believers = 0, doubters = 0, disinformers = 0, undecided = 0;
      for (const c of this.citizens) {
        if (!c.alive) continue;
        if (c.knowsRumor || c.rumorStance === 'believer') believers++;
        else if (c.rumorStance === 'disinformer') disinformers++;
        else if (c.rumorStance === 'doubter') doubters++;
        else undecided++;
      }
      return { believers, doubters, disinformers, undecided };
    }

    _getRumorEvidenceLevel() {
      const st = this.state || {};
      if (this.scenarioId === 'one_knows_water' || this.scenarioId === 'water_end') {
        const w = st.waterPct ?? 100;
        if (w >= 75) return 0.03;
        if (w >= 55) return 0.12;
        if (w >= 30) return 0.48;
        return 0.90;
      }
      if (this.scenarioId === 'secret_prophet') {
        if (st.crisisHit) return 0.96;
        return this.year >= 2030 ? 0.14 : 0.03;
      }
      if (this.scenarioId === 'one_knows_meteor') {
        const m = st.monthsLeft ?? 120;
        if (m <= 0) return 0.98;
        if (m <= 12) return 0.85;
        if (m <= 36) return 0.30;
        return 0.03;
      }
      if (this.scenarioId === 'knows_simulation') {
        return Math.min(0.85, Math.max(0.03, ((st.awarenessPct || 0) / 140) + ((st.glitchesFound || 0) * 0.006)));
      }
      if (this.scenarioId === 'one_knows_cure') {
        return Math.min(0.85, ((st.deaths || 0) / 45) + ((st.cured || 0) / 350));
      }
      if (this.scenarioId === 'time_travel') {
        return (this.activeEvents.pandemia > 0 || st.viralFame) ? 0.32 : 0.03;
      }
      return 0.10;
    }

    _handleRumorConversation(a, b) {
      const talkRumorA = a.knowsRumor || a.rumorStance === 'disinformer';
      const talkRumorB = b.knowsRumor || b.rumorStance === 'disinformer';
      if (!talkRumorA && !talkRumorB) return false;
      if (this.totalDays - (a.lastRumorDay || -20) < 10 || this.totalDays - (b.lastRumorDay || -20) < 10) return false;
      if (this.rng() > 0.36) return false;

      a.lastRumorDay = this.totalDays;
      b.lastRumorDay = this.totalDays;
      const ev = this._getRumorEvidenceLevel();

      // 1. Mentiroso / Fake News tenta convencer o outro de que e golpe/loucura
      const tryDisinfo = (liar, target) => {
        if (target.isVip || target.rumorStance === 'disinformer') return false;
        if (target.rumorStance === 'none') {
          if (this.rng() < Math.min(0.78, 0.45 + liar.traits.charisma / 260)) {
            target.rumorStance = 'doubter';
            target.knowsRumor = false;
            target.activity = `🤡 Acredita na mentira de ${liar.name}`;
            this.setBubble(target, 'warn', 3.5);
            if (target.traits.empathy < 32 && target.traits.greed > 65 && this.rng() < 0.14) {
              target.rumorStance = 'disinformer';
              this.addCitizenHistory(target, `🤡 Passou a espalhar mentiras após ouvir ${liar.name}`);
            }
            return true;
          }
        } else if ((target.knowsRumor || target.rumorStance === 'believer') && ev < 0.45) {
          if (this.rng() < 0.25 * (1 - ev)) {
            target.knowsRumor = false;
            target.rumorStance = 'doubter';
            target.activity = `🤨 Voltou a duvidar após papo com ${liar.name}`;
            this.setBubble(target, 'question', 3.5);
            this.addCitizenHistory(target, `🤨 Desistiu de acreditar após fake news de ${liar.name}`);
            return true;
          }
        }
        return false;
      };

      if (a.rumorStance === 'disinformer' && b.rumorStance !== 'disinformer') {
        if (tryDisinfo(a, b)) return true;
      }
      if (b.rumorStance === 'disinformer' && a.rumorStance !== 'disinformer') {
        if (tryDisinfo(b, a)) return true;
      }

      // 2. Crente tenta convencer morador comum ou cetico
      const tryConvince = (speaker, listener) => {
        if (listener.knowsRumor || listener.rumorStance === 'disinformer') return false;
        let chance = 0.018 + ev * 0.30 + (speaker.isVip ? 0.035 : 0) + speaker.traits.charisma / 1400;
        if (listener.traits.caution > 62) chance += 0.025;
        if (listener.rumorStance === 'doubter') chance *= 0.24; // ja foi vacinado pela duvida/mentira!
        chance = Math.max(0.005, Math.min(0.65, chance));

        if (this.rng() < chance) {
          listener.knowsRumor = true;
          listener.rumorStance = 'believer';
          this.decideCitizenStrategy(listener);
          if (listener.strategyLabel) this.addCitizenHistory(listener, `🧠 Adotou plano próprio: ${listener.strategyLabel}`);
          const rumorMsg = this.scenarioId === 'knows_simulation' ? `👁️ Despertou ouvindo ${speaker.name}`
            : (this.scenarioId === 'one_knows_meteor' ? `☄️ Passou a acreditar no meteoro (${speaker.name})`
              : (this.scenarioId === 'one_knows_water' ? `💧 Acreditou na seca (${speaker.name})`
                : `🗣️ Passou a acreditar em ${speaker.name}`));
          listener.activity = rumorMsg;
          this.setBubble(listener, 'question', 3.2);
          return true;
        } else {
          // Maioria nao acredita de primeira e vira cetico (ou espalhador de fake news!)
          if (listener.rumorStance === 'none' && this.rng() < 0.68) {
            listener.rumorStance = (listener.traits.empathy < 28 && listener.traits.greed > 68 && this.rng() < 0.15) ? 'disinformer' : 'doubter';
          }
          listener.activity = listener.rumorStance === 'disinformer'
            ? `🤡 Chamou ${speaker.name} de mentiroso`
            : `🤨 Duvidou da história de ${speaker.name}`;
          speaker.activity = `😔 Ninguém deu ouvidos para ${speaker.name}`;
          this.setBubble(listener, 'warn', 2.8);
          return true;
        }
      };

      if (a.knowsRumor && !b.knowsRumor) return tryConvince(a, b);
      if (b.knowsRumor && !a.knowsRumor) return tryConvince(b, a);
      return false;
    }

    _stepDisinfoMonthly() {
      const ev = this._getRumorEvidenceLevel();
      const disinformers = this.citizens.filter(c => c.alive && c.rumorStance === 'disinformer');
      // Enquanto ha pouca prova, mentirosos convencem moradores e fazem gente voltar atras
      if (disinformers.length > 0 && ev < 0.55) {
        const saboBudget = Math.min(18, Math.max(3, Math.round(disinformers.length * 0.45 * (1 - ev))));
        let sabo = 0;
        for (const c of this.citizens) {
          if (sabo >= saboBudget) break;
          if (!c.alive || c.isVip) continue;
          if (c.rumorStance === 'none' && this.rng() < 0.04) {
            c.rumorStance = 'doubter';
            sabo++;
          } else if (c.knowsRumor && c.traits.caution < 72 && this.rng() < 0.07 * (1 - ev)) {
            c.knowsRumor = false;
            c.rumorStance = 'doubter';
            sabo++;
          }
        }
      }
      // Quando a prova concreta explode (ex: seca <30%, meteoro visivel, crise de 2031), parte acorda!
      if (ev >= 0.72) {
        let woke = 0;
        for (const c of this.citizens) {
          if (woke >= 25) break;
          if (!c.alive || c.knowsRumor) continue;
          if (c.rumorStance === 'disinformer' && this.rng() < 0.12) {
            c.rumorStance = 'doubter';
          } else if (c.rumorStance !== 'disinformer' && this.rng() < 0.08) {
            c.knowsRumor = true; c.rumorStance = 'believer'; woke++;
          }
        }
      }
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

  window.MiniSoc.sim = {
    CitySimulation,
    createRNG,
    formatBRL,
    ROAD_LINES,
    MONTHS_PT,
    PLACES,
    assignWorkplace,
    PRESET_GOAL_TEXTS,
    parseLifeGoal,
    evaluateCitizenGoal
  };
})();
