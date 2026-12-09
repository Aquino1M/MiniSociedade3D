(function () {
  window.MiniSoc = window.MiniSoc || {};
  const ROAD_LINES = [-72, -48, -24, 0, 24, 48, 72];
  const MAX_CITIZENS = 1000;

  function makeBuildingTexture(baseColor, winColor, rows = 4, cols = 4) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseColor; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(0, 56, 64, 8);
    const padX = 64 / (cols + 1), padY = 56 / (rows + 1);
    ctx.fillStyle = winColor;
    for (let r = 1; r <= rows; r++) for (let col = 1; col <= cols; col++) ctx.fillRect(col * padX - 4, r * padY - 4, 7, 8);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  function makeClockFaceTexture() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#f6c453'; ctx.stroke();
    ctx.fillStyle = '#fefce8'; ctx.beginPath(); ctx.arc(64, 64, 50, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillRect(64 + Math.cos(a) * 40 - 2.5, 64 + Math.sin(a) * 40 - 2.5, 5, 5); }
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 28); ctx.moveTo(64, 64); ctx.lineTo(88, 72); ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(64, 64, 5, 0, Math.PI * 2); ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  class City3DRenderer {
    constructor(canvas3d, canvasOverlay) {
      this.canvas = canvas3d; this.overlay = canvasOverlay; this.octx = canvasOverlay.getContext('2d');
      this.viewMode = '3d'; this.autoCam = true; this.dayNightEnabled = true; this.followCitizenId = null; this.lockFollow = false;
      this.heatmapMode = 'normal'; // 'normal' | 'wealth' | 'happiness' | 'debt' | 'health'
      this.target = new THREE.Vector3(0, 0, 0); this.desiredTarget = new THREE.Vector3(0, 0, 0);
      this.yaw = 0.72; this.desiredYaw = 0.72; this.pitch = 0.62; this.desiredPitch = 0.62;
      this.distance = 86; this.desiredDistance = 86;
      this.keys = {}; this.isDragging = false; this.dragButton = 0; this.lastMouse = { x: 0, y: 0 }; this.dragMoved = 0;
      this.cars = []; this.streetBulbs = []; this.riverMesh = null; this.floodMesh = null; this.floodFoamMesh = null;
      this.groundMesh = null; this.fountainWater = null; this.meteorMesh = null; this.craterMesh = null; this.plazaRing = null;
      this.cityBuildings = [];
      this.timeBankTier1 = null; this.timeBankTier2 = null;
      this.buildingMaterials = [];
      this.rainPoints = null;

      this._initThree(); this._buildTerrainAndHills(); this._buildRoadsAndBlocks();
      this._buildLandmarks(); this._buildCars(32); this._buildRainParticles(); this._buildCitizensInstanced();
      this._bindControls(); this.resize();
    }

    _initThree() {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene = new THREE.Scene();
      this.skyColor = new THREE.Color('#8dc6e8');
      this.scene.background = this.skyColor;
      this.scene.fog = new THREE.FogExp2('#9ad0ee', 0.0032);

      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      this.perspCam = new THREE.PerspectiveCamera(42, aspect, 0.5, 650);
      const frustum = 64;
      this.orthoCam = new THREE.OrthographicCamera(-frustum * aspect, frustum * aspect, frustum, -frustum, -250, 500);
      this.activeCam = this.perspCam;

      this.hemiLight = new THREE.HemisphereLight('#e0f2fe', '#4d7c46', 0.85);
      this.scene.add(this.hemiLight);
      this.sun = new THREE.DirectionalLight('#fff7e6', 1.15);
      this.sun.position.set(85, 130, 65); this.sun.castShadow = true;
      this.sun.shadow.mapSize.width = 2048; this.sun.shadow.mapSize.height = 2048;
      this.sun.shadow.camera.near = 20; this.sun.shadow.camera.far = 340;
      const d = 115;
      this.sun.shadow.camera.left = -d; this.sun.shadow.camera.right = d; this.sun.shadow.camera.top = d; this.sun.shadow.camera.bottom = -d;
      this.sun.shadow.bias = -0.0008;
      this.scene.add(this.sun);
    }

    _buildTerrainAndHills() {
      this.groundMat = new THREE.MeshLambertMaterial({ color: '#6ea858' });
      this.groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), this.groundMat);
      this.groundMesh.rotation.x = -Math.PI / 2; this.groundMesh.position.y = -0.06; this.groundMesh.receiveShadow = true;
      this.scene.add(this.groundMesh);

      const hillMat1 = new THREE.MeshLambertMaterial({ color: '#5c9449' });
      const hillMat2 = new THREE.MeshLambertMaterial({ color: '#4d7f3e' });
      const hillSpecs = [[-125,-110,55,22],[-55,-135,65,28],[25,-135,60,26],[115,-120,58,24],[-135,-30,52,20],[-135,50,55,24],[-115,125,62,25],[-25,138,60,22],[65,135,58,20],[135,85,55,18],[140,-15,54,21]];
      hillSpecs.forEach(([hx, hz, rad, h], i) => {
        const mesh = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), i % 2 === 0 ? hillMat1 : hillMat2);
        mesh.position.set(hx, h * 0.42, hz); mesh.rotation.y = i * 0.8; this.scene.add(mesh);
      });

      const farmColors = ['#8db854', '#a7c957', '#7aa646', '#c9a653'];
      for (let i = 0; i < 6; i++) {
        const fmesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 22), new THREE.MeshLambertMaterial({ color: farmColors[i % farmColors.length] }));
        fmesh.rotation.x = -Math.PI / 2; fmesh.position.set(-96 + (i % 2) * 20, 0.01, 44 + Math.floor(i / 2) * 24);
        this.scene.add(fmesh);
      }

      const riverBed = new THREE.Mesh(new THREE.PlaneGeometry(24, 340), new THREE.MeshLambertMaterial({ color: '#3b6d8c' }));
      riverBed.rotation.x = -Math.PI / 2; riverBed.position.set(92, -0.02, 0); this.scene.add(riverBed);

      this.riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 340), new THREE.MeshLambertMaterial({ color: '#2e8bc0', transparent: true, opacity: 0.88 }));
      this.riverMesh.rotation.x = -Math.PI / 2; this.riverMesh.position.set(92, 0.04, 0); this.scene.add(this.riverMesh);

      // Agua invasora da enchente (cobre de x=floodEdgeX ate o rio leste + frente de onda)
      this.floodMesh = new THREE.Mesh(new THREE.PlaneGeometry(180, 260), new THREE.MeshLambertMaterial({ color: '#1b6ca8', transparent: true, opacity: 0.78 }));
      this.floodMesh.rotation.x = -Math.PI / 2; this.floodMesh.position.set(110, -0.8, 0); this.floodMesh.visible = false;
      this.scene.add(this.floodMesh);

      this.floodFoamMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 260), new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.72 }));
      this.floodFoamMesh.rotation.x = -Math.PI / 2; this.floodFoamMesh.position.set(20, -0.8, 0); this.floodFoamMesh.visible = false;
      this.scene.add(this.floodFoamMesh);

      // Meteoro e Cratera de Impacto
      this.meteorMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(6.5, 1), new THREE.MeshBasicMaterial({ color: '#ff5c26' }));
      this.meteorMesh.position.set(60, 120, -40); this.meteorMesh.visible = false;
      this.scene.add(this.meteorMesh);

      this.craterMesh = new THREE.Mesh(new THREE.CircleGeometry(28, 24), new THREE.MeshBasicMaterial({ color: '#451a03', transparent: true, opacity: 0.85 }));
      this.craterMesh.rotation.x = -Math.PI / 2; this.craterMesh.position.set(0, 0.22, 0); this.craterMesh.visible = false;
      this.scene.add(this.craterMesh);
    }

    _buildRoadsAndBlocks() {
      const roadMat = new THREE.MeshLambertMaterial({ color: '#3b424c' });
      const sidewalkMat = new THREE.MeshLambertMaterial({ color: '#c8c4b8' });
      const stripeMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
      const lampPostMat = new THREE.MeshLambertMaterial({ color: '#334155' });
      const span = 164;

      for (const pos of ROAD_LINES) {
        const swH = new THREE.Mesh(new THREE.BoxGeometry(span, 0.14, 9.6), sidewalkMat); swH.position.set(0, 0.02, pos); swH.receiveShadow = true; this.scene.add(swH);
        const swV = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, span), sidewalkMat); swV.position.set(pos, 0.02, 0); swV.receiveShadow = true; this.scene.add(swV);
        const rdH = new THREE.Mesh(new THREE.BoxGeometry(span, 0.16, 6.2), roadMat); rdH.position.set(0, 0.04, pos); rdH.receiveShadow = true; this.scene.add(rdH);
        const rdV = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, span), roadMat); rdV.position.set(pos, 0.04, 0); rdV.receiveShadow = true; this.scene.add(rdV);

        for (let t = -76; t <= 76; t += 8) {
          if (ROAD_LINES.some(r => Math.abs(r - t) < 5)) continue;
          const stH = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.25), stripeMat); stH.rotation.x = -Math.PI / 2; stH.position.set(t, 0.13, pos); this.scene.add(stH);
          const stV = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 3.4), stripeMat); stV.rotation.x = -Math.PI / 2; stV.position.set(pos, 0.13, t); this.scene.add(stV);
        }
      }

      // Postes de iluminacao publica nas esquinas principais (acendem a noite!)
      for (const lx of [-48, -24, 0, 24, 48]) {
        for (const lz of [-48, -24, 0, 24, 48]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 3.4, 6), lampPostMat);
          post.position.set(lx + 4.4, 1.7, lz + 4.4);
          this.scene.add(post);
          const bulbMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), bulbMat);
          bulb.position.set(lx + 4.4, 3.5, lz + 4.4);
          this.scene.add(bulb);
          this.streetBulbs.push(bulbMat);
        }
      }

      const plaza = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.22, 16.5), new THREE.MeshLambertMaterial({ color: '#d8d2c2' }));
      plaza.position.set(0, 0.08, 0); plaza.receiveShadow = true; this.scene.add(plaza);

      const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.6, 12), new THREE.MeshLambertMaterial({ color: '#94a3b8' }));
      fBase.position.set(0, 0.45, 3.8); this.scene.add(fBase);
      this.fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.55, 12), new THREE.MeshLambertMaterial({ color: '#38bdf8' }));
      this.fountainWater.position.set(0, 0.54, 3.8); this.scene.add(this.fountainWater);

      this.plazaRingMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.7, side: THREE.DoubleSide });
      this.plazaRing = new THREE.Mesh(new THREE.RingGeometry(7.2, 8.6, 32), this.plazaRingMat);
      this.plazaRing.rotation.x = -Math.PI / 2; this.plazaRing.position.set(0, 0.24, 0); this.plazaRing.visible = false;
      this.scene.add(this.plazaRing);

      const rng = window.MiniSoc.sim.createRNG(998877);
      const wallColors = ['#e8d8c3','#d9b99b','#e29578','#f2cc8f','#81b29a','#98c1d9','#e5989b','#cbd5e1','#f4a261','#b5c99a'];
      const roofColors = ['#a44a3f','#8c3b2b','#b55239','#6d4c41','#475569'];
      const texDay = wallColors.map(c => makeBuildingTexture(c, '#2b3a4a', 3, 3));
      const texNight = wallColors.map(c => makeBuildingTexture(c, '#fde047', 3, 3));
      this.buildingMatPairs = wallColors.map((_, idx) => {
        const mat = new THREE.MeshLambertMaterial({ map: texDay[idx] });
        this.buildingMaterials.push({ mat, dayMap: texDay[idx], nightMap: texNight[idx] });
        return mat;
      });

      const trunkMat = new THREE.MeshLambertMaterial({ color: '#6b4423' });
      const leaf1 = new THREE.MeshLambertMaterial({ color: '#3c7a38' }), leaf2 = new THREE.MeshLambertMaterial({ color: '#4d9244' });

      const addTree = (x, z, scale = 1) => {
        const g = new THREE.Group();
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.3 * scale, 1.8 * scale, 6), trunkMat); tr.position.y = 0.9 * scale; tr.castShadow = true; g.add(tr);
        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45 * scale, 0), rng() < 0.5 ? leaf1 : leaf2); cr.position.y = 2.4 * scale; cr.castShadow = true; g.add(cr);
        g.position.set(x, 0, z); this.scene.add(g);
      };
      addTree(-6.5, -6.5, 1.1); addTree(6.5, -6.5, 1.1); addTree(-6.5, 6.5, 1.1); addTree(6.5, 6.5, 1.1);

      for (let bx = -60; bx <= 60; bx += 24) {
        for (let bz = -60; bz <= 60; bz += 24) {
          if ((Math.abs(bx) <= 14 && Math.abs(bz) <= 14) || (bx === -36 && bz === -36) || (bx === -36 && bz === 0)) continue;
          const distCenter = Math.hypot(bx, bz), isPeriferia = bx >= 36 || distCenter > 62, isCenter = distCenter < 34;
          for (const [ox, oz] of [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2]]) {
            const x = bx + ox + (rng() * 1.2 - 0.6), z = bz + oz + (rng() * 1.2 - 0.6);
            if (rng() < 0.16) { addTree(x, z, 0.9 + rng() * 0.45); continue; }
            const w = 4.2 + rng() * 2.4, d = 4.2 + rng() * 2.4;
            const h = isPeriferia ? (2.4 + rng() * 2.0) : (isCenter ? (6.5 + rng() * 9.5) : (3.2 + rng() * 4.5));
            const baseMat = this.buildingMatPairs[Math.floor(rng() * this.buildingMatPairs.length)];
            const bMat = baseMat.clone();
            const pairRef = this.buildingMaterials.find(bm => bm.mat === baseMat);
            if (pairRef) this.buildingMaterials.push({ mat: bMat, dayMap: pairRef.dayMap, nightMap: pairRef.nightMap });
            const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
            body.position.set(x, h / 2 + 0.05, z); body.castShadow = true; body.receiveShadow = true; this.scene.add(body);
            let roofMesh = null;
            if (h < 6.2) {
              roofMesh = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.9, 4), new THREE.MeshLambertMaterial({ color: roofColors[Math.floor(rng() * roofColors.length)] }));
              roofMesh.position.set(x, h + 0.95, z); roofMesh.rotation.y = Math.PI / 4; roofMesh.castShadow = true; this.scene.add(roofMesh);
            } else {
              roofMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.45, d * 0.92), new THREE.MeshLambertMaterial({ color: '#475569' }));
              roofMesh.position.set(x, h + 0.25, z); this.scene.add(roofMesh);
            }
            this.cityBuildings.push({
              x, z, h, body, roof: roofMesh, mat: bMat,
              origBodyY: h / 2 + 0.05,
              origRoofY: h < 6.2 ? h + 0.95 : h + 0.25,
              damaged: false
            });
          }
        }
      }
      for (let i = 0; i < 65; i++) {
        const ang = rng() * Math.PI * 2, rad = 84 + rng() * 34, tx = Math.cos(ang) * rad, tz = Math.sin(ang) * rad;
        if (tx > 76 && tx < 108) continue;
        addTree(tx, tz, 1.0 + rng() * 0.7);
      }
    }

    _buildLandmarks() {
      const hall = new THREE.Group();
      const hb = new THREE.Mesh(new THREE.BoxGeometry(11, 6.2, 8.5), new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#f1efe8', '#334155', 2, 5) })); hb.position.y = 3.1; hb.castShadow = true; hall.add(hb);
      const hr = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.6, 4), new THREE.MeshLambertMaterial({ color: '#1e3a5f' })); hr.position.y = 7.5; hr.rotation.y = Math.PI / 4; hall.add(hr);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.5), new THREE.MeshLambertMaterial({ color: '#cbd5e1' })); pole.position.set(0, 9.8, 0); hall.add(pole);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.1), new THREE.MeshLambertMaterial({ color: '#16a34a' })); flag.position.set(1.1, 11.2, 0); hall.add(flag);
      hall.position.set(-12, 0, -12); this.scene.add(hall);

      const hosp = new THREE.Group();
      const hsb = new THREE.Mesh(new THREE.BoxGeometry(10.5, 7.5, 9), new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#f8fafc', '#38bdf8', 3, 4) })); hsb.position.y = 3.75; hsb.castShadow = true; hosp.add(hsb);
      const redMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.3), redMat); c1.position.set(0, 6.0, 4.6);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 0.3), redMat); c2.position.set(0, 6.0, 4.6);
      hosp.add(c1, c2); hosp.position.set(12, 0, -12); this.scene.add(hosp);

      const church = new THREE.Group();
      const chb = new THREE.Mesh(new THREE.BoxGeometry(7.5, 5.5, 10), new THREE.MeshLambertMaterial({ color: '#f4efe6' })); chb.position.y = 2.75; chb.castShadow = true; church.add(chb);
      const tw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 9.5, 3.2), new THREE.MeshLambertMaterial({ color: '#efe7da' })); tw.position.set(0, 4.75, 3.5); tw.castShadow = true; church.add(tw);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.8, 4), new THREE.MeshLambertMaterial({ color: '#a44a3f' })); sp.position.set(0, 11.4, 3.5); sp.rotation.y = Math.PI / 4; church.add(sp);
      church.position.set(-12, 0, 12); this.scene.add(church);

      const mkt = new THREE.Group();
      const mb = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 8.5), new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#fef08a', '#0f172a', 1, 4) })); mb.position.y = 2.25; mb.castShadow = true; mkt.add(mb);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.6, 2.2), new THREE.MeshLambertMaterial({ color: '#dc2626' })); aw.position.set(0, 3.5, 4.9); mkt.add(aw);
      mkt.position.set(12, 0, 12); this.scene.add(mkt);

      const school = new THREE.Group();
      const sb = new THREE.Mesh(new THREE.BoxGeometry(12.5, 5.2, 8.5), new THREE.MeshLambertMaterial({ map: makeBuildingTexture('#e0f2fe', '#1e3a8a', 2, 5) })); sb.position.y = 2.6; sb.castShadow = true; school.add(sb);
      const sr = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.4, 4), new THREE.MeshLambertMaterial({ color: '#d97706' })); sr.position.y = 6.4; sr.rotation.y = Math.PI / 4; school.add(sr);
      school.position.set(-36, 0, 0); this.scene.add(school);

      const fac = new THREE.Group();
      const fb = new THREE.Mesh(new THREE.BoxGeometry(14, 5.5, 11), new THREE.MeshLambertMaterial({ color: '#94a3b8' })); fb.position.y = 2.75; fb.castShadow = true; fac.add(fb);
      for (const sx of [-4, 0, 4]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 7.5, 8), new THREE.MeshLambertMaterial({ color: '#64748b' })); st.position.set(sx, 7.5, -2.5); st.castShadow = true; fac.add(st); }
      fac.position.set(-36, 0, -36); this.scene.add(fac);

      const clockTex = makeClockFaceTexture();
      this.timeBankTier1 = new THREE.Group();
      const tb1b = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.2), new THREE.MeshLambertMaterial({ color: '#cbd5e1' })); tb1b.position.y = 1.8; tb1b.castShadow = true;
      const tb1r = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.7, 4.8), new THREE.MeshLambertMaterial({ color: '#eab308' })); tb1r.position.y = 3.9;
      const tb1c = new THREE.Mesh(new THREE.CircleGeometry(1.1, 18), new THREE.MeshBasicMaterial({ map: clockTex })); tb1c.position.set(0, 2.3, 2.15);
      this.timeBankTier1.add(tb1b, tb1r, tb1c); this.timeBankTier1.position.set(0, 0.15, -3.5); this.timeBankTier1.visible = false;
      this.scene.add(this.timeBankTier1);

      this.timeBankTier2 = new THREE.Group();
      const tb2Base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.0, 6.8), new THREE.MeshLambertMaterial({ color: '#64748b' })); tb2Base.position.y = 0.5;
      const tb2Body = new THREE.Mesh(new THREE.BoxGeometry(7.6, 6.8, 5.8), new THREE.MeshLambertMaterial({ color: '#e2e8f0' })); tb2Body.position.y = 4.4; tb2Body.castShadow = true;
      const tb2Ped = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.6, 4), new THREE.MeshLambertMaterial({ color: '#eab308' })); tb2Ped.position.y = 9.1; tb2Ped.rotation.y = Math.PI / 4;
      for (const cx of [-2.8, -1.0, 1.0, 2.8]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 6.5, 8), new THREE.MeshLambertMaterial({ color: '#f8fafc' })); col.position.set(cx, 4.2, 3.0); this.timeBankTier2.add(col); }
      const tb2Clk = new THREE.Mesh(new THREE.CircleGeometry(2.15, 24), new THREE.MeshBasicMaterial({ map: clockTex })); tb2Clk.position.set(0, 5.2, 3.15);
      this.timeBankTier2.add(tb2Base, tb2Body, tb2Ped, tb2Clk); this.timeBankTier2.position.set(0, 0.15, -3.5); this.timeBankTier2.visible = false;
      this.scene.add(this.timeBankTier2);
    }

    _buildCars(count) {
      const carColors = ['#ef4444','#3b82f6','#eab308','#f8fafc','#10b981','#8b5cf6','#f97316'];
      const rng = window.MiniSoc.sim.createRNG(334455);
      for (let i = 0; i < count; i++) {
        const g = new THREE.Group();
        const isBus = i < 4;
        const isAmbulance = i === 4;
        const col = isAmbulance ? '#ffffff' : (isBus ? '#f59e0b' : carColors[i % carColors.length]);
        const len = isBus ? 4.4 : (isAmbulance ? 3.1 : 2.4);
        const hgt = isBus ? 1.35 : (isAmbulance ? 1.05 : 0.75);

        const base = new THREE.Mesh(new THREE.BoxGeometry(len, hgt, 1.35), new THREE.MeshLambertMaterial({ color: col }));
        base.position.y = hgt * 0.5 + 0.18; base.castShadow = true;
        g.add(base);

        if (isAmbulance) {
          const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.6), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
          beacon.position.set(0.3, hgt + 0.3, 0);
          g.add(beacon);
        } else if (!isBus) {
          const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 1.15), new THREE.MeshLambertMaterial({ color: '#e2e8f0' }));
          cab.position.set(-0.15, 1.1, 0);
          g.add(cab);
        }

        const horiz = i % 2 === 0, lane = ROAD_LINES[Math.floor(rng() * ROAD_LINES.length)], dir = rng() < 0.5 ? 1 : -1, coord = rng() * 140 - 70;
        if (horiz) { g.position.set(coord, 0.1, lane + (dir > 0 ? 1.5 : -1.5)); g.rotation.y = dir > 0 ? 0 : Math.PI; }
        else { g.position.set(lane + (dir > 0 ? -1.5 : 1.5), 0.1, coord); g.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
        this.scene.add(g);
        this.cars.push({ mesh: g, horiz, dir, speed: isAmbulance ? 13 : (isBus ? 6.5 : 7 + rng() * 6) });
      }
    }

    _buildRainParticles() {
      const count = 900;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 190;
        pos[i * 3 + 1] = Math.random() * 55;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 190;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: '#bae6fd', size: 0.45, transparent: true, opacity: 0.72 });
      this.rainPoints = new THREE.Points(geo, mat);
      this.rainPoints.visible = false;
      this.scene.add(this.rainPoints);
    }

    _buildCitizensInstanced() {
      const atlas = window.MiniSoc.sprites.buildSpriteAtlas();
      const tex = new THREE.CanvasTexture(atlas.canvas);
      tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;

      const geo = new THREE.PlaneGeometry(1.45, 2.18);
      geo.translate(0, 1.09, 0);
      const uvOffsets = new Float32Array(MAX_CITIZENS * 2), flips = new Float32Array(MAX_CITIZENS), scales = new Float32Array(MAX_CITIZENS);
      const tints = new Float32Array(MAX_CITIZENS * 3);
      scales.fill(1.0); flips.fill(1.0); tints.fill(1.0);
      geo.setAttribute('aUvOffset', new THREE.InstancedBufferAttribute(uvOffsets, 2));
      geo.setAttribute('aFlip', new THREE.InstancedBufferAttribute(flips, 1));
      geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
      geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));

      const mat = new THREE.ShaderMaterial({
        uniforms: { uMap: { value: tex }, uUvScale: { value: new THREE.Vector2(1 / atlas.cols, 1 / atlas.rows) } },
        vertexShader: `
          attribute vec2 aUvOffset; attribute float aFlip; attribute float aScale; attribute vec3 aTint;
          varying vec2 vUv; varying vec3 vTint; uniform vec2 uUvScale;
          void main() {
            vec2 localUv = uv; if (aFlip < 0.0) localUv.x = 1.0 - localUv.x;
            vUv = aUvOffset + localUv * uUvScale;
            vTint = aTint;
            vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
            vec3 worldPos = instPos + camRight * (position.x * aScale) + vec3(0.0, 1.0, 0.0) * (position.y * aScale);
            gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap; varying vec2 vUv; varying vec3 vTint;
          void main() {
            vec4 col = texture2D(uMap, vUv);
            if (col.a < 0.35) discard;
            gl_FragColor = vec4(col.rgb * vTint, col.a);
          }
        `,
        transparent: false, depthWrite: true, side: THREE.DoubleSide
      });
      this.citizenMesh = new THREE.InstancedMesh(geo, mat, MAX_CITIZENS);
      this.citizenMesh.frustumCulled = false;
      this.scene.add(this.citizenMesh);
      this.dummyObj = new THREE.Object3D();
    }

    cycleHeatmap() {
      const modes = ['normal', 'wealth', 'happiness', 'debt', 'health'];
      const idx = (modes.indexOf(this.heatmapMode) + 1) % modes.length;
      this.heatmapMode = modes[idx];
      return this.heatmapMode;
    }

    setViewMode(mode) {
      this.viewMode = mode === 'iso' ? 'iso' : '3d';
      if (this.viewMode === 'iso') { this.activeCam = this.orthoCam; this.desiredPitch = 0.68; this.desiredYaw = Math.PI / 4; }
      else this.activeCam = this.perspCam;
      this.resize();
    }

    focusOn(x, z, dist = 42) { this.desiredTarget.set(x, 0, z); this.desiredDistance = dist; }
    resetOverview() { this.followCitizenId = null; this.lockFollow = false; this.desiredTarget.set(0, 0, 0); this.desiredDistance = 96; this.desiredPitch = 0.62; }
    lockOnCitizen(c, dist = 26) {
      if (!c) return;
      this.followCitizenId = c.id;
      this.lockFollow = true;
      this.target.set(c.x, 0, c.z);
      this.desiredTarget.set(c.x, 0, c.z);
      this.distance = dist;
      this.desiredDistance = dist;
    }

    resize() {
      const w = window.innerWidth, h = Math.max(1, window.innerHeight);
      this.renderer.setSize(w, h); this.overlay.width = w; this.overlay.height = h;
      const aspect = w / h;
      this.perspCam.aspect = aspect; this.perspCam.updateProjectionMatrix();
      const fr = this.distance * 0.62;
      this.orthoCam.left = -fr * aspect; this.orthoCam.right = fr * aspect; this.orthoCam.top = fr; this.orthoCam.bottom = -fr;
      this.orthoCam.updateProjectionMatrix();
    }

    _bindControls() {
      window.addEventListener('resize', () => this.resize());
      this.canvas.addEventListener('contextmenu', e => e.preventDefault());
      this.canvas.addEventListener('mousedown', e => { this.isDragging = true; this.dragButton = e.button; this.lastMouse = { x: e.clientX, y: e.clientY }; this.dragMoved = 0; });
      window.addEventListener('mousemove', e => {
        if (this.onMouseMoveHover) this.onMouseMoveHover(e.clientX, e.clientY, this.isDragging);
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastMouse.x, dy = e.clientY - this.lastMouse.y;
        this.dragMoved += Math.abs(dx) + Math.abs(dy); this.lastMouse = { x: e.clientX, y: e.clientY };
        if (this.dragButton === 2 || e.shiftKey) {
          if (this.dragMoved > 4 && !this.lockFollow) this.followCitizenId = null;
          if (!this.lockFollow) {
            const pan = this.distance * 0.0016;
            const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
            const rgt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
            this.desiredTarget.addScaledVector(rgt, -dx * pan); this.desiredTarget.addScaledVector(fwd, dy * pan);
          }
        } else {
          // Girar a camera (orbita) nao solta o personagem fixado
          this.desiredYaw -= dx * 0.0065;
          this.desiredPitch = Math.max(0.22, Math.min(1.38, this.desiredPitch + dy * 0.0055));
        }
      });
      window.addEventListener('mouseup', e => {
        if (this.isDragging && this.dragMoved < 6 && this.dragButton === 0 && this.onCanvasClick) this.onCanvasClick(e.clientX, e.clientY);
        this.isDragging = false;
      });
      this.canvas.addEventListener('wheel', e => { e.preventDefault(); this.desiredDistance = Math.max(14, Math.min(175, this.desiredDistance * (e.deltaY > 0 ? 1.12 : 0.89))); }, { passive: false });
      window.addEventListener('keydown', e => {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        this.keys[e.code] = true;
      });
      window.addEventListener('keyup', e => { this.keys[e.code] = false; });
    }

    pickCitizenAt(sim, clientX, clientY) {
      if (!sim) return null;
      const w = this.overlay.width, h = this.overlay.height, v = new THREE.Vector3();
      let best = null, bestDist = 26;
      for (let i = 0; i < sim.citizens.length; i++) {
        const c = sim.citizens[i]; if (!c.alive) continue;
        v.set(c.x, 1.2, c.z).project(this.activeCam);
        if (v.z > 1 || v.z < -1) continue;
        const d = Math.hypot((v.x * 0.5 + 0.5) * w - clientX, (-v.y * 0.5 + 0.5) * h - clientY);
        if (d < bestDist) { bestDist = d; best = c; }
      }
      return best;
    }

    _updateDayNightLighting(sim) {
      const h = (sim && this.dayNightEnabled) ? sim.timeOfDay : 11.5;
      const weather = sim ? sim.weather : 'clear';
      const sunAngle = ((h - 6) / 24) * Math.PI * 2;
      let daylight = Math.max(0, Math.min(1, (Math.sin(sunAngle) + 0.35) / 1.35));
      if (weather === 'storm') daylight *= 0.55;
      else if (weather === 'rain') daylight *= 0.72;

      const isNight = daylight < 0.38;
      const daySky = weather === 'clear' ? new THREE.Color('#8dc6e8') : new THREE.Color('#64748b');
      const sunsetSky = new THREE.Color('#e89a65');
      const nightSky = new THREE.Color('#141e30');

      if (daylight > 0.55) this.skyColor.copy(daySky);
      else if (daylight > 0.25) this.skyColor.copy(sunsetSky).lerp(daySky, (daylight - 0.25) / 0.3);
      else this.skyColor.copy(nightSky).lerp(sunsetSky, daylight / 0.25);

      this.scene.fog.color.copy(this.skyColor);
      this.sun.intensity = 0.28 + daylight * 0.92;
      this.hemiLight.intensity = 0.38 + daylight * 0.52;

      if (this._lastNightState !== isNight) {
        this._lastNightState = isNight;
        for (const bm of this.buildingMaterials) { bm.mat.map = isNight ? bm.nightMap : bm.dayMap; bm.mat.needsUpdate = true; }
        for (const bulb of this.streetBulbs) bulb.color.set(isNight ? '#fde047' : '#94a3b8');
      }
    }

    render(sim, dt, paused) {
      const flySpd = this.distance * 0.7 * dt;
      const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const rgt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      if (!this.lockFollow) {
        if (this.keys['KeyW'] || this.keys['ArrowUp']) { this.desiredTarget.addScaledVector(fwd, flySpd); this.followCitizenId = null; }
        if (this.keys['KeyS'] || this.keys['ArrowDown']) { this.desiredTarget.addScaledVector(fwd, -flySpd); this.followCitizenId = null; }
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) { this.desiredTarget.addScaledVector(rgt, -flySpd); this.followCitizenId = null; }
        if (this.keys['KeyD'] || this.keys['ArrowRight']) { this.desiredTarget.addScaledVector(rgt, flySpd); this.followCitizenId = null; }
      }

      if (sim && this.followCitizenId !== null) {
        const fc = sim.citizens[this.followCitizenId];
        if (fc && fc.alive) this.desiredTarget.set(fc.x, 0, fc.z);
      } else if (this.autoCam && !this.isDragging && this.viewMode === '3d') {
        this.desiredYaw += dt * 0.045;
      }

      this.desiredTarget.x = Math.max(-95, Math.min(95, this.desiredTarget.x));
      this.desiredTarget.z = Math.max(-95, Math.min(95, this.desiredTarget.z));
      const lerp = Math.min(1, dt * 6.5);
      this.target.lerp(this.desiredTarget, lerp);
      this.yaw += (this.desiredYaw - this.yaw) * lerp;
      this.pitch += (this.desiredPitch - this.pitch) * lerp;
      this.distance += (this.desiredDistance - this.distance) * lerp;

      const cx = this.target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance;
      const cy = Math.sin(this.pitch) * this.distance;
      const cz = this.target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance;
      this.perspCam.position.set(cx, cy, cz); this.perspCam.lookAt(this.target);

      const aspect = window.innerWidth / Math.max(1, window.innerHeight), fr = this.distance * 0.62;
      this.orthoCam.left = -fr * aspect; this.orthoCam.right = fr * aspect; this.orthoCam.top = fr; this.orthoCam.bottom = -fr;
      this.orthoCam.updateProjectionMatrix(); this.orthoCam.position.set(cx, cy, cz); this.orthoCam.lookAt(this.target);

      this._updateDayNightLighting(sim);

      if (sim) {
        // Chuva 3D dinamica!
        const isRaining = sim.weather === 'rain' || sim.weather === 'storm';
        this.rainPoints.visible = isRaining;
        if (isRaining && !paused) {
          const posAttr = this.rainPoints.geometry.getAttribute('position');
          const fallSpd = sim.weather === 'storm' ? 42 : 26;
          for (let i = 0; i < posAttr.count; i++) {
            let y = posAttr.getY(i) - fallSpd * dt;
            if (y < 0) y = 55;
            posAttr.setY(i, y);
          }
          posAttr.needsUpdate = true;
        }

        const floodActive = sim.activeEvents.enchente > 0;
        const floodEdgeX = (sim.state && sim.state.floodEdgeX !== undefined) ? sim.state.floodEdgeX : 18;
        const tNow = performance.now() * 0.0025;
        this.floodMesh.visible = floodActive || this.floodMesh.position.y > -0.65;
        this.floodFoamMesh.visible = floodActive;
        const targetWaterY = floodActive ? (1.28 + Math.sin(tNow) * 0.14) : -0.8;
        this.floodMesh.position.y += (targetWaterY - this.floodMesh.position.y) * Math.min(1, dt * 3.0);
        if (floodActive) {
          this.floodMesh.position.x += ((floodEdgeX + 90) - this.floodMesh.position.x) * Math.min(1, dt * 3.5);
          this.floodFoamMesh.position.set(floodEdgeX + Math.sin(tNow * 1.8) * 0.8, this.floodMesh.position.y + 0.06, 0);
        }

        // Efeito real nas casas atingidas pela enchente ou impacto de meteoro
        const meteorImpacted = !!(sim.state && sim.state.impacted);
        for (let bi = 0; bi < this.cityBuildings.length; bi++) {
          const b = this.cityBuildings[bi];
          const flooded = floodActive && b.x >= floodEdgeX;
          const hitCrater = meteorImpacted && Math.hypot(b.x, b.z) < 34;
          const ruin = flooded || hitCrater;
          if (ruin !== b.damaged) {
            b.damaged = ruin;
            b.mat.color.set(ruin ? '#5b6778' : '#ffffff');
          }
          const sink = hitCrater ? Math.min(b.h * 0.72, 4.5) : (flooded ? Math.min(b.h * 0.45, 1.4) : 0);
          b.body.position.y += ((b.origBodyY - sink) - b.body.position.y) * Math.min(1, dt * 3.2);
          b.roof.position.y += ((b.origRoofY - sink) - b.roof.position.y) * Math.min(1, dt * 3.2);
          const tilt = hitCrater ? 0.22 : (flooded && b.h < 5.5 ? 0.07 : 0);
          b.body.rotation.z += (tilt - b.body.rotation.z) * Math.min(1, dt * 3.0);
          b.roof.rotation.z = b.body.rotation.z;
        }

        // Seca / Agua Acabando no mapa (rio e fonte secam e chao amarela)
        const waterPct = (sim.state && sim.state.waterPct !== undefined) ? sim.state.waterPct : 100;
        const wRatio = Math.max(0.02, Math.min(1, waterPct / 100));
        this.riverMesh.scale.x = floodActive ? 2.4 : wRatio;
        this.riverMesh.visible = waterPct > 3 || floodActive;
        if (this.fountainWater) this.fountainWater.visible = waterPct > 15;
        if (this.groundMat) {
          this.groundMat.color.set(meteorImpacted ? '#4a3b2c' : (waterPct < 35 ? '#8f7d4d' : '#6ea858'));
        }

        // Meteoro descendo no ceu e cratera de impacto
        const hasMeteor = sim.scenarioId === 'meteor_10y' || sim.scenarioId === 'one_knows_meteor';
        if (hasMeteor && !meteorImpacted) {
          const mLeft = (sim.state && sim.state.monthsLeft !== undefined) ? sim.state.monthsLeft : 120;
          const prog = Math.max(0, Math.min(1, 1 - mLeft / 120));
          this.meteorMesh.visible = true;
          this.meteorMesh.position.set(70 * (1 - prog), 125 * (1 - prog) + 6, -45 * (1 - prog));
          this.meteorMesh.rotation.y += dt * 1.8;
          this.craterMesh.visible = false;
        } else {
          this.meteorMesh.visible = false;
          this.craterMesh.visible = meteorImpacted;
        }

        // Anel luminoso na Praca Central para Show ou Protesto
        const showOn = sim.activeEvents.show > 0;
        const protOn = sim.activeEvents.protesto > 0;
        this.plazaRing.visible = showOn || protOn;
        if (this.plazaRing.visible) {
          this.plazaRingMat.color.set(showOn ? '#38bdf8' : '#ef4444');
          const pulse = 1 + Math.sin(tNow * 2.5) * 0.12;
          this.plazaRing.scale.set(pulse, pulse, 1);
        }

        const showBank = sim.scenarioId === 'time_bank' || !!sim.state.timeBankOpen;
        const tier2 = showBank && sim.state.bankTier >= 2;
        this.timeBankTier1.visible = showBank && !tier2;
        this.timeBankTier2.visible = tier2;

        if (!paused && sim.activeEvents.greve <= 0) {
          for (const car of this.cars) {
            if (car.horiz) { car.mesh.position.x += car.dir * car.speed * dt; if (car.mesh.position.x > 78) car.mesh.position.x = -78; if (car.mesh.position.x < -78) car.mesh.position.x = 78; }
            else { car.mesh.position.z += car.dir * car.speed * dt; if (car.mesh.position.z > 78) car.mesh.position.z = -78; if (car.mesh.position.z < -78) car.mesh.position.z = 78; }
          }
        }

        const uvAttr = this.citizenMesh.geometry.getAttribute('aUvOffset');
        const flipAttr = this.citizenMesh.geometry.getAttribute('aFlip');
        const scaleAttr = this.citizenMesh.geometry.getAttribute('aScale');
        const tintAttr = this.citizenMesh.geometry.getAttribute('aTint');

        for (let i = 0; i < sim.citizens.length; i++) {
          const c = sim.citizens[i];
          if (!c.alive) { this.dummyObj.position.set(0, -100, 0); this.dummyObj.updateMatrix(); this.citizenMesh.setMatrixAt(i, this.dummyObj.matrix); continue; }
          this.dummyObj.position.set(c.x, 0.14, c.z); this.dummyObj.updateMatrix(); this.citizenMesh.setMatrixAt(i, this.dummyObj.matrix);
          let frame = 0;
          if (c.celebrateTimer > 0) frame = 3;
          else if (c.chatTimer <= 0 && c.waitTimer <= 0) frame = (Math.floor(c.animPhase) % 2 === 0) ? 1 : 2;
          const [u, v] = window.MiniSoc.sprites.getAtlasUV(c.archId, frame);
          uvAttr.setXY(i, u, v); flipAttr.setX(i, c.facing); scaleAttr.setX(i, c.isVip ? 1.42 : 1.0);

          // Heatmap tinting (Normal, Riqueza, Felicidade, Divida/Vicio, Saude)
          if (this.heatmapMode === 'normal') {
            tintAttr.setXYZ(i, 1.0, 1.0, 1.0);
          } else if (this.heatmapMode === 'wealth') {
            const w = c.money + c.investments;
            if (w > 100000) tintAttr.setXYZ(i, 1.3, 1.15, 0.35);
            else if (w > 10000) tintAttr.setXYZ(i, 0.45, 1.25, 0.65);
            else tintAttr.setXYZ(i, 0.75, 0.75, 0.85);
          } else if (this.heatmapMode === 'happiness') {
            if (c.happiness >= 70) tintAttr.setXYZ(i, 0.4, 1.35, 0.55);
            else if (c.happiness >= 40) tintAttr.setXYZ(i, 1.25, 1.1, 0.4);
            else tintAttr.setXYZ(i, 1.4, 0.4, 0.45);
          } else if (this.heatmapMode === 'debt') {
            if (c.betAddicted || c.loanSharkDebt > 0) tintAttr.setXYZ(i, 1.5, 0.3, 0.4);
            else if (c.debt > 0) tintAttr.setXYZ(i, 1.35, 0.85, 0.35);
            else tintAttr.setXYZ(i, 0.65, 0.85, 0.75);
          } else if (this.heatmapMode === 'health') {
            if (c.needs.health < 50) tintAttr.setXYZ(i, 1.45, 0.35, 0.45);
            else tintAttr.setXYZ(i, 0.45, 1.25, 1.35);
          }
        }
        this.citizenMesh.instanceMatrix.needsUpdate = true;
        uvAttr.needsUpdate = true; flipAttr.needsUpdate = true; scaleAttr.needsUpdate = true; tintAttr.needsUpdate = true;
      }

      this.renderer.render(this.scene, this.activeCam);
      this._renderOverlay(sim);
    }

    _renderOverlay(sim) {
      const ctx = this.octx, w = this.overlay.width, h = this.overlay.height;
      ctx.clearRect(0, 0, w, h);
      if (!sim) return;
      const proj = new THREE.Vector3();
      const toScreen = (x, y, z) => {
        proj.set(x, y, z).project(this.activeCam);
        if (proj.z > 1 || proj.z < -1) return null;
        return { x: (proj.x * 0.5 + 0.5) * w, y: (-proj.y * 0.5 + 0.5) * h };
      };

      if (this.distance < 125) {
        const places = [
          { x: -12, y: 11.8, z: -12, text: 'PREFEITURA' }, { x: 12, y: 9.2, z: -12, text: 'HOSPITAL' },
          { x: -12, y: 13.0, z: 12, text: 'IGREJA' }, { x: 12, y: 6.2, z: 12, text: 'MERCADINHO' },
          { x: -36, y: 8.2, z: 0, text: 'ESCOLA' }, { x: -36, y: 11.5, z: -36, text: 'FÁBRICAS' }
        ];
        if (sim.scenarioId === 'time_bank' || sim.state.timeBankOpen) places.push({ x: 0, y: sim.state.bankTier >= 2 ? 11.2 : 5.6, z: -3.5, text: 'BANCO DO TEMPO', gold: true });
        ctx.font = '800 10px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
        for (const p of places) {
          const s = toScreen(p.x, p.y, p.z); if (!s) continue;
          const tw = ctx.measureText(p.text).width + 12;
          ctx.fillStyle = p.gold ? 'rgba(234, 179, 8, 0.92)' : 'rgba(15, 23, 42, 0.72)';
          ctx.beginPath(); ctx.roundRect(s.x - tw / 2, s.y - 9, tw, 17, 4); ctx.fill();
          ctx.fillStyle = p.gold ? '#0f172a' : '#e2e8f0'; ctx.fillText(p.text, s.x, s.y + 3);
        }
      }

      if (this.followCitizenId !== null && sim.citizens[this.followCitizenId]) {
        const sel = sim.citizens[this.followCitizenId];
        const linkedId = sel.chatTimer > 0 ? sel.chatPartnerId : sel.partnerId;
        if (linkedId !== null && sim.citizens[linkedId] && sim.citizens[linkedId].alive) {
          const other = sim.citizens[linkedId];
          const s1 = toScreen(sel.x, 1.5, sel.z), s2 = toScreen(other.x, 1.5, other.z);
          if (s1 && s2) {
            ctx.save(); ctx.strokeStyle = sel.chatTimer > 0 ? '#38bdf8' : '#f45ca8';
            ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke(); ctx.restore();
          }
        }
      }

      const showLifeBars = sim.scenarioDef && sim.scenarioDef.showLifeBars && this.distance < 78;
      const ICON_MAP = { money: '💰', health: '🏥', heart: '❤️', warn: '⚠️', debt: '💸', trophy: '🏆', question: '❓', protest: '📢', music: '🎵', chat: '💬' };

      for (let i = 0; i < sim.citizens.length; i++) {
        const c = sim.citizens[i]; if (!c.alive) continue;
        const isSelected = (this.followCitizenId === c.id);
        if (!c.isVip && !isSelected && c.bubbleTimer <= 0 && !(showLifeBars && i % 2 === 0)) continue;
        const s = toScreen(c.x, c.isVip ? 3.25 : 2.45, c.z);
        if (!s || s.x < -40 || s.x > w + 40 || s.y < -40 || s.y > h + 40) continue;

        if (showLifeBars) {
          const ratio = Math.min(1, Math.max(0, c.effectiveDeathAge - c.age) / 80), bw = c.isVip ? 34 : 20;
          ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(s.x - bw / 2, s.y - 6, bw, 4);
          ctx.fillStyle = ratio > 0.45 ? '#3ddc84' : (ratio > 0.2 ? '#facc15' : '#ff5c6c');
          ctx.fillRect(s.x - bw / 2 + 1, s.y - 5, Math.max(1, (bw - 2) * ratio), 2);
        }
        if (c.bubbleTimer > 0 && c.bubbleIcon && ICON_MAP[c.bubbleIcon]) {
          ctx.font = '14px "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(ICON_MAP[c.bubbleIcon], s.x, s.y - (c.isVip ? 26 : 10));
        }
        if (c.isVip || isSelected) {
          const baseTag = c.vipTag || c.name.toUpperCase();
          const tag = (isSelected && this.lockFollow) ? `📌 ${baseTag}` : baseTag;
          ctx.font = '800 10.5px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
          const tw = ctx.measureText(tag).width + 12;
          ctx.fillStyle = isSelected ? 'rgba(37, 99, 235, 0.92)' : 'rgba(15, 23, 42, 0.88)';
          ctx.beginPath(); ctx.roundRect(s.x - tw / 2, s.y - 22, tw, 17, 5); ctx.fill();
          ctx.strokeStyle = isSelected ? '#fde047' : (c.vipColor || '#f6c453'); ctx.lineWidth = isSelected ? 2 : 1.5; ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.fillText(tag, s.x, s.y - 10);
        }
      }

      ctx.font = '900 13px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      for (const ft of sim.floatingTexts) {
        const s = toScreen(ft.x, 3.5 + (1 - ft.ttl / ft.maxTtl) * 3.5, ft.z); if (!s) continue;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, ft.ttl / 0.8));
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b0f17'; ctx.strokeText(ft.text, s.x, s.y);
        ctx.fillStyle = ft.color; ctx.fillText(ft.text, s.x, s.y); ctx.restore();
      }
    }
  }

  window.MiniSoc.City3DRenderer = City3DRenderer;
})();
