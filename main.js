/**
 * コンピュータ解体新書 ～五大装置とCPUクロック実験室～ (main.js)
 * 高校「情報I」第3章 体験シミュレーター ＋ 見開き共通テスト演習 ＋ LegoSuite全マシマシ完全体
 */

// ==================== 1. 独立音声エンジン（BGM初期OFF / SE初期ON / preload="none"） ====================
class BlueprintSound {
    constructor() {
        this.ctx = null;
        this.bgmEnabled = false;
        this.seEnabled = true;
        this.currentScene = 'title';
        this.bgmTitle = this._makeAudio('./bgm_title.mp3', 0.25);
        this.bgmMain = this._makeAudio('./bgm_main.mp3', 0.22);
    }

    _makeAudio(src, vol) {
        try {
            const a = new Audio();
            a.preload = 'none';
            a.loop = true;
            a.volume = vol;
            a.src = src;
            return a;
        } catch (_) {
            return null;
        }
    }

    initCtx() {
        if (!this.ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) this.ctx = new Ctx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    setScene(scene) {
        this.currentScene = scene;
        if (!this.bgmEnabled) return;
        const target = scene === 'main' ? this.bgmMain : this.bgmTitle;
        const other = scene === 'main' ? this.bgmTitle : this.bgmMain;
        if (other && !other.paused) other.pause();
        if (target && target.paused) target.play().catch(() => {});
    }

    toggleBgm(btn) {
        this.bgmEnabled = !this.bgmEnabled;
        if (btn) {
            btn.textContent = this.bgmEnabled ? '🎵 BGM:ON' : '🎵 BGM:OFF';
            btn.classList.toggle('is-on', this.bgmEnabled);
        }
        if (this.bgmEnabled) {
            this.initCtx();
            this.setScene(this.currentScene);
        } else {
            if (this.bgmTitle && !this.bgmTitle.paused) this.bgmTitle.pause();
            if (this.bgmMain && !this.bgmMain.paused) this.bgmMain.pause();
        }
    }

    toggleSe(btn) {
        this.seEnabled = !this.seEnabled;
        if (btn) {
            btn.textContent = this.seEnabled ? '🔊 SE:ON' : '🔇 SE:OFF';
            btn.classList.toggle('is-on', this.seEnabled);
        }
        if (this.seEnabled) this.playClick();
    }

    playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.18) {
        if (!this.seEnabled) return;
        this.initCtx();
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(gainVal, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (_) {}
    }

    playClick() { this.playTone(720, 0.05, 'triangle', 0.16); }
    playClock() { this.playTone(980, 0.055, 'square', 0.12); }
    playBolt() {
        this.playTone(480, 0.06, 'sawtooth', 0.14);
        setTimeout(() => this.playTone(840, 0.08, 'triangle', 0.18), 45);
    }
    playSuccess() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            setTimeout(() => this.playTone(f, 0.12, 'triangle', 0.2), i * 55);
        });
    }
    playHarisen() {
        this.playTone(170, 0.09, 'sawtooth', 0.22);
        setTimeout(() => this.playTone(540, 0.11, 'square', 0.15), 45);
    }
    playFanfare() {
        const notes = [
            { f: 523.25, t: 0, d: 0.13 },
            { f: 659.25, t: 110, d: 0.13 },
            { f: 783.99, t: 220, d: 0.14 },
            { f: 1046.5, t: 350, d: 0.42 }
        ];
        notes.forEach(n => setTimeout(() => this.playTone(n.f, n.d, 'triangle', 0.24), n.t));
    }
}

const sound = new BlueprintSound();

// ==================== 2. アプリ状態＆マスタデータ ====================
const PARTS_LIST = [
    { name: 'キーボード', cat: '入力', emoji: '⌨️', node: 'in' },
    { name: 'マウス', cat: '入力', emoji: '🖱️', node: 'in' },
    { name: 'ディスプレイ', cat: '出力', emoji: '🖥️', node: 'out' },
    { name: 'プリンタ', cat: '出力', emoji: '🖨️', node: 'out' },
    { name: '主記憶(RAM)', cat: '記憶', emoji: '🧩', node: 'mem' },
    { name: '補助記憶(SSD)', cat: '記憶', emoji: '💾', node: 'mem' },
    { name: 'CPU(演算回路)', cat: '演算', emoji: '🧮', node: 'alu' },
    { name: 'CPU(制御回路)', cat: '制御', emoji: '🎛️', node: 'ctrl' }
];

const FLOW_STEPS = [
    { id: 'f1', order: 1, text: 'キーボードで「1+2」を入力', node: 'in' },
    { id: 'f2', order: 2, text: '制御装置が命令を解読する', node: 'ctrl' },
    { id: 'f3', order: 3, text: '主記憶(RAM)からデータ取出', node: 'mem' },
    { id: 'f4', order: 4, text: '演算装置が 1+2=3 を計算', node: 'alu' },
    { id: 'f5', order: 5, text: '計算結果「3」を主記憶へ保存', node: 'mem' },
    { id: 'f6', order: 6, text: 'ディスプレイに「3」を出力', node: 'out' }
];

const MEM_TIERS = [
    { name: 'レジスタ', speedPct: 100, speedTxt: '最速', capPct: 8, capTxt: '極小(数十B)', desc: '⚡ レジスタ：CPU内部で計算に直結する超高速メモリ。電源OFFで消える（揮発性）。' },
    { name: 'キャッシュメモリ', speedPct: 78, speedTxt: '超高速', capPct: 24, capTxt: '小(数MB)', desc: '⚡ キャッシュ(L1→L2→L3)：CPUと主記憶の間に置き、待ち時間を劇的に減らす高速メモリ（揮発性）。' },
    { name: '主記憶装置(RAM)', speedPct: 45, speedTxt: '中速', capPct: 56, capTxt: '中(数GB)', desc: '🧩 主記憶(RAM)：実行中のプログラムとデータを置く作業机。電源OFFで消える（揮発性）。' },
    { name: '補助記憶装置(SSD/HDD)', speedPct: 14, speedTxt: '低速', capPct: 100, capTxt: '大容量(数TB)', desc: '💾 補助記憶(SSD/HDD)：主記憶より低速だが大容量で電源OFFでも消えない（不揮発性・長期保存用）。' }
];

const CPU_CYCLES = [
    { clk: 1, pc: '2番地', ir: '読み出し(10→A)', a: '3', b: '-', c: '-', alu: 'データ読込中', addr: ['1', '10'], ram12: '結果: ?', msg: 'CLOCK 1：PC=1の命令を解読 ➔ 10番地の「3」をレジスタAへ読込 ➔ PCを2に更新！' },
    { clk: 2, pc: '3番地', ir: '読み出し(11→B)', a: '3', b: '5', c: '-', alu: 'データ読込中', addr: ['2', '11'], ram12: '結果: ?', msg: 'CLOCK 2：PC=2の命令を解読 ➔ 11番地の「5」をレジスタBへ読込 ➔ PCを3に更新！' },
    { clk: 3, pc: '4番地', ir: '加算(A+B→C)', a: '3', b: '5', c: '8', alu: '🧮 3 + 5 = 8 実行!!', addr: ['3'], ram12: '結果: ?', msg: 'CLOCK 3：PC=3の「加算」を解読 ➔ 演算装置で A(3)+B(5)=8 を計算しレジスタCへ ➔ PCを4に更新！' },
    { clk: 4, pc: '5番地', ir: '保存(C→12)', a: '3', b: '5', c: '8', alu: '主記憶へ書込中', addr: ['4', '12'], ram12: '結果: 8 ✨', msg: 'CLOCK 4：PC=4の「保存」を解読 ➔ レジスタCの「8」を主記憶12番地へ保存 ➔ PCを5に更新！' },
    { clk: 5, pc: '5番地(停止)', ir: '終了 (HALT)', a: '3', b: '5', c: '8', alu: '✅ 全命令完了！', addr: ['5', '12'], ram12: '結果: 8 ✨', msg: 'CLOCK 5：PC=5の「終了」を解読して完了！こうしてCPUは1クロックずつ命令をさばくニャ！' }
];

