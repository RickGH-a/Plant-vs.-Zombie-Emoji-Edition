/* =====================================================================================
   Endless Gene Splicer Mode — "The World 3 Mutation Rift"
   Roguelike endless mode: finite per-level plant roster, merge/swap/recall, 3-card Universal
   DNA Ability drafts grafted onto whole species, strict round-grant economy, relics.
   Needs endless-abilities.js (window.EGA). Hooks into main.js through global wrappers only.
   ===================================================================================== */
(function () {
    'use strict';
    if (!window.EGA || typeof PLANT_TYPES === 'undefined') return;
    const EGA = window.EGA;
    const $ = id => document.getElementById(id);
    const SAVE_KEY = 'pvz_v69_endless_splicer_run';
    const TW = 12.5, RH = 20;
    const M = L => Math.pow(1.55, (L || 1) - 1);
    const BANNED = ['sunflower', 'twinsunflower', 'primalsunflower', 'sunshroom'];   // sun is locked in this mode, so sun producers are removed
    const ALL_KEYS = Object.keys(PLANT_TYPES).filter(k => !BANNED.includes(k));
    const FXC = (n, ...a) => { try { if (window.EGFX && window.EGFX[n]) return window.EGFX[n](...a); } catch (e) { try { console.warn('fx', n, e); } catch (_) { } } };
    const WAVES = 1, START_SUN = 500, stageSun = S => 450 + 100 * (S - 1);
    const pinfo = k => PLANT_TYPES[k] || { name: k, emoji: '🌿', cost: 50 };
    const now = () => Date.now();
    const rint = n => (Math.random() * n) | 0;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    let E = null;                       // current run state (null when not in the mode)
    const SV = { prev: null, ui: false, paused: false };

    // ------------------------------------------------------------------ meta (permanent) record
    function meta() {
        const o = plantProgress.endlessSplicer || (plantProgress.endlessSplicer = {});
        if (typeof o.bestStage !== 'number') o.bestStage = 0;
        if (typeof o.highestPlantLevel !== 'number') o.highestPlantLevel = 1;
        ['discoveredAbilities', 'claimedMilestones', 'unlockedBadges'].forEach(k => { if (!Array.isArray(o[k])) o[k] = []; });
        return o;
    }
    function saveMeta() { if (window.__egTut) return; try { savePlantProgress(); } catch (_) { } }
    const BADGES = { gene_architect: ['🧬', 'Gene Architect', 'Reach Stage 10'], infinite_merger: ['♾️', 'Infinite Merger', 'Merge a plant to Lv.10'], omega_botanist: ['👑', 'Omega Botanist', 'Reach Stage 30'] };
    function checkBadges() {
        const m = meta(), add = id => { if (!m.unlockedBadges.includes(id)) { m.unlockedBadges.push(id); toast('🏅 Badge unlocked: ' + BADGES[id][1]); } };
        if (E && E.stage >= 10) add('gene_architect');
        if (m.highestPlantLevel >= 10) add('infinite_merger');
        if (E && E.stage >= 30) add('omega_botanist');
        saveMeta();
    }
    function toast(t) { try { missionToast(t); } catch (_) { } }

    // ------------------------------------------------------------------ relics
    const RELICS = [
        { id: 'gloves', icon: '🧤', name: 'Splicer Gloves', desc: 'Mutation Lab merges cost 10 🧬 instead of 15.' },
        { id: 'sundew', icon: '💧', name: 'Sun Dew', desc: '+100 ☀️ at the start of every stage.' },
        { id: 'spring', icon: '⛲', name: 'Mutagen Spring', desc: '+12 🧬 every time you clear a stage.' },
        { id: 'armor', icon: '🛡️', name: 'Lawn Armor', desc: 'All plants gain +20% max HP (stacks).' },
        { id: 'rune', icon: '🔶', name: 'Thorn Rune', desc: 'All plant attack damage +15% (stacks).' },
        { id: 'beanbag', icon: '🫘', name: 'Bean Bag', desc: '+1 Energy Bean at the start of every stage.' },
        { id: 'mowers', icon: '🚜', name: 'Mower Recharge', desc: 'All lawnmowers are restored every stage.' },
        { id: 'roots', icon: '🪴', name: 'Quick Roots', desc: 'Mid-combat swaps cost no Sun and warm up twice as fast.' }
    ];
    const relicN = id => E ? E.relics.filter(r => r === id).length : 0;
    EGA.relicMul = () => E ? 1 + .15 * relicN('rune') : 1;

    // ------------------------------------------------------------------ scaling overrides (Lv 1 -> infinity)
    const _lh = levelHealth, _lam = levelAttackMultiplier, _labm = levelAbilityMultiplier, _spl = selectedPlantLevel;
    levelHealth = function (key, level) {
        if (!window.__ENDLESS) return _lh(key, level);
        return _lh(key, 1) * M(level) * Math.pow(1.2, relicN('armor'));
    };
    levelAttackMultiplier = function (key, level) {
        if (!window.__ENDLESS) return _lam(key, level);
        return _lam(key, 1) * M(level) * (1 + .15 * relicN('rune'));
    };
    levelAbilityMultiplier = function (level, key) {   // linear tail beyond Lv5 so shot/hit COUNTS never explode
        if (!window.__ENDLESS) return _labm(level, key);
        const L = level || 1; if (L <= 5) return _labm(L, key);
        return _labm(5, key) * (1 + .25 * (L - 5));
    };
    selectedPlantLevel = function (key) { return (window.__ENDLESS && window.__egLevel) ? window.__egLevel : _spl(key); };
    const _zh = zombieHealthMult, _za = zombieAttackMult;
    zombieHealthMult = function (t) { return window.__ENDLESS && E ? Math.pow(1.22, E.stage - 1) : _zh(t); };
    zombieAttackMult = function (t) { return window.__ENDLESS && E ? Math.pow(1.12, E.stage - 1) : _za(t); };
    const _ssc = startSeedCooldown;
    startSeedCooldown = function () { if (window.__ENDLESS) return; return _ssc.apply(this, arguments); };

    // ------------------------------------------------------------------ roster helpers
    const R = () => E.roster;
    const rc = (k, l) => (E.roster[k] && E.roster[k].reserveCounts[l]) || 0;
    function addReserve(k, l, n) {
        const e = E.roster[k] || (E.roster[k] = { plantKey: k, reserveCounts: {}, abilities: [] });
        e.reserveCounts[l] = (e.reserveCounts[l] || 0) + n; if (e.reserveCounts[l] <= 0) delete e.reserveCounts[l];
    }
    function rosterLevels(k) { return Object.keys(E.roster[k].reserveCounts).map(Number).sort((a, b) => a - b); }
    const placedOf = (k, l) => plants.filter(p => p._egReg && !p._egClone && p.type === k && (p.level || 1) === l && E.placed[p.id] && p.hp > 0);
    EGA.srcRoster = () => (E && window.__ENDLESS) ? E.roster : null;
    EGA.mutagen = n => { if (E) { E.mutagen += n; hud(); } };
    EGA.bean = n => { energyBeans = Math.min(MAX_ENERGY_BEANS, energyBeans + n); updateEnergyBeanDisplay(); };
    EGA.flash = c => { try { fxLawnFlash(c, .3, 500); } catch (_) { } };
    function addSun(n) { sun += n; E.sunExp = sun; updateSunDisplay(); }

    // ------------------------------------------------------------------ plant creation / registration
    function egSpawnPlant(key, level, r, c) {
        const hp = levelHealth(key, level);
        const p = {
            id: Date.now() + Math.random(), r, c, type: key, level, hp, maxHp: hp, lastActionTime: Date.now(),
            armed: !(key === 'potatomine' || key === 'primalpotatomine'), armTime: Date.now() + 5000, shootingAnim: false, isNew: true,
            podCount: key === 'peapod' ? 1 : undefined
        };
        plants.push(p); setTimeout(() => { p.isNew = false; }, 400);
        try { if (typeof NEWP !== 'undefined' && NEWP[key] && NEWP[key].onPlant) NEWP[key].onPlant(p); } catch (_) { }
        return p;
    }
    function regPlant(p, key, level) {
        p._egReg = true; p._eg = p._eg || { hit: 0, kills: 0, a: {} }; p._egLA = p.lastActionTime; p._egBase = p.maxHp;
        E.placed[p.id] = { key, level };
        const mem = E.hpMem[key + ':' + level];
        if (mem && mem.length) { const ratio = mem.pop(); p.hp = Math.max(1, Math.round(p.maxHp * ratio)); }
        p._egHp = p.hp; EGA.onDeploy(p);
    }
    EGA.spawnClone = function (src, r, c, life, lvl) {
        if (EGA.archOf(src.type) === 'INSTANT_BOMB') return null;
        const q = egSpawnPlant(src.type, Math.max(1, lvl || src.level || 1), r, c);
        q._egReg = true; q._egClone = true; q._egUntil = now() + life; q._eg = { hit: 0, kills: 0, a: {} }; q._egLA = q.lastActionTime; q._egBase = q.maxHp; q._egHp = q.hp;
        q.hp = q.maxHp = Math.max(40, src.maxHp * .6); q._egBase = q.maxHp; q._egHp = q.hp;
        try { emitParticles((c + .5) * TW, (r + .5) * RH, ['✨', '👥'], 4); } catch (_) { } return q;
    };
    EGA.respawn = function (p, ms) { E.respawns.push({ at: now() + ms, p }); p._egGone = true; };
    const _tps = triggerPlantSuperAbility;
    EGA.freeUltimate = p => { try { _tps(p); } catch (_) { } };
    triggerPlantSuperAbility = function (plant) {
        const r = _tps.apply(this, arguments);
        if (window.__ENDLESS && E && plant) { try { EGA.onUltimate(plant, now(), false); } catch (_) { } }
        return r;
    };

    // ------------------------------------------------------------------ seed drop engine
    function rollAwardSeed(roster, allKeys) {
        const owned = Object.keys(roster), unowned = allKeys.filter(k => !owned.includes(k));
        const existing = unowned.length === 0 || Math.random() < .8;
        if (!existing) return { plantKey: unowned[rint(unowned.length)], level: 1, isNewSpecies: true };
        const key = owned[rint(owned.length)], r = Math.random() * 100; let lv = 1;
        if (r < 60) lv = 1; else if (r < 90) lv = 2; else if (r < 95) lv = 3; else if (r < 97.1) lv = 4; else if (r < 98.3) lv = 5;
        else if (r < 99.05) lv = 6; else if (r < 99.5) lv = 7; else if (r < 99.76) lv = 8; else if (r < 99.91) lv = 9; else lv = 10;
        return { plantKey: key, level: lv, isNewSpecies: false };
    }
    window.egRollAwardSeed = rollAwardSeed;

    // ------------------------------------------------------------------ persistence
    function saveRun() {
        if (!E || E.phase === 'GAMEOVER' || window.__egTut) return;
        const lawn = plants.filter(p => p._egReg && !p._egClone && E.placed[p.id] && p.hp > 0).map(p => ({ key: p.type, level: E.placed[p.id].level, r: p.r, c: p.c, ratio: p.hp / p.maxHp }));
        const o = { v: 1, stage: E.stage, phase: E.phase === 'COMBAT' ? 'PREP' : E.phase, sun: sun, mutagen: E.mutagen, beans: energyBeans, roster: E.roster, relics: E.relics, lawn, draft: E.draft || null, pend: E.pendingReturn };
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (_) { }
    }
    function loadSave() { try { const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return o && o.v === 1 && o.roster ? o : null; } catch (_) { return null; } }
    function clearSave() { if (window.__egTut) return; try { localStorage.removeItem(SAVE_KEY); } catch (_) { } }
    window.egHasSave = () => !!loadSave();

    // ------------------------------------------------------------------ UI scaffolding
    const MODAL = { el: null };
    function buildUI() {
        if (SV.ui) return; SV.ui = true;
        const left = $('game-left-rail'), bar = $('game-seeds-bar');
        const hudEl = document.createElement('div'); hudEl.id = 'eg-hud';
        hudEl.innerHTML = `
            <div class="eg-row eg-stats">
                <span class="eg-chip st" id="eg-stage">Stage 1</span>
                <span class="eg-chip" id="eg-wave">Wave 0/1</span>
                <span class="eg-chip mu" title="Mutagen: Mutation Lab merges and draft rerolls">🧬 <b id="eg-mut">25</b></span>
                <span class="eg-chip ph" id="eg-phase">PREP</span>
            </div>
            <div class="eg-row eg-btns"><button class="eg-btn go" id="eg-go" onclick="egStartWave()">⚔️ Start Wave</button></div>
            <div class="eg-row eg-relics" id="eg-relics"></div>
            <div class="eg-hint" id="eg-hint"></div>`;
        left.insertBefore(hudEl, bar);
        // tool buttons live in the right rail, under the speed control
        const tools = document.createElement('div'); tools.id = 'eg-tools';
        tools.innerHTML = `<div class="eg-tools-t">🧬 Gene Tools</div><div class="eg-tools-g">
                <button class="eg-btn" id="eg-lab" onclick="egOpenLab()">🧪 Lab</button>
                <button class="eg-btn" id="eg-recall" onclick="egTool('recall')" title="Return a lawn plant to reserve (100% sun refund in PREP, 50% in combat)">↩️ Recall</button>
                <button class="eg-btn" id="eg-move" onclick="egTool('move')" title="Swap two lawn tiles (always free)">↔️ Move</button>
                <button class="eg-btn" onclick="egOpenLibrary()">📚 DNA</button>
                <button class="eg-btn sv wide" id="eg-save" onclick="egSaveQuit()">💾 Save &amp; Quit</button></div>`;
        const flow = $('game-flow-controls'), rail = $('game-right-rail');
        if (flow && flow.parentNode) flow.parentNode.insertBefore(tools, flow.nextSibling); else if (rail) rail.appendChild(tools);
        bar.classList.add('eg-roster');
        bar.addEventListener('click', ev => {
            if (!window.__ENDLESS || !E) return;
            const pill = ev.target.closest('.eg-pill'); if (!pill) return;
            const k = pill.dataset.k, l = +pill.dataset.l; if (!rc(k, l)) return;
            if (E.sel && E.sel.key === k && E.sel.level === l) E.sel = null; else E.sel = { key: k, level: l };
            E.tool = null; E.moveFrom = null; try { playSound('click'); } catch (_) { }
            renderRoster(); hud();
        });
        const wrap = $('lawn-wrap'); const lay = document.createElement('div'); lay.id = 'eg-fx-layer'; wrap.appendChild(lay);
        const m = document.createElement('div'); m.id = 'eg-modal'; m.className = 'hidden'; document.body.appendChild(m); MODAL.el = m;
    }
    function modal(html, cls) { MODAL.el.innerHTML = `<div class="eg-panel ${cls || ''}">${html}</div>`; MODAL.el.classList.remove('hidden'); }
    function closeModal2() { if (MODAL.el) { MODAL.el.classList.add('hidden'); MODAL.el.innerHTML = ''; } }
    function pauseGame() { if (isRunning) { SV.paused = true; toggleGame(); } }
    function resumeGame() { if (SV.paused || !isRunning) { SV.paused = false; if (!isRunning && window.__ENDLESS) toggleGame(); } }

    const TIERS = [[0, 'bronze', '#cd7f32'], [3, 'silver', '#cbd5e1'], [5, 'gold', '#fbbf24'], [8, 'prism', '#22d3ee'], [11, 'omega', '#a855f7']];
    const tierOf = L => { let t = 0; TIERS.forEach((x, i) => { if (L >= x[0]) t = i; }); return t; };
    const tierName = L => TIERS[tierOf(L)][1];
    function pipsHtml(k) { const a = E.roster[k] ? E.roster[k].abilities : []; const m = {}; a.forEach(id => { m[id] = (m[id] || 0) + 1; }); return Object.keys(m).map(id => `<i class="eg-pip c${EGA.by[id].cat}" title="${esc(EGA.by[id].name)} ×${m[id]}"></i>`).join(''); }
    function abilityTip(k) { const a = E.roster[k] ? E.roster[k].abilities : []; const m = {}; a.forEach(id => { m[id] = (m[id] || 0) + 1; }); const ks = Object.keys(m); return ks.length ? ks.map(id => `${EGA.by[id].icon} ${EGA.by[id].name}${m[id] > 1 ? ' ×' + m[id] : ''}`).join('\n') : 'No DNA abilities grafted yet'; }

    function renderRoster() {
        const bar = $('game-seeds-bar'); if (!bar || !E) return;
        let h = '';
        Object.keys(E.roster).forEach(k => {
            const info = pinfo(k), lv = rosterLevels(k), a = E.roster[k].abilities.length;
            h += `<div class="eg-card${lv.length ? '' : ' empty'}" title="${esc(info.name + ' — ' + EGA.archOf(k).replace('_', ' ') + '\n' + abilityTip(k))}">
                <div class="eg-top"><span class="eg-em">${info.emoji}</span><span class="eg-nm">${esc(info.name)}</span><span class="eg-cost">☀️${info.cost}</span></div>
                <div class="eg-pills">${lv.length ? lv.map(l => `<button class="eg-pill t${tierOf(l)}${E.sel && E.sel.key === k && E.sel.level === l ? ' on' : ''}" data-k="${k}" data-l="${l}">Lv.${l}<b>×${rc(k, l)}</b></button>`).join('') : '<span class="eg-none">all deployed</span>'}</div>
                <div class="eg-pips">${pipsHtml(k)}${a ? `<span class="eg-na">${a}</span>` : ''}</div></div>`;
        });
        if (h === E._rh && bar.firstChild) return;   // identical markup: leave the DOM alone so in-progress clicks are never swallowed
        E._rh = h; bar.innerHTML = h;
    }
    function hud() {
        if (!E || !SV.ui) return;
        $('eg-stage').textContent = 'Stage ' + E.stage; $('eg-wave').textContent = 'Wave ' + Math.max(0, E.wave) + '/' + WAVES;
        if (E._lm != null && E.mutagen !== E._lm) FXC('mutagen', E.mutagen - E._lm); E._lm = E.mutagen;
        $('eg-mut').textContent = E.mutagen; $('eg-phase').textContent = E.phase.replace('_', ' ');
        const prep = E.phase === 'PREP';
        $('eg-go').style.display = prep ? '' : 'none'; $('eg-save').style.display = prep ? '' : 'none';
        $('eg-recall').classList.toggle('on', E.tool === 'recall'); $('eg-move').classList.toggle('on', E.tool === 'move');
        const rel = {}; E.relics.forEach(r => { rel[r] = (rel[r] || 0) + 1; });
        const relH = Object.keys(rel).map(id => { const r = RELICS.find(x => x.id === id); return `<span class="eg-relic" title="${esc(r.name + ': ' + r.desc)}">${r.icon}${rel[id] > 1 ? '×' + rel[id] : ''}</span>`; }).join('');
        if (relH !== E._relH) { E._relH = relH; $('eg-relics').innerHTML = relH; }
        let hint = '';
        if (E.tool === 'recall') hint = '↩️ Click a lawn plant to return it to reserve.';
        else if (E.tool === 'move') hint = E.moveFrom ? '↔️ Now click the tile to move/swap it to.' : '↔️ Click a lawn plant, then the destination tile.';
        else if (E.sel) hint = `Deploying ${pinfo(E.sel.key).name} Lv.${E.sel.level} — click an empty tile, or an occupied tile to swap.`;
        else hint = prep ? 'Pick a Lv. pill below, place plants, merge in the 🧪 Lab, then press Start Wave.' : 'Defend the lawn! You can still deploy, swap and use Plant Food.';
        $('eg-hint').textContent = hint;
    }

    // overlay (level badges, tier aura, ability pips) — lives above the shadow-DOM entity layer
    const ovMap = new Map(); let ovAt = 0;
    function renderOverlay(force) {
        const lay = $('eg-fx-layer'); if (!lay || !E) return; const t = performance.now(); if (!force && t - ovAt < 180) return; ovAt = t;
        const seen = new Set();
        plants.forEach(p => {
            if (p.hp <= 0 || p.type === 'tileturnip' && false) return;
            seen.add(p.id); let o = ovMap.get(p.id);
            if (!o) { o = { el: document.createElement('div') }; o.el.innerHTML = '<i class="ring"></i><b class="lv"></b><s class="crown">👑</s><span class="pp"></span>'; lay.appendChild(o.el); ovMap.set(p.id, o); o.lv = o.ti = o.pp = o.fl = null; }
            const L = p.level || 1, ti = tierOf(L);
            o.el.style.left = (p.c * TW) + '%'; o.el.style.top = (p.r * RH) + '%';
            const fl = (p._egClone ? ' clone' : '') + (p.type === 'tileturnip' ? ' under' : '') + ' t' + ti + (EGA.clickable(p) === 'ready' ? ' ready' : '') + (EGA.count(p, 'sawblade_halo') ? ' halo' : '') + (EGA.count(p, 'toxic_miasma') ? ' toxic' : '') + (EGA.count(p, 'chameleon_cloak') ? ' cloak' : '');
            if (o.fl !== fl) { o.fl = fl; o.el.className = 'eg-ov' + fl; }
            if (o.lv !== L) { o.lv = L; o.el.querySelector('.lv').textContent = 'Lv.' + L; }
            const pp = E.roster[p.type] ? E.roster[p.type].abilities.length : 0, pk = pp + ':' + p.type;
            if (o.pp !== pk) { o.pp = pk; o.el.querySelector('.pp').innerHTML = pipsHtml(p.type); o.el.title = (pinfo(p.type).name + ' Lv.' + L + '\n' + abilityTip(p.type)); }
        });
        ovMap.forEach((o, id) => { if (!seen.has(id)) { o.el.remove(); ovMap.delete(id); } });
    }

    // ------------------------------------------------------------------ click routing
    const _hcc0 = handleCellClick;
    function engineMergeable(key, plant) {
        if (key === 'tileturnip') return true;
        if (key === 'peapod' && plant.type === 'peapod') return true;
        if (typeof GATLING_FUSIONS !== 'undefined' && ((plant.type === 'gatlingpea' && GATLING_FUSIONS[key]) || (key === 'gatlingpea' && GATLING_FUSIONS[plant.type]))) return true;
        return false;
    }
    function realPlantAt(r, c) { return plants.find(p => p.r === r && p.c === c && p.type !== 'tileturnip' && p.hp > 0); }
    function egCell(r, c) {
        if (!isRunning || !E || E.phase === 'GAMEOVER') return;
        if (energyBeanActive) { const r0 = _hcc0(r, c); E.sunExp = sun; return r0; }
        const plant = realPlantAt(r, c), prep = E.phase === 'PREP';
        if (E.tool === 'recall') { if (plant) recall(plant); return; }
        if (E.tool === 'move') {
            if (!E.moveFrom) { if (plant) { E.moveFrom = plant; hud(); } return; }
            const a = E.moveFrom; E.moveFrom = null;
            if (!plants.includes(a)) { hud(); return; }
            const cost = 0;
            if (a.r === r && a.c === c) { hud(); return; }
            const b = realPlantAt(r, c);
            if (b) { b.r = a.r; b.c = a.c; }
            a.r = r; a.c = c; if (cost) addSun(-cost); try { playSound('plant'); } catch (_) { } FXC('deploy', c, r);
            hud(); return;
        }
        if (E.sel) {
            if (!rc(E.sel.key, E.sel.level)) { E.sel = null; renderRoster(); hud(); return; }
            if (plant && !engineMergeable(E.sel.key, plant)) return swapAt(plant, r, c);
            const was = plants.length; const ok = deploy(r, c, null);
            if (ok) { if (!rc(E.sel.key, E.sel.level)) E.sel = null; renderRoster(); hud(); }
            return;
        }
        if (plant && EGA.click(plant)) { renderRoster(); return; }
        const r0 = _hcc0(r, c); E.sunExp = sun; return r0;
    }
    handleCellClick = function (r, c) { if (window.__ENDLESS && E) return egCell(r, c); return _hcc0(r, c); };

    // deploy the selected reserve pill onto (r,c). want = net sun cost override (null = base cost)
    function deploy(r, c, want) {
        const { key, level } = E.sel, info = pinfo(key); const cost = want == null ? info.cost : want;
        if (sun < cost) { try { playSound('hit'); } catch (_) { } toast('Not enough ☀️ (' + cost + ')'); return false; }
        const orig = sun, pl0 = plants.slice();
        sun = orig + (info.cost - cost); updateSunDisplay();
        const adj = sun;
        window.__egLevel = level; selectedSeed = key; seedCooldowns = {};
        try { _hcc0(r, c); } finally { selectedSeed = null; window.__egLevel = 0; }
        const added = plants.filter(p => !pl0.includes(p));
        const ok = (info.cost > 0 && sun < adj) || added.length > 0 || plants.length !== pl0.length;
        if (!ok) { sun = orig; E.sunExp = sun; updateSunDisplay(); return false; }
        E.sunExp = sun; addReserve(key, level, -1); FXC('deploy', c, r, level);
        const np = added.find(p => p.type === key) || added[0];
        if (np) regPlant(np, key, level);
        else if (EGA.archOf(key) === 'INSTANT_BOMB') { E.pendingReturn.push({ key, level }); EGA.addTotem(key, level, r, c); }
        // otherwise it merged into an existing plant (pea pod stack / Gatling combo): consumed
        return true;
    }
    function swapAt(plant, r, c) {
        const { key, level } = E.sel, inc = pinfo(key), prep = E.phase === 'PREP';
        const rec = E.placed[plant.id]; if (!rec) { toast('That is a temporary clone — it cannot be swapped.'); return; }
        let cost = 0, warm = 0;
        if (!prep) { const down = key === plant.type && level < plant.level; if (down) { warm = 500; } else if (relicN('roots')) { warm = 1000; } else { cost = Math.round(inc.cost * .25); warm = 2000; } }
        if (sun < cost) { toast('Need ' + cost + ' ☀️ to swap during combat'); return; }
        const idx = plants.indexOf(plant); plants.splice(idx, 1); plant._egGone = true;
        const memKey = rec.key + ':' + rec.level; (E.hpMem[memKey] = E.hpMem[memKey] || []).push(plant.hp / plant.maxHp);
        addReserve(rec.key, rec.level, 1); delete E.placed[plant.id];
        const ok = deploy(r, c, cost);
        if (!ok) { plants.splice(idx, 0, plant); delete plant._egGone; addReserve(rec.key, rec.level, -1); E.placed[plant.id] = rec; E.hpMem[memKey].pop(); return; }
        if (warm) { const np = plants.find(p => p.r === r && p.c === c && p._egReg && p.type === key && !p._egSeen); if (np) { np.attackSlowedUntil = now() + warm; np.attackSlowFactor = .01; } }
        try { fxRing((c + .5) * TW, (r + .5) * RH, '#34d399', 70, { grow: 1.8, duration: 380 }); } catch (_) { }
        if (!rc(key, level)) E.sel = null; renderRoster(); hud();
    }
    function recall(plant) {
        const prep = E.phase === 'PREP';
        if (plant._egClone) { plants.splice(plants.indexOf(plant), 1); return; }
        const rec = E.placed[plant.id]; if (!rec) return;
        const refund = Math.floor(pinfo(rec.key).cost * (prep ? 1 : .5)); if (refund) addSun(refund);
        const mk = rec.key + ':' + rec.level; (E.hpMem[mk] = E.hpMem[mk] || []).push(plant.hp / plant.maxHp);
        plants.splice(plants.indexOf(plant), 1); plant._egGone = true; delete E.placed[plant.id]; addReserve(rec.key, rec.level, 1);
        try { playSound('dig'); emitParticles((plant.c + .5) * TW, (plant.r + .5) * RH, ['↩️', '🍃'], 4); } catch (_) { }
        renderRoster(); hud();
    }
    window.egTool = function (t) { if (!E) return; E.tool = E.tool === t ? null : t; E.sel = null; E.moveFrom = null; renderRoster(); hud(); };

    // ------------------------------------------------------------------ Mutation Lab
    const mergeCost = () => relicN('gloves') ? 10 : 15;
    function labRows() {
        let h = '';
        Object.keys(E.roster).forEach(k => {
            const lv = {}; Object.keys(E.roster[k].reserveCounts).forEach(l => { lv[l] = lv[l] || { r: 0, w: 0 }; lv[l].r = E.roster[k].reserveCounts[l]; });
            plants.forEach(p => { if (p._egReg && !p._egClone && p.type === k && E.placed[p.id] && p.hp > 0) { const l = E.placed[p.id].level; lv[l] = lv[l] || { r: 0, w: 0 }; lv[l].w++; } });
            const ls = Object.keys(lv).map(Number).sort((a, b) => a - b); if (!ls.length) return;
            h += `<div class="eg-labrow"><div class="eg-labname">${pinfo(k).emoji} <b>${esc(pinfo(k).name)}</b> <span class="eg-pips">${pipsHtml(k)}</span></div><div class="eg-labcells">` +
                ls.map(l => { const t = lv[l].r + lv[l].w, can = t >= 2 && E.mutagen >= mergeCost(); return `<div class="eg-labcell t${tierOf(l)}"><span class="lvl">Lv.${l}</span><span class="cnt">${lv[l].r} reserve${lv[l].w ? ' · ' + lv[l].w + ' on lawn' : ''}</span><button class="eg-btn sm" ${can ? '' : 'disabled'} onclick="egMerge('${k}',${l})">→ Lv.${l + 1} · ${mergeCost()}🧬</button></div>`; }).join('') + '</div></div>';
        });
        return h || '<p class="eg-dim">You own no plants yet.</p>';
    }
    window.egOpenLab = function () {
        if (!E || E.phase === 'GAMEOVER') return; pauseGame();
        modal(`<h2>🧪 Mutation Lab</h2><p class="eg-dim">Merge <b>2 plants of the same species and level</b> into one of the next level (no level cap). Reserve + lawn plants both count — a lawn plant is upgraded in place with full HP. 🧬 <b id="eg-labmut">${E.mutagen}</b></p><div class="eg-lab">${labRows()}</div><div class="eg-actions"><button class="eg-btn go" onclick="egCloseLab()">Close</button></div>`, 'wide');
    };
    window.egCloseLab = function () { closeModal2(); resumeGame(); renderRoster(); hud(); };
    function upgradeLawn(p, from) {
        const to = from + 1; p.level = to; E.placed[p.id].level = to; const mh = levelHealth(p.type, to); p._egBase = mh; p.maxHp = mh; p.hp = mh; p.attackSlowedUntil = 0; p.lastActionTime = now();
        try { fxRing((p.c + .5) * TW, (p.r + .5) * RH, '#f0abfc', 110, { grow: 2.4, duration: 600 }); emitParticles((p.c + .5) * TW, (p.r + .5) * RH, ['✨', '⭐', '🧬'], 6); } catch (_) { }
        FXC('mergeLawn', to, (p.c + .5) * TW, (p.r + .5) * RH);
    }
    window.egMerge = function (k, n) {
        if (!E) return; const cost = mergeCost(); if (E.mutagen < cost) return;
        const reserve = rc(k, n), lawn = placedOf(k, n);
        if (reserve >= 2) { addReserve(k, n, -2); addReserve(k, n + 1, 1); }
        else if (reserve === 1 && lawn.length >= 1) { addReserve(k, n, -1); upgradeLawn(lawn[0], n); }
        else if (lawn.length >= 2) { upgradeLawn(lawn[0], n); const b = lawn[1]; plants.splice(plants.indexOf(b), 1); b._egGone = true; delete E.placed[b.id]; }
        else return;
        E.mutagen -= cost; const m = meta(); if (n + 1 > m.highestPlantLevel) { m.highestPlantLevel = n + 1; checkBadges(); }
        if (!FXC('mergeLab', n + 1, window.event && window.event.target)) { try { playSound('levelup'); } catch (_) { } }
        const lm = $('eg-labmut'); if (lm) lm.textContent = E.mutagen;
        const lab = document.querySelector('#eg-modal .eg-lab'); if (lab) lab.innerHTML = labRows();
        renderRoster(); hud();
    };

    // ------------------------------------------------------------------ DNA library
    window.egOpenLibrary = function () {
        if (!E) return; pauseGame(); const m = meta();
        modal(`<h2>📚 DNA Library</h2><p class="eg-dim">${m.discoveredAbilities.length}/64 abilities discovered · best stage ${m.bestStage} · highest plant level ${m.highestPlantLevel}</p>
            <div class="eg-badges">${Object.keys(BADGES).map(id => `<span class="eg-badge${m.unlockedBadges.includes(id) ? ' on' : ''}" title="${BADGES[id][2]}">${BADGES[id][0]} ${BADGES[id][1]}</span>`).join('')}</div>
            <div class="eg-lib">${EGA.list.map(a => `<div class="eg-lcard c${a[3]}${m.discoveredAbilities.includes(a[0]) ? ' got' : ''}" title="${esc(a[4])}"><span>${a[2]}</span><b>${esc(a[1])}</b></div>`).join('')}</div>
            <h3>Grafted on your species</h3><div class="eg-graft">${Object.keys(E.roster).map(k => `<div>${pinfo(k).emoji} ${esc(pinfo(k).name)}: ${E.roster[k].abilities.length ? esc(abilityTip(k)).replace(/\n/g, ', ') : '—'}</div>`).join('')}</div>
            <div class="eg-actions"><button class="eg-btn go" onclick="egCloseLab()">Close</button></div>`, 'wide');
    };

    // ------------------------------------------------------------------ run lifecycle
    function newRun() {
        return {
            stage: 1, wave: 0, phase: 'PREP', mutagen: 25, roster: {
                peashooter: { plantKey: 'peashooter', reserveCounts: { 1: 3 }, abilities: [] },
                wallnut: { plantKey: 'wallnut', reserveCounts: { 1: 2 }, abilities: [] }
            }, relics: [], placed: {}, hpMem: {}, pendingReturn: [], respawns: [], sel: null, tool: null, moveFrom: null, draft: null, q: [], wStart: 0, sunExp: START_SUN, zprev: new Map(), lastNow: 0, hudAt: 0
        };
    }
    function hideScreens() { ['plant-select-screen', 'adventure-map-screen', 'tier-picker-screen', 'plant-store-screen', 'plant-profile-screen', 'guide-screen', 'save-progress-screen', 'modal', 'selection-screen'].forEach(i => { const e = $(i); if (e) e.classList.add('hidden'); }); ['rev-map-screen', 'rev-select-screen'].forEach(i => { const e = $(i); if (e) e.classList.remove('on'); }); }
    function startRun(saved) {
        try { initAudio(); } catch (_) { }
        if (isRunning) toggleGame();
        SV.prev = { level: currentLevel, tier: currentTier, deck: selectedDeck.slice() };
        hideScreens(); buildUI(); closeModal2();
        currentLevel = 19; currentTier = 1; window.__ENDLESS = true; document.body.classList.add('eg-on'); placeSpeed(true);
        $('playing-screen').classList.remove('hidden'); document.body.dataset.world = '3';
        const nm = $('playing-level-name'); if (nm) nm.textContent = '🧬 Endless Rift';
        window.__egAllowReset = true; try { resetGame(); } finally { window.__egAllowReset = false; } MAX_ENERGY_BEANS = 5;
        E = newRun(); window.__egState = E;
        zombies = []; plants = []; projectiles = []; suns = []; EGA.reset(); ovMap.forEach(o => o.el.remove()); ovMap.clear();
        totalZombiesInWave = 1; zombiesSpawned = 1; lastSunDropTime = 1e15; const mx = $('max-waves'); if (mx) mx.textContent = String(WAVES);
        sun = START_SUN; energyBeans = 1; seedCooldowns = {};
        if (saved) {
            E.stage = saved.stage; E.mutagen = saved.mutagen; E.roster = saved.roster; BANNED.forEach(k => { delete E.roster[k]; }); saved.lawn = (saved.lawn || []).filter(o => !BANNED.includes(o.key)); saved.pend = (saved.pend || []).filter(o => !BANNED.includes(o.key)); E.relics = saved.relics || []; E.draft = saved.draft; E.pendingReturn = saved.pend || [];
            sun = saved.sun; energyBeans = Math.min(MAX_ENERGY_BEANS, saved.beans || 0);
            (saved.lawn || []).forEach(o => { const p = egSpawnPlant(o.key, o.level, o.r, o.c); p.isNew = false; regPlant(p, o.key, o.level); p.hp = Math.max(1, Math.round(p.maxHp * (o.ratio || 1))); p._egHp = p.hp; });
            E.phase = saved.phase;
        }
        E.sunExp = sun; updateSunDisplay(); updateEnergyBeanDisplay(); renderGame && renderGame();
        E.lastNow = now(); renderRoster(); hud(); renderOverlay(true);
        toggleGame();
        if (E.phase === 'DRAFT_ABILITY' || E.phase === 'DRAFT_TARGET_PLANT' || E.phase === 'REWARD_REVEAL') { E.phase === 'DRAFT_TARGET_PLANT' && E.draft && E.draft.pick ? openTarget() : openDraft(); }
        else { E.phase = 'PREP'; hud(); saveRun(); }
        toast(saved ? '🧬 Run resumed — Stage ' + E.stage : '🧬 Endless Gene Splicer: survive, splice, repeat!');
    }
    window.egStartNew = function () { clearSave(); closeModal2(); startRun(null); };
    window.egResume = function () { const s = loadSave(); closeModal2(); if (s) startRun(s); else startRun(null); };
    window.egSaveQuit = function () { if (!E) return; saveRun(); toast('💾 Run saved'); egExit(true); };
    // the Speed button joins the Music / Pause panel while Endless is running, and goes home afterwards
    function placeSpeed(on) {
        const b = $('game-speed-btn'), acts = $('game-action-buttons'), flow = $('game-flow-controls'); if (!b || !acts || !flow) return;
        if (on) { acts.appendChild(b); b.setAttribute('data-game-action', 'speed'); }
        else { flow.insertBefore(b, flow.firstChild); b.removeAttribute('data-game-action'); }
        try { updateGameFlowControls(); } catch (_) { }
    }
    function cleanupMode() {
        placeSpeed(false);
        window.__ENDLESS = false; window.__egLevel = 0; document.body.classList.remove('eg-on');
        if (isRunning) toggleGame(); closeModal2(); EGA.reset();
        ovMap.forEach(o => o.el.remove()); ovMap.clear(); E = null; window.__egState = null;
        zombies = []; plants = []; projectiles = []; selectedSeed = null; energyBeanActive = false;
        if (SV.prev) { currentLevel = SV.prev.level; currentTier = SV.prev.tier; selectedDeck = SV.prev.deck; SV.prev = null; }
        MAX_ENERGY_BEANS = typeof accMaxBeans === 'function' ? accMaxBeans() : 4;
    }
    function egExit(toMap) {
        cleanupMode(); returnToHome0();
        if (toMap) { try { switchAdventureWorld(3); openAdventureMap(); } catch (_) { } }
    }
    window.egExit = egExit;
    const returnToHome0 = returnToHome;
    returnToHome = function () { if (window.__ENDLESS && E) { saveRun(); cleanupMode(); return returnToHome0.apply(this, arguments); } return returnToHome0.apply(this, arguments); };

    // ------------------------------------------------------------------ stages & waves
    const POOL = {
        A: ['basic', 'basic', 'cone', 'newspaper', 'polevault', 'imp', 'disco'],
        B: ['cone', 'bucket', 'football', 'explorer', 'jollyroger', 'camel', 'peamutant', 'sunmutant', 'inertia', 'chickenwrangler', 'newspaper', 'disco'],
        C: ['bucket', 'football', 'camel', 'explorer', 'pianist', 'barrelroller', 'pharaoh', 'pyramid', 'zombiebull', 'impcannon', 'jollyroger', 'newton3_zombie', 'photon_zombie', 'schrodinger_zombie', 'wallnutmutant', 'tallnutmutant', 'firedragonmutant', 'snowdragonmutant', 'pendulum', 'refractor_zombie'],
        D: ['gargantuar', 'gargantuarpirate', 'mummygargantuar', 'wildwestgargantuar', 'fma_zombie', 'tesla_zombie', 'skater_zombie', 'relativity_zombie', 'zombiebull', 'pharaoh', 'pyramid', 'barrelroller', 'football', 'bucket', 'pianist']
    };
    const BOSSES = ['gargantuar', 'gargantuarpirate', 'mummygargantuar', 'wildwestgargantuar'];
    const okType = t => !!ZOMBIE_TYPES[t];
    const zLvl = S => Math.round(1 + 1.45 * (S - 1) + .04 * (S - 1) * (S - 1));
    function pickType(S) {
        const Z = zLvl(S); let tier = Z <= 3 ? 'A' : Z <= 7 ? 'B' : Z <= 14 ? 'C' : 'D';
        if (tier === 'D' && Math.random() < .45) tier = 'C'; else if (tier === 'C' && Math.random() < .3) tier = 'B'; else if (tier === 'B' && Math.random() < .3) tier = 'A';
        const p = POOL[tier].filter(okType); return p[rint(p.length)];
    }
    function buildWave(S, w) {
        if (window.__egTut) return [{ t: 1500, type: 'basic' }, { t: 7000, type: 'basic' }, { t: 12500, type: 'cone' }];   // gentle tutorial wave
        let n = Math.floor((4 + 1.1 * S) * 1.4); n = Math.min(n, 90);   // each stage = one wave, sized like the original wave 4
        const dur = 9000 + 4 * 1200 + Math.min(10000, S * 200), list = [];
        for (let i = 0; i < n; i++) list.push({ t: i / n * dur, type: pickType(S) });
        if (w === WAVES && S % 5 === 0) { const nb = 1 + Math.floor(S / 10); for (let i = 0; i < nb; i++) list.push({ t: dur * (.35 + .15 * i), type: BOSSES[rint(BOSSES.length)], boss: true }); }
        return list.sort((a, b) => a.t - b.t);
    }
    function spawnZ(o) {
        window.__revSpawn = { type: o.type, r: pickBalancedLane(), x: 100 }; const n = zombies.length;
        try { spawnZombie(); } finally { window.__revSpawn = null; }
        const z = zombies.length > n ? zombies[zombies.length - 1] : null;
        if (z && o.boss) { z.hp *= 3; z.maxHp *= 3; z._egBoss = true; try { fxLabel('👑 ELITE BOSS', 50, (z.r + .5) * RH, '#fbbf24', 24); } catch (_) { } }
    }
    window.egStartWave = function () {
        if (!E || E.phase !== 'PREP') return; saveRun(); closeModal2();
        E.phase = 'COMBAT'; E.sel = E.tool = null; E.wave = 0; nextWave(); renderRoster(); hud();
    };
    // ---- kill drops: zombies can drop a plant seed straight into the roster
    function killDrop(z) {
        if (!E || E.phase !== 'COMBAT' || z._egClone) return;
        E.drops = E.drops || 0; if (E.drops >= 10) return;
        const big = z._egBoss ? 1 : (z.maxHp >= 500 ? .18 : .06);
        const forced = window.__egTut && !E._tutDrop; if (forced) E._tutDrop = 1;
        if (!forced && Math.random() >= big + .004 * Math.min(10, E.stage)) return;
        const seed = rollAwardSeed(E.roster, ALL_KEYS); E.drops++;
        addReserve(seed.plantKey, seed.level, 1); renderRoster(); hud();
        const info = pinfo(seed.plantKey);
        try { fxLabel('🎁 ' + info.emoji + ' Lv.' + seed.level, z.x + 3, (z.r + .5) * RH - 6, seed.isNewSpecies ? '#fbbf24' : '#a7f3d0', 18); } catch (_) { }
        FXC('drop', z.x + 3, (z.r + .5) * RH, seed, info);
        const m = meta(); if (seed.isNewSpecies) toast('✨ New species dropped: ' + info.name + '!');
    }
    function nextWave() {
        E.wave++; E.q = buildWave(E.stage, E.wave); E.qi = 0; E.wStart = now();
        const w = $('wave-num'); if (w) w.textContent = E.wave; hud();
        FXC('wave', E.wave, E.wave === WAVES, E.stage % 5 === 0 && E.wave === WAVES, E.stage);
        try { fxLabel(E.stage % 5 === 0 ? 'ELITE WAVE!' : 'WAVE!', 50, 45, E.stage % 5 === 0 ? '#fb7185' : '#fde68a', 30); } catch (_) { }
    }
    const liveZ = () => zombies.filter(z => z.hp > 0 && !z.isTomb && z.type !== 'tomb' && !z.stationary);
    function econWave() {
        let g = 0; plants.forEach(p => { if (p.hp <= 0) return; const v = ({ sunflower: 3, twinsunflower: 6, primalsunflower: 6, sunshroom: 4 })[p.type]; if (v) { g += v; try { fxLabel('+' + v + '🧬', (p.c + .5) * TW, (p.r + .5) * RH - 8, '#4ade80', 16); } catch (_) { } } });
        if (g) { E.mutagen += g; hud(); }
    }
    function stageClear() {
        E.phase = 'REWARD_REVEAL'; E.sel = E.tool = null; FXC('stageClear', E.stage); zombies = []; projectiles = []; EGA.reset();
        // conservation: eaten plants and spent instant bombs regenerate into reserve
        Object.keys(E.placed).forEach(id => { const rec = E.placed[id]; const live = plants.some(p => String(p.id) === id && p.hp > 0); if (!live) { addReserve(rec.key, rec.level, 1); delete E.placed[id]; } });
        E.pendingReturn.forEach(x => addReserve(x.key, x.level, 1)); E.pendingReturn = []; E.respawns = [];
        plants = plants.filter(p => !p._egClone);
        const S = E.stage, grant = 25 + 3 * S + 12 * relicN('spring'); E.mutagen += grant;
        const seed = rollAwardSeed(E.roster, ALL_KEYS); addReserve(seed.plantKey, seed.level, 1); E.draft = { seed, grant, cards: null, pick: null };
        const m = meta(); if (S + 1 > m.bestStage) m.bestStage = S + 1;
        let fert = 0; if (S % 5 === 0 && !m.claimedMilestones.includes(S)) { m.claimedMilestones.push(S); fert = Math.min(40, 4 + 3 * (S / 5)); plantProgress.fertilizer = (plantProgress.fertilizer || 0) + fert; try { updateFertilizerHome(); } catch (_) { } E.draft.fert = fert; }
        checkBadges(); saveMeta(); renderRoster(); hud(); pauseGame(); openReward();
    }
    function openReward() {
        const d = E.draft, s = d.seed, info = pinfo(s.plantKey), S = E.stage;
        modal(`<div class="eg-reward"><h2>🎉 Stage ${S} cleared!</h2>
            <p>+${d.grant} 🧬 mutagen${d.fert ? ` · 🏆 Milestone! +${d.fert} 🧪 fertilizer` : ''}</p>
            <div class="eg-drop ${s.isNewSpecies ? 'new' : ''} t${tierOf(s.level)}"><div class="em">${info.emoji}</div><div><b>${s.isNewSpecies ? '✨ NEW SPECIES UNLOCKED' : '🎉 NEW SEED'}</b><br>Lv.${s.level} ${esc(info.name)}<br><span class="eg-dim">${EGA.archOf(s.plantKey).replace('_', ' ')} archetype</span></div></div>
            <div class="eg-actions"><button class="eg-btn go" onclick="egAfterReward()">Continue ➜</button></div></div>`);
        if (!FXC('reward', s.isNewSpecies, s.level)) { try { playSound('levelup'); } catch (_) { } }
    }
    window.egAfterReward = function () { if (E.stage % 5 === 0 && !E.draft.relicDone) openRelic(); else openDraft(); };
    function openRelic() {
        FXC('relicOpen'); const pool = RELICS.slice().sort(() => Math.random() - .5).slice(0, 3);
        modal(`<h2>🏺 Relic Chest — Stage ${E.stage} Elite Finale</h2><p class="eg-dim">Pick 1 Lawn Relic. Relics stack.</p><div class="eg-cards">${pool.map(r => `<button class="eg-ccard" onclick="egPickRelic('${r.id}')"><span class="ic">${r.icon}</span><b>${r.name}</b><span>${r.desc}</span></button>`).join('')}</div>`);
    }
    window.egPickRelic = function (id) {
        FXC('relicPick', window.event && window.event.target);
        E.relics.push(id); E.draft.relicDone = true;
        if (id === 'armor') plants.forEach(p => { p.maxHp *= 1.2; p.hp *= 1.2; p._egBase = (p._egBase || p.maxHp) * 1.2; p._egHp = p.hp; });
        hud(); openDraft();
    };
    function openDraft() {
        E.phase = 'DRAFT_ABILITY'; const d = E.draft || (E.draft = {});
        if (!d.cards) { d.cards = pick3(); }
        hud(); saveRun();
        const stacks = id => Object.keys(E.roster).reduce((s, k) => s + E.roster[k].abilities.filter(a => a === id).length, 0);
        modal(`<h2>🧬 Universal DNA Draft <span class="eg-dim">(step 1/2)</span></h2><p class="eg-dim">Choose 1 ability. Next you graft it onto a whole species — every level, every copy, forever. Duplicates stack.</p>
            <div class="eg-cards">${d.cards.map(id => { const a = EGA.by[id]; return `<button class="eg-ccard c${a.cat}" onclick="egPickAbility('${id}')"><span class="ic">${a.icon}</span><b>${esc(a.name)}</b><span class="cat">${({ A: 'Offensive', B: 'Elemental', C: 'Defense & Traps', D: 'Economy & Aura' })[a.cat]}</span><span>${esc(a.desc)}</span>${stacks(id) ? `<span class="eg-dim">Already grafted ×${stacks(id)} across your roster</span>` : ''}</button>`; }).join('')}</div>
            <div class="eg-actions"><button class="eg-btn" ${E.mutagen >= 15 ? '' : 'disabled'} onclick="egReroll()">🎲 Reroll · 15🧬 (you have ${E.mutagen})</button> <button class="eg-btn sv" onclick="egSaveQuit()">💾 Save &amp; Quit</button></div>`, 'wide');
    }
    function pick3() { const ids = EGA.list.map(a => a[0]).sort(() => Math.random() - .5); return ids.slice(0, 3); }
    window.egReroll = function () { if (E.mutagen < 15) return; FXC('reroll'); E.mutagen -= 15; E.draft.cards = pick3(); hud(); openDraft(); };
    window.egPickAbility = function (id) { FXC('dnaPick', EGA.by[id]); E.draft.pick = id; E.phase = 'DRAFT_TARGET_PLANT'; openTarget(); };
    function openTarget() {
        const id = E.draft.pick, a = EGA.by[id]; hud(); saveRun();
        modal(`<h2>🧬 Graft <span class="eg-gtag">${a.icon} ${esc(a.name)}</span> <span class="eg-dim">(step 2/2)</span></h2><p class="eg-dim">${esc(a.desc)}<br>Click a species to graft it permanently (all levels, on the lawn, in reserve and every future copy).</p>
            <div class="eg-targets">${Object.keys(E.roster).map(k => { const info = pinfo(k), n = E.roster[k].abilities.filter(x => x === id).length; return `<button class="eg-target" onclick="egGraft('${k}')" title="${esc(abilityTip(k))}"><span class="em">${info.emoji}</span><b>${esc(info.name)}</b><span class="eg-dim">${EGA.archOf(k).replace('_', ' ')}</span><span class="eg-pips">${pipsHtml(k)}</span>${n ? `<span class="eg-stack">×${n} → ×${n + 1}</span>` : ''}</button>`; }).join('')}</div>`, 'wide');
    }
    window.egGraft = function (k) {
        const id = E.draft.pick; FXC('graft', EGA.by[id], window.event && window.event.target); E.roster[k].abilities.push(id); const m = meta(); if (!m.discoveredAbilities.includes(id)) m.discoveredAbilities.push(id); saveMeta();
        toast(EGA.by[id].icon + ' ' + EGA.by[id].name + ' grafted onto ' + pinfo(k).name + '!');
        E.draft = null; E.stage++; closeModal2(); enterPrep(false); resumeGame();
    };
    function enterPrep(first) {
        E.phase = 'PREP'; E.wave = 0; E.hpMem = {};
        if (!first) {
            addSun(stageSun(E.stage) + 150 * relicN('sundew')); E.drops = 0;
            plants.forEach(p => { if (p.hp > 0) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .3); p._egHp = p.hp; } });
            if (relicN('beanbag')) { energyBeans = Math.min(MAX_ENERGY_BEANS, energyBeans + relicN('beanbag')); updateEnergyBeanDisplay(); }
            if (E.stage % 5 === 0 || relicN('mowers')) initLawnmowers();
        }
        EGA.stageReset(); const w = $('wave-num'); if (w) w.textContent = 0; renderRoster(); hud(); saveRun();
        try { fxLabel('STAGE ' + E.stage, 50, 45, '#a7f3d0', 30); } catch (_) { }
    }
    function egGameOver() {
        if (!E || E.phase === 'GAMEOVER') return;
        if (window.__egTut && window.__egTutFail) { zombies = []; try { initLawnmowers(); } catch (_) { } return window.__egTutFail(); }
        E.phase = 'GAMEOVER'; const S = E.stage;
        if (isRunning) toggleGame(); const m = meta(); if (S > m.bestStage) m.bestStage = S; checkBadges(); saveMeta(); clearSave();
        modal(`<div class="eg-reward"><h2>🧟 The Rift consumed your lawn</h2><p>You reached <b>Stage ${S}</b> (best: ${m.bestStage}).</p>
            <p class="eg-dim">Highest plant level ${m.highestPlantLevel} · abilities discovered ${m.discoveredAbilities.length}/64 · relics ${E.relics.length}</p>
            <div class="eg-actions"><button class="eg-btn go" onclick="egStartNew()">🧬 New Run</button> <button class="eg-btn" onclick="egExit(true)">🗺️ Back to map</button></div></div>`);
        try { playSound('lose'); } catch (_) { }
    }
    const _tgo = triggerGameOver;
    triggerGameOver = function () { if (window.__ENDLESS && E) return egGameOver(); return _tgo.apply(this, arguments); };

    const _rg = resetGame;
    resetGame = function () { if (window.__ENDLESS && !window.__egAllowReset) return; return _rg.apply(this, arguments); };
    // ------------------------------------------------------------------ main tick (wraps updateGame)
    const _ug = updateGame;
    updateGame = function () {
        if (!window.__ENDLESS || !E || E.phase === 'GAMEOVER') return _ug.apply(this, arguments);
        const t0 = now(); try { EGA.pre(t0); } catch (e) { EGA.errors.push('pre:' + e.message); }
        const before = new Map(); plants.forEach(p => before.set(p.id, p));
        _ug.apply(this, arguments);
        if (!window.__ENDLESS || !E || E.phase === 'GAMEOVER') return;
        try { post(now(), before); } catch (e) { EGA.errors.push('post:' + e.message + ' @' + ((e.stack || '').split('\n')[1] || '')); }
    };
    function killerFor(z) {
        let p = z._egLast != null ? plants.find(q => q.id === z._egLast && q.hp > 0) : null; if (p) return p;
        let best = null; plants.forEach(q => { if (q.hp > 0 && q.type !== 'tileturnip' && EGA.abilitiesOf(q).length && q.r === z.r && (q.c + .5) * TW <= z.x + 6) { if (!best || q.c > best.c) best = q; } });
        return best;
    }
    function post(t, before) {
        const dt = Math.max(0, Math.min(200, t - (E.lastNow || t))); E.lastNow = t;
        // ---- economy lock: no sky sun, no plant sun
        suns.length = 0; if (sun > E.sunExp + .001) { sun = E.sunExp; updateSunDisplay(); } else E.sunExp = sun;
        // ---- register plants the engine created on its own (counted as temporary extras)
        plants.forEach(p => { if (!p._egReg) { p._egReg = true; p._egClone = true; p._egUntil = t + 30000; p._eg = { hit: 0, kills: 0, a: {} }; p._egLA = p.lastActionTime; p._egBase = p.maxHp; p._egHp = p.hp; } p._egSeen = true; });
        // ---- fatal-damage interception (plants the engine just removed)
        before.forEach((p, id) => { if (!plants.includes(p) && p.hp <= 0 && !p._egGone && p._egReg) { let saved = false; try { saved = EGA.fatal(p, t); } catch (e) { EGA.errors.push('fatal:' + e.message); } if (saved) { if (p.hp <= 0) p.hp = 1; p._egHp = p.hp; plants.push(p); } else { try { EGA.onDead(p); } catch (_) { } p._egGone = true; } } });
        // ---- instant bombs that detonate by removing themselves: leave a lingering totem
        (E.prevPlants || before).forEach((p, id) => { if (!plants.includes(p) && p.hp > 0 && !p._egGone && p._egReg && !p._egClone && EGA.archOf(p.type) === 'INSTANT_BOMB') { p._egGone = true; EGA.addTotem(p.type, p.level || 1, p.r, p.c); } });
        E.prevPlants = new Map(); plants.forEach(p => E.prevPlants.set(p.id, p));
        // ---- damage events
        plants.forEach(p => { if (p._egHp != null) { const d = p._egHp - p.hp; if (d > .5) { try { EGA.onDamaged(p, d, t); } catch (e) { EGA.errors.push('dmg:' + e.message); } } p._egHp = p.hp; } });
        // ---- kills
        const cur = new Set(zombies);
        E.zprev.forEach((z, id) => { if (!cur.has(z) && z.hp <= 0 && !z.isTomb && z.type !== 'tomb' && !z._egCounted) { z._egCounted = true; try { EGA.onKill(z, killerFor(z), t); } catch (e) { EGA.errors.push('kill:' + e.message); } try { killDrop(z); } catch (e) { EGA.errors.push('drop:' + e.message); } } });
        E.zprev = new Map(zombies.map(z => [z, z]));
        // keep the Map keyed by object so we can test membership cheaply
        E.zprev = new Map(); zombies.forEach(z => E.zprev.set(z, z));
        // ---- ability world + per-plant drivers
        EGA.tickWorld(t, dt);
        plants.slice().forEach(p => { if (p.hp > 0) { if (EGA.abilitiesOf(p).length) EGA.tickPlant(p, t, dt); hpBonus(p); } });
        // ---- clones / respawns
        for (let i = plants.length - 1; i >= 0; i--) { const p = plants[i]; if (p._egClone && p._egUntil && t > p._egUntil) { try { emitParticles((p.c + .5) * TW, (p.r + .5) * RH, ['💨'], 3); } catch (_) { } plants.splice(i, 1); } }
        for (let i = E.respawns.length - 1; i >= 0; i--) { const o = E.respawns[i]; if (t >= o.at) { E.respawns.splice(i, 1); const p = o.p; if (!plants.some(q => q.r === p.r && q.c === p.c && q.type !== 'tileturnip')) { p.hp = p.maxHp; p._egHp = p.hp; p._egGone = false; p.lastActionTime = t; plants.push(p); p.isNew = true; setTimeout(() => { p.isNew = false; }, 400); try { fxLabel('🔥 REBORN', (p.c + .5) * TW, (p.r + .5) * RH - 8, '#fb923c', 18); } catch (_) { } } } }
        // ---- wave director
        if (E.phase === 'COMBAT') {
            while (E.qi < E.q.length && t - E.wStart >= E.q[E.qi].t) { spawnZ(E.q[E.qi]); E.qi++; }
            const done = E.qi >= E.q.length, left = liveZ().length;
            if (done && left === 0) {
                if (E.wave < WAVES) { econWave(); if (!E.gap) E.gap = t + 2500; if (t >= E.gap) { E.gap = 0; nextWave(); } }
                else { econWave(); stageClear(); return; }
            } else if (done && E.wave < WAVES && t - E.wStart > 40000) { econWave(); nextWave(); }
        }
        if (t - E.hudAt > 250) { E.hudAt = t; hud(); renderRoster(); }
        renderOverlay();
    }
    function hpBonus(p) {
        const base = p._egBase; if (!base) return; const cs = EGA.counts(p), gf = cs && cs.gargoyle_fortress || 0, ob = cs && cs.obsidian_core || 0;
        if (!gf && !ob && !p._egBonus) return;
        const target = Math.round(base * (1 + .6 * gf) + 1200 * M(p.level || 1) * ob);
        if (Math.abs(target - p.maxHp) > 1) { const ratio = p.hp / p.maxHp; p.maxHp = target; p.hp = Math.max(1, ratio * target); p._egHp = p.hp; }
        p._egBonus = !!(gf || ob);
    }

    // ------------------------------------------------------------------ map portal (World 3)
    window.egPortalUnlocked = function () {
        if (window.__egUnlock || (plantProgress && plantProgress.cheatAll)) return true;
        try { if (/[?&]endless=1/.test(location.search)) return true; } catch (_) { }
        for (let t = 1; t <= 12; t++) if ((starRecords[starKey(19, t)] || 0) > 0) return true;
        return false;
    };
    const _ram = renderAdventureMap;
    renderAdventureMap = function () {
        _ram.apply(this, arguments);
        const holder = $('adventure-map-nodes'); if (!holder) return;
        const old = holder.querySelector('.eg-portal'); if (old) old.remove();
        if (currentMapWorld === 3 && egPortalUnlocked()) {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'rv-portal eg-portal'; b.id = 'w3_endless_rift'; b.style.left = '14%'; b.style.top = '56%';
            b.title = 'The Mutation Rift — endless Gene Splicer mode';
            b.innerHTML = '<i class="glow"></i><i class="hole"></i><i class="core"></i><i class="ring"></i><span class="em">🧬</span><span class="lbl">🧬 ENDLESS RIFT<small>Gene Splicer</small></span>';
            b.onclick = () => egOpenMenu(); holder.appendChild(b);
        }
    };
    window.egOpenMenu = function () {
        buildUI(); const s = loadSave(), m = meta();
        modal(`<div class="eg-reward"><h2>🧬 Endless Rift — Gene Splicer</h2>
            <p class="eg-dim">Endless single-wave stages. Own a finite roster, merge plants in the Mutation Lab, and graft 64 Universal DNA abilities onto whole species. Sun and mutagen come only from stage grants.</p>
            <p>Best stage <b>${m.bestStage}</b> · Highest plant level <b>${m.highestPlantLevel}</b> · DNA discovered <b>${m.discoveredAbilities.length}/64</b></p>
            <div class="eg-actions"><button class="eg-btn tutb" onclick="egStartTutorial()">📘 Tutorial${(() => { try { return localStorage.getItem('pvzEgTutDone') ? '' : ' <small>NEW? start here</small>'; } catch (_) { return ''; } })()}</button>${s ? `<button class="eg-btn go" onclick="egResume()">▶️ Resume Stage ${s.stage}</button>` : ''}<button class="eg-btn ${s ? '' : 'go'}" onclick="egStartNew()">🧬 ${s ? 'New Run (discard save)' : 'Start Run'}</button><button class="eg-btn" onclick="egCloseMenu()">Back</button></div></div>`);
    };
    window.egCloseMenu = function () { closeModal2(); };
    window.__egDebug = { get E() { return E; }, EGA, startRun, rollAwardSeed, stageClear, egCell, buildWave, spawnZ };
    if (/[?&]endless=1/.test(location.search)) { window.addEventListener('load', () => { try { currentMapWorld = 3; } catch (_) { } }); }
})();
