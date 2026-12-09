(function () {
  window.MiniSoc = window.MiniSoc || {};
  function fmt(v) { return window.MiniSoc.sim.formatBRL(v); }

  function getRealBTCPriceBRL(monthIdx) {
    const pts = [
      [0, 3200], [5, 8500], [9, 22000], [11, 66000], [14, 32000],
      [24, 15000], [30, 42000], [38, 30000], [45, 95000], [50, 310000],
      [58, 380000], [64, 160000], [70, 85000], [78, 145000], [88, 340000],
      [95, 650000], [105, 678000], [115, 640000], [118, 508000], [120, 495000]
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      const [m0, p0] = pts[i], [m1, p1] = pts[i + 1];
      if (monthIdx >= m0 && monthIdx <= m1) return p0 + (p1 - p0) * ((monthIdx - m0) / (m1 - m0));
    }
    return 500000;
  }

  // =========================================================================
  // CENARIO 1: VOLTOU 10 ANOS NO TEMPO (VIDEO 1)
  // =========================================================================
  const timeTravelScenario = {
    id: 'time_travel', badge: 'VOLTOU 10 ANOS NO TEMPO', defaultView: '3d', showLifeBars: false, handlesOwnEconomy: false,
    init(sim) {
      sim.startYear = 2017; sim.year = 2017; sim.month = 0; sim.day = 1; sim.totalYears = 10;
      const mateus = sim.citizens[0];
      Object.assign(mateus, { name: 'Mateus', fullName: 'Mateus Oliveira', age: 25, job: 'Garçom num restaurante', employed: true, salary: 1550, money: 1522, investments: 0, debt: 0, happiness: 55, archId: 0, isVip: true, vipTag: 'MATEUS', vipColor: '#f6c453', x: -8, z: 12, homeX: -14, homeZ: 16, workX: -2, workZ: 4, workPlaceName: 'Restaurante Praça' });
      const teresa = sim.citizens[1];
      Object.assign(teresa, { name: 'Teresa', fullName: 'Teresa Oliveira', age: 48, isFemale: true, job: 'Dona de casa', debt: 11000, archId: 3, isVip: true, vipTag: 'Teresa', vipColor: '#3ddc84', x: -12, z: 14, homeX: -14, homeZ: 16 });
      const diego = sim.citizens[2];
      Object.assign(diego, { name: 'Diego', fullName: 'Diego Oliveira', age: 8, job: 'Estudante', archId: 4, isVip: true, vipTag: 'Diego', vipColor: '#4da3ff', x: -10, z: 16, homeX: -14, homeZ: 16 });
      const davi = sim.citizens[3];
      Object.assign(davi, { name: 'Davi', fullName: 'Davi Ferreira', age: 26, job: 'Entregador', isVip: true, vipTag: 'Davi', vipColor: '#cbd5e1', bestFriendId: 0 });
      mateus.bestFriendId = davi.id;
      const antonia = sim.citizens[4];
      Object.assign(antonia, { name: 'Antônia', fullName: 'Antônia Souza', age: 37, isFemale: true, job: 'Vendedora', isVip: true, vipTag: 'Antônia', vipColor: '#f45ca8' });

      sim.vips = { mateus, teresa, diego, davi, antonia };
      const pGreed = 35 + Math.round(sim.rng() * 60), pCaution = 20 + Math.round(sim.rng() * 70), pEmpathy = 30 + Math.round(sim.rng() * 65), pTalkative = 25 + Math.round(sim.rng() * 70);
      mateus.traits.greed = pGreed; mateus.traits.caution = pCaution; mateus.traits.empathy = pEmpathy;
      sim.setCitizenGoal(mateus.id, 'Usar memórias do futuro para ficar milionário (R$ 1 milhão) e salvar a família', 'rich', 'strict');
      sim.setCitizenGoal(teresa.id, 'Quitar dívidas de R$ 11 mil e cuidar da saúde', 'survive', 'balanced');

      sim.state = {
        monthIdx: 0, btcOwned: 0, btcPrice: 3200, magaluShares: 0, magaluValue: 0, predictionsValidPct: 100, failedPredictions: 0,
        believers: 0, knowSecret: 0, savedMom: false, momAlive: true, savedDavi: false, antoniaKnows: false,
        declaredTaxes: pCaution > 42, quitJob: false, hasCar: false, carValue: 0, postedVideo: false, viralFame: false,
        sentWHOEmail: false, metSabrina: false, sabrinaStatus: 'lembra do rosto', betAccountLimited: false,
        peakNetWorth: 1522, btcDiverged: false, talkative: pTalkative, housing: 'com a mãe', diegoPrivateSchool: false, children: 0
      };
      sim.logEvent(`⏳ Mateus (25, garçom) acorda em 01/01/2017 lembrando dos próximos 10 anos! Ganância ${pGreed}, Cautela ${pCaution}, Empatia ${pEmpathy}.`, 'gold', mateus.id, {
        caption: 'VOLTOU 10 ANOS NO TEMPO', captionSub: 'Mateus acorda em Jan/2017 com R$ 1.522 e uma moto', sfx: 'fanfare'
      });
      sim.addCitizenHistory(mateus, 'Acordou em 2017 lembrando do futuro (2017-2026)');
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state, m = st.monthIdx, { mateus, teresa, diego, davi, antonia } = sim.vips;
      if (isNewYear) {
        mateus.age++; if (st.momAlive) teresa.age++; diego.age++;
        for (const c of sim.citizens) if (c.alive && c.id > 2) c.age++;
      }

      let btcPrice = getRealBTCPriceBRL(m);
      if (st.btcDiverged) btcPrice *= 0.42;
      st.btcPrice = btcPrice;
      if (st.magaluShares > 0) {
        const magMult = m < 45 ? (1 + (m / 45) * 26.5) : Math.max(0.8, 27.5 * Math.pow(0.945, m - 45));
        st.magaluValue = Math.round(st.magaluShares * magMult);
      }
      if (!st.quitJob && !mateus.employed) mateus.money += mateus.salary;

      if (st.antoniaKnows || st.viralFame) {
        const gossipers = sim.citizens.filter(c => c.alive && c.knowsRumor && c.id > 4).length;
        st.knowSecret = Math.max(st.knowSecret, (st.antoniaKnows ? 1 : 0) + Math.floor(gossipers * 0.25));
      }

      if (m === 0) {
        const loan = mateus.traits.greed > 45 ? 13000 : 5000;
        mateus.money += 6500 + loan; mateus.debt += loan;
        const btcToBuy = Math.floor((mateus.money - 2500) / btcPrice);
        if (btcToBuy > 0) { mateus.money -= btcToBuy * btcPrice; st.btcOwned += btcToBuy; }
        st.magaluShares = 2000; st.magaluValue = 2000; mateus.money = Math.max(200, mateus.money - 2000);
        sim.setBubble(mateus, 'money', 6); mateus.celebrateTimer = 3;
        sim.spawnFloatText(mateus.x, mateus.z, `+${btcToBuy} BITCOINS`, '#4ade80');
        sim.addCitizenHistory(mateus, `Vendeu a moto e comprou ${btcToBuy} BTC`);
        sim.logEvent(`₿ Mateus vende a moto, pega ${fmt(loan)} no banco e compra ${btcToBuy} Bitcoins a ${fmt(btcPrice)} + R$ 2 mil em Magalu!`, 'good', mateus.id, {
          caption: `COMPROU ${btcToBuy} BITCOINS`, captionSub: `Preço: ${fmt(btcPrice)} cada · Vendeu a moto`, captionColor: 'green', sfx: 'coin',
          phone: { header: '₿ CORRETORA', headerClass: 'green', big: `${btcToBuy} BITCOINS`, sub: `Preço: ${fmt(btcPrice)} cada · Comprado com sucesso!`, btn: 'COMPRADO ✔' }
        });
      }
      if (m === 10 && mateus.traits.empathy > 35) {
        st.savedMom = true; st.predictionsValidPct = Math.max(40, st.predictionsValidPct - 8);
        teresa.targetX = 12; teresa.targetZ = -7; teresa.waitTimer = 0;
        sim.setBubble(teresa, 'health', 6); sim.setBubble(mateus, 'heart', 5);
        sim.addCitizenHistory(teresa, 'Fez check-up cardiológico preventivo');
        sim.logEvent('🏥 Mateus leva a mãe Teresa no check-up (pressão 18x11). Primeira mudança no futuro!', 'good', teresa.id, {
          caption: 'LEVOU A MÃE AO MÉDICO', captionSub: 'Pressão 18x11 · Futuro começa a mudar (-8%)', captionColor: 'cyan', sfx: 'pop'
        });
      }
      if (m === 11 && st.btcOwned > 0) {
        const gross = st.btcOwned * (btcPrice * 0.84), tax = st.declaredTaxes ? gross * 0.15 : 0;
        mateus.money += (gross - tax); mateus.debt = 0; st.btcOwned = 0;
        sim.setBubble(mateus, 'money', 6); mateus.celebrateTimer = 3.5;
        sim.spawnFloatText(mateus.x, mateus.z, `+${fmt(gross - tax)}`, '#4ade80');
        sim.addCitizenHistory(mateus, `Vendeu Bitcoins por ${fmt(gross)}`);
        sim.logEvent(`💰 Mateus vende os Bitcoins antes do topo: ${fmt(gross)}! ${st.declaredTaxes ? `Declara tudo e paga ${fmt(tax)} de imposto.` : 'Não declara à Receita!'}`, 'good', mateus.id, {
          caption: `VENDEU TUDO: ${fmt(gross)}`, captionSub: st.declaredTaxes ? `Pagou ${fmt(tax)} de imposto` : 'Não declarou o lucro!', captionColor: 'green', sfx: 'coin',
          phone: { header: '₿ CORRETORA', headerClass: 'green', big: fmt(gross), sub: 'Venda 2 semanas antes do pico de R$ 66 mil!', btn: 'VENDIDO ✔' }
        });
      }
      if (m === 12) {
        if (mateus.money > 15000) { mateus.money -= 11000; teresa.debt = 0; sim.spawnFloatText(teresa.x, teresa.z, 'DÍVIDA PAGA!', '#4ade80'); }
        if (mateus.traits.empathy > 40) {
          st.savedDavi = true; st.predictionsValidPct = Math.max(40, st.predictionsValidPct - 7); sim.setBubble(davi, 'warn', 5);
          sim.addCitizenHistory(davi, 'Vendeu a moto por conselho de Mateus');
          sim.logEvent('🏍️ Mateus paga dívida da mãe e convence o melhor amigo Davi a vender a moto antes do acidente!', 'good', mateus.id, {
            caption: 'PAGOU A DÍVIDA E SALVOU O AMIGO', captionSub: 'Davi vende a moto · Futuro muda mais', captionColor: 'green', sfx: 'pop'
          });
        }
      }
      if (m === 14 && st.talkative > 35) {
        st.antoniaKnows = true; st.knowSecret = 1; st.believers = 1; antonia.knowsRumor = true;
        st.predictionsValidPct = Math.max(38, st.predictionsValidPct - 10);
        sim.setBubble(antonia, 'question', 6);
        sim.addCitizenHistory(antonia, 'Descobriu o segredo de Mateus e começou a copiar');
        sim.logEvent('🤫 Antônia (37) desconfia do enriquecimento rápido. Mateus conta o segredo e ela espalha fofoca pela cidade!', 'pink', antonia.id, {
          caption: 'CONTOU O SEGREDO!', captionSub: `Antônia acredita · Previsões: ${st.predictionsValidPct}%`, captionColor: 'gold', sfx: 'pop'
        });
      }
      if (m === 16) sim.triggerDirectorEvent('greve');
      if (m === 17 && !st.betAccountLimited) {
        const okCopa = sim.rng() * 100 < st.predictionsValidPct, betAmt = Math.min(mateus.money * 0.25, 45000);
        if (okCopa) {
          const prize = betAmt * 11; mateus.money += prize; st.betAccountLimited = true; mateus.celebrateTimer = 4;
          sim.setBubble(mateus, 'trophy', 6); sim.spawnFloatText(mateus.x, mateus.z, `+${fmt(prize)}`, '#ffe14d');
          sim.logEvent(`⚽ Copa 2018! Acerta Bélgica 2x1 Brasil e França campeã (+${fmt(prize)}). Site limita a conta!`, 'gold', mateus.id, {
            caption: `BÉLGICA 2x1 · +${fmt(prize)}`, captionSub: 'Site de apostas limita a conta de Mateus!', captionColor: 'gold', sfx: 'fanfare',
            phone: { header: '⚽ APOSTAS', headerClass: 'blue', big: 'BÉLGICA 2 x 1', sub: `Prêmio: ${fmt(prize)} · Conta limitada!`, btn: 'CONTA LIMITADA 🚫' }
          });
        } else { mateus.money = Math.max(0, mateus.money - betAmt); st.failedPredictions++; sim.logEvent(`❌ Copa 2018 divergiu! Perde ${fmt(betAmt)}.`, 'bad', mateus.id); }
      }
      if (m === 21 && mateus.money > 250000) {
        st.quitJob = true; mateus.job = 'Investidor'; mateus.workPlaceName = 'Casa / Mercado';
        sim.addCitizenHistory(mateus, 'Pediu demissão do restaurante');
        sim.logEvent('💼 Mateus pede demissão com ' + fmt(mateus.money) + '.', 'good', mateus.id);
      }
      if (m === 24 && mateus.money > 60000) {
        const invest = mateus.money * 0.78, qty = invest / btcPrice; mateus.money -= invest; st.btcOwned += qty;
        sim.spawnFloatText(mateus.x, mateus.z, `+${Math.round(qty)} BTC`, '#4ade80');
        sim.logEvent(`₿ Fundo do Bitcoin (${fmt(btcPrice)}): Mateus investe ${fmt(invest)} (${qty.toFixed(1)} BTC)!`, 'good', mateus.id, {
          caption: `COMPROU ${Math.round(qty)} BITCOINS`, captionSub: `No fundo de Jan/2019 a ${fmt(btcPrice)}`, captionColor: 'green', sfx: 'coin'
        });
      }
      if (m === 25 && st.antoniaKnows) {
        if (!st.declaredTaxes) {
          mateus.money = Math.max(0, mateus.money - 79000); mateus.happiness = Math.max(20, mateus.happiness - 14);
          sim.logEvent('🚨 Denúncia anônima! Receita Federal autua Mateus em R$ 79 mil por não declarar!', 'bad', mateus.id, {
            caption: '🚨 RECEITA FEDERAL: MULTA', captionSub: 'Denúncia anônima · Pagou R$ 79 mil', captionColor: 'red', sfx: 'alert'
          });
        } else {
          sim.logEvent('📄 Antônia denuncia à Receita. Como Mateus declarou tudo, o caso é arquivado!', 'good', mateus.id, {
            caption: 'DENÚNCIA ARQUIVADA ✔', captionSub: 'Mateus declarou tudo corretamente', captionColor: 'green', sfx: 'pop'
          });
        }
        st.diegoPrivateSchool = true;
      }
      if (m === 27) {
        if (st.savedMom) {
          sim.setBubble(teresa, 'heart', 6); mateus.happiness = Math.min(100, mateus.happiness + 8);
          sim.logEvent('💚 Chega o dia do AVC de Teresa — e nada acontece! Ela está bem.', 'good', teresa.id, {
            caption: '💚 ELA ESTÁ BEM!', captionSub: 'O AVC da mãe foi evitado · Mateus vira milionário', captionColor: 'green', sfx: 'fanfare'
          });
        } else { st.momAlive = false; teresa.alive = false; mateus.happiness = Math.max(10, mateus.happiness - 25); sim.logEvent('💔 Teresa sofre um AVC e não resiste.', 'bad', mateus.id); }
      }
      if (m === 30) {
        if (st.talkative > 38) {
          st.postedVideo = true; st.predictionsValidPct = Math.max(35, st.predictionsValidPct - 7);
          let initBelievers = 0;
          for (let i = 5; i < 245 && i < sim.citizens.length; i++) {
            const cz = sim.citizens[i];
            if (cz.traits.caution > 78 && cz.traits.empathy > 60 && initBelievers < 12) {
              cz.knowsRumor = true; cz.rumorStance = 'believer'; initBelievers++;
            } else if (cz.traits.empathy < 35 && cz.traits.charisma > 55) {
              cz.knowsRumor = false; cz.rumorStance = 'disinformer';
            } else {
              cz.knowsRumor = false; cz.rumorStance = 'doubter';
            }
          }
          st.believers = initBelievers;
          sim.logEvent(`📹 Mateus grava vídeo: "Em março um vírus vai parar o mundo!" 240 vizinhos assistem — quase todos duvidam e caçoam (só ${initBelievers} acreditaram).`, 'gold', mateus.id, {
            caption: 'GRAVOU VÍDEO DA PANDEMIA', captionSub: `240 assistiram · maioria riu (só ${initBelievers} acreditaram)`, captionColor: 'gold', sfx: 'phone',
            phone: { header: '▶ VÍDEOS', headerClass: 'red', big: '🔴 REC 00:15', sub: '"Em março um vírus vai parar o mundo. Comprem álcool em gel!"', btn: 'POSTADO' }
          });
        } else if (mateus.traits.empathy > 75) {
          st.sentWHOEmail = true;
          sim.logEvent('📧 Mateus envia e-mail urgente para a OMS avisando da pandemia. Ninguém responde.', 'info', mateus.id);
        }
      }
      if (m === 31) sim.triggerDirectorEvent('enchente');
      if (m === 32) {
        sim.triggerDirectorEvent('show_praca');
        if (sim.rng() * 100 < st.predictionsValidPct) {
          st.metSabrina = true;
          if (mateus.traits.greed > 70) {
            st.sabrinaStatus = 'terminou ("outra pessoa")'; mateus.happiness = Math.max(25, mateus.happiness - 10);
            sim.logEvent('💔 Reencontra Sabrina no show, mas ela termina: "Você virou outra pessoa."', 'bad', mateus.id, {
              caption: '"VOCÊ VIROU OUTRA PESSOA"', captionSub: 'Sabrina se afasta de Mateus', captionColor: 'red', sfx: 'alert'
            });
          } else {
            st.sabrinaStatus = 'esposa ❤️'; st.children = 2; mateus.happiness = Math.min(100, mateus.happiness + 24);
            const sabrina = sim.citizens[15];
            if (sabrina) { sabrina.name = 'Sabrina'; sabrina.fullName = 'Sabrina Mendes'; sabrina.isFemale = true; sabrina.isVip = true; sabrina.vipTag = 'Sabrina ❤️'; sabrina.partnerId = mateus.id; mateus.partnerId = sabrina.id; mateus.married = true; sabrina.married = true; }
            sim.logEvent('❤️ Mateus reencontra Sabrina no show de pagode e reconstrói a família!', 'good', mateus.id, {
              caption: '❤️ REENCONTROU SABRINA', captionSub: 'Casaram e construíram família feliz', captionColor: 'green', sfx: 'fanfare'
            });
          }
        } else {
          st.sabrinaStatus = 'nem apareceu'; st.failedPredictions++; mateus.happiness = Math.max(20, mateus.happiness - 16);
          sim.logEvent('💔 Show de pagode na praça: Sabrina nem aparece. Primeira lembrança pessoal apagada.', 'bad', mateus.id, {
            caption: 'SABRINA NEM APARECEU', captionSub: 'A 1ª lembrança que falhou foi a da própria vida', captionColor: 'red', sfx: 'alert'
          });
        }
      }
      if (m === 38) {
        sim.triggerDirectorEvent('pandemia');
        if (st.postedVideo) {
          st.viralFame = true; st.believers = 95 + Math.floor(sim.rng() * 55); st.knowSecret = st.believers + 18;
          for (let i = 10; i < 45; i++) { sim.citizens[i].targetX = mateus.x + (sim.rng() * 8 - 4); sim.citizens[i].targetZ = mateus.z + (sim.rng() * 8 - 4); sim.citizens[i].waitTimer = 0; }
          sim.logEvent(`🔥 O vídeo de Mateus viraliza! ${st.believers} moradores passam a acreditar nele.`, 'gold', mateus.id, {
            caption: 'VÍDEO VIRALIZOU! 🔥', captionSub: `${st.believers} acreditam nele · Jornalistas na porta`, captionColor: 'gold', sfx: 'fanfare',
            phone: { header: '▶ VÍDEOS VIRAIS', headerClass: 'pink', big: '85 MIL VIEWS', sub: '"O RAPAZ QUE PREVIU A PANDEMIA"', btn: 'EM ALTA 🔥' }
          });
        }
        if (mateus.money > 35000) { const buy = Math.min(mateus.money * 0.6, 90000); st.btcOwned += buy / btcPrice; mateus.money -= buy; }
      }
      if (m === 40 && st.viralFame) {
        const lost = Math.round(st.believers * 0.34); st.believers = Math.max(12, st.believers - lost);
        sim.logEvent(`🎱 Cobram números da Mega da Virada. Ele não decorou — ${lost} deixam de acreditar.`, 'info', mateus.id);
      }
      if (m === 58 && st.btcOwned > 0) {
        st.hasCar = true; st.carValue = 200000;
        if (sim.rng() < mateus.traits.caution / 160) {
          const sold = st.btcOwned * btcPrice; mateus.money += sold - st.carValue; st.btcOwned = 0;
          sim.logEvent(`💎 Mateus lembra a data do topo de Nov/2021 e realiza ${fmt(sold)}!`, 'good', mateus.id, {
            caption: `VENDEU NO TOPO: ${fmt(sold)}`, captionSub: 'BTC a R$ 380 mil · Acertou o timing!', captionColor: 'green', sfx: 'coin'
          });
        } else {
          mateus.money = Math.max(0, mateus.money - 50000);
          sim.logEvent('🤔 Nov/2021: Bitcoin bate R$ 380 mil, mas Mateus esquece a data do topo! Não vende.', 'gold', mateus.id, {
            caption: 'ESQUECEU A DATA DO TOPO!', captionSub: 'Segura tudo com BTC a R$ 380 mil · Compra carro', captionColor: 'gold', sfx: 'phone',
            phone: { header: '₿ BITCOIN', headerClass: 'red', big: 'NÃO VENDE', sub: 'R$ 380 mil — Não lembrava o mês exato!', btn: 'SEGURAR' }
          });
        }
      }
      if (m === 70 && st.btcOwned > 5) {
        sim.setBubble(mateus, 'debt', 6);
        sim.logEvent('📉 Corretora FTX quebra! Bitcoin despenca para R$ 85 mil!', 'bad', mateus.id, {
          caption: '📉 CRASH DA FTX', captionSub: 'Bitcoin cai para R$ 85 mil · Patrimônio despenca!', captionColor: 'red', sfx: 'alert'
        });
      }
      if (m === 71) {
        if (sim.rng() * 100 >= st.predictionsValidPct) {
          st.failedPredictions++; st.predictionsValidPct = Math.max(35, st.predictionsValidPct - 7);
          sim.logEvent('⚽ Copa do Qatar: A Argentina NÃO é campeã neste mundo!', 'bad', mateus.id, {
            caption: 'ARGENTINA NÃO É CAMPEÃ!', captionSub: `Apenas ${st.predictionsValidPct}% das previsões ainda valem`, captionColor: 'red', sfx: 'alert'
          });
        }
      }
      if (m === 95) {
        if (st.predictionsValidPct < 50 && sim.rng() < 0.35) { st.btcDiverged = true; st.failedPredictions++; sim.logEvent('🦋 Efeito Borboleta! Neste mundo o Bitcoin cai em 2024!', 'bad', mateus.id); }
        else if (st.btcOwned > 0) {
          mateus.celebrateTimer = 3.5; sim.setBubble(mateus, 'money', 5);
          sim.logEvent('🚀 Dez/2024: Bitcoin supera R$ 650 mil! Patrimônio volta às alturas.', 'good', mateus.id, {
            caption: '🚀 BITCOIN: R$ 650 MIL', captionSub: 'Patrimônio de Mateus dispara!', captionColor: 'green', sfx: 'coin'
          });
        }
      }

      const invTotal = Math.round(st.btcOwned * st.btcPrice + st.magaluValue);
      mateus.investments = invTotal;
      const netWorth = Math.round(mateus.money + invTotal + st.carValue - mateus.debt);
      if (netWorth > st.peakNetWorth) st.peakNetWorth = netWorth;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: Math.max(0, netWorth), secondary: st.predictionsValidPct });
      st.monthIdx++;
    },
    getHUD(sim) {
      const st = sim.state, { mateus, teresa, diego } = sim.vips;
      const inv = Math.round(st.btcOwned * st.btcPrice + st.magaluValue);
      const net = Math.round(mateus.money + inv + st.carValue - mateus.debt);
      const yearsLeft = Math.max(0, 10 - Math.floor(st.monthIdx / 12));
      return {
        dateMain: sim.getDateLabel(),
        dateSub: `MATEUS, ${mateus.age} ANOS · ${yearsLeft > 0 ? `LEMBRA DOS PRÓXIMOS ${yearsLeft} ANOS` : 'CHEGOU AO DIA EM QUE VOLTOU'}`,
        rightTitle: 'A VIDA DE MATEUS',
        rightRows: [
          { label: 'agora', val: mateus.activity.replace(/^[^\wÀ-ú]+/, '').slice(0, 22), color: '#38bdf8' },
          { label: 'trabalho', val: mateus.job, color: '#4da3ff' },
          { label: 'a mãe', val: st.momAlive ? `${teresa.age} anos ${st.savedMom ? '✓' : ''}` : 'faleceu', color: st.momAlive ? '#3ddc84' : '#ff5c6c' },
          { label: 'o irmão', val: `${diego.age} anos${st.diegoPrivateSchool ? ' · escola' : ''}`, color: '#4da3ff' },
          { label: 'Sabrina', val: st.sabrinaStatus, color: '#f45ca8' },
          { label: 'investido em', val: st.btcOwned > 0 ? 'Bitcoin, Magalu' : 'Renda fixa, Magalu', color: '#f6c453' },
          st.hasCar ? { label: 'carro', val: fmt(st.carValue), color: '#cbd5e1' } : null,
          st.viralFame ? { badge: '"o rapaz que previu a pandemia"', cls: 'gold' } : null,
          sim.activeEvents.pandemia > 0 ? { badge: 'PANDEMIA ATIVA', cls: 'alert' } : null
        ].filter(Boolean),
        kpis: [
          { title: 'PATRIMÔNIO', val: fmt(net), sub: st.quitJob ? 'não trabalha mais' : 'salário + investimentos', cls: 'gold' },
          { title: 'ACREDITAM NELE', val: `${st.believers}`, sub: `sabem/fofoca: ${st.knowSecret}`, cls: '' },
          { title: 'PREVISÕES QUE VALEM', val: `${st.predictionsValidPct}%`, sub: `${st.failedPredictions} falhas`, cls: st.predictionsValidPct < 70 ? 'red' : 'green' },
          { title: 'FELICIDADE', val: `${mateus.happiness}/100`, sub: `pico: ${fmt(st.peakNetWorth)}`, cls: mateus.happiness >= 65 ? 'green' : '' },
          { title: 'EM INVESTIMENTOS', val: fmt(inv), sub: `BTC: ${fmt(st.btcPrice)}`, cls: 'blue' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state, { mateus } = sim.vips;
      const inv = Math.round(st.btcOwned * st.btcPrice + st.magaluValue);
      const net = Math.round(mateus.money + inv + st.carValue - mateus.debt);
      return {
        headline: 'E você, o que faria sabendo dos próximos 10 anos?',
        subtitle: `MATEUS · DEZEMBRO DE 2026 (SEED ${sim.seed})`,
        netWorth: net, peakNetWorth: st.peakNetWorth, believers: st.believers, validPct: st.predictionsValidPct,
        happiness: mateus.happiness, savedMom: st.savedMom, viralFame: st.viralFame,
        kpis: [
          { lbl: 'PATRIMÔNIO FINAL', val: fmt(net), sub: `pico: ${fmt(st.peakNetWorth)}`, color: '#f6c453' },
          { lbl: 'ACREDITAM NELE', val: `${st.believers}`, sub: `viralizou: ${st.viralFame ? 'Sim' : 'Não'}`, color: '#4da3ff' },
          { lbl: 'PREVISÕES VÁLIDAS', val: `${st.predictionsValidPct}%`, sub: `${st.failedPredictions} falharam`, color: '#3ddc84' },
          { lbl: 'FELICIDADE', val: `${mateus.happiness}/100`, sub: `Sabrina: ${st.sabrinaStatus}`, color: '#f45ca8' }
        ],
        notes: `Mateus começou com R$ 1.522 e uma moto usada. Chegou ao pico de ${fmt(st.peakNetWorth)} e terminou em Dez/2026 com ${fmt(net)}. Na cidade ocorreram ${sim.marriagesCount} casamentos e ${sim.birthsCount} nascimentos autônomos.`,
        chartLabel: 'Evolução do Patrimônio de Mateus (2017–2026)', chartColor: '#f6c453', series: sim.historySeries
      };
    },
    aggregateMonteCarlo(runs) {
      const avgNet = runs.reduce((a, r) => a + r.netWorth, 0) / runs.length;
      const milCount = runs.filter(r => r.netWorth >= 1e6).length;
      const avgBel = Math.round(runs.reduce((a, r) => a + r.believers, 0) / runs.length);
      const avgVal = Math.round(runs.reduce((a, r) => a + r.validPct, 0) / runs.length);
      const avgHap = Math.round(runs.reduce((a, r) => a + r.happiness, 0) / runs.length);
      const momSaved = runs.filter(r => r.savedMom).length, viral = runs.filter(r => r.viralFame).length;
      return {
        metaLine: `MÉDIA DE 10 VIDAS: milionário em ${milCount}/10 · vídeo viral em ${viral}/10 · evitou AVC da mãe em ${momSaved}/10`,
        kpis: [
          { lbl: 'PATRIMÔNIO MÉDIO (10x)', val: fmt(avgNet), sub: `milionário em ${milCount} de 10`, color: '#f6c453' },
          { lbl: 'ACREDITAM (MÉDIA)', val: `${avgBel}`, sub: `vídeo viral em ${viral}/10`, color: '#4da3ff' },
          { lbl: 'PREVISÕES VÁLIDAS', val: `${avgVal}%`, sub: 'média ao fim dos 10 anos', color: '#3ddc84' },
          { lbl: 'FELICIDADE MÉDIA', val: `${avgHap}/100`, sub: `mãe salva em ${momSaved}/10`, color: '#f45ca8' }
        ]
      };
    }
  };

  // =========================================================================
  // CENARIO 2: LIBEREI AS BETS + CIDADE GEMEA (VIDEO 2)
  // =========================================================================
  const betsScenario = {
    id: 'bets', badge: 'BETS LIBERADAS · 10 ANOS', defaultView: 'iso', showLifeBars: false, handlesOwnEconomy: true,
    init(sim, options = {}) {
      sim.startYear = 2026; sim.year = 2026; sim.month = 0; sim.day = 1; sim.totalYears = 10;
      const betsAllowed = !options.isTwin;
      const henrique = sim.citizens[0];
      Object.assign(henrique, { name: 'Henrique', fullName: 'Henrique Silva', age: 40, job: 'Camelô', salary: 1520, money: 450, debt: 2400, archId: 5, isVip: true, vipTag: 'Henrique', vipColor: '#ff5c6c', children: 1 });
      henrique.traits.impulsivity = 82;
      const julia = sim.citizens[1];
      Object.assign(julia, { name: 'Dona Júlia', fullName: 'Júlia Mendes', age: 63, isFemale: true, job: 'Aposentada', salary: 1850, money: 3200, debt: 0, archId: 56, isVip: true, vipTag: 'Dona Júlia', vipColor: '#4da3ff' });
      julia.traits.impulsivity = 30;
      const rogerio = sim.citizens[2];
      Object.assign(rogerio, { name: 'Rogério', fullName: 'Rogério Costa', age: 46, job: 'Dono do Mercadinho', salary: 4200, money: 18000, archId: 7, isVip: true, vipTag: 'Rogério · Mercadinho', vipColor: '#3ddc84', x: 14, z: 14, workX: 12, workZ: 17, workPlaceName: 'Mercadinho' });
      const marcos = sim.citizens[3];
      Object.assign(marcos, { name: 'Marcos', fullName: 'Marcos Almeida', age: 24, job: 'Médico', salary: 8800, money: 28000, archId: 6, isVip: true, vipTag: 'Marcos', vipColor: '#f45ca8', workX: 12, workZ: -7, workPlaceName: 'Hospital' });
      marcos.traits.charisma = 96; marcos.traits.greed = 88; marcos.traits.impulsivity = 78;
      sim.vips = { henrique, julia, rogerio, marcos };
      sim.setCitizenGoal(henrique.id, 'Quitar dívidas, parar de apostar e sustentar a família', 'survive', 'balanced');
      sim.setCitizenGoal(rogerio.id, 'Expandir o Mercadinho e juntar R$ 200 mil', 'rich', 'strict');
      sim.setCitizenGoal(marcos.id, 'Lucrar com divulgação de apostas e virar Prefeito da cidade', 'mayor', 'strict');

      sim.state = {
        betsAllowed, betPromoBoost: 0, totalWagered: 0, totalLostToHouse: 0, activeBettors: 0, atRiskCount: 0,
        addictedCount: 0, everAddictedCount: 0, everBetCount: 0, loanSharkFamilies: 0, dirtyNameCount: 0,
        overduePct: 23, evictions: 0, divorces: 0, loanSharkBeatings: 0, rogerioFiadoLost: 0,
        promoterActive: false, promoterBecameMayor: false, bigWinPrinted: false
      };
      if (!options.isTwin) {
        sim.twin = new window.MiniSoc.sim.CitySimulation('bets', sim.seed, { headless: true, isTwin: true });
        sim.logEvent('🎰 Dia 0: Apostas liberadas no celular de 1.000 moradores! Cidade Gêmea (sem bets) rodando em paralelo.', 'pink', null, {
          caption: '🎰 BETS LIBERADAS!', captionSub: 'Bônus de R$ 500 no celular de toda a cidade', captionColor: 'red', sfx: 'alert'
        });
      }
    },
    stepDay(sim, isNewMonth, isNewYear) {
      const st = sim.state, { henrique, marcos } = sim.vips;
      if (sim.totalDays === 161 || (isNewMonth && sim.month === 5 && (sim.year === 2030 || sim.year === 2034))) {
        st.betPromoBoost = 3; sim.activeEvents.copa = 2;
        if (!sim.isTwin) sim.logEvent(`⚽ Copa do Mundo ${sim.year}! Propaganda de bet em todo jogo.`, 'gold', null, {
          caption: `⚽ COPA DO MUNDO ${sim.year}`, captionSub: st.betsAllowed ? 'Propaganda de bets em todo intervalo!' : 'Cidade acompanha os jogos', captionColor: 'gold', sfx: 'fanfare'
        });
      }
      if (st.betsAllowed && sim.totalDays === 266 && !st.promoterActive) {
        st.promoterActive = true; marcos.isPromoter = true; marcos.vipTag = 'Marcos · DIVULGADOR'; sim.setBubble(marcos, 'money', 7);
        sim.addCitizenHistory(marcos, 'Tornou-se Divulgador de Bet (30% de comissão)');
        sim.logEvent('📢 Dia 266: Marcos (24, médico) vira Divulgador de Bet — ganha 30% das perdas dos indicados!', 'pink', marcos.id, {
          caption: 'DIVULGADOR DE BET!', captionSub: 'Marcos (médico) ganha 30% das perdas', captionColor: 'red', sfx: 'pop'
        });
      }
      if (isNewMonth && sim.month === 9 && (sim.year === 2028 || sim.year === 2032)) {
        if (st.promoterActive && sim.rng() < 0.72) {
          st.promoterBecameMayor = true; sim.mayorId = marcos.id; marcos.job = 'Prefeito e Divulgador';
          marcos.vipTag = 'PREFEITO Marcos · BET'; marcos.celebrateTimer = 4; sim.setBubble(marcos, 'trophy', 7);
          sim.addCitizenHistory(marcos, `Eleito Prefeito em ${sim.year} com 71% dos votos`);
          sim.logEvent(`🗳️ Eleição ${sim.year}! Marcos (divulgador de bet) vence com 71% dos votos!`, 'gold', marcos.id, {
            caption: 'O DIVULGADOR VIROU PREFEITO!', captionSub: `Marcos vence eleição ${sim.year} com 71%`, captionColor: 'gold', sfx: 'fanfare'
          });
        }
      }
      if (!isNewMonth) return;
      if (st.betPromoBoost > 0) st.betPromoBoost--;

      let activeBettors = 0, atRisk = 0, addicted = 0, overdueFamilies = 0, dirtyCount = 0;
      const loanSharkSet = new Set();

      for (let i = 0; i < sim.citizens.length; i++) {
        const c = sim.citizens[i];
        if (!c.alive || c.age < 18) continue;
        if (isNewYear) c.age++;

        const income = c.employed ? c.salary : 300;
        c.money += income - (c.salary * 0.78 + c.children * 260);
        if (c.debt > 0) c.debt *= 1.045;
        if (c.loanSharkDebt > 0) {
          c.loanSharkDebt *= 1.25; loanSharkSet.add(c.familyId);
          if (c.loanSharkDebt > c.salary * 2 && sim.rng() < 0.045) {
            st.loanSharkBeatings++; c.happiness = Math.max(5, c.happiness - 18); sim.setBubble(c, 'warn', 5);
            if (!sim.headless && sim.rng() < 0.25) sim.spawnFloatText(c.x, c.z, 'AGIOTA NA PORTA!', '#ff5c6c');
          }
        }

        if (st.betsAllowed) {
          if (!c.bettingActive) {
            const promoMult = st.betPromoBoost > 0 ? 2.4 : 1.0, refBonus = st.promoterActive ? 1.45 : 1.0;
            const adopt = 0.0045 * promoMult * refBonus * (0.5 + c.traits.impulsivity / 100);
            const relapse = (c.betAddicted && c.betCleanMonths >= 6) ? 0.055 : 0;
            if (sim.rng() < adopt + relapse) {
              c.bettingActive = true;
              if (!c.everBet) { c.everBet = true; st.everBetCount++; sim.addCitizenHistory(c, 'Fez a primeira aposta online'); }
              if (c.betAddicted && c.betCleanMonths >= 6) {
                c.betRelapses++; c.betCleanMonths = 0;
                if (c === henrique) sim.logEvent(`🔁 Recaída #${c.betRelapses}: Henrique instala o app de novo.`, 'bad', henrique.id, {
                  caption: `${c.betRelapses}ª RECAÍDA`, captionSub: 'Henrique instala o app novamente', captionColor: 'red', sfx: 'alert'
                });
              }
              if (st.promoterActive && !c.referredBy && c !== marcos && sim.rng() < 0.36) { c.referredBy = marcos.id; marcos.promoterReferrals++; }
            } else if (c.betAddicted) c.betCleanMonths++;
          }
          if (c.bettingActive) {
            activeBettors++;
            const share = c.betAddicted ? (0.35 + sim.rng() * 0.45) : (c.betAtRisk ? 0.16 : 0.07);
            const wager = Math.max(80, c.salary * share * (0.6 + sim.rng() * 0.9));
            st.totalWagered += wager; c.betTotalWagered += wager;

            let net = 0;
            if (sim.rng() < 0.32) {
              const mult = (sim.rng() < 0.015) ? (6 + sim.rng() * 10) : (0.4 + sim.rng() * 1.1);
              net = wager * mult;
              if (net > 20000 && !st.bigWinPrinted && !sim.isTwin) {
                st.bigWinPrinted = true; st.betPromoBoost = Math.max(st.betPromoBoost, 2);
                sim.spawnFloatText(c.x, c.z, `+${fmt(net)}!`, '#4ade80');
                sim.logEvent(`📱 ${c.name} ganha ${fmt(net)} numa noite e posta o print! A cidade espalha e aposta mais.`, 'gold', c.id, {
                  caption: `POSTOU O PRINT: +${fmt(net)}`, captionSub: 'Quem vê alguém ganhar aposta mais!', captionColor: 'gold', sfx: 'coin'
                });
              }
            } else {
              net = -wager * (0.65 + sim.rng() * 0.35);
              if (c.referredBy === marcos.id) { const comm = Math.abs(net) * 0.30; marcos.promoterCommission += comm; marcos.money += comm; }
            }
            c.money += net; c.betNetResult += net; st.totalLostToHouse -= net;

            if (net < 0 && c.betNetResult < -c.salary * 1.1 && c.traits.impulsivity > 48) {
              if (!c.betAtRisk && sim.rng() < 0.18) c.betAtRisk = true;
              if (c.betAtRisk && !c.betAddicted && sim.rng() < 0.14) {
                c.betAddicted = true; st.everAddictedCount++; sim.setBubble(c, 'debt', 6);
                sim.addCitizenHistory(c, 'Desenvolveu vício em apostas');
                if (!sim.headless && st.everAddictedCount % 10 === 0) sim.logEvent(`⚠️ ${st.everAddictedCount} moradores já desenvolveram vício em apostas.`, 'bad', c.id);
              }
            }
            if (!c.betAddicted && sim.rng() < 0.11) { c.bettingActive = false; c.betAtRisk = false; }
            if (c.betAddicted && c.money < -500 && sim.rng() < 0.08) {
              c.bettingActive = false; c.betCleanMonths = 0;
              if (c === henrique) sim.logEvent('📱 Henrique apaga o app de apostas e jura "nunca mais".', 'good', henrique.id);
            }
          }
        }
        if (c.betAtRisk && !c.betAddicted) atRisk++;
        if (c.betAddicted) addicted++;

        if (c.money < 0) {
          const deficit = Math.abs(c.money); c.money = 0;
          if (c.debt < c.salary * 4) c.debt += deficit;
          else {
            c.dirtyName = true;
            if (sim.rng() < 0.35) st.rogerioFiadoLost += Math.min(deficit, 180);
            if (sim.rng() < (c.betAddicted ? 0.18 : 0.015)) {
              c.loanSharkDebt += 500 + sim.rng() * 1200; loanSharkSet.add(c.familyId);
              if (!sim.headless && sim.rng() < 0.15) sim.spawnFloatText(c.x, c.z, 'PEGOU NO AGIOTA', '#ff5c6c');
            }
          }
        }
        if (c.debt > c.salary * 3 || c.loanSharkDebt > 0) { overdueFamilies++; c.dirtyName = true; }
        if (c.dirtyName) dirtyCount++;
        if (c.dirtyName && !c.evicted && sim.rng() < (c.betAddicted ? 0.025 : 0.0022)) {
          c.evicted = true; st.evictions++; c.happiness = Math.max(5, c.happiness - 22);
          if (!sim.headless && sim.rng() < 0.25) sim.spawnFloatText(c.x, c.z, 'VENDEU PRA PAGAR DÍVIDA', '#fbbf24');
        }
        if (c.married && !c.divorced && c.dirtyName && sim.rng() < (c.betAddicted ? 0.02 : 0.0018)) {
          c.divorced = true; c.married = false; st.divorces++; c.happiness = Math.max(8, c.happiness - 18);
          if (c.partnerId !== null && sim.citizens[c.partnerId]) { sim.citizens[c.partnerId].married = false; sim.citizens[c.partnerId].partnerId = null; }
          c.partnerId = null;
        }
      }
      st.activeBettors = activeBettors; st.atRiskCount = atRisk; st.addictedCount = addicted;
      st.loanSharkFamilies = loanSharkSet.size; st.dirtyNameCount = dirtyCount;
      st.overduePct = Math.min(60, Math.round((overdueFamilies / 760) * 100));
      sim.commerceDeltaPct = (st.betsAllowed && sim.twin) ? Number((-Math.min(4.8, (Math.max(0, st.totalLostToHouse) / 70000000) * 100)).toFixed(1)) : 0;
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: Math.max(0, Math.round(st.totalLostToHouse)), secondary: st.addictedCount });
    },
    getHUD(sim) {
      const st = sim.state, { marcos } = sim.vips, alive = sim.aliveCount || 1000;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: st.betsAllowed ? `APOSTADO: ${fmt(st.totalWagered)} · NUNCA VOLTOU: ${fmt(Math.max(0, st.totalLostToHouse))}` : 'CIDADE GÊMEA (CONTROLE) · APOSTAS PROIBIDAS',
        rightTitle: 'A CIDADE',
        rightRows: [
          { label: 'apostando agora', val: `${st.activeBettors} pessoas`, color: '#4da3ff' },
          { label: 'em risco', val: `${st.atRiskCount}`, color: '#f6c453' },
          { label: 'viciados', val: `${st.addictedCount}`, color: '#ff5c6c' },
          { label: 'devendo ao agiota', val: `${st.loanSharkFamilies} famílias`, color: '#f97316' },
          { label: 'nome sujo', val: `${st.dirtyNameCount} famílias`, color: '#94a3b8' },
          st.promoterActive ? { label: 'divulgador: Marcos', val: `${marcos.promoterReferrals} trazidos`, color: '#f45ca8' } : null,
          { label: 'fiado (Rogério)', val: fmt(st.rogerioFiadoLost), color: '#eab308' },
          { label: 'moradores', val: `${alive.toLocaleString('pt-BR')}`, color: '#3ddc84' },
          st.promoterBecameMayor ? { badge: '🗳️ PREFEITO: MARCOS (DIVULGADOR)', cls: 'gold' } : null
        ].filter(Boolean),
        kpis: [
          { title: 'EM RISCO', val: `${st.atRiskCount}`, sub: `apostaram: ${st.everBetCount}`, cls: 'gold' },
          { title: 'VICIADOS', val: `${st.addictedCount}`, sub: `acumulado: ${st.everAddictedCount}`, cls: 'red' },
          { title: 'CONTA ATRASADA', val: `${st.overduePct}%`, sub: `despejos: ${st.evictions}`, cls: '' },
          { title: 'COMÉRCIO', val: `${sim.commerceDeltaPct > 0 ? '+' : ''}${sim.commerceDeltaPct.toFixed(1)}%`, sub: 'vs. cidade gêmea', cls: sim.commerceDeltaPct < 0 ? 'red' : 'green' },
          { title: 'SAIU DA CIDADE', val: `-${fmt(Math.max(0, st.totalLostToHouse))}`, sub: `apostado: ${fmt(st.totalWagered)}`, cls: 'pink' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state, twinSt = sim.twin ? sim.twin.state : null, { marcos } = sim.vips;
      const compRows = twinSt ? [
        { metric: 'Conta atrasada', a: `${st.overduePct}%`, b: `${twinSt.overduePct}%`, aBad: st.overduePct > twinSt.overduePct },
        { metric: 'Comércio (vendas)', a: `${sim.commerceDeltaPct.toFixed(1)}%`, b: 'base (0%)', aBad: sim.commerceDeltaPct < 0 },
        { metric: 'Separações', a: `${st.divorces}`, b: `${twinSt.divorces}`, aBad: st.divorces > twinSt.divorces },
        { metric: 'Foram ao agiota', a: `${st.loanSharkFamilies} famílias`, b: `${twinSt.loanSharkFamilies} famílias`, aBad: st.loanSharkFamilies > twinSt.loanSharkFamilies },
        { metric: 'Despejos', a: `${st.evictions}`, b: `${twinSt.evictions}`, aBad: st.evictions > twinSt.evictions },
        { metric: 'Fiado perdido (Rogério)', a: fmt(st.rogerioFiadoLost), b: fmt(twinSt.rogerioFiadoLost), aBad: st.rogerioFiadoLost > twinSt.rogerioFiadoLost }
      ] : null;
      return {
        headline: 'Quem ganhou com as bets?',
        subtitle: `10 ANOS DEPOIS · COMPARAÇÃO COM CIDADE GÊMEA (SEED ${sim.seed})`,
        totalWagered: st.totalWagered, totalLost: Math.max(0, st.totalLostToHouse), everAddicted: st.everAddictedCount,
        loanShark: st.loanSharkFamilies, twinLoanShark: twinSt ? twinSt.loanSharkFamilies : 0, commerceDelta: sim.commerceDeltaPct,
        kpis: [
          { lbl: 'APOSTADO EM 10 ANOS', val: fmt(st.totalWagered), sub: `${st.everBetCount} moradores apostaram`, color: '#f6c453' },
          { lbl: 'NUNCA VOLTOU', val: fmt(Math.max(0, st.totalLostToHouse)), sub: 'saiu da economia local', color: '#ff5c6c' },
          { lbl: 'VICIARAM', val: `${st.everAddictedCount}`, sub: `ativos no fim: ${st.addictedCount}`, color: '#f45ca8' },
          { lbl: 'COMISSÃO DIVULGADOR', val: fmt(marcos.promoterCommission), sub: `${marcos.promoterReferrals} trazidos · ${st.promoterBecameMayor ? 'Prefeito!' : 'Não eleito'}`, color: '#4da3ff' }
        ],
        comparison: compRows ? { colA: 'COM BETS', colB: 'SEM BETS (GÊMEA)', rows: compRows } : null,
        notes: `As bets não quebram uma cidade inteira de uma vez — elas concentram o estrago nas famílias com viciados, onde o recurso ao agiota foi ${twinSt && twinSt.loanSharkFamilies > 0 ? (st.loanSharkFamilies / twinSt.loanSharkFamilies).toFixed(1) + 'x' : 'muito'} maior do que na cidade gêmea.`,
        chartLabel: 'Dinheiro que saiu da cidade para as Bets (R$)', chartColor: '#f45ca8', series: sim.historySeries
      };
    },
    aggregateMonteCarlo(runs) {
      const avgLost = runs.reduce((a, r) => a + r.totalLost, 0) / runs.length;
      const avgAdd = Math.round(runs.reduce((a, r) => a + r.everAddicted, 0) / runs.length);
      const avgShark = Math.round(runs.reduce((a, r) => a + r.loanShark, 0) / runs.length);
      const avgTwin = Math.max(1, Math.round(runs.reduce((a, r) => a + r.twinLoanShark, 0) / runs.length));
      const avgCom = (runs.reduce((a, r) => a + r.commerceDelta, 0) / runs.length).toFixed(1);
      return {
        metaLine: `MÉDIA DE 10 SIMULAÇÕES: nunca voltou ${fmt(avgLost)} · viciaram ${avgAdd} pessoas · ${(avgShark / avgTwin).toFixed(1)}x mais famílias no agiota`,
        kpis: [
          { lbl: 'NUNCA VOLTOU (MÉDIA)', val: fmt(avgLost), sub: 'média de 10 cidades', color: '#ff5c6c' },
          { lbl: 'VICIARAM (MÉDIA)', val: `${avgAdd}`, sub: 'em algum momento', color: '#f45ca8' },
          { lbl: 'NO AGIOTA (COM x SEM)', val: `${avgShark} x ${avgTwin}`, sub: `${(avgShark / avgTwin).toFixed(1)}x mais famílias`, color: '#f6c453' },
          { lbl: 'COMÉRCIO (MÉDIA)', val: `${avgCom}%`, sub: 'vs. cidade gêmea', color: '#4da3ff' }
        ]
      };
    }
  };

  // =========================================================================
  // CENARIO 3: BANCO DO TEMPO (VIDEO 3, 100 ANOS)
  // =========================================================================
  const timeBankScenario = {
    id: 'time_bank', badge: 'BANCO DO TEMPO', defaultView: '3d', showLifeBars: true, handlesOwnEconomy: true,
    init(sim) {
      sim.startYear = 2026; sim.year = 2026; sim.month = 0; sim.day = 1; sim.totalYears = 100;
      const julia = sim.citizens[0];
      Object.assign(julia, { name: 'Júlia', fullName: 'Júlia Batista', age: 62, isFemale: true, socialClass: 'rich', job: 'Empresária', money: 324000000, salary: 280000, debt: 0, naturalDeathAge: 78, effectiveDeathAge: 78, archId: 1, isVip: true, vipTag: 'JÚLIA', vipColor: '#f6c453', x: -6, z: 8 });
      julia.traits.fearOfDeath = 90;
      const anderson = sim.citizens[1];
      Object.assign(anderson, { name: 'Anderson', fullName: 'Anderson Santos', age: 35, socialClass: 'poor', job: 'Operário', salary: 1412, money: 300, debt: 24000, naturalDeathAge: 60, effectiveDeathAge: 60, archId: 2, isVip: true, vipTag: 'ANDERSON', vipColor: '#f97316', x: 30, z: 16, children: 1 });
      const sandra = sim.citizens[2];
      Object.assign(sandra, { name: 'Sandra', fullName: 'Sandra Santos', age: 1, isFemale: true, socialClass: 'poor', job: 'Criança', salary: 0, money: 0, debt: 0, naturalDeathAge: 69, effectiveDeathAge: 69, archId: 4, isVip: true, vipTag: 'SANDRA', vipColor: '#38bdf8' });
      sim.vips = { julia, anderson, sandra };
      sim.setCitizenGoal(julia.id, 'Comprar anos de vida e manter saúde e império empresarial', 'health', 'strict');
      sim.setCitizenGoal(anderson.id, 'Quitar dívida de R$ 24 mil sem perder anos de vida da família', 'survive', 'balanced');

      sim.state = {
        timeBankOpen: true, bankClosedMonths: 0, bankTier: 1, yearPrice: 45000, yearsTraded: 0, moneyTraded: 0,
        buyersCount: 0, sellersCount: 0, brokersCount: 0, againstSaleCount: 61, diedEarlyCount: 0, seizedDebtsCount: 0,
        oldestAlive: 95, maxAgeEver: 95, richLifeAvg: 89, poorLifeAvg: 72,
        laws: { minAge25: false, maxSell15: false, tax30: false, prohibited: false },
        protestActive: false, prohibitionVoted: false, prohibitionPassed: false
      };
      sim.logEvent('⏳ Dia 0: Abre o Banco do Tempo na Praça Central! Qualquer adulto pode ir até o banco vender anos de vida.', 'gold', null, {
        caption: '⏳ BANCO DO TEMPO ABERTO', captionSub: 'Rico vive em média 17 anos a mais · Mercado aberto', captionColor: 'gold', focusPos: { x: 0, z: -3.5 }, sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state, { julia, anderson, sandra } = sim.vips, yearsElapsed = sim.year - sim.startYear;
      if (st.bankClosedMonths > 0) { st.bankClosedMonths--; if (st.bankClosedMonths === 0) { st.timeBankOpen = true; sim.logEvent('🏛️ O Banco do Tempo reabre após a revolta!', 'gold'); } }

      if (isNewYear) {
        let richSum = 0, richN = 0, poorSum = 0, poorN = 0, oldest = 0;
        for (let i = 0; i < sim.citizens.length; i++) {
          const c = sim.citizens[i];
          if (!c.alive) continue;
          c.age++;
          if (c.age >= 18 && c.job === 'Criança') { c.job = c.socialClass === 'rich' ? 'Empresário' : 'Trabalhador'; c.employed = true; c.salary = c.socialClass === 'rich' ? 18000 : 1800; c.archId = c.isFemale ? 14 : 11; }

          const epi = sim.activeEvents.pandemia > 0 ? 0.015 : 0;
          if (c.age >= c.effectiveDeathAge || (c.age > 55 && sim.rng() < epi)) {
            c.alive = false;
            if (c.yearsSold > 0 && c.age < c.naturalDeathAge) {
              c.diedEarly = true; st.diedEarlyCount++;
              if (st.diedEarlyCount === 1) sim.logEvent(`⌛ 1ª morte antes da hora: ${c.name} morre aos ${c.age} anos — havia vendido ${c.yearsSold} ano(s)!`, 'bad', c.id, {
                caption: '1ª MORTE ANTES DA HORA', captionSub: `${c.name} (${c.age} anos) vendeu tempo`, captionColor: 'red', sfx: 'alert'
              });
            }
            if (c === anderson) sim.logEvent(`💔 Anderson morre aos ${c.age} anos — exatamente o ano que vendeu.`, 'bad', anderson.id, { caption: `† ANDERSON, ${c.age} ANOS`, captionSub: 'Morreu no ano que vendeu para pagar a dívida', captionColor: 'red', sfx: 'alert' });
            else if (c === julia) sim.logEvent(`👑 Júlia Batista morre aos ${c.age} anos (comprou +${c.yearsBought} anos!).`, 'gold', julia.id, { caption: `† JÚLIA, ${c.age} ANOS`, captionSub: `Comprou +${c.yearsBought} anos · Nem o dinheiro segurou`, captionColor: 'gold', sfx: 'fanfare' });
            else if (c === sandra) sim.logEvent(`🕊️ Sandra morre aos ${c.age} anos. Nunca vendeu um dia sequer.`, 'info', sandra.id);

            if (c !== julia && c !== anderson && c !== sandra) {
              Object.assign(c, { alive: true, age: 0, job: 'Criança', employed: false, money: c.socialClass === 'rich' ? 150000 : 100, debt: c.socialClass === 'poor' ? (sim.rng() < 0.45 ? 8000 : 0) : 0, yearsSold: 0, yearsBought: 0, diedEarly: false, isBroker: false, married: false, partnerId: null, archId: 48 + Math.floor(sim.rng() * 6) });
              c.naturalDeathAge = c.socialClass === 'rich' ? (78 + Math.floor(sim.rng() * 16)) : (62 + Math.floor(sim.rng() * 16));
              c.effectiveDeathAge = c.naturalDeathAge;
            }
            continue;
          }
          if (c.age > oldest) oldest = c.age;
          if (c.age > st.maxAgeEver) st.maxAgeEver = c.age;
          if (c.socialClass === 'rich') { richSum += c.effectiveDeathAge; richN++; }
          if (c.socialClass === 'poor') { poorSum += c.effectiveDeathAge; poorN++; }
        }
        st.oldestAlive = oldest;
        if (richN) st.richLifeAvg = Math.round(richSum / richN);
        if (poorN) st.poorLifeAvg = Math.round(poorSum / poorN);
      }

      if (st.timeBankOpen && !st.laws.prohibited) {
        const minAge = st.laws.minAge25 ? 25 : 18, maxSell = st.laws.maxSell15 ? 15 : 40;
        const sellers = [], buyers = [];
        for (let i = 0; i < sim.citizens.length; i++) {
          const c = sim.citizens[i];
          if (!c.alive || c.age < minAge) continue;
          const wantsSell = (c.debt > 4000 && c.yearsSold < maxSell && c.effectiveDeathAge - c.age > 6 && sim.rng() < 0.012) || (c.socialClass === 'poor' && c.money < 600 && c.yearsSold < maxSell && sim.rng() < 0.0025);
          if (wantsSell && c !== sandra) sellers.push(c);
          const totalCost = st.yearPrice * (st.laws.tax30 ? 1.3 : 1.0);
          const wantsBuy = (c.socialClass === 'rich' && c.money > totalCost * 1.4 && c.age > 42 && c.traits.fearOfDeath > 50 && c.yearsBought < 42 && sim.rng() < 0.032) || (c === julia && c.yearsBought < 38 && c.money > totalCost && sim.rng() < 0.16);
          if (wantsBuy) buyers.push(c);
        }
        const trades = Math.min(sellers.length, buyers.length, 4);
        for (let t = 0; t < trades; t++) {
          const s = sellers[t], b = buyers[t], price = st.yearPrice, tax = st.laws.tax30 ? price * 0.30 : 0;
          if (b.money < price + tax) continue;
          b.money -= (price + tax); s.money += price;
          if (s.debt > 0) { const paid = Math.min(s.debt, s.money); s.debt -= paid; s.money -= paid; }
          if (s.yearsSold === 0) st.sellersCount++;
          if (b.yearsBought === 0) st.buyersCount++;
          s.yearsSold++; s.effectiveDeathAge--; b.yearsBought++; b.effectiveDeathAge++;
          s.targetX = -1.5; s.targetZ = 0.5; s.waitTimer = 0; s.activity = '⏳ Vendendo 1 ano no Banco do Tempo';
          b.targetX = 1.5; b.targetZ = 0.5; b.waitTimer = 0; b.activity = '⏳ Comprando +1 ano no Banco do Tempo';
          sim.addCitizenHistory(s, `Vendeu 1 ano de vida por ${fmt(price)}`);
          sim.addCitizenHistory(b, `Comprou +1 ano de vida por ${fmt(price)}`);

          st.yearsTraded++; st.moneyTraded += price;
          if (tax > 0) { const poor = sim.citizens.filter(c => c.alive && c.socialClass === 'poor'); if (poor.length) { const sh = tax / poor.length; for (const p of poor) p.money += sh; } }
          if (st.yearsTraded === 1) sim.logEvent(`⏳ 1ª Venda! ${s.name} (${s.age}) vende 1 ano por ${fmt(price)} para ${b.name}!`, 'gold', s.id, { caption: `1ª VENDA: -1 ANO = ${fmt(price)}`, captionSub: `${s.name} vendeu para ${b.name}`, captionColor: 'gold', sfx: 'coin' });
          else if (s === anderson && s.yearsSold === 1) { sim.spawnFloatText(anderson.x, anderson.z, `-1 ANO / +${fmt(price)}`, '#ffe14d'); sim.logEvent(`💰 Anderson vende 1 ano por ${fmt(price)} e quita a dívida!`, 'gold', anderson.id, { caption: 'ANDERSON VENDEU 1 ANO', captionSub: `Recebeu ${fmt(price)} · Quitou dívida`, captionColor: 'gold', sfx: 'coin' }); }
          else if (!sim.headless && sim.rng() < 0.2) sim.spawnFloatText(b.x, b.z, '+1 ANO', '#4ade80');
        }
        if (yearsElapsed >= 2 && sim.rng() < 0.14) {
          st.seizedDebtsCount++;
          if (st.brokersCount < 28 && sim.rng() < 0.15) {
            st.brokersCount++;
            if (st.brokersCount === 1) sim.logEvent('📈 Nasceu o Corretor de Tempo! Dívidas cobradas em anos e revendidas.', 'pink', null, { caption: 'CORRETOR DE TEMPO', captionSub: 'Dívidas passam a ser cobradas em anos', captionColor: 'red', sfx: 'alert' });
          }
        }
        const ratio = (buyers.length + 1.4) / (sellers.length + 1.0);
        st.yearPrice = Math.round(Math.max(30000, Math.min(3200000, st.yearPrice * (0.985 + ratio * 0.024))));
      }

      if (st.bankTier === 1 && st.yearsTraded >= 300) {
        st.bankTier = 2;
        sim.logEvent('🏛️ 300+ anos negociados! O Banco do Tempo vira um templo de pedra com relógio gigante!', 'gold', null, { caption: '🏛️ O BANCO DO TEMPO CRESCE!', captionSub: '300+ anos negociados · Novo templo na praça', captionColor: 'gold', focusPos: { x: 0, z: -3.5 }, sfx: 'fanfare' });
      }
      st.againstSaleCount = Math.min(600, 61 + Math.round(st.diedEarlyCount * 1.15));

      if (yearsElapsed === 24 && sim.month === 5) sim.triggerDirectorEvent('pandemia');
      if (yearsElapsed === 31 && sim.month === 3 && !st.laws.minAge25) { st.laws.minAge25 = true; st.protestActive = true; sim.triggerDirectorEvent('protesto'); sim.logEvent('⚖️ Lei 1 (61%): Só vende anos quem tem 25+ anos!', 'gold'); }
      if (yearsElapsed === 35 && sim.month === 3 && !st.laws.maxSell15) { st.laws.maxSell15 = true; sim.logEvent('⚖️ Lei 2: Limite máximo de 15 anos vendidos na vida.', 'gold'); }
      if (yearsElapsed === 37 && sim.month === 3 && !st.laws.tax30) { st.laws.tax30 = true; sim.logEvent('⚖️ Lei 3: Imposto de 30% em cada ano comprado (vai pros mais pobres).', 'good'); }
      if (yearsElapsed === 39 && sim.month === 6 && !st.prohibitionVoted) {
        st.prohibitionVoted = true;
        let yes = 0, tot = 0;
        for (const c of sim.citizens) { if (!c.alive || c.age < 18) continue; tot++; if ((c.debt < 2000 && c.socialClass !== 'rich' && sim.rng() < 0.62) || (c.traits.religiosity > 72 && c.debt === 0)) yes++; }
        const pct = Math.round((yes / Math.max(1, tot)) * 100);
        if (pct > 50) { st.prohibitionPassed = true; st.laws.prohibited = true; sim.logEvent(`🗳️ Plebiscito APROVADO (${pct}%)! Venda proibida.`, 'good'); }
        else sim.logEvent(`🗳️ Plebiscito REJEITADO (só ${pct}% a favor)! Os mais pobres votaram contra proibir.`, 'bad', null, { caption: `PROIBIÇÃO REJEITADA (${pct}%)`, captionSub: 'Os mais pobres votaram contra: era a única saída para as dívidas', captionColor: 'red', sfx: 'alert' });
      }
      if (yearsElapsed === 58 && sim.month === 4 && st.timeBankOpen) { st.timeBankOpen = false; st.bankClosedMonths = 2; sim.triggerDirectorEvent('protesto'); sim.logEvent('🔥 Revolta! Manifestantes atacam o Banco do Tempo — fecha por 2 meses.', 'bad'); }
      if (yearsElapsed === 79 && sim.month === 1 && st.laws.tax30) { st.laws.tax30 = false; sim.logEvent('📜 A cidade revoga o imposto de 30%.', 'info'); }
      if (isNewYear) sim.historySeries.push({ label: `${sim.year}`, primary: st.yearPrice, secondary: st.yearsTraded });
    },
    getHUD(sim) {
      const st = sim.state, { julia } = sim.vips, yearNum = Math.min(100, (sim.year - sim.startYear) + 1);
      const diff = Math.max(0, st.richLifeAvg - st.poorLifeAvg), alive = sim.aliveCount || 1000;
      return {
        dateMain: sim.getDateLabel(),
        dateSub: `ANO ${yearNum} DE 100 · RICO VIVE ${diff} ANOS A MAIS`,
        rightTitle: 'O MERCADO DO TEMPO',
        rightRows: [
          { label: 'Júlia Batista', val: julia.yearsBought > 0 ? `+${julia.yearsBought} ANOS` : 'A MAIS RICA', color: '#f6c453' },
          { label: 'compraram anos', val: `${st.buyersCount}`, color: '#3ddc84' },
          { label: 'venderam anos', val: `${st.sellersCount}`, color: '#f97316' },
          st.brokersCount > 0 ? { label: 'corretores de tempo', val: `${st.brokersCount}`, color: '#f45ca8' } : null,
          { label: 'contra a venda', val: `${st.againstSaleCount}`, color: '#94a3b8' },
          st.diedEarlyCount > 0 ? { label: 'morreram antes da hora', val: `${st.diedEarlyCount}`, color: '#ff5c6c' } : null,
          st.laws.maxSell15 ? { badge: 'LEI: MÁXIMO DE 15 ANOS', cls: 'law' } : null,
          st.laws.minAge25 ? { badge: 'LEI: SÓ A PARTIR DE 25 ANOS', cls: 'law' } : null,
          st.laws.tax30 ? { badge: 'LEI: IMPOSTO DE 30%', cls: 'law' } : null,
          st.protestActive ? { badge: 'PROTESTO NO BANCO DO TEMPO', cls: 'alert' } : null
        ].filter(Boolean),
        kpis: [
          { title: 'POPULAÇÃO', val: `${alive.toLocaleString('pt-BR')}`, sub: `desemprego: ${sim.unemploymentPct}%`, cls: '' },
          { title: 'ANOS VENDIDOS', val: `${st.yearsTraded.toLocaleString('pt-BR')}`, sub: fmt(st.moneyTraded), cls: 'red' },
          { title: 'PREÇO DE 1 ANO', val: fmt(st.yearPrice), sub: st.bankTier === 2 ? 'Templo do Tempo' : 'mercado livre', cls: 'gold' },
          { title: 'VIDA RICOS x POBRES', val: `${st.richLifeAvg} / ${st.poorLifeAvg}`, sub: `diferença: ${diff} anos`, cls: 'blue' },
          { title: 'MAIS VELHO', val: `${st.oldestAlive} anos`, sub: `recorde: ${st.maxAgeEver} anos`, cls: 'green' }
        ]
      };
    },
    getSummary(sim) {
      const st = sim.state;
      return {
        headline: `Em 100 anos, ${st.yearsTraded.toLocaleString('pt-BR')} anos de vida mudaram de dono`,
        subtitle: `BANCO DO TEMPO · ANO ${sim.year} (SEED ${sim.seed})`,
        yearsTraded: st.yearsTraded, diedEarly: st.diedEarlyCount, moneyTraded: st.moneyTraded, prohibitionPassed: st.prohibitionPassed, maxAge: st.maxAgeEver,
        kpis: [
          { lbl: 'ANOS VENDIDOS', val: st.yearsTraded.toLocaleString('pt-BR'), sub: `${st.sellersCount} venderam · ${st.buyersCount} compraram`, color: '#f6c453' },
          { lbl: 'MORRERAM ANTES DA HORA', val: `${st.diedEarlyCount}`, sub: 'por terem vendido anos', color: '#ff5c6c' },
          { lbl: 'DINHEIRO QUE TROCOU', val: fmt(st.moneyTraded), sub: `preço final: ${fmt(st.yearPrice)}/ano`, color: '#3ddc84' },
          { lbl: 'RECORDE DE IDADE', val: `${st.maxAgeEver} anos`, sub: `Rico ${st.richLifeAvg} x Pobre ${st.poorLifeAvg}`, color: '#4da3ff' }
        ],
        notes: `Quem vende não é quem quer — é quem deve. Os anos sempre fluíram da periferia para o centro. Plebiscito de proibição: ${st.prohibitionPassed ? 'Aprovado' : 'Rejeitado (os mais pobres votaram contra)'}.`,
        chartLabel: 'Evolução do Preço de 1 Ano de Vida (R$)', chartColor: '#f6c453', series: sim.historySeries
      };
    },
    aggregateMonteCarlo(runs) {
      const avgY = Math.round(runs.reduce((a, r) => a + r.yearsTraded, 0) / runs.length);
      const avgEarly = Math.round(runs.reduce((a, r) => a + r.diedEarly, 0) / runs.length);
      const avgMoney = runs.reduce((a, r) => a + r.moneyTraded, 0) / runs.length;
      const bans = runs.filter(r => r.prohibitionPassed).length;
      return {
        metaLine: `MÉDIA DE 10 SIMULAÇÕES: ${avgY.toLocaleString('pt-BR')} anos vendidos · ${avgEarly} mortes antes da hora · proibição passou em ${bans} de 10`,
        kpis: [
          { lbl: 'ANOS VENDIDOS (MÉDIA)', val: avgY.toLocaleString('pt-BR'), sub: 'em 100 anos', color: '#f6c453' },
          { lbl: 'MORTES ANTES DA HORA', val: `${avgEarly}`, sub: 'média de 10 cidades', color: '#ff5c6c' },
          { lbl: 'VOLUME NEGOCIADO', val: fmt(avgMoney), sub: 'média total', color: '#3ddc84' },
          { lbl: 'PROIBIÇÃO PASSOU', val: `${bans} de 10`, sub: 'plebiscitos democráticos', color: '#4da3ff' }
        ]
      };
    }
  };

  // =========================================================================
  // CENARIO 4: SANDBOX LIVRE
  // =========================================================================
  const sandboxScenario = {
    id: 'sandbox', badge: 'MINI CIDADE SANDBOX', defaultView: '3d', showLifeBars: false, handlesOwnEconomy: true,
    init(sim) {
      sim.startYear = 2026; sim.year = 2026; sim.month = 0; sim.day = 1; sim.totalYears = 0;
      const pref = sim.citizens[sim.mayorId];
      pref.isVip = true; pref.vipTag = `PREFEITO ${pref.name.toUpperCase()}`; pref.vipColor = '#f6c453';
      sim.setCitizenGoal(pref.id, 'Fazer 8 aliados, juntar R$ 200 mil e manter a cidade forte como Prefeito', 'mayor', 'balanced');
      sim.state = { betsAllowed: false, timeBankOpen: false, bankTier: 1, totalDebt: 0, gdp: 12000000 };
      sim.logEvent('🌍 Sandbox Livre! Os 1.000 moradores têm rotina 24h, empregos, famílias e decisões próprias.', 'good', pref.id, {
        caption: '🌍 MINI CIDADE AUTÔNOMA', captionSub: 'Clique em qualquer morador para acompanhar a vida dele!', captionColor: 'green', sfx: 'fanfare'
      });
    },
    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      let totalMoney = 0, totalDebt = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear) c.age++;
        if (c.age >= 18) {
          c.money = Math.max(0, c.money + (c.employed ? c.salary * (sim.economyIndex / 100) : 250) - c.salary * 0.72);
          if (sim.state.betsAllowed && sim.rng() < 0.08) { const lost = 120 + sim.rng() * 380; c.money = Math.max(0, c.money - lost); if (c.money === 0) c.debt += lost; }
          totalMoney += c.money; totalDebt += c.debt;
        }
      }
      if (sim.economyIndex < 100) sim.economyIndex = Math.min(100, sim.economyIndex + 0.6);
      sim.state.gdp = Math.round(totalMoney); sim.state.totalDebt = Math.round(totalDebt);
      if (isNewYear && (sim.year - sim.startYear) % 4 === 0 && sim.year > sim.startYear) sim.triggerDirectorEvent('eleicao');
      sim.historySeries.push({ label: sim.getFullDateStr(), primary: sim.avgHappiness, secondary: Math.round(sim.economyIndex) });
    },
    getHUD(sim) {
      const st = sim.state, alive = sim.aliveCount || 1000, pref = sim.citizens[sim.mayorId], active = [];
      const workingNow = sim.citizens.filter(c => c.alive && c.goalState === 'work').length;
      if (sim.activeEvents.pandemia > 0) active.push({ badge: '🦠 PANDEMIA ATIVA', cls: 'alert' });
      if (sim.activeEvents.enchente > 0) active.push({ badge: '🌊 ENCHENTE NO RIO', cls: 'alert' });
      if (sim.activeEvents.greve > 0) active.push({ badge: '🚚 GREVE ATIVA', cls: 'alert' });
      if (sim.activeEvents.crise > 0) active.push({ badge: '📉 CRISE ECONÔMICA', cls: 'alert' });
      if (sim.activeEvents.protesto > 0) active.push({ badge: '📢 PROTESTO NA PRAÇA', cls: 'gold' });
      if (st.betsAllowed) active.push({ badge: '🎰 BETS LIBERADAS', cls: 'law' });
      if (st.timeBankOpen) active.push({ badge: '⏳ BANCO DO TEMPO ABERTO', cls: 'gold' });
      return {
        dateMain: `${window.MiniSoc.sim.MONTHS_PT[sim.month]} ${sim.year}`,
        dateSub: `SANDBOX AUTÔNOMO · PREFEITO: ${pref ? pref.name.toUpperCase() : '—'} · ECONOMIA ${Math.round(sim.economyIndex)}%`,
        rightTitle: 'VIDA NA CIDADE',
        rightRows: [
          { label: 'moradores vivos', val: `${alive.toLocaleString('pt-BR')}`, color: '#3ddc84' },
          { label: 'trabalhando/estudando', val: `${workingNow}`, color: '#4da3ff' },
          { label: 'casamentos / filhos', val: `${sim.marriagesCount} 💍 · ${sim.birthsCount} 👶`, color: '#f45ca8' },
          { label: 'desemprego', val: `${sim.unemploymentPct}%`, color: '#ff5c6c' },
          { label: 'renda circulando', val: fmt(st.gdp), color: '#f6c453' },
          ...active
        ],
        kpis: [
          { title: 'POPULAÇÃO', val: `${alive.toLocaleString('pt-BR')}`, sub: `nascimentos: ${sim.birthsCount}`, cls: '' },
          { title: 'ECONOMIA', val: `${Math.round(sim.economyIndex)}%`, sub: `comércio ${sim.commerceDeltaPct >= 0 ? '+' : ''}${sim.commerceDeltaPct.toFixed(1)}%`, cls: sim.economyIndex >= 95 ? 'green' : 'red' },
          { title: 'FELICIDADE', val: `${sim.avgHappiness}/100`, sub: `casamentos: ${sim.marriagesCount}`, cls: 'gold' },
          { title: 'DESEMPREGO', val: `${sim.unemploymentPct}%`, sub: 'adultos 18–64', cls: sim.unemploymentPct > 14 ? 'red' : 'blue' }
        ]
      };
    },
    getSummary(sim) {
      return {
        headline: `Relatório da Mini Cidade (${sim.startYear}–${sim.year})`,
        subtitle: `MODO SANDBOX · ${sim.totalDays} DIAS SIMULADOS`,
        happiness: sim.avgHappiness, economy: Math.round(sim.economyIndex),
        kpis: [
          { lbl: 'ECONOMIA FINAL', val: `${Math.round(sim.economyIndex)}%`, sub: `comércio ${sim.commerceDeltaPct.toFixed(1)}%`, color: '#3ddc84' },
          { lbl: 'FELICIDADE MÉDIA', val: `${sim.avgHappiness}/100`, sub: 'dos 1.000 moradores', color: '#f6c453' },
          { lbl: 'FAMÍLIAS FORMADAS', val: `${sim.marriagesCount} 💍`, sub: `${sim.birthsCount} nascimentos`, color: '#f45ca8' },
          { lbl: 'RENDA CIRCULANDO', val: fmt(sim.state.gdp), sub: `desemprego: ${sim.unemploymentPct}%`, color: '#4da3ff' }
        ],
        notes: 'Modo Sandbox Livre: cada cidadão possui rotina diária, necessidades fisiológicas, amizades, relacionamentos e decisões próprias.',
        chartLabel: 'Evolução da Felicidade Média (0–100)', chartColor: '#3ddc84', series: sim.historySeries
      };
    },
    aggregateMonteCarlo(runs) {
      const avgHap = Math.round(runs.reduce((a, r) => a + r.happiness, 0) / runs.length);
      const avgEc = Math.round(runs.reduce((a, r) => a + r.economy, 0) / runs.length);
      return {
        metaLine: `MÉDIA DE 10 CIDADES SANDBOX (10 ANOS): Felicidade ${avgHap}/100 · Economia ${avgEc}%`,
        kpis: [
          { lbl: 'FELICIDADE MÉDIA', val: `${avgHap}/100`, sub: '10 cidades', color: '#f6c453' },
          { lbl: 'ECONOMIA MÉDIA', val: `${avgEc}%`, sub: 'índice base 100', color: '#3ddc84' },
          { lbl: 'AGENTES POR CIDADE', val: '1.000', sub: '10.000 simulados', color: '#4da3ff' },
          { lbl: 'ESTABILIDADE', val: 'Alta', sub: 'sem choques externos', color: '#f45ca8' }
        ]
      };
    }
  };

  // =========================================================================
  // CENARIO 5: MODO PERSONALIZADO (NARRATIVA, ANO E PERSONAGEM CRIADOS PELO USUARIO!)
  // =========================================================================
  const customScenario = {
    id: 'custom',
    badge: 'NARRATIVA PERSONALIZADA',
    defaultView: '3d',
    showLifeBars: false,
    handlesOwnEconomy: true,

    init(sim, options = {}) {
      const cfg = options.customConfig || {
        title: 'História Personalizada',
        startYear: 2026,
        duration: 10,
        economy: 100,
        inequality: 'brazil',
        betsOn: false,
        bankOn: false,
        char: {
          name: 'Lucas Andrade',
          age: 24,
          gender: 'M',
          archId: 0,
          job: 'Dono de Padaria',
          workplace: 'plaza',
          money: 2500,
          debt: 0,
          salary: 2800,
          socialClass: 'mid',
          goal: 'rich',
          traits: { greed: 65, caution: 55, empathy: 60, charisma: 70 }
        },
        chapters: []
      };

      sim.customConfig = cfg;
      sim.startYear = Number(cfg.startYear) || 2026;
      sim.year = sim.startYear;
      sim.month = 0;
      sim.day = 1;
      sim.totalYears = Number(cfg.duration) || 0;
      sim.economyIndex = Number(cfg.economy) || 100;

      const ch = cfg.char || {};
      const hero = sim.citizens[0];
      const fullName = (ch.name || 'Protagonista').trim();
      const firstName = fullName.split(' ')[0] || 'Herói';
      const isFemale = ch.gender === 'F';
      const startAge = Math.max(12, Math.min(90, Number(ch.age) || 25));
      const startMoney = Math.max(0, Number(ch.money) || 0);
      const startDebt = Math.max(0, Number(ch.debt) || 0);
      const startSalary = Math.max(0, Number(ch.salary) || 0);
      const sClass = ch.socialClass || 'mid';

      // Mapeia local de trabalho escolhido pelo usuario
      const wpMap = {
        plaza:    { x: 0,   z: 2,    name: 'Praça Central' },
        market:   { x: 12,  z: 17.2, name: 'Mercadinho' },
        hospital: { x: 12,  z: -6.8, name: 'Hospital' },
        factory:  { x: -36, z: -29.8,name: 'Fábricas' },
        school:   { x: -36, z: 5.2,  name: 'Escola' },
        cityHall: { x: -12, z: -6.8, name: 'Prefeitura' },
        farms:    { x: -84, z: 54,   name: 'Plantações' },
        home:     { x: sClass === 'rich' ? -18 : (sClass === 'mid' ? 6 : 44), z: 8, name: 'Em Casa' }
      };
      const wp = wpMap[ch.workplace] || wpMap.plaza;

      const homeX = sClass === 'rich' ? -18 : (sClass === 'mid' ? 6 : 44);
      const homeZ = sClass === 'rich' ? -16 : (sClass === 'mid' ? 14 : 24);

      Object.assign(hero, {
        name: firstName,
        fullName,
        age: startAge,
        isFemale,
        job: (ch.job || 'Empreendedor').trim(),
        employed: startSalary > 0,
        salary: startSalary,
        money: startMoney,
        investments: 0,
        debt: startDebt,
        socialClass: sClass,
        lifeGoal: ch.goal || 'rich',
        archId: Number(ch.archId) || 0,
        isVip: true,
        vipTag: firstName.toUpperCase(),
        vipColor: '#f6c453',
        homeX, homeZ,
        x: homeX, z: homeZ,
        workX: wp.x, workZ: wp.z, workPlaceName: wp.name,
        targetX: wp.x, targetZ: wp.z,
        naturalDeathAge: Math.max(startAge + 25, 86),
        effectiveDeathAge: Math.max(startAge + 25, 86)
      });

      if (ch.traits) {
        hero.traits.greed = Number(ch.traits.greed ?? 60);
        hero.traits.caution = Number(ch.traits.caution ?? 55);
        hero.traits.empathy = Number(ch.traits.empathy ?? 60);
        hero.traits.charisma = Number(ch.traits.charisma ?? 70);
      }

      sim.vips = { hero };
      sim.setCitizenGoal(hero.id, ch.goalText || '', ch.goal || 'rich', ch.focusMode || 'strict');
      const sortedChapters = [...(cfg.chapters || [])].sort((a, b) => (a.year * 12 + a.month) - (b.year * 12 + b.month));

      sim.state = {
        betsAllowed: !!cfg.betsOn,
        timeBankOpen: !!cfg.bankOn,
        aiWorldOn: !!cfg.aiWorldOn,
        aiStance: cfg.aiStance || 'auto',
        aiTrust: 68,
        aiAdoption: cfg.aiWorldOn ? 22 : 5,
        bankTier: 1,
        yearPrice: 45000,
        startMoney,
        startAge,
        peakNetWorth: startMoney - startDebt,
        chapters: sortedChapters,
        triggeredChapterIds: new Set(),
        famous: false,
        totalDebt: 0,
        gdp: 12000000
      };

      sim.logEvent(
        `✨ ${cfg.title || 'Narrativa Personalizada'} inicia em ${sim.startYear}! Protagonista: ${fullName} (${startAge} anos, ${hero.job}, ${fmt(startMoney)}).`,
        'gold', hero.id,
        {
          caption: (cfg.title || 'MINHA NARRATIVA').toUpperCase(),
          captionSub: `${fullName}, ${startAge} anos · ${hero.job} · Ano ${sim.startYear}`,
          captionColor: 'gold',
          sfx: 'fanfare'
        }
      );
      sim.addCitizenHistory(hero, `Iniciou jornada em ${sim.startYear} como ${hero.job}`);
    },

    stepDay(sim, isNewMonth, isNewYear) {
      if (!isNewMonth) return;
      const st = sim.state;
      const { hero } = sim.vips;

      if (isNewYear) {
        hero.age++;
      }

      // 1. Dispara capitulos criados pelo usuario na data exata!
      for (let i = 0; i < st.chapters.length; i++) {
        const ch = st.chapters[i];
        const key = `${i}_${ch.year}_${ch.month}`;
        if (!st.triggeredChapterIds.has(key) && Number(ch.year) === sim.year && Number(ch.month) === sim.month) {
          st.triggeredChapterIds.add(key);
          this._applyChapterEffect(sim, hero, ch);
        }
      }

      // 2. Economia mensal do protagonista (decisoes autonomas de objetivo + foco rodam no motor central _applyGoalMonthlyAI)
      const factor = sim.economyIndex / 100;
      if (hero.employed) {
        hero.money += hero.salary * factor;
      }
      // Custo de vida basico (reduzido levemente quando em Foco Forte para poupar)
      const costFactor = hero.goalFocusMode === 'strict' ? 0.36 : 0.45;
      hero.money = Math.max(0, hero.money - Math.min(hero.salary * costFactor, 2200));

      // Economia da cidade
      let totalMoney = 0, totalDebt = 0;
      for (const c of sim.citizens) {
        if (!c.alive) continue;
        if (isNewYear && c !== hero) c.age++;
        if (c !== hero && c.age >= 18) {
          c.money = Math.max(0, c.money + (c.employed ? c.salary * factor : 250) - c.salary * 0.72);
          if (st.betsAllowed && sim.rng() < 0.08) {
            const lost = 120 + sim.rng() * 380;
            c.money = Math.max(0, c.money - lost);
            if (c.money === 0) c.debt += lost;
          }
        }
        totalMoney += c.money + c.investments;
        totalDebt += c.debt;
      }
      if (sim.economyIndex < 100) sim.economyIndex = Math.min(100, sim.economyIndex + 0.5);
      st.gdp = Math.round(totalMoney);
      st.totalDebt = Math.round(totalDebt);

      const netWorth = Math.round(hero.money + hero.investments + hero.propertiesOwned * 90000 - hero.debt);
      if (netWorth > st.peakNetWorth) st.peakNetWorth = netWorth;

      sim.historySeries.push({
        label: sim.getFullDateStr(),
        primary: Math.max(0, netWorth),
        secondary: hero.happiness
      });
    },

    _applyChapterEffect(sim, hero, ch) {
      const eff = ch.effect || 'none';
      const cap = (ch.caption || 'ACONTECIMENTO NA HISTÓRIA').trim();
      const desc = (ch.desc || cap).trim();

      if (eff === 'char_bonus_10k') { hero.money += 10000; sim.spawnFloatText(hero.x, hero.z, '+R$ 10 MIL', '#4ade80'); sim.setBubble(hero, 'money', 5); }
      else if (eff === 'char_bonus_100k') { hero.money += 100000; sim.spawnFloatText(hero.x, hero.z, '+R$ 100 MIL', '#4ade80'); sim.setBubble(hero, 'money', 5); hero.celebrateTimer = 3.5; }
      else if (eff === 'char_bonus_1m') { hero.money += 1000000; sim.spawnFloatText(hero.x, hero.z, '+R$ 1 MILHÃO!', '#ffe14d'); sim.setBubble(hero, 'money', 6); hero.celebrateTimer = 4; }
      else if (eff === 'char_lose_half') { hero.money = Math.round(hero.money * 0.5); hero.investments = Math.round(hero.investments * 0.5); sim.spawnFloatText(hero.x, hero.z, '-50% SALDO', '#ff5c6c'); sim.setBubble(hero, 'debt', 5); }
      else if (eff === 'char_mayor') { sim.mayorId = hero.id; hero.job = 'Prefeito'; hero.vipTag = `PREFEITO ${hero.name.toUpperCase()}`; sim.setBubble(hero, 'trophy', 6); hero.celebrateTimer = 4; }
      else if (eff === 'char_fame') { sim.state.famous = true; hero.happiness = Math.min(100, hero.happiness + 18); sim.setBubble(hero, 'trophy', 6); }
      else if (['pandemia', 'enchente', 'crise', 'greve', 'ubi', 'boom_btc', 'show_praca', 'toggle_bets', 'toggle_timebank', 'toggle_ai_world', 'ai_good_boom', 'ai_dark_wave'].includes(eff)) {
        sim.triggerDirectorEvent(eff);
      }

      sim.addCitizenHistory(hero, desc);
      sim.logEvent(`🎬 ${desc}`, 'gold', hero.id, {
        caption: cap.toUpperCase(),
        captionSub: desc,
        captionColor: eff === 'char_lose_half' ? 'red' : 'gold',
        sfx: eff === 'char_lose_half' ? 'alert' : 'fanfare',
        phone: {
          header: '📖 CAPÍTULO DA HISTÓRIA',
          headerClass: 'blue',
          big: cap,
          sub: desc,
          btn: 'CONTINUAR'
        }
      });
    },

    getHUD(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      const net = Math.round(hero.money + hero.investments + hero.propertiesOwned * 90000 - hero.debt);
      const goalText = (hero.lifeGoalText || 'Livre').slice(0, 26) + ((hero.lifeGoalText || '').length > 26 ? '…' : '');
      const focusPct = Math.round(hero.goalFocus ?? 85);
      const progPct = Math.round(hero.goalProgress ?? 0);

      return {
        dateMain: sim.getDateLabel(),
        dateSub: `${hero.fullName.toUpperCase()}, ${hero.age} ANOS · ${hero.job.toUpperCase()}`,
        rightTitle: `A VIDA DE ${hero.name.toUpperCase()}`,
        rightRows: [
          { label: 'agora', val: hero.activity.replace(/^[^\wÀ-ú]+/, '').slice(0, 22), color: '#38bdf8' },
          { label: 'profissão', val: hero.job, color: '#4da3ff' },
          { label: 'objetivo', val: goalText, color: '#f6c453' },
          { label: 'progresso / foco', val: `${progPct}% · 🎯 ${focusPct}%`, color: progPct >= 100 ? '#3ddc84' : '#f6c453' },
          hero.goalCurrentStep ? { label: 'próximo passo', val: hero.goalCurrentStep.slice(0, 24) + (hero.goalCurrentStep.length > 24 ? '…' : ''), color: '#38bdf8' } : null,
          { label: 'saldo + invest.', val: fmt(hero.money + hero.investments), color: '#3ddc84' },
          hero.aiStartup ? { label: 'empresa IA', val: `${hero.aiStartup.name} (${hero.aiStartup.users} usr)`, color: hero.aiStartup.alignment === 'evil' ? '#ff5c6c' : '#38bdf8' } : null,
          hero.aiStartup ? { label: 'receita IA/mês', val: `${fmt(hero.aiStartup.monthlyRev)} · Conf. ${Math.round(st.aiTrust ?? 68)}%`, color: hero.aiStartup.alignment === 'evil' ? '#f45ca8' : '#3ddc84' } : null,
          hero.propertiesOwned > 0 ? { label: 'imóveis/negócios', val: `${hero.propertiesOwned}`, color: '#eab308' } : null,
          { label: 'família', val: hero.married ? `Casado(a) · ${hero.children} filho(s)` : `Solteiro(a) · ${hero.friends.length} amigos`, color: '#f45ca8' },
          hero.aiStartup ? { badge: hero.aiStartup.alignment === 'evil' ? '☠️ IA SOMBRIA NA SOCIEDADE' : '🤖 MUNDO DAS IAs · INOVAÇÃO', cls: hero.aiStartup.alignment === 'evil' ? 'alert' : 'law' } : (st.aiWorldOn ? { badge: `🤖 MUNDO DAS IAs (${Math.round(st.aiTrust ?? 68)}% conf.)`, cls: 'law' } : null),
          hero.goalCompleted ? { badge: '🏆 OBJETIVO CONCLUÍDO!', cls: 'gold' } : null,
          st.famous ? { badge: '🔥 CELEBRIDADE NA CIDADE', cls: 'gold' } : null,
          sim.activeEvents.pandemia > 0 ? { badge: '🦠 PANDEMIA ATIVA', cls: 'alert' } : null
        ].filter(Boolean),
        kpis: [
          { title: 'PATRIMÔNIO', val: fmt(net), sub: `inicial: ${fmt(st.startMoney)}`, cls: 'gold' },
          { title: 'SALÁRIO/MÊS', val: fmt(hero.salary), sub: hero.workPlaceName, cls: 'blue' },
          { title: 'FELICIDADE', val: `${hero.happiness}/100`, sub: `pico: ${fmt(st.peakNetWorth)}`, cls: hero.happiness >= 60 ? 'green' : '' },
          { title: 'META & FOCO', val: `${progPct}%`, sub: `foco ${focusPct}% · ${hero.goalRedirects || 0} ajustes`, cls: progPct >= 100 ? 'green' : 'gold' }
        ]
      };
    },

    getSummary(sim) {
      const st = sim.state;
      const { hero } = sim.vips;
      const net = Math.round(hero.money + hero.investments + hero.propertiesOwned * 90000 - hero.debt);
      const goalStatus = hero.goalCompleted ? 'CONCLUÍDO (100%)' : `${hero.goalProgress || 0}% alcançado`;
      return {
        headline: `${hero.fullName}: de ${fmt(st.startMoney)} para ${fmt(net)}`,
        subtitle: `${(sim.customConfig && sim.customConfig.title) || 'NARRATIVA PERSONALIZADA'} (${sim.startYear}–${sim.year})`,
        netWorth: net,
        happiness: hero.happiness,
        kpis: [
          { lbl: 'PATRIMÔNIO FINAL', val: fmt(net), sub: `começou com ${fmt(st.startMoney)}`, color: '#f6c453' },
          { lbl: 'OBJETIVO DE VIDA', val: `${hero.goalProgress || 0}%`, sub: (hero.lifeGoalText || 'Livre').slice(0, 34), color: hero.goalCompleted ? '#3ddc84' : '#f6c453' },
          { lbl: 'IDADE & CARREIRA', val: `${hero.age} anos`, sub: `${hero.job} (${fmt(hero.salary)}/mês)`, color: '#4da3ff' },
          { lbl: 'FELICIDADE & FOCO', val: `${hero.happiness}/100`, sub: `Foco ${Math.round(hero.goalFocus || 80)}% · ${hero.goalRedirects || 0} ajustes`, color: '#3ddc84' }
        ],
        notes: `Trajetória de ${hero.fullName}: objetivo "${hero.lifeGoalText || 'Livre'}" (${goalStatus}). Iniciou em ${sim.startYear} aos ${st.startAge} anos com ${fmt(st.startMoney)}, atingiu pico patrimonial de ${fmt(st.peakNetWorth)} e encerrou em ${sim.year} com ${fmt(net)}.`,
        chartLabel: `Evolução do Patrimônio de ${hero.name} (${sim.startYear}–${sim.year})`,
        chartColor: '#f6c453',
        series: sim.historySeries
      };
    },

    aggregateMonteCarlo(runs) {
      const avgNet = runs.reduce((a, r) => a + r.netWorth, 0) / runs.length;
      const avgHap = Math.round(runs.reduce((a, r) => a + r.happiness, 0) / runs.length);
      return {
        metaLine: `MÉDIA DE 10 SIMULAÇÕES DA SUA NARRATIVA: Patrimônio ${fmt(avgNet)} · Felicidade ${avgHap}/100`,
        kpis: [
          { lbl: 'PATRIMÔNIO MÉDIO (10x)', val: fmt(avgNet), sub: 'média de 10 linhas do tempo', color: '#f6c453' },
          { lbl: 'FELICIDADE MÉDIA', val: `${avgHap}/100`, sub: 'do protagonista', color: '#3ddc84' },
          { lbl: 'CIDADES SIMULADAS', val: '10', sub: '1.000 agentes cada', color: '#4da3ff' },
          { lbl: 'CONSISTÊNCIA', val: '100%', sub: 'roteiro executado', color: '#f45ca8' }
        ]
      };
    }
  };

  window.MiniSoc.scenarios = {
    time_travel: timeTravelScenario,
    bets: betsScenario,
    time_bank: timeBankScenario,
    sandbox: sandboxScenario,
    custom: customScenario
  };
})();