const state = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    stage: 1,
    cleared: { 1: false, 2: false, 3: false, 4: false },
    s1: { idx: 0, placed: { in: [], out: [], mem: [], alu: [], ctrl: [] } },
    s2: { shuffled: [], picked: [] },
    s3: { tier: 0, visited: new Set([0]), quizMounted: false },
    s4: { clk: 0, quizMounted: false }
};

let calloutTimer = null;

function triggerFlash() {
    const f = document.getElementById('bp-flash');
    if (!f) return;
    f.classList.add('fire');
    requestAnimationFrame(() => setTimeout(() => f.classList.remove('fire'), 45));
}

function showCallout(main, sub, isMiss = false) {
    const el = document.getElementById('judge-callout');
    const m = document.getElementById('judge-main');
    const s = document.getElementById('judge-sub');
    if (!el || !m || !s) return;
    m.textContent = main;
    s.textContent = sub;
    el.classList.toggle('miss', isMiss);
    el.classList.add('show');
    if (calloutTimer) clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function addScore(pts, title, sub) {
    state.score += pts;
    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    updateHud();
    if (title) showCallout(title, sub || `+${pts} PT`, false);
    if (window.anatomySuite) window.anatomySuite.syncVisuals();
}

function registerMiss(title, sub) {
    state.combo = 0;
    updateHud();
    if (title) showCallout(title, sub || 'もう一度確認しよう！', true);
}

function setMascotMsg(msg) {
    const el = document.getElementById('lab-mascot-msg');
    if (el) el.textContent = msg;
}

function updateHud() {
    const scEl = document.getElementById('hud-score');
    if (scEl) scEl.textContent = state.score.toLocaleString();
    const doneCnt = Object.values(state.cleared).filter(Boolean).length;
    const prEl = document.getElementById('hud-progress');
    if (prEl) prEl.textContent = `${doneCnt} / 4`;

    for (let i = 1; i <= 4; i++) {
        const tab = document.getElementById(`tab-stage-${i}`);
        const mk = document.getElementById(`mark-s${i}`);
        if (tab) {
            tab.classList.toggle('active', state.stage === i);
            tab.classList.toggle('cleared', state.cleared[i]);
        }
        if (mk) mk.textContent = state.cleared[i] ? '済' : '未';
    }
    const nxt = document.getElementById('btn-next-stage');
    if (nxt) {
        if (state.stage < 4) nxt.textContent = `工程 ${state.stage + 1} へ進む ▶`;
        else nxt.textContent = doneCnt >= 4 ? '🏆 解体完了＆認定免許証を受け取る！' : '🏆 クリア画面を見る';
    }
    const prev = document.getElementById('btn-prev-stage');
    if (prev) prev.disabled = state.stage <= 1;
}

function switchScreen(name) {
    ['title', 'lab', 'clear'].forEach(id => {
        const el = document.getElementById(`screen-${id}`);
        if (el) el.classList.toggle('active', id === name);
    });
    sound.setScene(name === 'lab' ? 'main' : 'title');
    if (name === 'lab') {
        renderCurrentStage();
    } else if (name === 'clear' && window.anatomySuite) {
        sound.playFanfare();
        window.anatomySuite.mountClearExtras({
            licenseSlotId: 'clear-license-slot',
            karteSlotId: 'clear-karte-slot',
            stampChipId: 'stamp-synced-chip',
            passcodeSlotId: 'clear-passcode-slot',
            maxCombo: state.maxCombo
        });
    }
}

// ==================== 3. 左ボード＆各工程描画 ====================
function renderFiveDiagram(litNode = null) {
    ['in', 'out', 'mem', 'alu', 'ctrl'].forEach(key => {
        const box = document.getElementById(`chips-${key}`);
        const node = document.getElementById(`node-${key}`);
        if (box) {
            const list = state.s1.placed[key];
            box.innerHTML = list.length
                ? list.map(p => `<span class="part-chip">${p.emoji} ${p.name}</span>`).join('')
                : '<span class="empty-chip">未装着</span>';
        }
        if (node) {
            node.classList.toggle('lit', litNode === key || (state.cleared[1] && litNode === 'ALL'));
        }
    });
}

function renderStage1UI() {
    const pTxt = document.getElementById('s1-prog-txt');
    const cBox = document.getElementById('s1-cur-part');
    if (pTxt) pTxt.textContent = `${state.s1.idx} / ${PARTS_LIST.length}`;
    if (cBox) {
        if (state.s1.idx >= PARTS_LIST.length) {
            cBox.textContent = '✅ 全8パーツの五大装置仕分け完了！';
        } else {
            const cur = PARTS_LIST[state.s1.idx];
            cBox.textContent = `${cur.emoji} ${cur.name}`;
        }
    }
    renderFiveDiagram(state.cleared[1] ? 'ALL' : null);
}

function initStage2Flow() {
    if (!state.s2.shuffled.length) {
        state.s2.shuffled = [...FLOW_STEPS].sort(() => Math.random() - 0.5);
    }
    const grid = document.getElementById('s2-flow-grid');
    if (!grid) return;
    grid.innerHTML = '';
    state.s2.shuffled.forEach(st => {
        const orderPos = state.s2.picked.findIndex(x => x.id === st.id);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `flow-btn ${orderPos >= 0 ? 'selected' : ''}`;
        b.dataset.fid = st.id;
        b.innerHTML = `<span class="flow-num mono">${orderPos >= 0 ? orderPos + 1 : '?'}</span><span>${st.text}</span>`;
        b.onclick = () => {
            sound.playClick();
            const exists = state.s2.picked.findIndex(x => x.id === st.id);
            if (exists >= 0) {
                state.s2.picked.splice(exists, 1);
            } else {
                state.s2.picked.push(st);
                renderFiveDiagram(st.node);
            }
            initStage2Flow();
        };
        grid.appendChild(b);
    });
}

function renderStage3UI() {
    const t = MEM_TIERS[state.s3.tier];
    document.querySelectorAll('#pyramid-list .pyr-tier').forEach(btn => {
        const idx = Number(btn.dataset.tier);
        btn.classList.toggle('active', idx === state.s3.tier);
        btn.classList.toggle('visited', state.s3.visited.has(idx));
    });
    const sp = document.getElementById('mg-speed');
    const cp = document.getElementById('mg-cap');
    const st = document.getElementById('mg-speed-txt');
    const ct = document.getElementById('mg-cap-txt');
    const ft = document.getElementById('mem-detail-foot');
    const vl = document.getElementById('mem-visited-lbl');
    if (sp) sp.style.width = `${t.speedPct}%`;
    if (cp) cp.style.width = `${t.capPct}%`;
    if (st) st.textContent = t.speedTxt;
    if (ct) ct.textContent = t.capTxt;
    if (ft) ft.textContent = t.desc;
    if (vl) vl.textContent = `確認済：${state.s3.visited.size} / 4`;

    if (state.s3.visited.size < 4) {
        const q = document.getElementById('s3-quiz-q');
        if (q) q.textContent = `🔒 まず左の記憶階層ピラミッド4段をすべてクリックして確認しよう！（${state.s3.visited.size}/4）`;
    } else if (!state.s3.quizMounted) {
        state.s3.quizMounted = true;
        setMascotMsg('4階層すべて確認できたニャ！そのまま2026共通テスト本試験 問1aをぶち抜くニャ！');
        mountInlineQuiz(
            's3-quiz-q', 's3-quiz-opts',
            '🎯 2026共通テスト本試験 問1a型：主記憶装置と比べた「補助記憶装置」の特徴として最も適当なものは？',
            [
                '読み書きは低速だが大容量で長期保存に使う',
                '読み書きは高速だが小容量で短期保存に使う',
                '読み書きは高速かつ大容量で揮発性の保存だ',
                '読み書きは低速かつ小容量で電源オフで消える'
            ],
            0,
            () => {
                state.cleared[3] = true;
                sound.playSuccess();
                triggerFlash();
                addScore(400, '工程 3 CLEAR!!', '2026共通テスト本試験 問1a 一撃撃破 +400');
                setMascotMsg('大正解ニャ！補助記憶(SSD/HDD)は主記憶より低速・大容量・不揮発性で長期保存用だニャ！');
            },
            () => {
                sound.playHarisen();
                registerMiss('主記憶と逆だニャ！', '補助記憶(SSD/HDD)は「低速・大容量・長期保存（電源OFFで残る）」！');
            }
        );
    }
}

function renderStage4CPU() {
    const clk = state.s4.clk;
    const lbl = document.getElementById('cpu-clk-lbl');
    if (lbl) lbl.textContent = `CLOCK: ${clk} / 5`;

    const setReg = (id, label, val, flash) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = `<span>${label}</span><strong>${val}</strong>`;
        el.classList.toggle('flash', flash);
    };
    const setAbc = (id, label, val, flash) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = `<small>${label}</small><strong>${val}</strong>`;
        el.classList.toggle('flash', flash);
    };

    if (clk === 0) {
        setReg('reg-pc', 'プログラムカウンタ(PC)', '1番地', false);
        setReg('reg-ir', '命令レジスタ(IR)', '待機中', false);
        setAbc('reg-a', 'レジスタA', '-', false);
        setAbc('reg-b', 'レジスタB', '-', false);
        setAbc('reg-c', 'レジスタC', '-', false);
        const alu = document.getElementById('alu-strip');
        const r12 = document.getElementById('ram-12-val');
        const log = document.getElementById('s4-trace-log');
        if (alu) alu.textContent = '🧮 加算器(ALU)：待機中';
        if (r12) r12.textContent = '結果: ?';
        if (log) log.textContent = '「⚡ 1クロック進める」を押すと、プログラムカウンタ(PC)が指す番地の命令を順番に取り出して実行するぞ！';
        document.querySelectorAll('#ram-table .ram-row').forEach(r => r.classList.remove('active'));
        return;
    }

    const cur = CPU_CYCLES[clk - 1];
    setReg('reg-pc', 'プログラムカウンタ(PC)', cur.pc, true);
    setReg('reg-ir', '命令レジスタ(IR)', cur.ir, true);
    setAbc('reg-a', 'レジスタA', cur.a, clk === 1);
    setAbc('reg-b', 'レジスタB', cur.b, clk === 2);
    setAbc('reg-c', 'レジスタC', cur.c, clk === 3);
    const alu = document.getElementById('alu-strip');
    const r12 = document.getElementById('ram-12-val');
    const log = document.getElementById('s4-trace-log');
    if (alu) alu.textContent = cur.alu;
    if (r12) r12.textContent = cur.ram12;
    if (log) log.textContent = cur.msg;
    document.querySelectorAll('#ram-table .ram-row').forEach(r => {
        r.classList.toggle('active', cur.addr.includes(r.dataset.addr));
    });
}

