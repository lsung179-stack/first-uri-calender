'use strict';
/* office.js — 픽셀 사무실(그림·움직임). 데이터는 app.js 가 Office.update(world) 로 넣는다.
   움직임은 '상태'를 따라갈 뿐 상태를 만들지 않는다: 상태(work/turn/idle/sleep)와 팀(zone)은 app.js 가 기록에서 계산.
   방 배치: 위 왼쪽 = 우리 캘린더 팀, 위 가운데 = 루파 팀, 아래 = 본부(회의 탁자·휴게), 오른쪽 = 대표실.
   AI 는 지금 일하는 팀 방의 자기 책상에 앉는다(본부 일은 회의 탁자). */
(function () {
  const W = 480, H = 270, AISLE = 154;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PAL = {
    chatgpt: { shirt: '#1f9e7e', shirt2: '#167a62', hair: '#2b2320', pants: '#34405a', skin: '#f0c8a0' },
    claude: { shirt: '#d27a4b', shirt2: '#aa5b33', hair: '#5a3524', pants: '#3a3550', skin: '#f3cfac' },
    ceo: { shirt: '#2f4b7c', shirt2: '#22385e', hair: '#1d1b1a', pants: '#252b36', skin: '#eec39b', tie: '#c0392b' },
  };
  const ACC = { chatgpt: '#1f9e7e', claude: '#d27a4b', ceo: '#4a6fae', help: '#7d6fe0' };
  // 팀 색 — 우리 캘린더 = 벽돌(앱 색), 루파 = 라즈베리, 본부 = 회녹색
  const TEAM = {
    uri: { c: '#c8643b', rug: '#d9a184', edge: '#c08467' },
    loopa: { c: '#b8457a', rug: '#cf9bb6', edge: '#b97a9b' },
    hq: { c: '#5f7d6e' },
  };
  const ROOMS = { uri: { x0: 0, x1: 159 }, loopa: { x0: 163, x1: 329 } };
  const DESK_X = { uri: { chatgpt: 40, claude: 120 }, loopa: { chatgpt: 206, claude: 286 } };

  // ── 장소(발 위치). via = 통로(AISLE)에서 그 자리까지 거쳐 가는 점들(통로 쪽 → 자리 쪽 순서)
  const CEO_VIA = [{ x: 322, y: 183 }, { x: 362, y: 183 }];
  const SPOTS = {
    seat_ceo: { x: 420, y: 96, via: [...CEO_VIA, { x: 362, y: 96 }], pose: 'sit' },
    drop_ceo: { x: 420, y: 132, via: [...CEO_VIA, { x: 420, y: 183 }], dir: 'up' },
    hq_chatgpt: { x: 140, y: 203, pose: 'sit' },
    hq_claude: { x: 180, y: 203, pose: 'sit' },
    drop_hq_chatgpt: { x: 140, y: 228, via: [{ x: 108, y: 180 }, { x: 108, y: 228 }], dir: 'up' },
    drop_hq_claude: { x: 180, y: 228, via: [{ x: 212, y: 180 }, { x: 212, y: 228 }], dir: 'up' },
    coffee: { x: 292, y: 206, via: [{ x: 264, y: 206 }], dir: 'up', pose: 'stand', prop: 'cup', say: ['커피 한 잔', '☕'] },
    win_uri: { x: 30, y: 79, via: [{ x: 8, y: 79 }], dir: 'up', pose: 'stand', say: ['…', '날씨 좋네'] },
    win_loopa: { x: 194, y: 79, via: [{ x: 172, y: 79 }], dir: 'up', pose: 'stand', say: ['…'] },
    board: { x: 233, y: 212, via: [{ x: 262, y: 212 }], dir: 'up', pose: 'stand', say: ['음…', '다음 일은…'] },
    printer: { x: 95, y: 190, via: [{ x: 110, y: 190 }], dir: 'up', pose: 'stand', say: ['출력 중'] },
    sofa1: { x: 27, y: 233, via: [{ x: 76, y: 257 }, { x: 27, y: 257 }], pose: 'sitSofa' },
    sofa2: { x: 47, y: 233, via: [{ x: 76, y: 257 }, { x: 47, y: 257 }], pose: 'sitSofa' },
  };
  for (const z of ['uri', 'loopa']) for (const id of ['chatgpt', 'claude']) {
    const x = DESK_X[z][id];
    SPOTS[`seat_${z}_${id}`] = { x, y: 93, via: [{ x: x - 28, y: 93 }], pose: 'sit' };
    SPOTS[`drop_${z}_${id}`] = { x, y: 128, dir: 'up' };
  }
  const IDLE = ['coffee', 'win_uri', 'win_loopa', 'board', 'printer', 'sofa1', 'sofa2'];
  const DOCKS = [{ x: 252, y: 240 }, { x: 268, y: 240 }, { x: 284, y: 240 }];

  let cv, ctx, wrap, layer, opts = {};
  let world = null;
  let extra = {}; // 배달 연출로 잠깐 더 얹은 서류: 'zone:owner' → 수
  const actors = [];
  const reserved = new Map(); // spot → actor id
  let raf = 0, lastT = 0;

  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const now = () => performance.now();

  function kst() {
    const d = new Date();
    const h = (d.getUTCHours() + 9) % 24;
    return { h, m: d.getUTCMinutes(), s: d.getUTCSeconds(), f: h + d.getUTCMinutes() / 60 };
  }
  function phase(f) {
    if (f >= 7 && f < 17) return 'day';
    if ((f >= 17 && f < 19.5) || (f >= 5.5 && f < 7)) return 'dusk';
    return 'night';
  }
  const zoneOf = (id) => world?.[id]?.zone || 'hq';
  function seatOf(id) { const z = zoneOf(id); return z === 'hq' ? 'hq_' + id : `seat_${z}_${id}`; }
  function dropOf(id) {
    if (id === 'ceo') return 'drop_ceo';
    const z = zoneOf(id);
    return z === 'hq' ? 'drop_hq_' + id : `drop_${z}_${id}`;
  }

  /* ───────── 배경(정적) ───────── */
  let bg = null, bgKey = '';
  function drawBg(ph) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const save = ctx; ctx = c.getContext('2d');
    // 벽 — 팀 방 위쪽은 각자 띠 색
    R(0, 0, 330, 62, '#cdd6de'); R(0, 46, 330, 14, '#b8c4ce'); R(0, 46, 330, 1, '#a9b6c1'); R(0, 59, 330, 3, '#8b7a66');
    R(0, 0, 160, 3, TEAM.uri.c); R(163, 0, 167, 3, TEAM.loopa.c);
    R(160, 0, 3, 62, '#9aa7b4'); R(161, 0, 1, 62, '#b7c2cd');
    R(330, 0, 150, 62, '#c3cde0'); R(330, 46, 150, 14, '#aebbd3'); R(330, 59, 150, 3, '#6d6355'); R(330, 0, 4, 62, '#8e9bb0');
    // 팀 방 바닥(나무)
    for (let r = 0; r * 8 < AISLE - 62; r++) {
      const y = 62 + r * 8;
      R(0, y, 330, 8, r % 2 ? '#b38b60' : '#ad8559');
      R(0, y, 330, 1, '#9f794f');
      for (let x = (r % 3) * 9; x < 330; x += 27) R(x, y, 1, 8, '#9a7449');
    }
    // 본부(아래) 바닥 — 밝은 타일
    for (let y = AISLE; y < H; y += 12) for (let x = 0; x < 330; x += 12) {
      R(x, y, 12, 12, ((x + y) / 12) % 2 ? '#d6d0c3' : '#cfc8ba');
    }
    R(0, AISLE, 330, 2, '#8f7b63');
    // 팀 러그
    for (const z of ['uri', 'loopa']) {
      const { x0, x1 } = ROOMS[z], t = TEAM[z];
      R(x0 + 6, 70, x1 - x0 - 12, 76, t.edge); R(x0 + 8, 72, x1 - x0 - 16, 72, t.rug);
      for (let x = x0 + 12; x < x1 - 12; x += 10) R(x, 74, 4, 1, t.edge);
    }
    // 본부 회의 러그
    R(104, 190, 112, 50, '#a9b9ad'); R(106, 192, 108, 46, '#b8c7bb'); R(106, 192, 108, 1, '#9caf9f');
    // 대표실 카펫
    R(334, 62, 146, 208, '#566a92');
    for (let y = 66; y < H; y += 6) for (let x = 338 + ((y / 6) % 2) * 3; x < W; x += 6) R(x, y, 1, 1, '#5f74a0');
    // 창문
    win(12, 10, 44, 32, ph); win(174, 10, 44, 32, ph); win(442, 8, 32, 34, ph, true);
    // 소파 밑 러그
    R(8, 238, 64, 22, '#9e8bb0'); R(10, 240, 60, 18, '#ab98bd');
    ctx = save;
    return c;
  }
  function win(x, y, w, h, ph, city) {
    R(x - 2, y - 2, w + 4, h + 4, '#eef2f5');
    const sky = ph === 'day' ? ['#8fcdf0', '#c7e8fa'] : ph === 'dusk' ? ['#f0a26a', '#f7d39a'] : ['#16203d', '#26345e'];
    for (let i = 0; i < h; i++) R(x, y + i, w, 1, i < h / 2 ? sky[0] : sky[1]);
    if (ph === 'night') {
      for (let i = 0; i < 6; i++) R(x + ((i * 17 + y) % w), y + ((i * 7) % (h - 8)), 1, 1, '#fff');
      R(x + w - 10, y + 4, 4, 4, '#f6f0c8'); R(x + w - 9, y + 4, 3, 3, '#16203d');
    } else if (ph === 'day') {
      R(x + 6, y + 8, 10, 3, '#fff'); R(x + 9, y + 6, 6, 2, '#fff');
    }
    if (city) {
      [[0, 10], [6, 16], [12, 8], [18, 20], [24, 12]].forEach(([dx, hh]) => {
        const bw = Math.min(6, w - dx);
        R(x + dx, y + h - hh, bw, hh, ph === 'night' ? '#0e1630' : '#7f93b3');
        if (ph === 'night') for (let k = 3; k < hh; k += 4) R(x + dx + 2, y + h - hh + k, 1, 1, '#f6d77a');
      });
    }
    R(x + w / 2 - 1, y, 2, h, '#eef2f5'); R(x, y + h / 2, w, 1, '#eef2f5');
    R(x - 3, y + h + 1, w + 6, 2, '#dfe5ea');
  }

  /* ───────── 가구 ───────── */
  function papersOf(zone, owner) {
    if (!world) return 0;
    if (owner === 'ceo') return (world.ceo.approvals?.length || 0) + (extra['ceo'] || 0);
    return (world[owner]?.asksBy?.[zone] || 0) + (extra[zone + ':' + owner] || 0);
  }
  function laptop(cx, y, owner, here, st) {
    if (!here) { R(cx - 8, y - 2, 16, 3, '#a9b3bd'); R(cx - 8, y - 2, 16, 1, '#c6ced6'); return; }
    R(cx - 8, y - 8, 16, 9, '#a9b3bd'); R(cx - 8, y - 8, 16, 1, '#c6ced6'); R(cx - 9, y, 18, 2, '#8d97a1');
    const glow = st === 'work' ? (Math.sin(now() / 250) > 0 ? ACC[owner] : '#ffffff') : '#8a949e';
    R(cx - 1, y - 5, 3, 3, glow);
  }
  let DYN = []; // 이번 그림에서 누를 수 있는 서류 더미
  function pile(x, y, n, st, key) {
    n = Math.min(7, n);
    if (n && key) DYN.push({ k: key, x: x - 3, y: y - n * 1.4 - (st === 'turn' ? 16 : 5), w: 17, h: n * 1.4 + (st === 'turn' ? 20 : 9) });
    for (let i = 0; i < n; i++) { R(x + (i % 2), y + 1 - i * 1.4, 10, 2, '#ffffff'); R(x + (i % 2), y + 2 - i * 1.4, 10, 1, '#d9dde3'); }
    if (n && st === 'turn') { const b = Math.sin(now() / 200) * 1.5; R(x + 4, y - 14 - n * 1.4 + b, 3, 6, '#f2b233'); R(x + 4, y - 7 - n * 1.4 + b, 3, 2, '#f2b233'); }
  }
  // 팀 방 책상: 주인(AI)이 지금 이 방에 있으면 노트북이 열리고, 이 팀 일로 받은 부탁이 서류로 쌓인다
  function desk(zone, owner) {
    const cx = DESK_X[zone][owner], w = 46, x = cx - 23, y = 92;
    R(x, y, w, 8, '#c79a68'); R(x, y, w, 1, '#ddb282');
    R(x, y + 8, w, 12, '#9b7146'); R(x + 2, y + 11, w - 4, 1, '#8a623b');
    R(x + 1, y + 20, 3, 4, '#6e4e2f'); R(x + w - 4, y + 20, 3, 4, '#6e4e2f');
    R(cx - 4, y + 13, 8, 3, ACC[owner]); // 명패(주인 색)
    const st = world?.[owner]?.state;
    const here = zoneOf(owner) === zone && (st === 'work' || st === 'turn');
    laptop(cx, y, owner, here, st);
    if (here) {
      R(x + 4, y - 3, 4, 4, '#f4f4f4'); R(x + 8, y - 2, 1, 2, '#f4f4f4');
      const s = Math.floor(now() / 400) % 3; R(x + 5, y - 6 - s, 1, 1, 'rgba(255,255,255,.7)');
      R(x + w - 22, y - 9, 1, 9, '#555b66'); R(x + w - 25, y - 11, 6, 3, '#e3c15a');
    }
    pile(x + w - 14, y, papersOf(zone, owner), here ? st : '', `papers:${zone}:${owner}`);
  }
  function chair(x, y, color = '#3b4250') {
    R(x - 6, y - 17, 12, 10, color); R(x - 6, y - 17, 12, 1, 'rgba(255,255,255,.25)');
    R(x - 6, y - 6, 12, 3, '#2e3440'); R(x - 1, y - 3, 2, 3, '#555'); R(x - 5, y, 10, 1, '#444');
  }
  const CHAIR = { chatgpt: '#2c5f55', claude: '#7a4a34' };
  // 본부 회의 탁자: 본부 일을 할 때 여기 앉는다
  function hqTable() {
    const x = 116, y = 206, w = 88;
    R(x, y, w, 10, '#d8c3a0'); R(x, y, w, 1, '#e8d6b6'); R(x, y + 10, w, 5, '#a88f6b');
    R(x + 2, y + 15, 2, 6, '#7d6a4f'); R(x + w - 4, y + 15, 2, 6, '#7d6a4f');
    for (const id of ['chatgpt', 'claude']) {
      const cx = id === 'chatgpt' ? 140 : 180;
      const st = world?.[id]?.state;
      const here = zoneOf(id) === 'hq' && (st === 'work' || st === 'turn');
      laptop(cx, y + 1, id, here, st);
      pile(cx + 8, y + 2, papersOf('hq', id), here ? st : '', `papers:hq:${id}`);
    }
  }
  function hqBoard() {
    const x = 214, y = 164, w = 40, h = 28;
    R(x + 4, y + h, 2, 14, '#7f8a96'); R(x + w - 6, y + h, 2, 14, '#7f8a96');
    whiteboard(x, y, w, h, 'hq');
  }
  function bench() {
    const x = 240, y = 236, w = 56;
    R(x, y, w, 8, '#b7bfd0'); R(x, y, w, 1, '#d2d8e4'); R(x, y + 8, w, 12, '#7f89a0'); R(x + 1, y + 20, 3, 4, '#5a627a'); R(x + w - 4, y + 20, 3, 4, '#5a627a');
    DOCKS.forEach((d, i) => { R(d.x - 5, y + 1, 10, 3, '#3a4052'); R(d.x - 1, y + 2, 2, 1, i < (world?.help?.n || 0) ? '#5ef0a8' : '#59607a'); });
  }
  function server() { const x = 302, y = 218; R(x, y, 20, 26, '#2a3040'); for (let i = 0; i < 4; i++) { R(x + 2, y + 2 + i * 6, 16, 3, '#3c4458'); R(x + 15, y + 3 + i * 6, 1, 1, Math.sin(now() / 180 + i) > 0 ? '#5ef0a8' : '#2f6b52'); } }
  function sofaBack() { R(14, 214, 48, 9, '#5b6f8f'); R(14, 214, 48, 1, '#7489ab'); R(11, 218, 4, 16, '#4e6080'); R(61, 218, 4, 16, '#4e6080'); }
  function sofaFront() { R(14, 223, 48, 7, '#6a7fa1'); R(37, 223, 1, 7, '#5b6f8f'); R(14, 230, 48, 5, '#4e6080'); R(16, 235, 2, 2, '#333'); R(58, 235, 2, 2, '#333'); }
  function coffeeBar() {
    const x = 270, y = 176;
    R(x, y, 44, 5, '#e8e2da'); R(x, y + 5, 44, 14, '#8c6b4f'); R(x + 2, y + 8, 40, 1, '#7a5c43');
    R(x + 4, y - 12, 12, 12, '#3a3f47'); R(x + 6, y - 10, 8, 4, '#20242a'); R(x + 12, y - 4, 2, 1, '#e74c3c');
    R(x + 20, y - 6, 4, 6, '#f4f4f4'); R(x + 26, y - 6, 4, 6, '#f4f4f4'); R(x + 34, y - 10, 6, 10, '#d9c27a');
  }
  function cooler() { const x = 30, y = 166; R(x, y + 8, 10, 14, '#d9dee5'); R(x, y + 8, 10, 1, '#f2f4f7'); R(x + 1, y - 2, 8, 10, '#8fd0f2'); R(x + 2, y - 1, 2, 7, '#bfe6fa'); R(x + 3, y + 12, 4, 2, '#3a7bd5'); }
  function plant(x, y, big) {
    R(x - 4, y - 6, 8, 6, '#b5653d'); R(x - 4, y - 6, 8, 1, '#c97b50');
    const g = ['#3e8f4f', '#4fa860', '#2f7340'];
    const pts = big ? [[-6, -14], [-2, -18], [3, -15], [6, -11], [-4, -10], [1, -11], [-1, -22], [5, -20]] : [[-4, -10], [0, -13], [4, -10], [-1, -8], [2, -16]];
    pts.forEach(([dx, dy], i) => R(x + dx - 2, y + dy, 5, 4, g[i % 3]));
  }
  function printer() { const x = 84, y = 172; R(x, y, 22, 10, '#e6e9ee'); R(x, y, 22, 1, '#ffffff'); R(x + 3, y - 3, 16, 3, '#cfd5dd'); R(x + 4, y + 4, 14, 2, '#3a4150'); R(x, y + 10, 22, 4, '#9aa3b0'); R(x + 18, y + 2, 2, 1, Math.sin(now() / 500) > 0 ? '#5ef0a8' : '#2f6b52'); }
  // 유리 칸막이(팀 방 사이)
  function glass() { R(160, 62, 3, 80, 'rgba(170,200,225,.55)'); R(160, 62, 1, 80, '#8fa3b6'); R(162, 62, 1, 80, '#d5e3ef'); R(159, 140, 5, 2, '#6b7a89'); }
  function partitionTop() { R(330, 62, 4, 104, '#7d8b99'); R(331, 62, 1, 104, '#a3b0bd'); R(329, 164, 6, 2, '#5f6b78'); }
  function partitionBottom() { R(330, 198, 4, 72, '#7d8b99'); R(331, 198, 1, 72, '#a3b0bd'); R(329, 198, 6, 2, '#5f6b78'); }
  function ceoDesk() {
    const x = 394, y = 96, w = 52;
    R(x, y, w, 9, '#6b4a33'); R(x, y, w, 1, '#87603f'); R(x, y + 9, w, 13, '#523726'); R(x + 3, y + 12, w - 6, 1, '#45301f');
    R(x + 1, y + 22, 3, 4, '#3b2819'); R(x + w - 4, y + 22, 3, 4, '#3b2819');
    R(x + 3, y + 1, 13, 4, '#2a2f38'); // 결재함
    const n = Math.min(7, papersOf('', 'ceo'));
    for (let i = 0; i < n; i++) R(x + 4, y + 1 - i * 1.4, 11, 2, i % 2 ? '#f4f6f9' : '#ffffff');
    if (n) DYN.push({ k: 'approvals', x: x + 1, y: y - n * 1.4 - 14, w: 17, h: n * 1.4 + 20 });
    if (n) { const b = Math.sin(now() / 220) * 1.2; R(x + 8, y - 12 - n * 1.4 + b, 3, 6, '#f2b233'); R(x + 8, y - 5 - n * 1.4 + b, 3, 2, '#f2b233'); }
    R(x + 36, y - 10, 14, 10, '#2d323b'); R(x + 42, y, 2, 2, '#2d323b'); R(x + 20, y + 3, 8, 3, '#d9b45a');
  }
  function guestTable() {
    R(380, 206, 40, 9, '#7a5a40'); R(380, 206, 40, 1, '#94704f'); R(380, 215, 40, 4, '#553d2a'); R(398, 219, 4, 8, '#3b2819');
    R(386, 204, 6, 3, '#f4f4f4'); R(408, 205, 5, 2, '#d9c27a');
  }
  function armchair(x, y) { R(x - 7, y - 14, 14, 8, '#8a3d3d'); R(x - 8, y - 8, 16, 6, '#a04848'); R(x - 8, y - 2, 2, 2, '#333'); R(x + 6, y - 2, 2, 2, '#333'); }
  function bookshelf() { const x = 452; R(x, 64, 24, 30, '#5b4130'); for (let r = 0; r < 3; r++) { R(x + 2, 66 + r * 9, 20, 1, '#40291c'); for (let i = 0; i < 5; i++) R(x + 3 + i * 4, 67 + r * 9, 3, 7, ['#c0392b', '#2f6fb0', '#e1b12c', '#27ae60', '#8e44ad'][(i + r) % 5]); } }

  /* ───────── 벽 장식(움직임) ───────── */
  function clock() {
    const cx = 310, cy = 24, t = kst();
    ctx.fillStyle = '#f7f7f2'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 1.5; ctx.stroke();
    const hand = (a, l, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); ctx.stroke(); };
    ctx.strokeStyle = '#1d2230';
    hand(((t.h % 12) + t.m / 60) / 12 * Math.PI * 2, 5, 1.6);
    hand(t.m / 60 * Math.PI * 2, 7, 1);
    ctx.strokeStyle = '#d64545'; hand(t.s / 60 * Math.PI * 2, 7, .6);
  }
  function tv() {
    const x = 342, y = 8, w = 52, h = 32;
    R(x - 2, y - 2, w + 4, h + 4, '#22262d'); R(x, y, w, h, '#101822');
    R(x + w / 2 - 6, y + h + 2, 12, 2, '#22262d');
    const hs = world?.handoffs || [];
    if (!hs.length) { R(x + 20, y + 14, 12, 2, '#2c3a4c'); return; }
    const h0 = hs[0];
    const col = (k) => ACC[k] || '#8a97a6';
    R(x + 5, y + 6, 9, 9, col(h0.from)); R(x + w - 14, y + 6, 9, 9, col(h0.to));
    R(x + 7, y + 8, 1, 1, '#fff'); R(x + 11, y + 8, 1, 1, '#fff'); R(x + w - 12, y + 8, 1, 1, '#fff'); R(x + w - 8, y + 8, 1, 1, '#fff');
    for (let i = 0; i < 8; i++) R(x + 17 + i * 3, y + 10, 1, 1, '#3d4f66');
    const p = ((now() / 1600) % 1);
    R(x + 16 + p * 18, y + 8, 5, 4, '#ffffff');
    if (h0.ask && Math.sin(now() / 250) > 0) R(x + w - 6, y + 3, 2, 5, '#f2b233');
    // 최근 인수인계 막대(팀 색)
    hs.slice(0, 7).forEach((hh, i) => R(x + 5 + i * 6, y + h - 9, 4, 5, TEAM[hh.zone]?.c || col(hh.from)));
  }
  // 화이트보드: 그 팀의 진행 중 업무가 쪽지로 붙는다
  function whiteboard(x, y, w, h, zone) {
    R(x - 2, y - 2, w + 4, h + 4, '#9aa5b1'); R(x, y, w, h, '#fbfcfd'); R(x, y, w, 3, TEAM[zone].c);
    const ts = world?.zones?.[zone]?.tasks || [];
    const cols = Math.max(1, Math.floor((w - 2) / 11)), rows = Math.max(1, Math.floor((h - 5) / 11));
    ts.slice(0, cols * rows).forEach((t, i) => {
      const cx = x + 2 + (i % cols) * 11, cy = y + 5 + Math.floor(i / cols) * 11;
      const c = t.owner === 'claude' ? '#f6b98f' : t.owner === 'chatgpt' ? '#9fe0c9' : '#a9c1ee';
      R(cx, cy, 9, 9, c); R(cx, cy, 9, 2, t.status === 'in_progress' ? '#e67e22' : t.status === 'review' ? '#8e7cc3' : 'rgba(0,0,0,.12)');
      R(cx + 2, cy + 4, 5, 1, 'rgba(0,0,0,.25)'); R(cx + 2, cy + 6, 3, 1, 'rgba(0,0,0,.25)');
    });
    if (!ts.length) R(x + w / 2 - 8, y + h / 2 + 1, 16, 1, '#c9d1da');
  }
  function batteries() {
    const x = 402, y = 8;
    R(x, y, 32, 34, '#2b3038'); R(x, y, 32, 1, '#3d434d');
    ['claude', 'chatgpt'].forEach((k, i) => {
      const bx = x + 5 + i * 13, by = y + 7;
      R(bx + 3, by - 2, 4, 2, '#8d96a2'); R(bx, by, 10, 22, '#8d96a2'); R(bx + 1, by + 1, 8, 20, '#11161c');
      const pct = world?.credits?.[k];
      if (pct == null) {
        const q = [[3, 4], [4, 3], [5, 3], [6, 4], [6, 5], [5, 6], [4, 7], [4, 8], [4, 11]];
        q.forEach(([dx, dy]) => R(bx + dx - 1, by + dy + 2, 2, 2, '#6c7480'));
      } else {
        const hh = Math.round(20 * pct / 100);
        R(bx + 1, by + 21 - hh, 8, hh, pct < 20 ? '#e05252' : ACC[k]);
      }
    });
  }
  function nightOverlay(ph) {
    if (ph === 'day') return;
    ctx.fillStyle = ph === 'night' ? 'rgba(12,18,45,.42)' : 'rgba(80,40,20,.12)';
    ctx.fillRect(0, 0, W, H);
    if (ph !== 'night') return;
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(368, 24, 30, 'rgba(120,170,255,.25)'); glow(420, 90, 34, 'rgba(255,210,140,.30)'); glow(160, 205, 40, 'rgba(255,220,150,.22)');
    for (const id of ['chatgpt', 'claude']) {
      if (world?.[id]?.state !== 'work') continue;
      const s = SPOTS[seatOf(id)];
      glow(s.x, s.y - 8, 18, 'rgba(160,220,255,.35)');
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ───────── 사람·로봇 ───────── */
  function person(a) {
    const p = PAL[a.id], x = Math.round(a.x), t = now();
    let y = Math.round(a.y);
    const pose = a.pose, dir = a.dir;
    if (pose === 'sleep') {
      R(x - 12, y - 9, 7, 6, p.skin); R(x - 12, y - 10, 7, 2, p.hair); R(x - 13, y - 9, 1, 4, p.hair);
      R(x - 10, y - 6, 3, 1, '#333');
      R(x - 5, y - 9, 11, 6, p.shirt); R(x - 5, y - 4, 11, 1, p.shirt2); R(x + 6, y - 8, 7, 4, p.pants); R(x + 13, y - 8, 2, 4, '#222');
      return;
    }
    const sit = pose === 'sit' || pose === 'read' || pose === 'sitSofa';
    if (sit) y += 3;
    const walk = pose === 'walk';
    const fr = walk ? Math.floor(t / 140) % 2 : 0;
    if (!sit) {
      R(x - 3, y - 6 + (walk && fr ? -1 : 0), 2, 6, p.pants); R(x + 1, y - 6 + (walk && !fr ? -1 : 0), 2, 6, p.pants);
      R(x - 3, y - 1, 2, 1, '#222'); R(x + 1, y - 1, 2, 1, '#222');
    } else if (pose === 'sitSofa') {
      R(x - 3, y - 6, 6, 3, p.pants); R(x - 3, y - 3, 2, 3, p.pants); R(x + 1, y - 3, 2, 3, p.pants);
    }
    R(x - 4, y - 13, 8, 7, p.shirt); R(x - 4, y - 7, 8, 1, p.shirt2);
    if (p.tie && dir !== 'up') { R(x - 1, y - 13, 3, 1, '#fff'); R(x, y - 12, 1, 4, p.tie); }
    if (pose === 'sit') {
      const k = a.typing ? Math.floor(t / 120) % 2 : 0;
      R(x - 5, y - 12, 1, 4, p.shirt); R(x + 4, y - 12, 1, 4, p.shirt);
      R(x - 5, y - 8 - k, 3, 1, p.skin); R(x + 2, y - 8 - (1 - k) * (a.typing ? 1 : 0), 3, 1, p.skin);
    } else if (pose === 'read') {
      R(x - 5, y - 12, 1, 4, p.shirt); R(x + 4, y - 12, 1, 4, p.shirt);
      R(x - 4, y - 11, 8, 6, '#ffffff'); R(x - 3, y - 9, 6, 1, '#c8cdd4'); R(x - 3, y - 7, 4, 1, '#c8cdd4');
    } else {
      const sw = walk ? (fr ? 1 : -1) : 0;
      R(x - 5, y - 13 + sw, 1, 6, p.shirt); R(x + 4, y - 13 - sw, 1, 6, p.shirt);
      R(x - 5, y - 7 + sw, 1, 1, p.skin); R(x + 4, y - 7 - sw, 1, 1, p.skin);
    }
    if (a.carry) { R(x + 3, y - 12, 5, 6, '#ffffff'); R(x + 4, y - 10, 3, 1, '#c8cdd4'); }
    if (a.prop === 'cup' && !walk) { R(x + 4, y - 10, 2, 3, '#ffffff'); R(x + 6, y - 9, 1, 1, '#ffffff'); }
    R(x - 3, y - 20, 7, 7, p.skin);
    if (dir === 'up') { R(x - 4, y - 21, 9, 7, p.hair); }
    else {
      R(x - 3, y - 21, 7, 3, p.hair); R(x - 4, y - 20, 1, 4, p.hair); R(x + 4, y - 20, 1, 4, p.hair);
      const blink = Math.floor(t / 100 + a.seed) % 40 === 0;
      if (dir === 'left') { R(x - 2, y - 17, 1, blink ? 0 : 1, '#222'); R(x + 3, y - 19, 2, 4, p.hair); }
      else if (dir === 'right') { R(x + 2, y - 17, 1, blink ? 0 : 1, '#222'); R(x - 4, y - 19, 2, 4, p.hair); }
      else { if (!blink) { R(x - 2, y - 17, 1, 1, '#222'); R(x + 2, y - 17, 1, 1, '#222'); } R(x - 1, y - 15, 3, 1, '#c98d6a'); }
    }
  }
  function bot(a) {
    const bob = RM ? 0 : Math.round(Math.sin(now() / 300 + a.seed) * 1.2);
    const x = Math.round(a.x), y = Math.round(a.y) + bob, c = ACC.help;
    R(x - 3, Math.round(a.y) + 1, 6, 1, 'rgba(0,0,0,.18)');
    R(x, y - 13, 1, 2, c); R(x, y - 14, 1, 1, Math.sin(now() / 200 + a.seed) > 0 ? '#ffd166' : '#a08a3d');
    R(x - 4, y - 11, 9, 8, c); R(x - 4, y - 11, 9, 1, '#9b8ff0');
    R(x - 3, y - 10, 7, 4, '#1d2433');
    const on = a.state === 'work' || Math.floor(now() / 150 + a.seed) % 30 !== 0;
    if (on) { R(x - 2, y - 9, 1, 2, '#7ff0d0'); R(x + 2, y - 9, 1, 2, '#7ff0d0'); }
    if (a.carry) { R(x - 3, y - 18, 7, 5, '#c8a46a'); R(x - 3, y - 16, 7, 1, '#a88648'); }
  }

  /* ───────── 행동 ───────── */
  function stateOf(id) {
    if (!world) return 'sleep';
    if (id === 'ceo') return world.ceo.approvals?.length ? 'turn' : 'idle';
    const s = world[id]?.state || 'none';
    return s === 'none' ? 'sleep' : s;
  }
  function route(a, to) {
    const pts = [];
    const push = (p) => { const l = pts[pts.length - 1] || { x: a.x, y: a.y }; if (Math.abs(l.x - p.x) > 0.5 || Math.abs(l.y - p.y) > 0.5) pts.push({ x: p.x, y: p.y }); };
    const from = a.spot ? SPOTS[a.spot] : null;
    if (from?.via) [...from.via].reverse().forEach(push);
    const cur = pts[pts.length - 1] || { x: a.x, y: a.y };
    const tv = to.via || [];
    const first = tv[0] || to;
    push({ x: cur.x, y: AISLE });
    push({ x: first.x, y: AISLE });
    tv.forEach(push);
    push(to);
    return pts;
  }
  function goTo(a, key, after) {
    const to = SPOTS[key];
    if (a.spot) reserved.delete(a.spot);
    reserved.set(key, a.id);
    a.path = RM ? [] : route(a, to);
    if (RM) { a.x = to.x; a.y = to.y; }
    a.spot = key;
    a.after = after || null;
    a.pose = a.path.length ? 'walk' : (to.pose || 'stand');
    a.prop = null;
    if (!a.path.length) arrive(a);
  }
  function arrive(a) {
    const s = SPOTS[a.spot];
    a.pose = s.pose || 'stand';
    a.dir = s.dir || 'down';
    a.prop = s.prop || null;
    if (a.after) { const f = a.after; a.after = null; f(a); }
  }
  // 옆 사람 말풍선이 떠 있으면 겹치지 않게 이번엔 말하지 않는다(다음 차례에 말함)
  // key = 말풍선을 누르면 열 내용(app.js drawer 키). 없으면 누를 수 없는 혼잣말
  function say(a, text, ms = 4200, key = null) {
    if (!text) return false;
    const t = now();
    if (actors.some((o) => o !== a && o.bubble && t < o.bubbleUntil && Math.abs(o.x - a.x) < 100 && Math.abs(o.y - a.y) < 40)) return false;
    a.bubble = String(text); a.bubbleUntil = t + ms; a.bubbleKey = key;
    return true;
  }
  const cut = (s, n) => { const c = Array.from(String(s || '')); return c.length > n ? c.slice(0, n - 1).join('') + '…' : c.join(''); };

  function think(a) {
    const st = stateOf(a.id);
    a.state = st;
    const seat = a.id === 'ceo' ? 'seat_ceo' : seatOf(a.id);
    const info = world?.[a.id] || {};
    if (a.id === 'ceo' || st === 'work' || st === 'turn') {
      if (a.spot !== seat) return goTo(a, seat, () => think(a));
      a.pose = st === 'turn' ? 'read' : 'sit';
      a.dir = 'down';
      a.typing = st === 'work';
      if (now() > a.nextTalk) {
        a.nextTalk = now() + rand(9000, 15000);
        if (a.id === 'ceo') { if (st === 'turn') say(a, `결재 ${world.ceo.approvals.length}건`, 6000, 'approvals'); }
        else if (st === 'work' && info.last) say(a, cut(info.last.msg, 26), 6000, 'commit:' + info.last.sha);
        else if (st === 'turn') say(a, `받은 일 ${info.asks?.length || 0}건`, 6000, 'asks:' + a.id);
      }
      a.until = now() + 2500;
      return;
    }
    a.typing = false;
    if (st === 'sleep') {
      const sofa = reserved.get('sofa1') && reserved.get('sofa1') !== a.id ? 'sofa2' : 'sofa1';
      if (a.spot !== sofa) return goTo(a, sofa, () => { a.pose = 'sleep'; a.until = now() + 6000; });
      a.pose = 'sleep';
      a.until = now() + 6000;
      return;
    }
    // idle: 사무실을 돌아다닌다
    const free = IDLE.filter((k) => k !== a.spot && (!reserved.has(k) || reserved.get(k) === a.id));
    const key = free[Math.floor(Math.random() * free.length)] || 'coffee';
    goTo(a, key, (b) => {
      b.until = now() + rand(7000, 15000);
      if (Math.random() < 0.5) say(b, SPOTS[key].say?.[Math.floor(Math.random() * SPOTS[key].say.length)], 2600);
    });
  }

  // 로봇: 일할 땐 Claude 가 있는 방 책상과 작업대를 오가며 상자를 나르고, 아니면 충전대에서 쉰다
  function botThink(b) {
    const n = world?.help?.n || 0;
    b.state = world?.help?.state || 'sleep';
    b.visible = b.idx < Math.max(n, 0);
    const dock = DOCKS[b.idx];
    if (!b.visible) { b.x = dock.x; b.y = dock.y; b.path = []; b.until = now() + 4000; return; }
    const lane = AISLE + 4 + b.idx * 3;
    // 작업대(아래 오른쪽) ↔ 통로 ↔ 목적지. 작업대에서 오르내릴 땐 화이트보드·커피바 사이(x 262)로 다닌다
    const path = (to) => {
      const pts = b.y > 230 ? [{ x: b.x, y: 228 }, { x: 262, y: 228 }, { x: 262, y: lane }] : [{ x: b.x, y: lane }];
      if (to.y > 230) pts.push({ x: 262, y: lane }, { x: 262, y: 228 }, { x: to.x, y: 228 }, to);
      else pts.push({ x: to.x, y: lane }, to);
      return pts;
    };
    if (b.state === 'work') {
      const atDock = Math.hypot(b.x - dock.x, b.y - dock.y) < 2;
      const z = zoneOf('claude');
      const drop = SPOTS[dropOf('claude')];
      const target = !atDock ? dock : z === 'hq' ? { x: 208, y: 196 + b.idx * 8 } : { x: drop.x + (b.idx - 1) * 7, y: drop.y - 2 };
      b.carry = atDock;
      b.path = RM ? [] : path(target);
      if (RM) { b.x = target.x; b.y = target.y; }
      b.until = now() + rand(600, 1500);
    } else {
      b.carry = false;
      b.path = Math.hypot(b.x - dock.x, b.y - dock.y) > 2 ? path(dock) : [];
      b.until = now() + 5000;
    }
  }

  function step(a, dt) {
    const speed = a.kind === 'bot' ? 46 : 34;
    let left = speed * dt;
    while (left > 0 && a.path.length) {
      const p = a.path[0];
      const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy);
      if (a.kind !== 'bot') a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      if (d <= left) { a.x = p.x; a.y = p.y; a.path.shift(); left -= d; }
      else { a.x += (dx / d) * left; a.y += (dy / d) * left; left = 0; }
    }
    if (!a.path.length && a.pose === 'walk' && a.kind !== 'bot') arrive(a);
  }

  /* ───────── 인수인계 배달 ───────── */
  function deliver(h) {
    const sender = actors.find((a) => a.id === h.from && a.kind === 'person');
    const recv = ['chatgpt', 'claude', 'ceo'].includes(h.to) ? h.to : null;
    if (!sender || !recv || sender.id === recv) return false;
    sender.busy = true;
    sender.carry = true;
    goTo(sender, dropOf(recv), (a) => {
      a.dir = 'up';
      say(a, `${h.id.replace(/^H-\d{4}-/, 'H-')} 전달`, 4000, 'handoff:' + h.id);
      setTimeout(() => {
        a.carry = false;
        const k = recv === 'ceo' ? 'ceo' : zoneOf(recv) + ':' + recv;
        extra[k] = (extra[k] || 0) + 1;
        const r = actors.find((x) => x.id === recv);
        if (r) say(r, '받았어요', 3000, 'handoff:' + h.id);
        setTimeout(() => { a.busy = false; a.until = 0; }, 900);
      }, 1100);
    });
    return true;
  }

  /* ───────── 그리기 루프 ───────── */
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
    lastT = t;
    if (world) {
      for (const a of actors) {
        if (a.path.length) step(a, dt);
        else if (!a.busy && now() >= a.until) (a.kind === 'bot' ? botThink : think)(a);
      }
    }
    const ph = phase(kst().f);
    if (ph !== bgKey) { bg = drawBg(ph); bgKey = ph; }
    ctx.drawImage(bg, 0, 0);
    DYN = [];
    whiteboard(70, 9, 70, 34, 'uri'); whiteboard(232, 9, 62, 34, 'loopa');
    clock(); tv(); batteries();
    // 깊이 순서(발 위치 y)로 그린다
    const items = [
      { y: 72, d: () => plant(150, 72, true) }, { y: 72, d: () => plant(320, 72) }, { y: 94, d: bookshelf }, { y: 80, d: () => plant(346, 90) },
      { y: 82, d: () => chair(420, 99, '#1f232b') }, { y: 120, d: ceoDesk },
      { y: 142, d: glass }, { y: 166, d: partitionTop }, { y: 270, d: partitionBottom },
      { y: 182, d: printer }, { y: 188, d: cooler }, { y: 196, d: coffeeBar }, { y: 200, d: hqBoard },
      { y: 190, d: () => chair(140, 206, CHAIR.chatgpt) }, { y: 190, d: () => chair(180, 206, CHAIR.claude) }, { y: 222, d: hqTable },
      { y: 222, d: sofaBack }, { y: 237, d: sofaFront }, { y: 244, d: bench }, { y: 244, d: server },
      { y: 200, d: () => armchair(372, 214) }, { y: 200, d: () => armchair(428, 214) }, { y: 218, d: guestTable },
      { y: 262, d: () => plant(96, 262, true) }, { y: 262, d: () => plant(470, 262, true) },
    ];
    for (const z of ['uri', 'loopa']) for (const id of ['chatgpt', 'claude']) {
      items.push({ y: 80, d: () => chair(DESK_X[z][id], 96, CHAIR[id]) }, { y: 116, d: () => desk(z, id) });
    }
    for (const a of actors) if (a.kind === 'person' || a.visible) items.push({ y: a.y + (a.pose === 'sleep' ? 2 : 0), d: () => (a.kind === 'bot' ? bot(a) : person(a)) });
    items.sort((p, q) => p.y - q.y).forEach((i) => i.d());
    for (const a of actors) if (a.pose === 'sleep') { const k = (now() / 900 + a.seed) % 3; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 6px monospace'; ctx.fillText('z', a.x - 8 + k * 3, a.y - 12 - k * 4); }
    nightOverlay(ph);
    overlay();
  }

  /* ───────── 방 이름표·사람 이름표·말풍선(HTML) ───────── */
  const ZLABEL = [
    { k: 'uri', name: '우리 캘린더', x: 4, y: 150 },
    { k: 'loopa', name: '루파', x: 167, y: 150 },
    { k: 'hq', name: '본부 · 회의', x: 4, y: 266 },
    { k: 'ceo', name: '대표실', x: 338, y: 266 },
  ];
  const zEls = new Map();
  function zoneLabels() {
    for (const z of ZLABEL) {
      let el = zEls.get(z.k);
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'ozone';
        el.dataset.zone = z.k;
        el.style.left = (z.x / W * 100) + '%';
        el.style.top = (z.y / H * 100) + '%';
        el.style.setProperty('--c', z.k === 'ceo' ? ACC.ceo : TEAM[z.k].c);
        el.innerHTML = '<i></i><b></b><span></span>';
        el.querySelector('b').textContent = z.name;
        el.addEventListener('click', () => opts.onPick?.(z.k === 'ceo' ? 'ceo' : 'zone_' + z.k));
        layer.appendChild(el);
        zEls.set(z.k, el);
      }
      const info = z.k === 'ceo' ? { active: !!world?.ceo?.approvals?.length, n: world?.ceo?.approvals?.length || 0 } : world?.zones?.[z.k] || {};
      el.classList.toggle('active', !!info.active);
      const txt = z.k === 'ceo' ? (info.n ? `결재 ${info.n}` : '') : (info.tasks?.length ? `업무 ${info.tasks.length}` : '');
      const sp = el.querySelector('span');
      if (sp.textContent !== txt) sp.textContent = txt;
      sp.hidden = !txt;
      el.setAttribute('aria-label', `${z.name}${info.active ? ' — 지금 일하는 중' : ''}${txt ? ', ' + txt : ''}`);
    }
  }
  const tags = new Map();
  function overlay() {
    const sx = cv.clientWidth / W, sy = cv.clientHeight / H;
    for (const a of actors) {
      let el = tags.get(a.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'otag';
        el.innerHTML = '<span class="ob" hidden></span><span class="on"></span>';
        const ob = el.querySelector('.ob');
        ob.addEventListener('click', (e) => { e.stopPropagation(); if (ob.dataset.k) opts.onPick?.(ob.dataset.k); });
        layer.appendChild(el);
        tags.set(a.id, el);
      }
      const show = a.kind === 'person' || a.visible;
      el.hidden = !show;
      if (!show) continue;
      const nm = el.querySelector('.on');
      const label = a.kind === 'bot' ? '' : a.name;
      if (nm.textContent !== label) nm.textContent = label;
      nm.hidden = !label;
      nm.style.setProperty('--c', ACC[a.id] || ACC.help);
      const b = el.querySelector('.ob');
      const bt = a.bubble && now() < a.bubbleUntil ? a.bubble : '';
      if (b.textContent !== bt) b.textContent = bt;
      b.hidden = !bt;
      const bk = bt ? a.bubbleKey || '' : '';
      if (b.dataset.k !== bk) { b.dataset.k = bk; b.classList.toggle('tap', !!bk); if (bk) { b.setAttribute('role', 'button'); b.title = '눌러서 내용 보기'; } else { b.removeAttribute('role'); b.removeAttribute('title'); } }
      b.style.setProperty('--c', ACC[a.id] || ACC.help);
      const top = a.pose === 'sleep' ? a.y - 14 : a.y - (a.pose === 'sit' || a.pose === 'read' || a.pose === 'sitSofa' ? 19 : 22);
      el.style.transform = `translate(${Math.round(a.x * sx)}px, ${Math.round(top * sy)}px) translate(-50%, -100%)`;
    }
  }

  /* ───────── 누르기 ───────── */
  const HOT = [
    { k: 'feed', x: 340, y: 6, w: 56, h: 38 },
    { k: 'zone_uri', x: 68, y: 7, w: 74, h: 38 },
    { k: 'zone_loopa', x: 230, y: 7, w: 66, h: 38 },
    { k: 'zone_hq', x: 212, y: 162, w: 44, h: 32 },
    { k: 'credits', x: 400, y: 6, w: 36, h: 38 },
    { k: 'approvals', x: 394, y: 82, w: 22, h: 20 },
    { k: 'sync', x: 299, y: 13, w: 22, h: 22 },
  ];
  function pos(ev) { const r = cv.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H }; }
  function pick(ev) {
    const { x, y } = pos(ev);
    for (const d of DYN) if (x > d.x && x < d.x + d.w && y > d.y && y < d.y + d.h) return opts.onPick?.(d.k);
    for (const a of [...actors].reverse()) {
      if (a.kind === 'bot' && !a.visible) continue;
      const top = a.pose === 'sleep' ? a.y - 12 : a.y - 24;
      if (x > a.x - 9 && x < a.x + 9 && y > top && y < a.y + 2) return opts.onPick?.(a.kind === 'bot' ? 'help' : a.id);
    }
    for (const h of HOT) if (x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h) return opts.onPick?.(h.k);
  }
  function hover(ev) {
    const { x, y } = pos(ev);
    const onA = actors.some((a) => (a.kind === 'person' || a.visible) && x > a.x - 9 && x < a.x + 9 && y > a.y - 24 && y < a.y + 2);
    const onH = [...HOT, ...DYN].some((h) => x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h);
    cv.style.cursor = onA || onH ? 'pointer' : 'default';
  }

  window.Office = {
    mount(container, o) {
      opts = o || {};
      wrap = container;
      cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      cv.className = 'ocv';
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', '사무실 그림 — 왼쪽 위 우리 캘린더 팀, 가운데 위 루파 팀, 아래 본부, 오른쪽 대표실. 사람·화이트보드·TV·배터리를 누르면 자세히 볼 수 있어요');
      ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      layer = document.createElement('div');
      layer.className = 'olayer';
      wrap.append(cv, layer);
      cv.addEventListener('click', pick);
      cv.addEventListener('mousemove', hover);
      const people = [['chatgpt', 'ChatGPT', 'hq_chatgpt'], ['claude', 'Claude Code', 'hq_claude'], ['ceo', '대표', 'seat_ceo']];
      people.forEach(([id, name, spot], i) => {
        const s = SPOTS[spot];
        actors.push({ id, name, kind: 'person', x: s.x, y: s.y, path: [], pose: 'sit', dir: 'down', spot, until: 0, nextTalk: now() + 1500 + i * 2500, seed: i * 13 });
        reserved.set(spot, id);
      });
      DOCKS.forEach((d, i) => actors.push({ id: 'b' + i, idx: i, name: '도우미', kind: 'bot', x: d.x, y: d.y, path: [], until: 0, seed: i * 7 + 3, visible: false }));
      raf = requestAnimationFrame(frame);
    },
    update(w) {
      const prev = world;
      world = w;
      extra = {};
      const sig = (wd, a) => !wd ? null : a.kind === 'bot' ? `${wd.help?.state}|${wd.help?.n}|${wd.claude?.zone}` : a.id === 'ceo' ? (wd.ceo.approvals?.length ? 'turn' : 'idle') : `${wd[a.id]?.state}|${wd[a.id]?.zone}`;
      for (const a of actors) if (!prev || sig(prev, a) !== sig(w, a)) a.until = 0;
      zoneLabels();
    },
    deliver,
    focusOf(id) { const a = actors.find((x) => x.id === id); return a ? { x: a.x / W, y: a.y / H } : null; },
    // 처음 화면을 맞출 곳: 일하거나 받은 일이 있으면 그 자리, 아니면 지금 위치
    focusTarget(id) {
      const st = world?.[id]?.state;
      const s = st === 'work' || st === 'turn' ? SPOTS[seatOf(id)] : actors.find((x) => x.id === id);
      return s ? { x: s.x / W, y: s.y / H } : null;
    },
  };
})();
