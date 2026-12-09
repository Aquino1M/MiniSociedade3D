(function () {
  window.MiniSoc = window.MiniSoc || {};

  const TILE_W = 16, TILE_H = 24, COLS = 16, ROWS = 16, TOTAL_ARCHETYPES = 64;
  const SKINS = ['#f8d2b4', '#e8b48a', '#c98a5b', '#9c6137', '#6c3e20'];
  const HAIRS = ['#141414', '#3b2414', '#6b3e1e', '#d6a444', '#a83424', '#d8dde6', '#222831'];
  const SHIRTS = ['#e63946','#2a9d8f','#e9c46a','#f4a261','#457b9d','#7b2cbf','#f1faee','#3a86ff','#ff006e','#fb5607','#2ec4b6','#6a994e','#bc4749','#5e60ce','#ffb703','#219ebc','#8338ec','#495057'];
  const PANTS = ['#1d3557','#2b2d42','#3d405b','#4a3525','#1b1b1e','#264653','#5c4033'];
  const HATS = ['none','none','none','none','straw','cap','beanie'];

  function seededRand(seed) {
    let s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  const PRESETS = [
    { skin: '#e8b48a', hair: '#121212', shirt: '#f4f1ea', pants: '#232830', hat: 'none', dress: false, crown: false, suit: true,  tie: '#b08968', glasses: false, child: false },
    { skin: '#9c6137', hair: '#e2e8f0', shirt: '#1a2744', pants: '#111827', hat: 'none', dress: true,  crown: true,  suit: true,  tie: '#e63946', glasses: false, child: false },
    { skin: '#9c6137', hair: '#141414', shirt: '#e07a24', pants: '#3b2c20', hat: 'none', dress: false, crown: false, suit: false, tie: null,      glasses: false, child: false },
    { skin: '#c98a5b', hair: '#141414', shirt: '#1b998b', pants: '#1d3557', hat: 'none', dress: true,  crown: false, suit: false, tie: null,      glasses: false, child: false },
    { skin: '#9c6137', hair: '#1c1917', shirt: '#8b5e34', pants: '#2c3e50', hat: 'none', dress: false, crown: false, suit: false, tie: null,      glasses: false, child: true  },
    { skin: '#c98a5b', hair: '#26180d', shirt: '#eab308', pants: '#1e293b', hat: 'cap',  dress: false, crown: false, suit: false, tie: null,      glasses: false, child: false },
    { skin: '#f8d2b4', hair: '#3b2414', shirt: '#f8fafc', pants: '#1e3a8a', hat: 'none', dress: false, crown: false, suit: true,  tie: '#38bdf8', glasses: true,  child: false },
    { skin: '#e8b48a', hair: '#555555', shirt: '#2563eb', pants: '#334155', hat: 'straw',dress: false, crown: false, suit: false, tie: null,      glasses: false, child: false },
    { skin: '#f8d2b4', hair: '#d8dde6', shirt: '#1e293b', pants: '#0f172a', hat: 'none', dress: false, crown: false, suit: true,  tie: '#facc15', glasses: true,  child: false }
  ];

  const ARCHETYPES = [];
  const rand = seededRand(424242);
  for (let i = 0; i < TOTAL_ARCHETYPES; i++) {
    if (i < PRESETS.length) ARCHETYPES.push(PRESETS[i]);
    else {
      const isElderly = i >= 54, isChild = i >= 48 && i < 54;
      ARCHETYPES.push({
        skin: SKINS[Math.floor(rand() * SKINS.length)],
        hair: isElderly ? '#dde3ec' : HAIRS[Math.floor(rand() * HAIRS.length)],
        shirt: SHIRTS[Math.floor(rand() * SHIRTS.length)],
        pants: PANTS[Math.floor(rand() * PANTS.length)],
        hat: isChild ? 'none' : HATS[Math.floor(rand() * HATS.length)],
        dress: !isChild && rand() < 0.35,
        crown: false,
        suit: !isChild && rand() < 0.14,
        tie: rand() < 0.5 ? '#dc2626' : '#f59e0b',
        glasses: rand() < 0.16,
        child: isChild
      });
    }
  }

  function px(ctx, ox, oy, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(ox + x, oy + y, w, h); }

  function drawCharacterFrame(ctx, ox, oy, arch, frame) {
    const yOff = arch.child ? 4 : 0;
    const bob = (frame === 1 || frame === 2) ? -1 : 0;
    const baseY = oy + yOff + bob;
    const O = '#0e1116';

    if (arch.crown) {
      px(ctx, ox, baseY, 4, 0, 8, 3, O);
      px(ctx, ox, baseY, 5, 1, 6, 2, '#facc15');
      px(ctx, ox, baseY, 5, 0, 1, 1, '#fef08a');
      px(ctx, ox, baseY, 7, 0, 2, 1, '#fef08a');
      px(ctx, ox, baseY, 10, 0, 1, 1, '#fef08a');
      px(ctx, ox, baseY, 7, 1, 2, 1, '#ef4444');
    }

    px(ctx, ox, baseY, 3, 2, 10, 9, O);
    px(ctx, ox, baseY, 4, 3, 8, 7, arch.skin);
    px(ctx, ox, baseY, 4, 3, 8, 2, arch.hair);
    px(ctx, ox, baseY, 4, 4, 1, 3, arch.hair);
    px(ctx, ox, baseY, 11, 4, 1, 2, arch.hair);
    if (arch.dress) {
      px(ctx, ox, baseY, 3, 5, 2, 6, O); px(ctx, ox, baseY, 4, 5, 1, 5, arch.hair);
      px(ctx, ox, baseY, 11, 5, 2, 6, O); px(ctx, ox, baseY, 11, 5, 1, 5, arch.hair);
    }

    if (arch.hat === 'straw') {
      px(ctx, ox, baseY, 2, 2, 12, 2, O); px(ctx, ox, baseY, 3, 2, 10, 1, '#e6c27a');
      px(ctx, ox, baseY, 4, 0, 8, 3, O); px(ctx, ox, baseY, 5, 1, 6, 2, '#f2d388');
      px(ctx, ox, baseY, 5, 2, 6, 1, '#b91c1c');
    } else if (arch.hat === 'cap') {
      px(ctx, ox, baseY, 3, 1, 10, 3, O); px(ctx, ox, baseY, 4, 2, 8, 1, '#dc2626');
      px(ctx, ox, baseY, 4, 1, 6, 1, '#ef4444'); px(ctx, ox, baseY, 10, 3, 3, 1, O);
    } else if (arch.hat === 'beanie') {
      px(ctx, ox, baseY, 4, 1, 8, 3, O); px(ctx, ox, baseY, 5, 2, 6, 1, '#3b82f6');
    }

    px(ctx, ox, baseY, 5, 6, 2, 2, '#ffffff'); px(ctx, ox, baseY, 9, 6, 2, 2, '#ffffff');
    px(ctx, ox, baseY, 6, 6, 1, 2, O); px(ctx, ox, baseY, 10, 6, 1, 2, O);
    if (arch.glasses) {
      px(ctx, ox, baseY, 5, 6, 2, 1, '#0f172a'); px(ctx, ox, baseY, 9, 6, 2, 1, '#0f172a');
      px(ctx, ox, baseY, 7, 6, 2, 1, '#0f172a');
    }
    px(ctx, ox, baseY, 7, 9, 2, 1, '#5a2d1a');

    const torsoH = arch.child ? 5 : 7;
    px(ctx, ox, baseY, 3, 11, 10, torsoH + 1, O);
    px(ctx, ox, baseY, 4, 11, 8, torsoH, arch.shirt);
    if (arch.suit && !arch.child) {
      px(ctx, ox, baseY, 7, 11, 2, 5, '#ffffff');
      px(ctx, ox, baseY, 7, 12, 2, 4, arch.tie || '#e63946');
    }

    if (frame === 3) {
      px(ctx, ox, baseY, 1, 7, 3, 6, O); px(ctx, ox, baseY, 2, 8, 1, 4, arch.shirt); px(ctx, ox, baseY, 2, 7, 1, 1, arch.skin);
      px(ctx, ox, baseY, 12, 7, 3, 6, O); px(ctx, ox, baseY, 13, 8, 1, 4, arch.shirt); px(ctx, ox, baseY, 13, 7, 1, 1, arch.skin);
    } else {
      const armL = frame === 1 ? 10 : (frame === 2 ? 12 : 11);
      const armR = frame === 2 ? 10 : (frame === 1 ? 12 : 11);
      px(ctx, ox, baseY, 1, armL, 3, 6, O); px(ctx, ox, baseY, 2, armL + 1, 1, 3, arch.shirt); px(ctx, ox, baseY, 2, armL + 4, 1, 1, arch.skin);
      px(ctx, ox, baseY, 12, armR, 3, 6, O); px(ctx, ox, baseY, 13, armR + 1, 1, 3, arch.shirt); px(ctx, ox, baseY, 13, armR + 4, 1, 1, arch.skin);
    }

    const legTop = 11 + torsoH, legH = arch.child ? 3 : 5;
    if (arch.dress) {
      px(ctx, ox, baseY, 3, legTop - 1, 10, legH, O);
      px(ctx, ox, baseY, 4, legTop - 1, 8, legH - 1, arch.shirt);
      const fL = frame === 1 ? 0 : 1, fR = frame === 2 ? 0 : 1;
      px(ctx, ox, baseY, 4, legTop + legH - 2 + fL, 3, 2, O);
      px(ctx, ox, baseY, 9, legTop + legH - 2 + fR, 3, 2, O);
    } else {
      const stepL = frame === 1 ? -1 : 0, stepR = frame === 2 ? -1 : 0;
      px(ctx, ox, baseY, 4, legTop + stepL, 4, legH + 1, O);
      px(ctx, ox, baseY, 5, legTop + stepL, 2, legH - 1, arch.pants);
      px(ctx, ox, baseY, 5, legTop + stepL + legH - 1, 2, 1, '#111111');
      px(ctx, ox, baseY, 8, legTop + stepR, 4, legH + 1, O);
      px(ctx, ox, baseY, 9, legTop + stepR, 2, legH - 1, arch.pants);
      px(ctx, ox, baseY, 9, legTop + stepR + legH - 1, 2, 1, '#111111');
    }
  }

  let cachedAtlas = null;
  function buildSpriteAtlas() {
    if (cachedAtlas) return cachedAtlas;
    const canvas = document.createElement('canvas');
    canvas.width = COLS * TILE_W; canvas.height = ROWS * TILE_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < TOTAL_ARCHETYPES; i++) {
      const arch = ARCHETYPES[i], row = Math.floor(i / 4), colGroup = (i % 4) * 4;
      for (let f = 0; f < 4; f++) drawCharacterFrame(ctx, (colGroup + f) * TILE_W, row * TILE_H, arch, f);
    }
    cachedAtlas = { canvas, cols: COLS, rows: ROWS, tileW: TILE_W, tileH: TILE_H, totalArchetypes: TOTAL_ARCHETYPES };
    return cachedAtlas;
  }

  function getAtlasUV(archetypeId, frame) {
    const id = ((archetypeId % TOTAL_ARCHETYPES) + TOTAL_ARCHETYPES) % TOTAL_ARCHETYPES;
    const row = Math.floor(id / 4), col = (id % 4) * 4 + (frame & 3);
    return [col / COLS, 1.0 - (row + 1) / ROWS];
  }

  function drawPortrait(targetCanvas, archetypeId) {
    const atlas = buildSpriteAtlas();
    const id = ((archetypeId % TOTAL_ARCHETYPES) + TOTAL_ARCHETYPES) % TOTAL_ARCHETYPES;
    const row = Math.floor(id / 4), col = (id % 4) * 4;
    const ctx = targetCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.drawImage(atlas.canvas, col * TILE_W, row * TILE_H, TILE_W, TILE_H, 8, 0, 32, 48);
  }

  window.MiniSoc.sprites = { buildSpriteAtlas, getAtlasUV, drawPortrait, COLS, ROWS, TOTAL_ARCHETYPES };
})();