function renderCurrentStage() {
    for (let i = 1; i <= 4; i++) {
        const p = document.getElementById(`panel-stage-${i}`);
        if (p) p.classList.toggle('active', state.stage === i);
    }
    const b5 = document.getElementById('board-five');
    const bm = document.getElementById('board-mem');
    const bc = document.getElementById('board-cpu');
    if (b5) b5.classList.toggle('hidden', state.stage > 2);
    if (bm) bm.classList.toggle('hidden', state.stage !== 3);
    if (bc) bc.classList.toggle('hidden', state.stage !== 4);

    if (state.stage === 1) renderStage1UI();
    else if (state.stage === 2) { initStage2Flow(); renderFiveDiagram(); }
    else if (state.stage === 3) renderStage3UI();
    else if (state.stage === 4) renderStage4CPU();
    updateHud();
}

// ==================== 4. 各工程インタラクション ====================
function mountInlineQuiz(qElId, optsElId, qText, opts, ansIdx, onOk, onNg) {
    const qEl = document.getElementById(qElId);
    const wrap = document.getElementById(optsElId);
    if (!qEl || !wrap) return;
    qEl.textContent = qText;
    wrap.innerHTML = '';
    opts.forEach((txt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chk-opt-btn';
        b.textContent = `${idx + 1}. ${txt}`;
        b.onclick = () => {
            if (idx === ansIdx) {
                b.classList.add('ok');
                wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                onOk();
            } else {
                b.classList.add('ng');
                onNg(txt);
            }
        };
        wrap.appendChild(b);
    });
}

// STAGE 1: 仕分けボタン
document.querySelectorAll('.sort-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (state.s1.idx >= PARTS_LIST.length) return;
        const pick = btn.dataset.cat;
        const cur = PARTS_LIST[state.s1.idx];
        if (pick === cur.cat) {
            sound.playBolt();
            state.s1.placed[cur.node].push(cur);
            state.s1.idx++;
            renderStage1UI();
            renderFiveDiagram(cur.node);
            if (state.s1.idx >= PARTS_LIST.length) {
                state.cleared[1] = true;
                sound.playSuccess();
                triggerFlash();
                addScore(350, '工程 1 CLEAR!!', '五大装置8パーツ完全装着 +350');
                setMascotMsg('全パーツ装着完了ニャ！CPU＝制御＋演算、記憶＝主記憶＋補助記憶、完璧だニャ！');
            } else {
                addScore(40);
                setMascotMsg(`ナイス装着ニャ！「${cur.name}」は ${cur.cat}装置 に入ったニャ！`);
            }
        } else {
            sound.playHarisen();
            registerMiss('違う装置だニャ！', `「${cur.name}」の役割をよく考えてもう1回タップ！`);
        }
    });
});

// STAGE 2: データフロー判定
const s2ClearBtn = document.getElementById('btn-s2-clear');
if (s2ClearBtn) {
    s2ClearBtn.addEventListener('click', () => {
        sound.playClick();
        state.s2.picked = [];
        initStage2Flow();
        renderFiveDiagram();
    });
}

const s2CheckBtn = document.getElementById('btn-s2-check');
if (s2CheckBtn) {
    s2CheckBtn.addEventListener('click', () => {
        if (state.s2.picked.length < FLOW_STEPS.length) {
            sound.playHarisen();
            registerMiss('まだ全部選んでないニャ！', `${state.s2.picked.length} / 6 個選択中！すべて選ぼう！`);
            return;
        }
        const ok = state.s2.picked.every((st, idx) => st.order === idx + 1);
        if (ok) {
            state.cleared[2] = true;
            sound.playSuccess();
            triggerFlash();
            renderFiveDiagram('ALL');
            addScore(400, '工程 2 CLEAR!!', '入力→制御→主記憶→演算→主記憶→出力 完全接続 +400');
            setMascotMsg('完璧なデータフローだニャ！制御装置が命令を解読し、主記憶を経由して演算＆出力するニャ！');
        } else {
            sound.playHarisen();
            registerMiss('配線順番がズレてるニャ！', 'ヒント：入力 → 制御(解読) → 主記憶(取出) → 演算 → 主記憶(保存) → 出力！');
            state.s2.picked = [];
            initStage2Flow();
        }
    });
}

// STAGE 3: 記憶階層ピラミッドクリック
document.querySelectorAll('#pyramid-list .pyr-tier').forEach(btn => {
    btn.addEventListener('click', () => {
        sound.playClick();
        const idx = Number(btn.dataset.tier);
        state.s3.tier = idx;
        state.s3.visited.add(idx);
        renderStage3UI();
    });
});

// STAGE 4: CPUクロックステップ実行
const cpuStepBtn = document.getElementById('btn-cpu-step');
if (cpuStepBtn) {
    cpuStepBtn.addEventListener('click', () => {
        if (state.s4.clk < 5) {
            state.s4.clk++;
            sound.playClock();
            renderStage4CPU();
            setMascotMsg(CPU_CYCLES[state.s4.clk - 1].msg);
            if (state.s4.clk >= 5 && !state.s4.quizMounted) {
                state.s4.quizMounted = true;
                sound.playSuccess();
                mountInlineQuiz(
                    's4-quiz-q', 's4-quiz-opts',
                    '🎯 最終確認：CPU内部で「次に実行する命令がある主記憶の番地」を記憶する装置は？',
                    ['プログラムカウンタ', '命令レジスタ装置', 'キャッシュメモリ', '補助記憶装置本体'],
                    0,
                    () => {
                        state.cleared[4] = true;
                        sound.playFanfare();
                        triggerFlash();
                        addScore(500, 'ALL 4 STEPS CLEAR!!', '五大装置＆CPUクロック完全解体 +500');
                        setMascotMsg('全4工程コンプリートだニャ！！右下のボタンで解体新書マスター認定免許証を受け取るニャ！');
                    },
                    () => {
                        sound.playHarisen();
                        registerMiss('もう1回ボードを見よう！', '1番地→2番地→3番地と番地を数えていた「PC」の名前は？');
                    }
                );
            }
        }
    });
}

