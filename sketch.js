(function () {
  const FALLBACK_QS = [
    { q: "收到簡訊說包裹異常要點連結補繳運費，最安全的做法是？", a: "直接點連結輸入卡號", b: "關閉簡訊並回官方 App 查", c: "轉發群組問大家", ans: "B", h: "先別填資料，核對來源永遠回官方管道。" },
    { q: "只有 3 篇貼文的帳號抽獎要轉發，該怎麼判斷？", a: "查帳號歷程與官方公告", b: "立刻填表單留電話", c: "看按讚最高那則留言", ans: "A", h: "帳號經營時間與官方聲明比數字可靠。" },
    { q: "下列哪種密碼最不容易被猜中？", a: "12345678", b: "生日加名字", c: "大小寫英文加數字符號", ans: "C", h: "越長、無個資關聯、混合字元越安全。" },
    { q: "公用 Wi-Fi 登入重要帳號時，哪種風險最高？", a: "開雙重驗證", b: "在未加密網頁輸入帳密", c: "登出後關瀏覽器", ans: "B", h: "開放網路易被側錄，敏感登入避開明文頁。" },
    { q: "AI 生成圖片最常見的辨識盲點是？", a: "一定很模糊", b: "手指細節或光影可能錯", c: "絕不會有浮水印", ans: "B", h: "看局部結構與光影是否合理。" },
    { q: "朋友帳號私訊借錢附短網址，第一步是？", a: "先匯款再說", b: "用其他管道打電話確認", c: "封鎖當沒事", ans: "B", h: "換一個原本就聯絡得上的管道求證。" },
    { q: "雙重驗證（2FA）的主要好處是？", a: "不用記密碼", b: "多一層驗證降低被盜", c: "自動擋廣告", ans: "B", h: "密碼外洩時仍多一道防線。" },
    { q: "看到聳動標題「一週瘦十公斤」，最適合的做法是？", a: "查證權威來源或研究", b: "立刻下單買三組", c: "只看第一則留言", ans: "A", h: "情緒越強的標題越需要反向查證。" },
    { q: "手電筒 App 要求讀取通訊錄與簡訊，應該？", a: "全允許比較順", b: "拒絕不合理權限或換 App", c: "重開機再按允許", ans: "B", h: "權限要符合功能合理性。" },
    { q: "網購賣家要求跳出平台私下轉帳，風險是？", a: "失去保障且難追回款項", b: "省手續費", c: "出貨更快", ans: "A", h: "離開交易保護後糾紛最難處理。" },
    { q: "備份重要作業與照片最穩妥的是？", a: "放同一資料夾", b: "雲端加外接硬碟雙備份", c: "傳 Line 再收回", ans: "B", h: "多點備份才不怕單一載具壞掉。" },
    { q: "假冒客服要求遠端遙控解除分期，正確做法是？", a: "裝遙控軟體", b: "掛斷並撥 165 或銀行專線", c: "唸驗證碼給對方", ans: "B", h: "銀行不會用遠端遙控取消扣款。" }
  ];

  let pool = FALLBACK_QS.slice();
  if (location.protocol !== 'file:') {
    fetch('data/questions.csv').then(r => r.ok ? r.text() : '').then(txt => {
      if (!txt) return;
      const lines = txt.trim().split(/\r?\n/);
      const list = [];
      for (let i = 1; i < lines.length; i++) {
        const c = lines[i].split(',');
        if (c.length >= 7) {
          list.push({ q: c[1].trim(), a: c[2].trim(), b: c[3].trim(), c: c[4].trim(), ans: c[5].trim(), h: c.slice(6).join(',').trim() });
        }
      }
      if (list.length >= 6) pool = list;
    }).catch(() => {});
  }

  // 音效與語音
  let audioCtx = null, bgmVol = 0.5, sfxVol = 0.75, bgmStep = 0;
  function unlockAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {}
  }
  function tone(freq, dur, type, vol, delay) {
    if (!audioCtx || freq <= 0 || vol <= 0.001) return;
    const now = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + dur + 0.03);
  }
  const BGM = [659, 659, 0, 659, 0, 523, 659, 0, 784, 0, 0, 0, 392, 0, 0, 0, 523, 0, 0, 392, 0, 0, 330, 0, 440, 0, 494, 0, 466, 440, 0, 392];
  setInterval(() => {
    if (state !== 'PLAY' || bgmVol <= 0) return;
    tone(BGM[bgmStep % BGM.length], 0.14, 'square', 0.045 * bgmVol, 0);
    bgmStep++;
  }, 175);

  function sfx(ok) {
    unlockAudio();
    if (sfxVol <= 0) return;
    if (ok) { tone(587.33, 0.1, 'square', 0.08 * sfxVol, 0); tone(880, 0.2, 'square', 0.08 * sfxVol, 0.1); }
    else { tone(220, 0.16, 'sawtooth', 0.08 * sfxVol, 0); tone(140, 0.28, 'sawtooth', 0.08 * sfxVol, 0.14); }
  }
  function voice(line) {
    if (sfxVol <= 0 || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(line);
      u.lang = 'zh-TW'; u.pitch = 0.65; u.volume = Math.min(1, sfxVol);
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // Three.js 3D 場景
  let scene = null, camera = null, renderer = null;
  let knight = null, fairy = null, wingL = null, wingR = null, princess = null, enemy = null, flask = null, portal = null;
  try {
    if (typeof THREE !== 'undefined') {
      const wrap = document.getElementById('stage-3d');
      scene = new THREE.Scene();
      scene.background = new THREE.Color('#2c1e3d');
      scene.fog = new THREE.Fog('#2c1e3d', 22, 62);

      camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 140);
      camera.position.set(0, 6.6, 13.5);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      wrap.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight('#ffd6e0', '#4a3566', 1.05));
      const sun = new THREE.DirectionalLight('#fff1d6', 1.15);
      sun.position.set(12, 20, 12);
      scene.add(sun);

      const ground = new THREE.Mesh(new THREE.BoxGeometry(52, 1, 26), new THREE.MeshStandardMaterial({ color: '#52796f' }));
      ground.position.set(0, -0.5, 0);
      scene.add(ground);

      const path = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 4.2), new THREE.MeshStandardMaterial({ color: '#ddb892' }));
      path.position.set(0, 0.05, 0);
      scene.add(path);

      const castle = new THREE.Group();
      const keep = new THREE.Mesh(new THREE.BoxGeometry(6, 6.5, 4.2), new THREE.MeshStandardMaterial({ color: '#f8edeb' }));
      keep.position.set(0, 3.25, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.4, 4), new THREE.MeshStandardMaterial({ color: '#ff4d6d' }));
      roof.position.set(0, 8.2, 0); roof.rotation.y = Math.PI / 4;
      castle.add(keep, roof); castle.position.set(12.2, 0, -2.5);
      scene.add(castle);

      princess = new THREE.Group();
      const pBody = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.6, 14), new THREE.MeshStandardMaterial({ color: '#ff8fab' }));
      pBody.position.set(0, 0.8, 0);
      const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), new THREE.MeshStandardMaterial({ color: '#ffe5d9' }));
      pHead.position.set(0, 1.85, 0);
      princess.add(pBody, pHead); princess.position.set(9.8, 0, -0.3); princess.visible = false;
      scene.add(princess);

      knight = new THREE.Group();
      const kArmor = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.05, 12), new THREE.MeshStandardMaterial({ color: '#f8f9fa', metalness: 0.5, roughness: 0.3 }));
      kArmor.position.set(0, 0.72, 0);
      const kCape = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.05, 0.12), new THREE.MeshStandardMaterial({ color: '#ff4d6d' }));
      kCape.position.set(0, 1.15, -0.35);
      const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), new THREE.MeshStandardMaterial({ color: '#ffe5d9' }));
      kHead.position.set(0, 1.98, 0);
      const kSword = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.16), new THREE.MeshStandardMaterial({ color: '#90e0ef' }));
      kSword.position.set(0.54, 1.25, 0.25); kSword.rotation.x = -0.65;
      knight.add(kArmor, kCape, kHead, kSword);
      knight.position.set(-7.6, 0, 0); knight.rotation.y = Math.PI / 2;
      scene.add(knight);

      fairy = new THREE.Group();
      fairy.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshStandardMaterial({ color: '#d8f3dc', emissive: '#74c69d', emissiveIntensity: 1.2 })));
      const wingMat = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
      wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.26), wingMat); wingL.position.set(-0.36, 0.08, 0);
      wingR = wingL.clone(); wingR.position.set(0.36, 0.08, 0);
      fairy.add(wingL, wingR);
      scene.add(fairy);

      portal = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.16, 10, 28), new THREE.MeshStandardMaterial({ color: '#6c757d', emissive: '#2b2d42', emissiveIntensity: 0.3 }));
      portal.position.set(7.6, 1.55, 0); portal.rotation.y = Math.PI / 2;
      scene.add(portal);
    }
  } catch (_) {}

  function makeEnemy(stage) {
    const g = new THREE.Group();
    const boss = stage === 2;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(boss ? 0.72 : 0.45, boss ? 0.9 : 0.6, boss ? 2.35 : 1.5, 10),
      new THREE.MeshStandardMaterial({ color: boss ? '#2b193d' : (stage === 0 ? '#ff8fab' : '#cdb4db') })
    );
    body.position.set(0, boss ? 1.18 : 0.75, 0);
    const head = new THREE.Mesh(
      boss ? new THREE.OctahedronGeometry(0.56, 0) : new THREE.SphereGeometry(0.38, 14, 14),
      new THREE.MeshStandardMaterial({ color: boss ? '#ff2a55' : '#fff0f3' })
    );
    head.position.set(0, boss ? 2.7 : 1.82, 0);
    const fGroup = new THREE.Group();
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.6, 10), new THREE.MeshStandardMaterial({ color: '#9ef01a', emissive: '#55a630', emissiveIntensity: 0.6 }));
    bottle.position.set(0, 0.3, 0);
    fGroup.add(bottle); fGroup.position.set(1.05, 1.4, 0.35);
    g.add(body, head, fGroup); g.userData.flask = fGroup;
    return g;
  }

  const STAGE_NAMES = ['第 1 關｜提問者 1', '第 2 關｜提問者 2', '第 3 關｜大魔王'];
  const VILLAIN_QUOTES = [
    '連這點訊號都守不住，也想配進尖塔？',
    '藥水都幫你煮好了，下次記得先查證再來。',
    '公主的結界只認得清醒的人，你還差得遠呢。'
  ];

  let state = 'TITLE', defeatMode = false, stageIdx = 0, stageQs = [], qIdx = 0;
  let unlocked = false, cooldown = 0, score = 0, lives = 3, fairyBoost = false;
  const keys = {}, padState = { up: false, down: false, left: false, right: false };

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 1800);
  }
  function updateHud() {
    document.getElementById('stage-txt').textContent = STAGE_NAMES[stageIdx];
    document.getElementById('score-txt').textContent = score + ' 分';
    document.getElementById('hp-txt').textContent = '♥'.repeat(Math.max(0, lives)) || '♡';
  }
  function loadStage(idx) {
    stageIdx = idx; qIdx = 0; unlocked = false; cooldown = 0; defeatMode = false;
    if (knight) { knight.position.set(-7.6, 0, 0); knight.rotation.y = Math.PI / 2; }
    if (scene) {
      if (enemy) scene.remove(enemy);
      enemy = makeEnemy(idx); enemy.position.set(1.2, 0, 0); scene.add(enemy);
      flask = enemy.userData.flask;
      princess.visible = (idx === 2);
      portal.material.color.set('#6c757d'); portal.material.emissive.set('#2b2d42');
    }
    updateHud();
  }
  function startGame() {
    unlockAudio();
    tone(523, 0.08, 'square', 0.06 * sfxVol, 0);
    tone(784, 0.12, 'square', 0.06 * sfxVol, 0.08);
    score = 0; lives = 3;
    const sh = pool.slice().sort(() => Math.random() - 0.5);
    stageQs = [[sh[0], sh[1]], [sh[2], sh[3]], [sh[4], sh[5]]];
    loadStage(0); state = 'PLAY';
    document.getElementById('title-bar').classList.add('hidden');
    document.getElementById('modal-end').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('pad').classList.remove('hidden');
  }
  function openQuiz() {
    state = 'QUIZ'; fairyBoost = true;
    const q = stageQs[stageIdx][qIdx];
    document.getElementById('quiz-npc').textContent = STAGE_NAMES[stageIdx];
    document.getElementById('quiz-step').textContent = (qIdx + 1) + ' / 2';
    document.getElementById('quiz-q').textContent = q.q;
    document.getElementById('optA').textContent = 'A. ' + q.a;
    document.getElementById('optB').textContent = 'B. ' + q.b;
    document.getElementById('optC').textContent = 'C. ' + q.c;
    document.getElementById('hint-txt').classList.add('hidden');
    document.getElementById('hint-txt').textContent = '小精靈：' + q.h;
    document.getElementById('modal-quiz').classList.remove('hidden');
  }
  function answer(opt) {
    const q = stageQs[stageIdx][qIdx];
    const ok = opt === q.ans;
    document.getElementById('modal-quiz').classList.add('hidden');
    fairyBoost = false; cooldown = 45;
    if (ok) {
      score += stageIdx === 2 ? 30 : 20; qIdx++; sfx(true);
      if (qIdx >= 2) {
        unlocked = true;
        if (portal) { portal.material.color.set('#ffd166'); portal.material.emissive.set('#ff9f1c'); }
        if (enemy) enemy.visible = false;
        toast('解鎖傳送門，走過去吧！');
      } else toast('答對了！再 1 題');
    } else {
      lives--; sfx(false); toast('答錯囉！愛心 -1');
    }
    if (knight) knight.position.x = Math.max(-8.2, knight.position.x - 2.3);
    updateHud();
    if (lives <= 0) finishGame(false); else state = 'PLAY';
  }
  function finishGame(win) {
    state = 'END'; defeatMode = !win;
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('pad').classList.add('hidden');
    document.getElementById('end-title').textContent = win ? '成功救出公主！' : '挑戰失敗';
    document.getElementById('end-score').textContent = '最終得分：' + score + ' 分';
    const vEl = document.getElementById('end-villain');
    if (!win) {
      const line = VILLAIN_QUOTES[stageIdx % VILLAIN_QUOTES.length];
      vEl.textContent = '「' + line + '」'; vEl.classList.remove('hidden');
      if (enemy && knight) { enemy.visible = true; enemy.position.set(knight.position.x + 2.2, 0, knight.position.z); }
      voice(line);
    } else vEl.classList.add('hidden');
    document.getElementById('modal-end').classList.remove('hidden');
  }

  // 直接綁定按鈕（不依賴 3D）
  document.getElementById('btn-start').onclick = startGame;
  document.getElementById('btn-retry').onclick = startGame;
  document.getElementById('btn-settings').onclick = () => { unlockAudio(); document.getElementById('modal-settings').classList.remove('hidden'); };
  document.getElementById('btn-hud-settings').onclick = () => { unlockAudio(); document.getElementById('modal-settings').classList.remove('hidden'); };
  document.getElementById('btn-close-settings').onclick = () => document.getElementById('modal-settings').classList.add('hidden');
  document.getElementById('btn-howto').onclick = () => { unlockAudio(); document.getElementById('modal-howto').classList.remove('hidden'); };
  document.getElementById('btn-close-howto').onclick = () => document.getElementById('modal-howto').classList.add('hidden');
  document.getElementById('btn-home').onclick = () => {
    state = 'TITLE'; defeatMode = false;
    document.getElementById('modal-end').classList.add('hidden');
    document.getElementById('title-bar').classList.remove('hidden');
  };
  document.getElementById('btn-hint').onclick = () => {
    document.getElementById('hint-txt').classList.remove('hidden');
    tone(987, 0.14, 'square', 0.06 * sfxVol, 0);
  };
  document.querySelectorAll('.opt').forEach(b => { b.onclick = () => answer(b.dataset.opt); });

  document.getElementById('bgm-range').oninput = e => { bgmVol = e.target.value / 100; document.getElementById('bgm-val').textContent = e.target.value + '%'; };
  document.getElementById('sfx-range').oninput = e => { sfxVol = e.target.value / 100; document.getElementById('sfx-val').textContent = e.target.value + '%'; };

  window.addEventListener('keydown', e => { keys[e.code] = true; });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  document.querySelectorAll('#pad .dpad').forEach(btn => {
    const dir = btn.dataset.dir;
    const set = v => { padState[dir] = v; };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); unlockAudio(); set(true); });
    btn.addEventListener('pointerup', () => set(false));
    btn.addEventListener('pointerleave', () => set(false));
    btn.addEventListener('pointercancel', () => set(false));
  });

  window.addEventListener('resize', () => {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = typeof THREE !== 'undefined' ? new THREE.Clock() : null;
  function loop() {
    requestAnimationFrame(loop);
    if (!renderer || !scene || !camera || !clock) return;
    const t = clock.getElapsedTime();

    if (wingL && wingR && fairy && knight) {
      const flap = Math.sin(t * 24) * 0.65;
      wingL.rotation.y = flap; wingR.rotation.y = -flap;
      const r = fairyBoost ? 0.35 : 1.2;
      fairy.position.set(knight.position.x + Math.cos(t * 2.4) * r, 2.6 + Math.sin(t * 4) * 0.25, knight.position.z + Math.sin(t * 2.4) * 0.85);
    }
    if (portal) portal.rotation.z = t * (unlocked ? 2.6 : 0.35);
    if (enemy && enemy.visible) {
      enemy.position.y = Math.sin(t * 2.5) * 0.08;
      if (flask) {
        flask.rotation.z = defeatMode ? Math.sin(t * 10) * 0.55 : Math.sin(t * 2) * 0.1;
        flask.position.y = defeatMode ? 2.1 : 1.4;
      }
    }

    if (state === 'PLAY' && knight) {
      if (cooldown > 0) cooldown--;
      let dx = 0, dz = 0;
      if (keys['ArrowLeft'] || keys['KeyA'] || padState.left) dx -= 1;
      if (keys['ArrowRight'] || keys['KeyD'] || padState.right) dx += 1;
      if (keys['ArrowUp'] || keys['KeyW'] || padState.up) dz -= 1;
      if (keys['ArrowDown'] || keys['KeyS'] || padState.down) dz += 1;
      if (dx || dz) {
        const spd = 0.12;
        knight.position.x = THREE.MathUtils.clamp(knight.position.x + dx * spd, -9.2, 9.2);
        knight.position.z = THREE.MathUtils.clamp(knight.position.z + dz * spd, -1.7, 1.7);
        knight.rotation.y = Math.atan2(dx, dz);
        knight.position.y = Math.abs(Math.sin(t * 14)) * 0.15;
      } else knight.position.y = 0;

      if (!unlocked && cooldown === 0 && enemy && enemy.visible && knight.position.distanceTo(enemy.position) < 2.1) openQuiz();
      if (unlocked && portal && knight.position.distanceTo(portal.position) < 2.2) {
        if (stageIdx < 2) { loadStage(stageIdx + 1); toast(STAGE_NAMES[stageIdx]); }
        else finishGame(true);
      }
    }

    if (knight) {
      const targetX = THREE.MathUtils.clamp(knight.position.x + 1.8, -3.5, 5.8);
      camera.position.x += (targetX - camera.position.x) * 0.06;
      camera.lookAt(targetX, 1.7, 0);
    }
    renderer.render(scene, camera);
  }
  loop();
})();