const cpuResetBtn = document.getElementById('btn-cpu-reset');
if (cpuResetBtn) {
    cpuResetBtn.addEventListener('click', () => {
        sound.playClick();
        state.s4.clk = 0;
        renderStage4CPU();
    });
}

// ステージ切替
document.querySelectorAll('.stage-tab').forEach(t => {
    t.addEventListener('click', () => {
        sound.playClick();
        state.stage = Number(t.dataset.stage);
        renderCurrentStage();
    });
});
const prevStageBtn = document.getElementById('btn-prev-stage');
if (prevStageBtn) {
    prevStageBtn.addEventListener('click', () => {
        if (state.stage > 1) { sound.playClick(); state.stage--; renderCurrentStage(); }
    });
}
const nextStageBtn = document.getElementById('btn-next-stage');
if (nextStageBtn) {
    nextStageBtn.addEventListener('click', () => {
        sound.playClick();
        if (state.stage < 4) { state.stage++; renderCurrentStage(); }
        else switchScreen('clear');
    });
}

// ==================== 5. 虎の巻モーダル ====================
function openGuideModal() {
    sound.playClick();
    let bd = document.getElementById('bp-guide-modal');
    if (!bd) {
        bd = document.createElement('div');
        bd.id = 'bp-guide-modal';
        bd.className = 'lego-modal-backdrop';
        bd.innerHTML = `
            <div class="lego-modal-window lego-modal-wide" role="dialog" aria-modal="true">
                <div class="lego-modal-header">
                    <h3>📖 五大装置・記憶階層・CPU動作 必勝虎の巻</h3>
                    <button type="button" class="lego-modal-close" data-close="1">✖</button>
                </div>
                <div class="lego-modal-body" style="display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px;">
                    <div class="ls-rescue-card">
                        <strong>① 五大装置 ＆ CPU の構成</strong>
                        ・五大装置＝<b>入力・出力・記憶・演算・制御</b>。<br>
                        ・<b>CPU（中央処理装置）＝ 制御装置 ＋ 演算装置</b>。<br>
                        ・制御信号(命令)は<b>制御装置から全装置</b>へ！データは<b>主記憶がハブ</b>！
                    </div>
                    <div class="ls-rescue-card">
                        <strong>② 主記憶(RAM) vs 補助記憶(SSD/HDD)（2026本試験）</strong>
                        ・<b>主記憶(RAM)</b>：高速・小容量・<b>揮発性</b>（電源OFFで消える）。<br>
                        ・<b>補助記憶(SSD/HDD)</b>：主記憶より<b>低速</b>だが<b>大容量・不揮発性</b>で長期保存用！
                    </div>
                    <div class="ls-rescue-card">
                        <strong>③ 記憶階層 ＆ キャッシュメモリ（2024進研）</strong>
                        ・CPUに近い＆高速な順：<b>レジスタ → L1 → L2 → L3 → 主記憶 → 補助記憶</b>。<br>
                        ・キャッシュはCPUと主記憶の速度差（待ち時間）を縮める！
                    </div>
                    <div class="ls-rescue-card">
                        <strong>④ CPU内部レジスタ ＆ プログラム内蔵方式</strong>
                        ・<b>プログラムカウンタ</b>：次に実行する命令の「番地」を記憶。<br>
                        ・<b>命令レジスタ</b>：取り出した命令を一時保持・解読。<br>
                        ・<b>クロック周波数(GHz)</b>：1秒間の動作回数（高いほど高速）。
                    </div>
                </div>
                <div class="lego-modal-footer">
                    <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                </div>
            </div>`;
        document.body.appendChild(bd);
        bd.addEventListener('click', (e) => {
            if (e.target === bd || e.target.dataset.close === '1') {
                sound.playClick();
                bd.classList.remove('active');
            }
        });
    }
    bd.classList.add('active');
}

// ==================== 6. LegoSuite 全マシマシ完全体統合 ====================
const anatomySuite = LegoSuite.create({
    appId: 'ch3-anatomy',
    appTitle: 'コンピュータ解体新書 ～五大装置とCPUクロック実験室～',
    unitTitle: 'コンピュータの五大装置・記憶階層＆CPU',
    shortUnit: '五大装置',
    chapter: 3,
    charName: '解体技師猫＆スチームロボ',
    mascotSrc: './anatomy_avatar.jpg',
    mascotQuote: 'CPU＝制御＋演算、補助記憶は低速・大容量・長期保存、キャッシュは速度差解消！これで満点ニャ！',
    passcode: 'CPUの気持ちになったら演算が止まらなくなった猫',
    sound,
    showBitHelper: false,
    getScore: () => state.score,
    addScore,
    onMiss: registerMiss,
    jobLadder: [
        { minScore: 0, title: '時給1,100円 基板見習い' },
        { minScore: 900, title: 'キャッシュ整備リーダー' },
        { minScore: 2200, title: 'CPU設計副工場長' },
        { minScore: 4000, title: '名誉コタツ主任技師長' }
    ],
    epithets: [
        '5大装置の配線を1秒で見抜く解体技師',
        'L1〜L3キャッシュを操る爆速の守護神',
        'プログラムカウンタと心を通わせる猫',
        '主記憶と補助記憶を絶対間違えない達人'
    ],
    onSyncVisuals: (accEmoji, jobTitle) => {
        document.querySelectorAll('.js-char-acc').forEach(el => { el.textContent = accEmoji; });
        document.querySelectorAll('.js-char-job').forEach(el => { el.textContent = jobTitle; });
        const hj = document.getElementById('hud-job');
        if (hj) hj.textContent = jobTitle;
    },
    cramFormulas: [
        { head: '① 五大装置 ＆ CPUの正体', body: '入力・出力・記憶・演算・制御の5つ！ CPU＝制御装置＋演算装置。制御線は制御装置→全装置！' },
        { head: '② 主記憶(RAM) vs 補助記憶(SSD/HDD)', body: '2026本試験出題！補助記憶は主記憶より「低速」だが「大容量・長期保存（不揮発性）」用！' },
        { head: '③ 記憶階層とキャッシュメモリ', body: '高速順：レジスタ → L1 → L2 → L3 → 主記憶(RAM) → 補助記憶。キャッシュは待ち時間短縮！' },
        { head: '④ CPU命令サイクル ＆ クロック', body: 'プログラムカウンタ＝次命令の番地 ／ 命令レジスタ＝命令一時保持 ／ プログラム内蔵方式！' }
    ],

    // 誤答パターン別『つまずき病名カルテ』
    diagnoseMistake: (q) => {
        if (q.diagId === 'mem_vs') {
            return { id: 'ram_ssd_flip', name: '主記憶・補助記憶あべこべ病', tip: '主記憶(RAM)＝高速・小容量・電源OFFで消える ／ 補助記憶(SSD/HDD)＝低速・大容量・長期保存！' };
        }
        if (q.diagId === 'cache') {
            return { id: 'cache_order', name: '記憶階層シャッフル病', tip: 'CPUに近いほど速く小さい！ レジスタ → L1 → L2 → L3 → 主記憶(RAM) → 補助記憶！' };
        }
        if (q.diagId === 'cpu_reg') {
            return { id: 'pc_ir_mix', name: 'PC・命令レジスタ混同病', tip: '「カウンタ」だから番地を数えるのがプログラムカウンタ！命令の中身を入れるのが命令レジスタ！' };
        }
        if (q.diagId === 'flow') {
            return { id: 'ctrl_data_mix', name: 'データ線・制御線ごっちゃ病', tip: '制御信号は制御装置から全装置へ！データは主記憶装置をハブにして各装置とやり取り！' };
        }
        return { id: 'anat_core', name: '五大装置うっかり病', tip: 'CPU＝制御＋演算、OS＝ハードと応用ソフトの橋渡しを虎の巻で確認しよう！' };
    },

    // 厳選2類題（見開き2カラム共通テスト実戦演習）
    problemSets: [
        {
            shortName: '類題1（基本）：五大装置・CPU・主記憶vs補助記憶編',
            badge: '7空欄 · 2026本試験＆進研模試型',
            rescueSteps: [
                { head: 'STEP 1：CPUと制御装置', body: '<b>CPU＝制御装置＋演算装置</b>。各装置へ命令を出す司令塔が<b>制御装置</b>！' },
                { head: 'STEP 2：2026本試験 主記憶vs補助記憶', body: '主記憶(RAM)は高速・揮発性。補助記憶(SSD/HDD)は<b>低速</b>だが<b>大容量・長期保存</b>！' },
                { head: 'STEP 3：キャッシュ＆流れ', body: 'CPUと主記憶の速度差を埋める＝<b>キャッシュメモリ</b>。制御信号は制御装置から全装置へ！' }
            ],
            passageHtml: `
                <p>コンピュータは<strong>図1</strong>の五大装置から構成され、このうち演算装置と制御装置を合わせた中枢部品を <span class="ls-blank-chip" id="ls-chip-0">ア</span> という。各装置へ破線（制御信号）を送り全体を統括するのが <span class="ls-blank-chip" id="ls-chip-1">イ</span> である。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">⚙️ 図1：五大装置の構成と「データ線（実線）／制御線（破線）」配線図（2025進研模試型）</div>
                    <div class="ls-img-figure">
                        <img src="./computer_anatomy.png" alt="コンピュータ解体新書" class="ls-img-thumb">
                        <div class="ls-svg-light">
                            <svg viewBox="0 0 380 124" role="img" aria-label="五大装置データ線と制御線図">
                                <!-- CPU外枠 -->
                                <rect x="112" y="8" width="156" height="52" rx="8" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
                                <text x="190" y="21" fill="#B45309" font-size="9.5" font-weight="900" text-anchor="middle">［ア］（中央処理装置）</text>
                                <rect x="120" y="26" width="66" height="28" rx="5" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.6"/>
                                <text x="153" y="44" fill="#9A3412" font-size="9.5" font-weight="900" text-anchor="middle">［イ］(指令)</text>
                                <rect x="194" y="26" width="66" height="28" rx="5" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.6"/>
                                <text x="227" y="44" fill="#0369A1" font-size="9.5" font-weight="900" text-anchor="middle">演算装置</text>
                                <!-- キャッシュ＋主記憶＋補助記憶 -->
                                <rect x="142" y="67" width="96" height="16" rx="4" fill="#ECFDF5" stroke="#059669" stroke-width="1.3"/>
                                <text x="190" y="78" fill="#047857" font-size="8.5" font-weight="900" text-anchor="middle">高速メモリ ［カ］</text>
                                <rect x="116" y="89" width="148" height="28" rx="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8"/>
                                <text x="190" y="107" fill="#0C4A6E" font-size="10" font-weight="900" text-anchor="middle">主記憶装置(RAM) ⇄ 補助記憶</text>
                                <!-- 入力・出力 -->
                                <rect x="8" y="82" width="76" height="34" rx="6" fill="#F1F5F9" stroke="#475569" stroke-width="1.6"/>
                                <text x="46" y="103" fill="#0F172A" font-size="10" font-weight="900" text-anchor="middle">入力装置</text>
                                <rect x="296" y="82" width="76" height="34" rx="6" fill="#F1F5F9" stroke="#475569" stroke-width="1.6"/>
                                <text x="334" y="103" fill="#0F172A" font-size="10" font-weight="900" text-anchor="middle">出力装置</text>
                                <!-- データ実線 -->
                                <line x1="84" y1="101" x2="116" y2="101" stroke="#0284C7" stroke-width="2.4"/>
                                <line x1="264" y1="101" x2="296" y2="101" stroke="#0284C7" stroke-width="2.4"/>
                                <line x1="190" y1="60" x2="190" y2="89" stroke="#0284C7" stroke-width="2.2"/>
                                <!-- 制御破線 -->
                                <path d="M 120 40 L 46 40 L 46 82" stroke="#EA580C" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/>
                                <path d="M 153 54 L 153 89" stroke="#EA580C" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/>
                                <path d="M 268 40 L 334 40 L 334 82" stroke="#EA580C" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/>
                            </svg>
                        </div>
                    </div>
                </div>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">💾 表1：主記憶装置（RAM）vs 補助記憶装置（SSD/HDD）比較表（2026本試験 問1a型）</div>
                    <table class="ls-table">
                        <thead><tr><th>比較項目</th><th>主記憶装置（RAM）</th><th>補助記憶装置（SSD / HDD）</th></tr></thead>
                        <tbody>
                            <tr><td><b>読み書き速度</b></td><td>高速</td><td class="hl-blank">［ウ］</td></tr>
                            <tr><td><b>主な用途・容量</b></td><td>作業中データの一時展開（小〜中容量）</td><td class="hl-blank">［エ］</td></tr>
                            <tr><td><b>電源OFF時</b></td><td class="hl-blank">消える（揮発性 ＝ ［オ］）</td><td>消えない（不揮発性）</td></tr>
                        </tbody>
                    </table>
                </div>

                <p><strong>表1</strong>より、主記憶装置に比べ補助記憶装置は速度が <span class="ls-blank-chip" id="ls-chip-2">ウ</span> であり、 <span class="ls-blank-chip" id="ls-chip-3">エ</span> のために用いられる。一方、電源OFFで内容が消える（揮発性）のは <span class="ls-blank-chip" id="ls-chip-4">オ</span> である。</p>
                <p>また、超高速な <span class="ls-blank-ref" data-ref="0">ア</span> と主記憶装置の速度差を埋める高速メモリを <span class="ls-blank-chip" id="ls-chip-5">カ</span> という。なお、<strong>図1</strong>の五大装置間の流れについては <span class="ls-blank-chip" id="ls-chip-6">キ</span> が正しい。</p>`,
            blanks: [
                {
                    label: 'ア', title: '演算装置と制御装置を合わせたコンピュータの中枢部品', diagId: 'flow',
                    opts: ['CPU（中央処理装置）', 'GPU（画像処理装置）', 'RAM（主記憶装置）', 'SSD（補助記憶装置）'], ans: 0,
                    hint: 'Central Processing Unit の頭文字3文字！',
                    exp: '制御装置と演算装置を合わせて <strong>CPU（中央処理装置）</strong> といいます。'
                },
                {
                    label: 'イ', title: '各装置へ制御信号（命令）を出して全体を指揮する装置', diagId: 'flow',
                    opts: ['入力装置', '出力装置', '制御装置', '記憶装置'], ans: 2,
                    hint: 'プログラムの命令を解読し、他の装置に「これをやれ！」と指示を出す司令塔！',
                    exp: '命令を解読し各装置へ制御信号を出すのが<strong>制御装置</strong>です。'
                },
                {
                    label: 'ウ', title: '主記憶装置と比べた補助記憶装置の読み書き速度（2026本試験 問1a）', diagId: 'mem_vs',
                    opts: ['低速', '同程度', '高速', '不変'], ans: 0,
                    hint: '記憶階層の下側にあるSSD/HDDは、メインメモリ(RAM)より速い？遅い？',
                    exp: '補助記憶装置は主記憶装置に比べデータの読み書き速度が<strong>低速</strong>です（2026共通テスト本試験 問1a）。'
                },
                {
                    label: 'エ', title: '補助記憶装置が用いられる目的（2026本試験 問1a）', diagId: 'mem_vs',
                    opts: [
                        '容量が大きく、データの長期的な保存',
                        '容量が小さく、データの長期的な保存',
                        '容量が大きく、データの短期的な保存',
                        '容量が小さく、データの短期的な保存'
                    ],
                    ans: 0,
                    hint: 'SSDやHDDは数TBもの大きな容量を持ち、電源を切っても消えない！',
                    exp: '補助記憶装置は<strong>容量が大きく、データの長期的な保存（不揮発性）</strong>のために使われます！'
                },
                {
                    label: 'オ', title: '電源を切ると記憶内容が消える（揮発性）記憶装置', diagId: 'mem_vs',
                    opts: ['主記憶装置（RAM）', '補助記憶装置（SSD）', '補助記憶装置（HDD）', '光学メディア（DVD）'], ans: 0,
                    hint: '作業中のデータを一時的に広げている机！保存せず停電すると消えるのは？',
                    exp: '<strong>主記憶装置（RAM）</strong>は揮発性メモリのため電源OFFで内容が消えます。'
                },
                {
                    label: 'カ', title: 'CPUと主記憶装置の速度差（待ち時間）を縮める高速メモリ（2024進研型）', diagId: 'cache',
                    opts: ['キャッシュメモリ', 'フラッシュメモリ', 'バーチャルメモリ', 'リードオンメモリ'], ans: 0,
                    hint: 'よく使うデータをCPUのすぐ近くに一時保管しておくメモリ（L1/L2/L3）！',
                    exp: 'CPUと主記憶装置の間に配置して待ち時間を減らすのが<strong>キャッシュメモリ</strong>です。'
                },
                {
                    label: 'キ', title: '五大装置間のデータと制御の流れ（2025進研模試 図3型）', diagId: 'flow',
                    opts: [
                        '制御信号は制御装置から他の各装置へ送られる',
                        '制御信号は入力装置から他の各装置へ送られる',
                        'データは入力装置から直接出力装置へ送られる',
                        'データは補助記憶から直接演算装置へ送られる'
                    ],
                    ans: 0,
                    hint: '命令（制御信号）を出すのは制御装置だけ！データは必ず主記憶装置を経由する！',
                    exp: '<strong>制御信号は制御装置から各装置へ</strong>送られ、データは主記憶装置を中心にやり取りされます。'
                }
            ]
        },
        {
            shortName: '類題2（応用）：記憶階層・CPU動作サイクル＆OS編',
            badge: '6空欄 · 2024進研＆教科書p.23型',
            rescueSteps: [
                { head: 'STEP 1：L1〜L3階層順', body: 'CPUに近い＆高速な順：<b>レジスタ → L1 → L2 → L3 → 主記憶</b>！' },
                { head: 'STEP 2：PCと命令レジスタ', body: '次命令の番地＝<b>プログラムカウンタ</b>、取り出した命令保持＝<b>命令レジスタ</b>！' },
                { head: 'STEP 3：方式・クロック・OS', body: '主記憶に命令とデータ両方格納＝<b>プログラム内蔵方式</b>、動作テンポ＝<b>クロック周波数</b>！' }
            ],
            passageHtml: `
                <p>CPUが効率よくデータを取り出すため、記憶装置は<strong>図1</strong>のような階層構造をとっている。CPUに最も近く読み書き速度が速い順に並べた構成は <span class="ls-blank-chip" id="ls-chip-0">ア</span> である。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">🔺 図1：記憶階層ピラミッド（上ほど高速・小容量） ＆ 図2：CPU命令実行サイクル</div>
                    <div class="ls-fig-grid2">
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">図1：記憶階層（高速順 ＝ ［ア］）</div>
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 220 122" role="img" aria-label="記憶階層ピラミッド">
                                    <polygon points="110,5 148,28 72,28" fill="#EF4444" fill-opacity="0.88"/>
                                    <text x="110" y="23" fill="#FFF" font-size="8.5" font-weight="900" text-anchor="middle">レジスタ</text>
                                    <polygon points="62,31 158,31 174,54 46,54" fill="#F59E0B" fill-opacity="0.86"/>
                                    <text x="110" y="46" fill="#0F172A" font-size="8.5" font-weight="900" text-anchor="middle">L1 → L2 → L3 キャッシュ</text>
                                    <polygon points="42,57 178,57 194,82 26,82" fill="#06B6D4" fill-opacity="0.8"/>
                                    <text x="110" y="73" fill="#06101B" font-size="9.5" font-weight="900" text-anchor="middle">主記憶装置（RAM）</text>
                                    <polygon points="22,85 198,85 212,114 8,114" fill="#475569" fill-opacity="0.92"/>
                                    <text x="110" y="104" fill="#F8FAFC" font-size="9.5" font-weight="900" text-anchor="middle">補助記憶装置（SSD/HDD）</text>
                                </svg>
                            </div>
                        </div>
                        <div class="ls-fig-sub">
                            <div class="ls-fig-cap">図2：命令実行サイクル（［エ］）</div>
                            <div class="ls-svg-dark">
                                <svg viewBox="0 0 210 122" role="img" aria-label="CPU命令実行サイクル">
                                    <rect x="8" y="8" width="90" height="32" rx="6" fill="#1E293B" stroke="#FACC15" stroke-width="1.5"/>
                                    <text x="53" y="21" fill="#FEF08A" font-size="8.5" font-weight="900" text-anchor="middle">① 番地指示［イ］</text>
                                    <text x="53" y="34" fill="#CBD5E1" font-size="8" text-anchor="middle">次命令の番地</text>
                                    <text x="106" y="28" fill="#34D399" font-size="13" font-weight="900" text-anchor="middle">▶</text>
                                    <rect x="114" y="8" width="88" height="32" rx="6" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/>
                                    <text x="158" y="21" fill="#A5F3FC" font-size="8.5" font-weight="900" text-anchor="middle">② 保持［ウ］</text>
                                    <text x="158" y="34" fill="#CBD5E1" font-size="8" text-anchor="middle">命令を一時格納</text>
                                    <path d="M 158 40 L 158 58 L 105 58 L 105 68" stroke="#34D399" stroke-width="1.8" fill="none"/>
                                    <rect x="18" y="68" width="174" height="44" rx="6" fill="rgba(52,211,153,0.16)" stroke="#34D399" stroke-width="1.5"/>
                                    <text x="105" y="86" fill="#A7F3D0" font-size="9.5" font-weight="900" text-anchor="middle">③ 解読 ➔ ④ 演算実行</text>
                                    <text x="105" y="103" fill="#FEF08A" font-size="8.5" font-weight="800" text-anchor="middle">同期テンポ(GHz) ＝ ［オ］</text>
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                <p><strong>図2</strong>のとおり、CPUは次に実行すべき命令の番地を保持する <span class="ls-blank-chip" id="ls-chip-1">イ</span> を参照し、主記憶から命令を読み込んで <span class="ls-blank-chip" id="ls-chip-2">ウ</span> に一時保存して解読する。命令とデータの両方を主記憶装置に格納して順次実行する方式を <span class="ls-blank-chip" id="ls-chip-3">エ</span> （ノイマン型）という。</p>

                <div class="ls-figure-box">
                    <div class="ls-figure-title">🧱 表1：コンピュータの3層構造（ハードウェア ⇄ 基本ソフトOS ⇄ 応用ソフト）</div>
                    <table class="ls-table">
                        <thead><tr><th>階層</th><th>具体例</th><th>役割</th></tr></thead>
                        <tbody>
                            <tr><td><b>応用ソフトウェア</b></td><td>ブラウザ・表計算・ゲーム</td><td>利用者の特定の目的を実行</td></tr>
                            <tr><td class="hl-blank"><b>基本ソフト（OS）</b></td><td>Windows / macOS / iOS / Android</td><td class="hl-blank">［カ］</td></tr>
                            <tr><td><b>ハードウェア</b></td><td>CPU（動作テンポ：［オ］）・RAM・SSD</td><td>物理的な演算・記憶・入出力</td></tr>
                        </tbody>
                    </table>
                </div>

                <p>CPUの1秒間の動作テンポは <span class="ls-blank-chip" id="ls-chip-4">オ</span> で表され、<strong>表1</strong>の基本ソフトウェア（OS）の役割として正しいのは <span class="ls-blank-chip" id="ls-chip-5">カ</span> である。</p>`,
            blanks: [
                {
                    label: 'ア', title: 'CPU・キャッシュ・主記憶を高速な順に並べた構成（2024進研 問2a型）', diagId: 'cache',
                    opts: [
                        'レジスタ → L1 → L2 → L3 → 主記憶',
                        '主記憶 → L3 → L2 → L1 → レジスタ',
                        'L1 → レジスタ → 主記憶 → L2 → L3',
                        'レジスタ → 主記憶 → L1 → L2 → L3'
                    ],
                    ans: 0,
                    hint: '一番速いのはCPU直結のレジスタ！そこから1次(L1)→2次(L2)→3次(L3)→主記憶！',
                    exp: 'CPUに近い＆高速な順に <strong>レジスタ → L1 → L2 → L3 → 主記憶</strong> と並びます！'
                },
                {
                    label: 'イ', title: '次に実行する命令が格納された主記憶の「番地」を記憶する装置', diagId: 'cpu_reg',
                    opts: ['プログラムカウンタ', '命令レジスタ領域', '汎用演算レジスタ', 'データバスレジスタ'], ans: 0,
                    hint: '1番地→2番地→3番地…と次に実行する命令の番地をカウントする装置！',
                    exp: '次に実行する命令の番地を保持・更新するのが<strong>プログラムカウンタ</strong>です。'
                },
                {
                    label: 'ウ', title: '主記憶から取り出した命令を一時保持し解読に使うレジスタ', diagId: 'cpu_reg',
                    opts: ['命令レジスタ', '演算レジスタ', '主記憶番地部', '補助記憶領域'], ans: 0,
                    hint: '取り出した「命令」そのものを入れておくレジスタ！',
                    exp: '主記憶から読み込んだ命令を一時保存するのが<strong>命令レジスタ</strong>です。'
                },
                {
                    label: 'エ', title: '命令とデータの両方を主記憶装置に格納して実行する方式', diagId: 'cpu_reg',
                    opts: ['プログラム内蔵方式', 'パケット交換方式', 'ランレングス方式', 'フレーム間圧縮方式'], ans: 0,
                    hint: '現代コンピュータ（ノイマン型）の大原則！プログラムを主記憶に「内蔵」する！',
                    exp: '命令とデータをともに主記憶へ入れて順次実行する方式を<strong>プログラム内蔵方式</strong>といいます。'
                },
                {
                    label: 'オ', title: 'CPUの動作テンポ（1秒間の信号回数：GHzなど）を表す指標', diagId: 'cpu_reg',
                    opts: ['クロック周波数', 'サンプリング周波数', 'フレームレート', 'データ転送速度'], ans: 0,
                    hint: 'CPUの時計（クロック）が1秒間に何回カチカチ刻むか！',
                    exp: 'CPUの同期信号の速さを<strong>クロック周波数</strong>といい、3.0 GHz は1秒間に30億回のリズムです。'
                },
                {
                    label: 'カ', title: '基本ソフトウェア（OS）の役割として正しい記述', diagId: 'flow',
                    opts: [
                        'ハードウェア資源を管理し応用ソフトと橋渡しする',
                        '文書作成や表計算など特定の用途を直接実行する',
                        '電源を切っても消えない補助記憶装置そのものだ',
                        '計算回路を内蔵し主記憶から直接命令を演算する'
                    ],
                    ans: 0,
                    hint: 'Windows・macOS・iOS・Androidは何をしてくれている？',
                    exp: 'OSは<strong>CPU・メモリ・周辺機器などのハードウェア資源を管理し、応用ソフトとの橋渡し</strong>を行います。'
                }
            ]
        }
    ],

    // ① 脱力キャラの『盛大な勘違い答案』赤ペン添削（全3問）
    redPenCases: [
        {
            id: 'rp-mem',
            tab: '答案1：主記憶と補助記憶',
            intro: '解体技師猫が2026共通テスト本試験の超基本問題で真逆のことを書いてしまった！間違いをタップして論破せよ！',
            student: '🔧 答案提出者：解体技師猫（徹夜整備明け）',
            segments: [
                { text: 'コンピュータの記憶装置は主記憶装置と補助記憶装置に分かれ、', isWrong: false },
                { text: '補助記憶装置は主記憶装置より高速だが容量が小さく電源OFFで消える！', isWrong: true },
                { text: '代表的な補助記憶装置にはSSDやHDDがある。', isWrong: false }
            ],
            tsukkomiPrompt: '🖍️ 補助記憶装置の3大特徴をビシッと訂正せよ！',
            tsukkomiOpts: [
                '補助記憶は主記憶より低速だが大容量で電源OFFでも消えないよ！',
                '補助記憶は主記憶より高速かつ大容量で電源OFFで全部消えるよ！',
                '補助記憶はCPU内部のレジスタより高速で長期保存に使うよ！',
                '補助記憶は主記憶と同じ速度で容量だけが少し小さい装置だよ！'
            ],
            tsukkomiAns: 0,
            exp: '補助記憶装置(SSD/HDD)は主記憶(RAM)より<strong>低速</strong>ですが、<strong>大容量かつ不揮発性（電源OFFでも消えない）</strong>で長期保存に使います！',
            diag: { id: 'ram_ssd_flip', name: '主記憶・補助記憶あべこべ病', tip: '補助記憶＝低速・大容量・長期保存（消えない）！' }
        },
        {
            id: 'rp-cpu',
            tab: '答案2：CPUの中身とデータ線',
            intro: '見習い猫が「CPU＝主記憶＋補助記憶」と大ボケをかましている！間違い箇所に赤ペンを入れろ！',
            student: '🐱 答案提出者：見習い子猫（スパナ紛失中）',
            segments: [
                { text: 'コンピュータは入力・出力・記憶・演算・制御の五大装置から成り、', isWrong: false },
                { text: 'このうち主記憶装置と補助記憶装置を合わせてCPU（中央処理装置）と呼ぶ！', isWrong: true },
                { text: '制御装置は各装置に制御信号を送って全体を統括する。', isWrong: false }
            ],
            tsukkomiPrompt: '🖍️ CPUの正しい構成2つを教えてやれ！',
            tsukkomiOpts: [
                'CPUは制御装置と演算装置を合わせた中枢部品だよ！',
                'CPUは入力装置と出力装置を合わせた中枢部品だよ！',
                'CPUは主記憶装置と制御装置を合わせた中枢部品だよ！',
                'CPUはキャッシュと補助記憶を合わせた中枢部品だよ！'
            ],
            tsukkomiAns: 0,
            exp: '<strong>CPU（中央処理装置）＝ 制御装置 ＋ 演算装置</strong>！主記憶と補助記憶は「記憶装置」です！',
            diag: { id: 'ctrl_data_mix', name: 'データ線・制御線ごっちゃ病', tip: 'CPU＝制御装置＋演算装置！' }
        },
        {
            id: 'rp-cache',
            tab: '答案3：キャッシュメモリの配置',
            intro: '技師猫が「キャッシュメモリは主記憶より遅い」と寝言を言っている！今すぐ添削せよ！',
            student: '🔧 答案提出者：解体技師猫（コタツ召喚中）',
            segments: [
                { text: 'CPUと主記憶装置の速度差による待ち時間を減らすために、', isWrong: false },
                { text: '両者の間に主記憶装置より低速で大容量なキャッシュメモリを配置する！', isWrong: true },
                { text: 'よく使うデータを一時保管しておくことで処理効率が高まる。', isWrong: false }
            ],
            tsukkomiPrompt: '🖍️ キャッシュメモリの正しい性能で論破せよ！',
            tsukkomiOpts: [
                'キャッシュメモリは主記憶より高速で小容量なメモリだよ！',
                'キャッシュメモリは補助記憶より低速で大容量なメモリだよ！',
                'キャッシュメモリは電源を切っても消えない長期保存用だよ！',
                'キャッシュメモリはCPUのレジスタよりさらに高速なメモリだよ！'
            ],
            tsukkomiAns: 0,
            exp: 'キャッシュメモリは主記憶より<strong>高速・小容量</strong>で、CPUに近いほど速い（レジスタ ＞ L1 ＞ L2 ＞ L3 ＞ 主記憶）！',
            diag: { id: 'cache_order', name: '記憶階層シャッフル病', tip: 'キャッシュは主記憶より高速・小容量！' }
        }
    ],

    // ⑤ 60秒スピード検定（動的ランダム生成）
    generateSpeedQ: () => {
        const pool = [
            { tag: '五大装置', text: '演算装置と制御装置を合わせた中枢部品は？', o: ['CPU', 'RAM', 'SSD', 'GPU'], a: 0 },
            { tag: '五大装置', text: 'キーボードやマウス、マイクは五大装置のどれ？', o: ['入力装置', '出力装置', '制御装置', '記憶装置'], a: 0 },
            { tag: '五大装置', text: 'ディスプレイやプリンタ、スピーカは五大装置のどれ？', o: ['出力装置', '入力装置', '演算装置', '制御装置'], a: 0 },
            { tag: '五大装置', text: '命令を解読し、各装置へ制御信号を出す装置は？', o: ['制御装置', '演算装置', '記憶装置', '入力装置'], a: 0 },
            { tag: '2026本試験', text: '主記憶と比べた補助記憶の読み書き速度は？', o: ['低速', '高速', '同程度', 'CPUと同じ'], a: 0 },
            { tag: '2026本試験', text: '電源を切ると記憶内容が消える（揮発性）装置は？', o: ['主記憶(RAM)', 'SSD', 'HDD', 'USBメモリ'], a: 0 },
            { tag: '記憶階層', text: 'CPU内部にあり記憶階層で最も高速・極小な記憶領域は？', o: ['レジスタ', 'L3キャッシュ', '主記憶(RAM)', 'SSD'], a: 0 },
            { tag: '記憶階層', text: 'CPUと主記憶の速度差（待ち時間）を埋める高速メモリは？', o: ['キャッシュメモリ', '補助記憶装置', '光学ディスク', '入力バッファ'], a: 0 },
            { tag: '記憶階層', text: '1次(L1)・2次(L2)・3次(L3)キャッシュで最も高速なのは？', o: ['1次キャッシュ(L1)', '2次キャッシュ(L2)', '3次キャッシュ(L3)', 'すべて同じ'], a: 0 },
            { tag: 'CPU動作', text: '次に実行する命令がある主記憶の「番地」を記憶する装置は？', o: ['プログラムカウンタ', '命令レジスタ', 'キャッシュメモリ', '補助記憶装置'], a: 0 },
            { tag: 'CPU動作', text: '主記憶から取り出した命令を一時保持・解読する装置は？', o: ['命令レジスタ', 'プログラムカウンタ', '演算回路', '出力装置'], a: 0 },
            { tag: 'CPU動作', text: '命令とデータをともに主記憶へ入れて順実行する方式は？', o: ['プログラム内蔵方式', 'パケット交換方式', 'フレーム間圧縮', 'ランレングス法'], a: 0 },
            { tag: '性能＆OS', text: 'CPUの1秒間の動作回数（GHzなど）を表す指標は？', o: ['クロック周波数', 'フレームレート', 'サンプリング周波数', '解像度'], a: 0 },
            { tag: '性能＆OS', text: 'ハードウェアを管理し応用ソフトとの橋渡しをする基本ソフトは？', o: ['OS', 'ブラウザ', '表計算ソフト', 'コンパイラ'], a: 0 }
        ];
        const p = pool[Math.floor(Math.random() * pool.length)];
        const correct = p.o[p.a];
        const dists = p.o.filter((_, i) => i !== p.a).sort(() => Math.random() - 0.5);
        const slot = Math.floor(Math.random() * p.o.length);
        const opts = [];
        let d = 0;
        for (let i = 0; i < p.o.length; i++) opts.push(i === slot ? correct : dists[d++]);
        return { tag: p.tag, text: p.text, opts, ans: slot };
    },

    // ⑩ 先生用『教室プロジェクター投影ライブバトル』
    projectorQuestions: [
        {
            badge: '⚙️ 第1問 // 2026共通テスト本試験 第1問 問1a',
            q: '主記憶装置と比べた「補助記憶装置（SSD/HDD）」の特徴として正しい組み合わせはどれ？',
            choices: ['A. 高速・小容量・短期保存', 'B. 低速・大容量・長期保存', 'C. 高速・大容量・電源OFFで消える', 'D. 低速・小容量・電源OFFで消える'],
            ans: 1,
            exp: '2026本試験ズバリ出題！補助記憶は主記憶より<strong>低速</strong>だが<strong>大容量・長期保存（不揮発性）</strong>！'
        },
        {
            badge: '⚙️ 第2問 // 五大装置＆CPUの基本',
            q: 'コンピュータの五大装置のうち、「CPU（中央処理装置）」を構成する2つの装置はどれ？',
            choices: ['A. 入力装置 ＋ 出力装置', 'B. 主記憶装置 ＋ 補助記憶装置', 'C. 制御装置 ＋ 演算装置', 'D. 演算装置 ＋ 記憶装置'],
            ans: 2,
            exp: '<strong>CPU ＝ 制御装置 ＋ 演算装置</strong>！司令塔（制御）と計算部隊（演算）のタッグ！'
        },
        {
            badge: '⚙️ 第3問 // 2024進研模試 キャッシュ階層',
            q: '記憶装置を「CPUに近く、読み書き速度が速い順」に正しく並べたものはどれ？',
            choices: ['A. レジスタ → L1 → L2 → L3 → 主記憶', 'B. 主記憶 → L1 → L2 → L3 → レジスタ', 'C. レジスタ → 主記憶 → L1 → L2 → L3', 'D. L3 → L2 → L1 → レジスタ → 主記憶'],
            ans: 0,
            exp: 'CPU直結の<strong>レジスタ</strong>が最速！続いて L1 → L2 → L3 → 主記憶(RAM) → 補助記憶！'
        },
        {
            badge: '⚙️ 第4問 // 教科書p.23 CPUクロック実行',
            q: 'CPUが命令を実行するとき、「次に実行する命令がある主記憶の番地」を記憶・更新する装置は？',
            choices: ['A. 命令レジスタ', 'B. プログラムカウンタ', 'C. キャッシュメモリ', 'D. 補助記憶装置'],
            ans: 1,
            exp: '1番地→2番地→3番地と次命令の番地をカウントし続けるのが<strong>プログラムカウンタ</strong>！'
        },
        {
            badge: '⚙️ 第5問 // 制御信号とデータの流れ',
            q: '五大装置の図において、「制御（命令）の流れ」の矢印はどの装置から各装置へ向かって伸びている？',
            choices: ['A. 入力装置から全装置へ', 'B. 主記憶装置から全装置へ', 'C. 制御装置から全装置へ', 'D. 補助記憶装置から全装置へ'],
            ans: 2,
            exp: '命令を出す司令塔は<strong>制御装置</strong>だけ！データのやり取りは主記憶装置がハブになります！'
        }
    ]
});
window.anatomySuite = anatomySuite;

// ==================== 7. グローバルボタン結線 ====================
function bindClick(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
}

bindClick('btn-to-title', () => { sound.playClick(); switchScreen('title'); });
bindClick('btn-start-lab', () => { sound.playBolt(); triggerFlash(); switchScreen('lab'); });
bindClick('btn-open-mock', () => anatomySuite.openMock());
bindClick('btn-title-mock', () => anatomySuite.openMock());
bindClick('btn-clear-mock', () => anatomySuite.openMock());
bindClick('btn-open-hub', () => anatomySuite.openHub());
bindClick('btn-title-redpen', () => anatomySuite.openRedPen());
bindClick('btn-clear-redpen', () => anatomySuite.openRedPen());
bindClick('btn-title-speed', () => anatomySuite.openSpeed());
bindClick('btn-clear-speed', () => anatomySuite.openSpeed());
bindClick('btn-title-wardrobe', () => anatomySuite.openWardrobe());
bindClick('btn-open-memo', () => anatomySuite.toggleScratchpad());
bindClick('btn-open-proj', () => anatomySuite.openProjector());
bindClick('btn-open-guide', openGuideModal);
bindClick('btn-clear-back', () => { sound.playClick(); switchScreen('lab'); });
bindClick('btn-toggle-bgm', () => sound.toggleBgm(document.getElementById('btn-toggle-bgm')));
bindClick('btn-toggle-se', () => sound.toggleSe(document.getElementById('btn-toggle-se')));

// 初期化
anatomySuite.syncVisuals();
updateHud();
renderCurrentStage();
