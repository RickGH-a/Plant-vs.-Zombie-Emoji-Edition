/* =====================================================================================
   Endless Gene Splicer — Universal DNA Ability engine (64 abilities, 6 execution archetypes)
   Loaded BEFORE endless-splicer.js. Pure game logic: it never touches the DOM except for
   the optional golem sprites it puts into #eg-fx-layer.
   Abilities live on the SPECIES (roster[plantKey].abilities); every copy reads them live.
   Duplicates stack (stackCount = number of copies of the id in that array).
   ===================================================================================== */
(function () {
    'use strict';
    const TW = 12.5, RH = 20;                       // tile width / height in lawn-percent
    const M = L => Math.pow(1.55, (L || 1) - 1);

    // ------------------------------------------------------------------ ability catalogue
    // [id, name, icon, category(A offensive / B elemental / C defense / D economy), description]
    const LIST = [
        ['ricochet_prism', 'Ricochet Prism-Vectors', '💎', 'A', 'Hits bounce to an adjacent lane (up to 2 bounces, +25% damage per bounce). Non-shooters fire a bouncing prism-orb every 2.2s.'],
        ['tesla_arc', 'Tesla Arc-Conduit', '⚡', 'A', 'Every attack arcs chain lightning across 4 nearby zombies in adjacent lanes for 45% damage.'],
        ['laser_tri_link', 'Laser-Tether Tri-Link', '🔆', 'A', 'Twin micro-bolts in the lanes above and below, linked by plasma beams that slice zombies between the 3 lanes.'],
        ['headshot_shatter', 'Headshot Armor-Shatter', '🎯', 'A', 'Armored targets and targets under 20% HP take an instant 3× crit execution bolt.'],
        ['uranium_pierce', 'Depleted-Uranium Penetration', '☢️', 'A', 'Attacks pierce through up to 3 zombies in a line, ignoring doors, papers and ice blocks.'],
        ['kinetic_pinball', 'Kinetic Pinball-Knockback', '🎱', 'A', 'Every 4th attack knocks the target 1.2 tiles back into the zombie behind it for collision splash.'],
        ['adrenaline_horde', 'Adrenaline Horde-Sense', '💉', 'A', 'Attack interval shrinks 8% per zombie in this plant\'s row (up to 2.5× speed).'],
        ['rotary_overdrive', 'Ramp-Up Rotary Overdrive', '🌀', 'A', 'Staying on the same target adds +1 extra hit per cycle every 1s (up to +5).'],
        ['sawblade_halo', 'Orbiting Sawblade Halo', '🪚', 'A', '3 plasma blades orbit the plant (1.5-tile radius) shredding zombies and deflecting zombie projectiles.'],
        ['homing_spotter', 'Auto-Spotter Homing Volley', '🛰️', 'A', 'Every 3.2s a homing plasma-melon lands on the zombie closest to your house.'],
        ['edge_nova', 'Edge-Ricochet Nova-Burst', '✴️', 'A', 'Every 4th attack sprays 5 razor-stars that bounce off the top and bottom borders of the lawn.'],
        ['combo_champion', 'Combo-Meter Champion', '🥊', 'A', 'Builds a hit streak (to 20×): +5% damage per hit, ending in a huge shockwave.'],
        ['fan_sweep', 'Sweep-Fire Fan Arc', '🪭', 'A', 'Widens every attack to also strike the lanes above and below in a 120° fan.'],
        ['bunker_buster', 'Bunker-Buster Siege-Core', '🧨', 'A', '2.5× damage to tombstones, barrels, Zombonis and Gargantuars; every 5th hit stuns bosses.'],
        ['armor_corrosion', 'Double-Tap Armor Corrosion', '🧪', 'A', 'Each hit strips 12% of the target\'s remaining HP/armor and makes it take +20% damage.'],
        ['point_blank_blast', 'Point-Blank Shotgun Avalanche', '💥', 'A', 'Zombies entering 1.5 tiles get a 6-pellet shock-blast with knockback (3.5s cooldown).'],

        ['ice_sculptor', 'Ice-Sculptor Barricades', '🧊', 'B', 'Every 4th hit freezes a zombie solid for 3s; frozen zombies become ice barricades that block those behind them.'],
        ['thermal_shock', 'Thermal-Shock Steam Reactor', '♨️', 'B', 'Alternates frost and fire; hitting a chilled target with fire (or the reverse) detonates a 3×3 steam explosion.'],
        ['wildfire_spread', 'Wildfire Contagion', '🔥', 'B', 'Ignites targets for 4s; burning zombies spread the fire to zombies they touch.'],
        ['brittle_shatter', 'Brittle-Ice Shatter', '🔨', 'B', 'Crits on chilled/frozen zombies shatter them (AoE) and spray ice shards into the neighbouring lanes.'],
        ['avalanche_ice', 'Avalanche Slip-Ice Trail', '🛷', 'B', 'Coats hit tiles in permafrost for 5s: zombies slip backward a tile and get heavily chilled.'],
        ['butter_slick', 'Golden-Butter Slick', '🧈', 'B', 'Every 4th hit butter-stuns the target and leaves a sticky puddle that stuns the next zombie.'],
        ['pheromone_cloud', 'Pheromone Panic-Cloud', '😵', 'B', '25% chance on hit to confuse zombies for 4s — they turn around and attack zombies behind them.'],
        ['shrink_spores', 'Shrink-Ray Spores', '🔬', 'B', 'Permanently shrinks hit zombies to Imp size (-35% max HP, -25% damage).'],
        ['magma_trail', 'Magma-Trail Embers', '🌋', 'B', 'Zombies defeated by this plant leave a 2-tile trail of burning magma for 4s.'],
        ['cryo_stasis', 'Cryo-Stasis Projection', '❄️', 'B', 'Every 12s a 3×3 freezing dome appears ahead, freezing zombies and zombie projectiles.'],
        ['toxic_miasma', 'Toxic Miasma Aura', '☣️', 'B', 'A 3×3 toxic cloud poisons zombies (ignores shields) and slows them by 30%.'],
        ['blizzard_superconduct', 'Blizzard-Arc Superconduct', '🌨️', 'B', 'Every hit chills 40% and deals +55% bonus damage to slowed, chilled or buttered targets.'],
        ['cauterize_melt', 'Cauterize Armor-Melt', '🫠', 'B', 'Every 3rd hit melts metal armor into slag and triggers a splash burst.'],
        ['cyclone_gust', 'Cyclone Updraft Gust', '🌪️', 'B', 'Every 10s a wind gust blows away airborne zombies and shoves its row back 1.5 tiles.'],

        ['reactive_era', 'Reactive ERA-Armor', '🧱', 'C', 'Losing 25% max HP (or a 250+ hit) triggers a 3×3 C4 shockwave with a 2s stun, no self-harm.'],
        ['gravity_well', 'Gravity-Well Singularity', '🕳️', 'C', 'Pulls zombies from the neighbouring lanes into this plant\'s lane to funnel them into your killzone.'],
        ['phalanx_link', 'Interlocking Phalanx Link', '🛡️', 'C', 'Vertically adjacent plants of this species pool their HP and gain 25% damage reduction.'],
        ['stasis_shell', 'Stasis-Shell Negation', '🫧', 'C', 'A regenerating Phase Shield (35% max HP) that negates lethal smashes and stuns the attacker for 3s.'],
        ['chameleon_cloak', 'Chameleon Cloak-Ward', '🦎', 'C', 'Zombies ignore this plant and walk right past until they hit a non-cloaked plant.'],
        ['pinball_thorns', 'Pinball Bumper-Thorns', '🌹', 'C', 'Damages melee attackers; every 3rd bite bounces the attacker into an adjacent lane with splash.'],
        ['quantum_echo', 'Quantum Echo-Clone', '👥', 'C', 'When deployed or destroyed, teleports a free 12s clone onto a random empty tile in the row.'],
        ['cluster_bomb', 'Chain-Reaction Cluster', '🍒', 'C', 'Zombies defeated by this plant burst into 3 mini cherry-bombs on adjacent tiles.'],
        ['diamond_plating', 'Self-Repairing Diamond-Plating', '💠', 'C', 'Regenerates HP every second and gains a smash-immunity charge every 18s.'],
        ['caltrop_grid', 'Caltrop Floor-Grid', '✚', 'C', 'A "+" of electrified spikes around the plant damages zombies and pops barrels/Zombonis.'],
        ['trapdoor_maw', 'Trapdoor Ambush-Maw', '🕳', 'C', 'Every 14s drags the nearest zombie underground and chews it while it is untargetable.'],
        ['phoenix_rekindle', 'Phoenix Rekindle', '🐦‍🔥', 'C', 'On fatal damage, explodes in a 3×3 fiery blast and respawns 8s later (once per stage).'],
        ['obsidian_core', 'Obsidian Magma-Core', '🪨', 'C', 'Bonus max HP, burns melee attackers and ignites friendly projectiles passing over the tile.'],
        ['rail_tether', 'Electrified Rail-Tether', '🚄', 'C', 'Links copies of this species in the same row with a high-voltage laser-wire.'],
        ['pogo_stomp', 'Pogo-Stomp Shockwave', '🦘', 'C', 'Every 8s leaps onto the densest nearby cluster for an AoE slam and 1.5s stun.'],
        ['gargoyle_fortress', 'Gargoyle Stone-Fortress', '🗿', 'C', '+60% max HP and a knockback pulse every 6s that pushes biting zombies away.'],

        ['mutagen_photo', 'Mutagen Photosynthesis', '🧬', 'D', 'Distills +1 mutagen for every 3 zombies defeated within a 3×3 radius.'],
        ['mitosis_budding', 'Mitosis Pod-Budding', '🌱', 'D', 'Every 12 kills spawns a temporary mini-turret clone on an adjacent empty tile for 15s.'],
        ['symbiotic_aura', 'Symbiotic Cross-Aura', '🤝', 'D', 'Adjacent plants in a "+" get +22% attack speed and +15% crit chance.'],
        ['necro_golem', 'Necro-Golem Summoner', '🗿', 'D', 'Every 15 kills animates a friendly Stone Golem that marches right and crushes zombies.'],
        ['solar_battery', 'Solar Battery Overcharge', '🔋', 'D', 'CLICK-ACTIVE: tap this plant when charged for +12 mutagen and a 25% heal to its row (25s cooldown).'],
        ['mycelial_hivemind', 'Mycelial Hive-Mind', '🍄', 'D', 'A Plant Food ultimate on one copy triggers a 45% mini-ultimate on every copy of the species.'],
        ['quantum_relay', 'Quantum Damage Relay', '📡', 'D', 'Whenever a plant on/next to a Power Tile triggers an ability, this plant gains +8% damage for the stage.'],
        ['bounty_spore', 'Bounty-Spore Mark', '🏷️', 'D', 'Tagged zombies drop +3 mutagen and heal the lowest-HP plant in their row when they die.'],
        ['vampiric_roots', 'Vampiric Mycelium Roots', '🩸', 'D', 'Drains HP from zombies within 2 tiles, healing itself and distilling mutagen.'],
        ['auto_capacitor', 'Auto-Pulse Capacitor', '🔌', 'D', 'Every 28s triggers a free Plant Food ultimate without spending an Energy Bean.'],
        ['blinding_flare', 'Blinding Flare Aura', '🌞', 'D', 'Every 14s a solar flash stuns all zombies in a 3×3 area for 2s.'],
        ['twin_bioreactor', 'Twin-Core Bio-Reactor', '🔗', 'D', 'Golden beams boost the two nearest plants in the row by +28% attack speed.'],
        ['astral_siphon', 'Astral Bean Siphon', '🫘', 'D', 'Every 25 kills distills +1 free Energy Bean into your reserve.'],
        ['gyro_focus', 'Gyro-Focus Toggle', '🎛️', 'D', 'CLICK-ACTIVE: toggle between a wide 3-lane spread and a focused +65% attack-speed overdrive.'],
        ['magnetic_shredder', 'Magnetic Scrap-Shredder', '🧲', 'D', 'Strips metal armor within 2.5 tiles and hurls it back as shrapnel (+2 mutagen per strip).'],
        ['harmonic_shield', 'Harmonic Shield Link', '🎶', 'D', 'Absorbs 35% of damage taken by front-row plants in its lane and turns it into +20% attack speed.'],
        ['tailwind_accel', 'Tailwind Projectile Accelerator', '🍃', 'D', 'Friendly projectiles passing by fly 75% faster and hit 25% harder.'],
        ['hallowed_lane', 'Hallowed Lane Consecration', '⛪', 'D', 'No tombstones in this lane and +50% healing for every plant in its row.']
    ];
    const BY = {}; LIST.forEach(a => { BY[a[0]] = { id: a[0], name: a[1], icon: a[2], cat: a[3], desc: a[4] }; });

    // ------------------------------------------------------------------ archetypes
    const ARCH_SETS = {
        SHOOTER: 'peashooter snowpea firepea gatlingpea peapod cactus primalpeashooter lightningreed laserbean electricpeashooter citron electricblueberry magnetshroom shadowshroom grimrose sapling',
        LOBBER: 'cabbagetosser corntosser melonpult wintermelon coconutcannon dusklobber bowlingbulb',
        MELEE_TRAP: 'bonkchoy celery chomper firedragon snowdragon spikeweed spikerock rotobaga intensivecarrot sweetpotato torchwood potatomine primalpotatomine',
        WALL_TANK: 'wallnut tallnut garlic infinut',
        ECON_SUPPORT: 'sunflower twinsunflower primalsunflower sunshroom tileturnip',
        INSTANT_BOMB: 'cherrybomb jalapeno iceberglettuce blover powerlily gravebuster thymewarp'
    };
    const ARCH = {}; Object.keys(ARCH_SETS).forEach(a => ARCH_SETS[a].split(' ').forEach(k => { ARCH[k] = a; }));
    const archOf = k => ARCH[k] || 'SHOOTER';
    const BASE_ATK = { SHOOTER: 22, LOBBER: 40, MELEE_TRAP: 36, WALL_TANK: 45, ECON_SUPPORT: 50, INSTANT_BOMB: 90 };

    const ARMORED = /cone|bucket|football|pyramid|newspaper|disco|jolly|camel|pharaoh|pirate|gargantuar|refractor|fma|barrel|helmet/;
    const HEAVY = /gargantuar|fma_zombie|zombiebull|pharaoh/;
    const isArmored = z => ARMORED.test(z.type || '');

    // ------------------------------------------------------------------ state
    const G = { zones: [], golems: [], totems: [], errors: [], boost: new Map(), fxN: 0, lastNow: 0, srcRoster: () => null };
    const fns = () => ({ plants: typeof plants !== 'undefined' ? plants : [], zombies: typeof zombies !== 'undefined' ? zombies : [] });

    // ------------------------------------------------------------------ small helpers
    const px = p => (p.c + .5) * TW, py = p => (p.r + .5) * RH;
    const alive = z => z && z.hp > 0 && !z.isTomb && z.type !== 'tomb';
    const rr = (a, b) => a + Math.random() * (b - a);
    const tnow = () => Date.now();
    const roster = () => G.srcRoster();
    function abilitiesOf(p) { const R = roster(); const e = R && R[p.type]; return e ? e.abilities : []; }
    const cntCache = new Map();
    function counts(p) {
        const arr = abilitiesOf(p); if (!arr.length) return null;
        let c = cntCache.get(arr);
        if (!c || c.n !== arr.length) { c = { n: arr.length, m: {} }; arr.forEach(id => { c.m[id] = (c.m[id] || 0) + 1; }); cntCache.set(arr, c); }
        return c.m;
    }
    const has = (p, id) => { const c = counts(p); return c ? (c[id] || 0) : 0; };
    function st(p) { return p._eg || (p._eg = { hit: 0, kills: 0, a: {} }); }
    function sub(p, id) { const s = st(p); return s.a[id] || (s.a[id] = {}); }
    function ctx(p) {
        const L = p.level || 1, m = M(L), a = archOf(p.type);
        const rune = typeof G.relicMul === 'function' ? G.relicMul() : 1;
        return { p, L, M: m, arch: a, atk: BASE_ATK[a] * m * rune, x: px(p), y: py(p) };
    }
    function fxOk() { return G.fxN < 16; }
    function bolt(x1, y1, x2, y2, color) { if (!fxOk()) return; G.fxN++; try { npBolt(x1, y1, x2, y2, color || '#fde047', 280); } catch (_) { } }
    function ring(x, y, color, size, grow) { if (!fxOk()) return; G.fxN++; try { fxRing(x, y, color, size || 90, { grow: grow || 1.8, duration: 460 }); } catch (_) { } }
    function label(t, x, y, color, size) { if (!fxOk()) return; G.fxN++; try { fxLabel(t, x, y, color || '#fff', size || 20); } catch (_) { } }
    function spr(e, x1, y1, x2, y2, o) { if (!fxOk()) return; G.fxN++; try { fxSprite(e, x1, y1, x2, y2, o || {}); } catch (_) { } }
    function pf(x, y, em, n) { if (!fxOk()) return; G.fxN++; try { emitParticles(x, y, em, n || 3); } catch (_) { } }
    const zx = z => z.x + 3, zy = z => (z.r + .5) * RH;

    function hurt(z, amt, p, o) {
        if (!alive(z) || !(amt > 0)) return 0;
        let m = z._vuln || 1;
        if (o && o.pierceVuln) m = 1;
        amt *= m; z.hp -= amt; z.hitFlash = true; if (p) z._egLast = p.id;
        return amt;
    }
    function stun(z, ms) { if (!alive(z)) return; const n = tnow(); z.stunnedUntil = Math.max(z.stunnedUntil || 0, n + ms); z.statusEmoji = '💫'; z.statusExpiresAt = n + ms; }
    function slow(z, f, ms) { if (alive(z) && typeof applySlow === 'function') applySlow(z, tnow(), ms || 2500, f); }
    function freeze(z, ms) { if (alive(z) && typeof applyFreeze === 'function') applyFreeze(z, tnow(), ms); }
    function burn(z, dps, ms, wild) { if (!alive(z)) return; const n = tnow(); const b = z._egBurn; if (b && b.until > n) { b.dps = Math.max(b.dps, dps); b.until = Math.max(b.until, n + ms); b.wild = b.wild || wild; } else z._egBurn = { dps, until: n + ms, wild: !!wild, next: n }; z.statusEmoji = '🔥'; z.statusExpiresAt = n + 500; }
    const knock = (z, dx) => { if (alive(z)) z.x = Math.min(104, z.x + dx); };
    const isSlowed = z => (z.slowedUntil || 0) > tnow() || (z.frozenUntil || 0) > tnow() || (z._butter || 0) > tnow();
    function splash(x, r, rowSpan, rad, amt, p, fn) { const out = []; zombies.forEach(z => { if (alive(z) && Math.abs(z.r - r) <= rowSpan && Math.abs(z.x - x) <= rad) { hurt(z, amt, p); out.push(z); if (fn) fn(z); } }); return out; }
    function ahead(p, rowOffset) { // nearest zombie in the row, at/after plant
        const r = p.r + (rowOffset || 0), x0 = px(p) - 6; let b = null;
        for (const z of zombies) { if (!alive(z) || z.r !== r || z.x < x0 || z.x > 104) continue; if (!b || z.x < b.x) b = z; }
        return b;
    }
    function targetOf(p) { return ahead(p, 0); }
    function nearTo(z, rows, rad, skip) {
        return zombies.filter(o => alive(o) && o !== z && (!skip || !skip.includes(o)) && Math.abs(o.r - z.r) <= rows && Math.abs(o.x - z.x) <= rad)
            .sort((a, b) => Math.hypot(a.x - z.x, (a.r - z.r) * 14) - Math.hypot(b.x - z.x, (b.r - z.r) * 14));
    }
    function plantsOfRow(r) { return plants.filter(q => q.r === r && q.type !== 'tileturnip' && q.hp > 0); }
    function healMul(p) { return plantsOfRow(p.r).some(q => has(q, 'hallowed_lane')) ? 1 + .5 * Math.max(1, plantsOfRow(p.r).reduce((s, q) => s + has(q, 'hallowed_lane'), 0)) : 1; }
    function heal(p, amt) { if (!p || p.hp <= 0) return; p.hp = Math.min(p.maxHp, p.hp + amt * healMul(p)); if (p._eg) p._egHp = p.hp; }
    function empties(r) {
        const out = []; for (let c = 0; c < COLS; c++) if (!plants.some(q => q.r === r && q.c === c && q.type !== 'tileturnip')) out.push(c); return out;
    }
    function adjEmpty(p) {
        const o = []; [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([dr, dc]) => { const r = p.r + dr, c = p.c + dc; if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return; if (!plants.some(q => q.r === r && q.c === c && q.type !== 'tileturnip')) o.push([r, c]); });
        return o;
    }
    function clone(p, r, c, life, lvl) {
        if (!G.spawnClone) return null; const q = G.spawnClone(p, r, c, life, lvl); return q;
    }
    function powered(p) { // standing on / next to a Power Tile
        return plants.some(t => t.type === 'tileturnip' && Math.abs(t.r - p.r) + Math.abs(t.c - p.c) <= 1);
    }

    // zones: timed ground effects on a row segment
    function zone(o) { o.next = 0; G.zones.push(o); }

    // ------------------------------------------------------------------ the 64 handlers
    // atk(p,n,c,z,kind,now)  tick(p,n,c,now,dt)  kill(p,n,c,z)  dep(p,n,c)  hit(p,n,c,d)  dead(p,n,c)
    const H = {};
    // ---- A: offensive
    H.ricochet_prism = {
        atk(p, n, c, z) {
            for (let i = 0; i < n; i++) { let cur = z, used = [z], dm = 1; for (let b = 0; b < 2; b++) { const nx = nearTo(cur, 1, 26, used).find(o => o.r !== cur.r) || nearTo(cur, 1, 26, used)[0]; if (!nx) break; dm += .25; hurt(nx, c.atk * .6 * dm, p); bolt(zx(cur), zy(cur), zx(nx), zy(nx), '#e879f9'); used.push(nx); cur = nx; } }
        }
    };
    H.tesla_arc = {
        atk(p, n, c, z) { for (let i = 0; i < n; i++) { let cur = z, used = [z]; nearTo(z, 1, 30, used).slice(0, 4).forEach(o => { hurt(o, c.atk * .45, p); bolt(zx(cur), zy(cur), zx(o), zy(o), '#67e8f9'); cur = o; }); } }
    };
    H.laser_tri_link = {
        atk(p, n, c, z) {
            [-1, 1].forEach(d => { const t = ahead(p, d); if (t) { hurt(t, c.atk * .35 * n, p); bolt(c.x, c.y, zx(t), zy(t), '#f472b6'); } });
            const bx = z.x; zombies.forEach(o => { if (alive(o) && Math.abs(o.r - p.r) <= 1 && Math.abs(o.x - bx) < 4) hurt(o, c.atk * .35 * n, p); });
        }
    };
    H.headshot_shatter = {
        atk(p, n, c, z) {
            const s = z; const cond = (z.hp < z.maxHp * .2) || (isArmored(z) && !z._egShat);
            if (cond) { z._egShat = 1; hurt(z, c.atk * 3 * n, p); label('CRIT!', zx(z), zy(z) - 6, '#fb7185', 20); }
        }
    };
    H.uranium_pierce = {
        atk(p, n, c, z) { zombies.filter(o => alive(o) && o.r === z.r && o !== z && o.x >= z.x - 1).sort((a, b) => a.x - b.x).slice(0, 2 + n).forEach(o => { hurt(o, c.atk * .55, p); }); bolt(c.x, c.y, Math.min(100, z.x + 22), zy(z), '#a3e635'); }
    };
    H.kinetic_pinball = {
        atk(p, n, c, z) {
            const s = sub(p, 'kp'); s.k = (s.k || 0) + 1; if (s.k % 4) return;
            knock(z, 1.2 * TW); const b = zombies.filter(o => alive(o) && o.r === z.r && o !== z && o.x > z.x && o.x - z.x < 20).sort((a, b) => a.x - b.x)[0];
            if (b) { hurt(b, 120 * c.M * n, p); stun(b, 400); } hurt(z, 120 * c.M * n * .5, p); ring(zx(z), zy(z), '#facc15', 60);
        }
    };
    H.adrenaline_horde = { spd(p, n) { const k = zombies.filter(z => alive(z) && z.r === p.r && z.x < 104).length; return Math.min(2.5, Math.pow(1.087, k * n)) / 1; } };
    H.rotary_overdrive = {
        atk(p, n, c, z, kind, now) {
            const s = sub(p, 'ro'); if (s.t !== z.id) { s.t = z.id; s.t0 = now; }
            const extra = Math.min(5 * n, Math.floor((now - s.t0) / 1000) * n); for (let i = 0; i < extra; i++) hurt(z, c.atk * .5, p);
            if (extra && fxOk()) pf(zx(z), zy(z), ['💢'], 1);
        }
    };
    H.sawblade_halo = {
        tick(p, n, c, now, dt) {
            const s = sub(p, 'sh'); s.acc = (s.acc || 0) + dt; if (s.acc < 300) return; const t = s.acc; s.acc = 0;
            const rx = 1.5 * TW;
            zombies.forEach(z => { if (alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) <= rx && Math.hypot((z.x - c.x) / TW, (z.r - p.r) * RH / TW * .6) <= 1.6) hurt(z, 40 * c.M * 3 * n * t / 1000, p); });
            try { if (typeof zShots !== 'undefined' && Array.isArray(zShots)) { const k = zShots.length; for (let i = zShots.length - 1; i >= 0; i--) { const q = zShots[i]; if (q && Number.isFinite(q.x) && Math.abs((q.r != null ? q.r : p.r) - p.r) <= 1 && Math.abs(q.x - c.x) < rx) zShots.splice(i, 1); } } } catch (_) { }
            if (fxOk() && Math.random() < .5) { const a = Math.random() * 6.28; pf(c.x + Math.cos(a) * 9, c.y + Math.sin(a) * 9, ['🪚'], 1); }
        }
    };
    H.homing_spotter = {
        tick(p, n, c, now) {
            const s = sub(p, 'hs'); if (now < (s.next || 0)) return; const t = zombies.filter(alive).sort((a, b) => a.x - b.x)[0]; if (!t) return; s.next = now + 3200 / n;
            spr('🍉', c.x, c.y, zx(t), zy(t), { arc: 30, size: 40 });
            setTimeout(() => { if (G.active()) { splash(t.x, t.r, 1, 9, 140 * c.M * .5, p); hurt(t, 140 * c.M, p); ring(zx(t), zy(t), '#fb7185', 80); } }, 380);
        }
    };
    H.edge_nova = {
        atk(p, n, c, z) {
            const s = sub(p, 'en'); s.k = (s.k || 0) + 1; if (s.k % 4) return;
            for (let i = 0; i < 5 * n; i++) { let d = i % 2 ? 1 : -1, r = p.r; for (let b = 0; b < 3; b++) { r += d; if (r < 0) { r = 1; d = 1; } if (r >= ROWS) { r = ROWS - 2; d = -1; } const t = ahead(p, r - p.r); if (t) hurt(t, 55 * c.M * .6, p); } }
            ring(c.x + 8, c.y, '#a78bfa', 70);
        }
    };
    H.combo_champion = {
        atk(p, n, c, z) {
            const s = sub(p, 'cc'); if (s.t === z.id) s.k = Math.min(20, (s.k || 0) + 1); else { s.t = z.id; s.k = 1; }
            hurt(z, c.atk * .05 * s.k * n, p);
            if (s.k >= 20) { s.k = 0; splash(z.x, z.r, 1, 14, 500 * c.M * n, p); ring(zx(z), zy(z), '#f97316', 120, 2.6); label('COMBO!', zx(z), zy(z) - 8, '#fb923c', 24); }
        }
    };
    H.fan_sweep = {
        atk(p, n, c, z, kind) { [-1, 1].forEach(d => { const t = ahead(p, d); if (t) { hurt(t, c.atk * .8 * n, p); bolt(c.x, c.y, zx(t), zy(t), '#fbbf24'); } }); }
    };
    H.bunker_buster = {
        atk(p, n, c, z) {
            const s = sub(p, 'bb'); s.k = (s.k || 0) + 1;
            const big = z.isBarrel || /barrel|zomboni|gargantuar|fma|boss/.test(z.type || '') || z.isBoss; if (big) hurt(z, c.atk * 1.5 * n, p);
            const tomb = zombies.find(t => (t.isTomb || t.type === 'tomb') && t.r === p.r && t.hp > 0 && t.x >= c.x - 4); if (tomb) tomb.hp -= c.atk * 2.5 * n;
            if (s.k % 5 === 0 && (z.isBoss || HEAVY.test(z.type || '') || z._egBoss)) { stun(z, 600); ring(zx(z), zy(z), '#94a3b8', 60); }
        }
    };
    H.armor_corrosion = {
        atk(p, n, c, z) {
            z._vuln = Math.min(3, (z._vuln || 1) + .2 * n); const cut = z.hp * .12 * (isArmored(z) ? 1 : .3) * n; hurt(z, Math.min(cut, c.atk * 8), p, { pierceVuln: true });
        }
    };
    H.point_blank_blast = {
        tick(p, n, c, now) {
            const s = sub(p, 'pb'); if (now < (s.next || 0)) return; const t = zombies.find(z => alive(z) && z.r === p.r && z.x >= c.x - 3 && z.x - c.x <= 1.5 * TW); if (!t) return;
            s.next = now + 3500 / n; zombies.forEach(z => { if (alive(z) && z.r === p.r && z.x >= c.x - 3 && z.x - c.x <= 2.2 * TW) { hurt(z, 35 * c.M * 6, p); knock(z, 1.5 * TW); } }); ring(c.x + 8, c.y, '#fde68a', 90); pf(c.x + 8, c.y, ['💥', '✨'], 3);
        }
    };

    // ---- B: elemental
    H.ice_sculptor = {
        atk(p, n, c, z) { const s = sub(p, 'is'); s.k = (s.k || 0) + 1; if (s.k % 4) return; freeze(z, 3000); z._egIce = tnow() + 3000; label('❄ BARRICADE', zx(z), zy(z) - 6, '#7dd3fc', 16); }
    };
    H.thermal_shock = {
        atk(p, n, c, z, kind, now) {
            const s = sub(p, 'ts'); s.f = !s.f;
            if (s.f) { // fire
                if (z._chilled > now || (z.frozenUntil || 0) > now) { steam(z, c, n, p); } else burn(z, 30 * c.M, 2000);
            } else { // frost
                if ((z._egBurn && z._egBurn.until > now)) { steam(z, c, n, p); } else { z._chilled = now + 3000; slow(z, .6, 3000); }
            }
        }
    };
    function steam(z, c, n, p) { z._chilled = 0; if (z._egBurn) z._egBurn.until = 0; z.frozenUntil = 0; splash(z.x, z.r, 1, 14, 350 * c.M * n, p); ring(zx(z), zy(z), '#e2e8f0', 130, 2.6); label('STEAM!', zx(z), zy(z) - 8, '#e2e8f0', 20); }
    H.wildfire_spread = {
        atk(p, n, c, z) { burn(z, 65 * c.M * n, 4000, true); }
    };
    H.brittle_shatter = {
        atk(p, n, c, z, kind, now) {
            if (!((z.frozenUntil || 0) > now || (z.slowedUntil || 0) > now || z._chilled > now)) return; if (Math.random() > .3 + .1 * n) return;
            splash(z.x, z.r, 0, 10, 250 * c.M * n, p); [-1, 1].forEach(d => { const t = ahead(p, d); if (t) hurt(t, 125 * c.M * n, p); }); z.frozenUntil = 0; ring(zx(z), zy(z), '#bae6fd', 100, 2.4); label('SHATTER', zx(z), zy(z) - 8, '#bae6fd', 18);
        }
    };
    H.avalanche_ice = {
        atk(p, n, c, z) { zone({ kind: 'ice', r: z.r, x0: z.x - 6, x1: z.x + 6, until: tnow() + 5000, every: 400, fn(o, now) { if (!o._slipAt || now - o._slipAt > 1500) { o._slipAt = now; knock(o, TW); } slow(o, .45, 1200); } }); ring(zx(z), zy(z), '#7dd3fc', 60); }
    };
    H.butter_slick = {
        atk(p, n, c, z, kind, now) {
            const s = sub(p, 'bs'); s.k = (s.k || 0) + 1; if (s.k % 4) return; stun(z, 2500); z._butter = now + 2500;
            zone({ kind: 'butter', r: z.r, x0: z.x - 8, x1: z.x + 8, until: now + 12000, every: 200, once: true, fn(o, nw) { stun(o, 2000); o._butter = nw + 2000; return true; } }); label('🧈', zx(z), zy(z) - 6, '#fde047', 20);
        }
    };
    H.pheromone_cloud = {
        atk(p, n, c, z, kind, now) { if (Math.random() < 1 - Math.pow(.75, n)) { z._conf = now + 4000; label('😵', zx(z), zy(z) - 6, '#f0abfc', 20); } }
    };
    H.shrink_spores = {
        atk(p, n, c, z) { if (z._shrunk) return; z._shrunk = 1; z.maxHp *= .65; z.hp = Math.min(z.hp, z.maxHp); z.hp *= .65; z.damage *= .75; if (z.baseDamage) z.baseDamage *= .75; label('SHRINK', zx(z), zy(z) - 6, '#a3e635', 16); }
    };
    H.magma_trail = {
        kill(p, n, c, z) { zone({ kind: 'magma', r: z.r, x0: z.x, x1: z.x + 2 * TW, until: tnow() + 4000, every: 500, fn(o) { hurt(o, 75 * c.M * n * .5, p); } }); pf(zx(z), zy(z), ['🔥', '🌋'], 3); }
    };
    H.cryo_stasis = {
        tick(p, n, c, now) {
            const s = sub(p, 'cs'); if (now < (s.next || now + 1)) { if (!s.next) s.next = now + 12000 / n; return; } if (!zombies.some(alive)) return; s.next = now + 12000 / n; const cx = Math.min(96, c.x + 2 * TW);
            zombies.forEach(z => { if (alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - cx) < 1.6 * TW) freeze(z, 3500); });
            try { if (typeof zShots !== 'undefined') for (let i = zShots.length - 1; i >= 0; i--) { const q = zShots[i]; if (q && Number.isFinite(q.x) && Math.abs(q.x - cx) < 1.6 * TW) zShots.splice(i, 1); } } catch (_) { }
            ring(cx, c.y, '#67e8f9', 190, 2.2); label('CRYO DOME', cx, c.y - 8, '#67e8f9', 18);
        }
    };
    H.toxic_miasma = {
        tick(p, n, c, now, dt) { zombies.forEach(z => { if (alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) <= 1.5 * TW + 3) { z.hp -= 50 * c.M * n * dt / 1000; z.hitFlash = true; z._egLast = p.id; slow(z, .7, 900); } }); const s = sub(p, 'tm'); if (now > (s.fx || 0) && fxOk()) { s.fx = now + 900; pf(c.x + rr(-8, 8), c.y + rr(-8, 8), ['☣️'], 1); } }
    };
    H.blizzard_superconduct = {
        atk(p, n, c, z) { const was = isSlowed(z); slow(z, 1 - .4 * Math.min(1, n * .8) - .0, 2500); z._chilled = tnow() + 2500; if (was) hurt(z, c.atk * .55 * n, p); }
    };
    H.cauterize_melt = {
        atk(p, n, c, z) { const s = sub(p, 'cm'); s.k = (s.k || 0) + 1; if (s.k % 3) return; splash(z.x, z.r, 1, 10, 250 * c.M * n, p); if (isArmored(z)) hurt(z, c.atk * 2, p); ring(zx(z), zy(z), '#fb923c', 70); }
    };
    H.cyclone_gust = {
        tick(p, n, c, now) {
            const s = sub(p, 'cg'); if (!s.next) s.next = now + 10000 / n; if (now < s.next) return; if (!zombies.some(z => alive(z) && z.r === p.r)) return; s.next = now + 10000 / n;
            zombies.forEach(z => { if (alive(z) && z.r === p.r) { if (z.flying) { z.x = Math.min(112, z.x + 40); z.hp -= z.maxHp * .35; } else knock(z, 1.5 * TW); } }); ring(c.x + 20, c.y, '#a5f3fc', 160, 2.4); label('🌪️', c.x + 20, c.y - 8, '#fff', 24);
        }
    };

    // ---- C: defense / traps / explosive
    H.reactive_era = {
        hit(p, n, c, d, now) {
            const s = sub(p, 're'); s.acc = (s.acc || 0) + d; s.cd = s.cd || 0;
            if (now >= s.cd && (s.acc >= p.maxHp * .25 || d >= 250)) { s.acc = 0; s.cd = now + 1500; splash(c.x, p.r, 1, 1.6 * TW, 450 * c.M * n, p, z => stun(z, 2000)); ring(c.x, c.y, '#f97316', 150, 2.6); label('C4!', c.x, c.y - 10, '#fb923c', 22); }
        }
    };
    H.gravity_well = {
        tick(p, n, c, now) {
            const s = sub(p, 'gw'); if (now < (s.next || 0)) return; s.next = now + 700;
            zombies.forEach(z => { if (alive(z) && Math.abs(z.r - p.r) === 1 && Math.abs(z.x - c.x) < 2.5 * TW + 6 + 2 * n && !z.isBoss && !z.stationary) { z.r = p.r; } });
            if (fxOk() && Math.random() < .3) ring(c.x, c.y, '#7c3aed', 70, 1.8);
        }
    };
    H.phalanx_link = {
        tick(p, n, c, now) {
            const grp = plants.filter(q => q.type === p.type && q.c === p.c && Math.abs(q.r - p.r) === 1 && q.hp > 0); if (!grp.length) return;
            const all = [p, ...grp]; const s = all.reduce((a, q) => a + q.hp / q.maxHp, 0) / all.length; if (p.id > Math.min(...grp.map(q => q.id))) return;
            all.forEach(q => { q.hp = Math.min(q.maxHp, Math.max(1, q.maxHp * s)); if (q._eg) q._egHp = q.hp; });
        }, hit(p, n, c, d) { if (plants.some(q => q.type === p.type && q.c === p.c && Math.abs(q.r - p.r) === 1)) { p.hp = Math.min(p.maxHp, p.hp + d * .25 * Math.min(2, n)); } }
    };
    H.stasis_shell = {
        tick(p, n, c, now, dt) {
            const s = sub(p, 'ss'), cap = p.maxHp * .35 * n; if (s.sh == null) s.sh = cap; s.sh = Math.min(cap, s.sh + p.maxHp * .06 * dt / 1000);
            const buf = p.maxHp; if (s.sh > 0 && p.hp < buf + s.sh && p.hp >= buf * .0) { /* shield is implemented as an HP overflow */ }
            p._egShield = s.sh;
        }
    };
    H.chameleon_cloak = { tick() { } };
    H.pinball_thorns = {
        tick(p, n, c, now, dt) { zombies.forEach(z => { if (alive(z) && z.eating && z.r === p.r && Math.abs(z.x - c.x) < 9) { z.hp -= 95 * c.M * n * dt / 1000; z.hitFlash = true; z._egLast = p.id; } }); },
        hit(p, n, c, d, now) {
            const s = sub(p, 'pt'); s.k = (s.k || 0) + 1; if (s.k % 3) return; const z = zombies.find(o => alive(o) && o.eating && o.r === p.r && Math.abs(o.x - c.x) < 11); if (!z) return;
            const nr = p.r + (p.r === 0 ? 1 : p.r === ROWS - 1 ? -1 : (Math.random() < .5 ? -1 : 1)); z.r = nr; z.eating = false; splash(z.x, z.r, 0, 10, 150 * c.M * n, p); ring(zx(z), zy(z), '#f43f5e', 70);
        }
    };
    H.quantum_echo = {
        dep(p, n, c) { echo(p, n, c); }, dead(p, n, c) { echo(p, n, c); }
    };
    function echo(p, n, c) { for (let i = 0; i < n; i++) { const e = empties(p.r); if (!e.length) return; const col = e[(Math.random() * e.length) | 0]; clone(p, p.r, col, 12000, p.level); } }
    H.cluster_bomb = {
        kill(p, n, c, z) {
            for (let i = 0; i < 3 * n; i++) { const dx = (i % 3 - 1) * TW * 1.1 + rr(-3, 3), dr = i % 2 ? 1 : -1; const bx = z.x + dx, br = Math.max(0, Math.min(ROWS - 1, z.r + (i % 3 === 1 ? 0 : dr))); setTimeout(() => { if (!G.active()) return; splash(bx, br, 0, 9, 250 * c.M, p); ring(bx + 3, (br + .5) * RH, '#fb7185', 60); pf(bx + 3, (br + .5) * RH, ['🍒', '💥'], 2); }, 120 + i * 90); }
        }
    };
    H.diamond_plating = {
        tick(p, n, c, now, dt) { const s = sub(p, 'dp'); heal(p, 45 * c.M * n * dt / 1000); if (!s.t) s.t = now; if (now - s.t >= 18000) { s.t = now; s.ch = Math.min(3, (s.ch || 0) + 1); label('💠', c.x, c.y - 8, '#67e8f9', 18); } }
    };
    H.caltrop_grid = {
        tick(p, n, c, now, dt) {
            zombies.forEach(z => { if (!alive(z)) return; const dc = Math.abs(Math.floor(z.x / TW) - p.c), dr = Math.abs(z.r - p.r); if ((dr === 0 && dc <= 1) || (dc === 0 && dr <= 1)) { z.hp -= 55 * c.M * n * dt / 1000; z._egLast = p.id; if (z.isBarrel || /zomboni|barrel/.test(z.type)) z.hp = 0; } });
        }
    };
    H.trapdoor_maw = {
        tick(p, n, c, now, dt) {
            const s = sub(p, 'tmw'); if (!s.next) s.next = now + 6000 / n; if (s.z) { const z = s.z; if (!alive(z) || now > s.end) { z.offY = 0; s.z = null; } else { z.hp -= 240 * c.M * n * dt / 1000; z._egLast = p.id; z.stunnedUntil = now + 300; } return; }
            if (now < s.next) return; const z = zombies.find(o => alive(o) && o.r === p.r && Math.abs(o.x - c.x) <= 1.5 * TW + 2 && o.x >= c.x - 4 && !o.isBoss); if (!z) return; s.next = now + 14000 / n; s.z = z; s.end = now + 3000; z.offY = .55; label('🕳️ CHOMP', zx(z), zy(z) - 6, '#a78bfa', 18);
        }
    };
    H.phoenix_rekindle = { /* fatal-damage interception handled in G.fatal */ };
    H.obsidian_core = {
        tick(p, n, c, now, dt) {
            zombies.forEach(z => { if (alive(z) && z.eating && z.r === p.r && Math.abs(z.x - c.x) < 10) { z.hp -= 85 * c.M * n * dt / 1000; z._egLast = p.id; } });
            projectiles.forEach(q => { if (q && q.r === p.r && !q._egObs && Math.abs((q.x || 0) - c.x) < 4) { q._egObs = 1; q.dmgMul = (q.dmgMul || 1) * (1 + .3 * n); } });
        }
    };
    H.rail_tether = {
        tick(p, n, c, now, dt) {
            const same = plants.filter(q => q.type === p.type && q.r === p.r && q.c > p.c && q.hp > 0).sort((a, b) => a.c - b.c)[0]; if (!same) return; const x0 = c.x, x1 = px(same);
            zombies.forEach(z => { if (alive(z) && z.r === p.r && z.x >= x0 && z.x <= x1) { z.hp -= 90 * c.M * n * dt / 1000; z._egLast = p.id; z.hitFlash = true; } });
            const s = sub(p, 'rt'); if (now > (s.fx || 0)) { s.fx = now + 700; bolt(x0, c.y, x1, c.y, '#38bdf8'); }
        }
    };
    H.pogo_stomp = {
        tick(p, n, c, now) {
            const s = sub(p, 'ps'); if (!s.next) s.next = now + 8000 / n; if (now < s.next) return; const near = zombies.filter(z => alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) <= 2 * TW + 4); if (!near.length) return; s.next = now + 8000 / n;
            const best = near.map(z => ({ z, k: near.filter(o => Math.abs(o.x - z.x) < 9 && Math.abs(o.r - z.r) <= 1).length })).sort((a, b) => b.k - a.k)[0].z;
            spr('🦘', c.x, c.y, zx(best), zy(best), { arc: 35, size: 40 }); setTimeout(() => { if (!G.active()) return; splash(best.x, best.r, 1, 10, 350 * c.M * n, p, z => stun(z, 1500)); ring(zx(best), zy(best), '#f59e0b', 120, 2.4); }, 350);
        }
    };
    H.gargoyle_fortress = {
        tick(p, n, c, now) { const s = sub(p, 'gf'); if (!s.next) s.next = now + 6000; if (now < s.next) return; s.next = now + 6000; let hit = false; zombies.forEach(z => { if (alive(z) && z.r === p.r && z.eating && Math.abs(z.x - c.x) < 14) { knock(z, TW); hit = true; } }); if (hit) ring(c.x, c.y, '#94a3b8', 90); }
    };

    // ---- D: economy / summon / aura
    H.mutagen_photo = {
        killNear(p, n, c, z) { const s = sub(p, 'mp'); s.k = (s.k || 0) + 1; if (s.k % 3 === 0) { G.mutagen(n); label('+' + n + '🧬', c.x, c.y - 8, '#4ade80', 18); } }
    };
    H.mitosis_budding = {
        kill(p, n, c) { const s = sub(p, 'mb'); s.k = (s.k || 0) + 1; if (s.k % 12 === 0) { for (let i = 0; i < n; i++) { const a = adjEmpty(p); if (!a.length) break; const [r, cc] = a[(Math.random() * a.length) | 0]; clone(p, r, cc, 15000, Math.max(1, p.level - 1)); } } }
    };
    H.symbiotic_aura = { /* handled in boosts */ };
    H.necro_golem = {
        kill(p, n, c) { const s = sub(p, 'ng'); s.k = (s.k || 0) + 1; if (s.k % 15 === 0) for (let i = 0; i < n; i++) golem(p, c); }
    };
    function golem(p, c) {
        const g = { r: p.r, x: px(p) + 4, hp: 2400 * c.M, max: 2400 * c.M, M: c.M, el: null }; G.golems.push(g);
        const lay = document.getElementById('eg-fx-layer'); if (lay) { const e = document.createElement('div'); e.className = 'eg-golem'; e.textContent = '🗿'; lay.appendChild(e); g.el = e; }
        label('GOLEM!', g.x, (g.r + .5) * RH - 6, '#a8a29e', 18);
    }
    H.solar_battery = {
        tick(p, n, c, now, dt) { const s = sub(p, 'sb'); s.ch = Math.min(100, (s.ch || 0) + dt / 250 * (1 + (zombies.some(z => alive(z) && z.r === p.r) ? 1 : 0))); }
    };
    H.mycelial_hivemind = {};
    H.quantum_relay = {};
    H.bounty_spore = {
        atk(p, n, c, z) { z._egTag = (z._egTag || 0) + 0 || n; }
    };
    H.vampiric_roots = {
        tick(p, n, c, now, dt) {
            let drained = 0; zombies.forEach(z => { if (alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) <= 2 * TW + 3) { const d = Math.min(z.hp, 30 * c.M * n * dt / 1000); z.hp -= d; z._egLast = p.id; drained += d; } });
            if (drained) { heal(p, drained); const s = sub(p, 'vr'); s.d = (s.d || 0) + drained; while (s.d >= 150) { s.d -= 150; G.mutagen(2); } }
        }
    };
    H.auto_capacitor = {
        tick(p, n, c, now) { const s = sub(p, 'ac'); if (!s.next) s.next = now + 28000 / n; if (now < s.next) return; if (!zombies.some(alive)) return; s.next = now + 28000 / n; if (G.freeUltimate) G.freeUltimate(p); }
    };
    H.blinding_flare = {
        tick(p, n, c, now) { const s = sub(p, 'bf'); if (!s.next) s.next = now + 14000 / n; if (now < s.next) return; if (!zombies.some(z => alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) < 2 * TW)) return; s.next = now + 14000 / n; zombies.forEach(z => { if (alive(z) && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) <= 1.6 * TW + 3) stun(z, 2000); }); ring(c.x, c.y, '#fde047', 130, 2.6); G.flash && G.flash('#fde047'); }
    };
    H.twin_bioreactor = {};
    H.astral_siphon = {
        kill(p, n, c) { const s = sub(p, 'as'); s.k = (s.k || 0) + 1; if (s.k % 25 === 0 && G.bean) { G.bean(n); label('+🫘', c.x, c.y - 8, '#4ade80', 20); } }
    };
    H.gyro_focus = {
        atk(p, n, c, z) { const s = sub(p, 'gy'); if (s.focus) return; [-1, 1].forEach(d => { const t = ahead(p, d); if (t) { hurt(t, c.atk * .8, p); bolt(c.x, c.y, zx(t), zy(t), '#38bdf8'); } }); }
    };
    H.magnetic_shredder = {
        tick(p, n, c, now) {
            const s = sub(p, 'ms'); if (now < (s.next || 0)) return; const t = zombies.find(z => alive(z) && isArmored(z) && !z._egStrip && Math.abs(z.r - p.r) <= 1 && Math.abs(z.x - c.x) <= 2.5 * TW + 4); if (!t) return; s.next = now + 900; t._egStrip = 1;
            G.mutagen(2); const o = nearTo(t, 1, 40)[0] || t; hurt(t, 220 * c.M * n * .5, p); hurt(o, 220 * c.M * n, p); spr('🔩', zx(t), zy(t), zx(o), zy(o), { size: 30, spin: 360 }); label('+2🧬', c.x, c.y - 8, '#4ade80', 16);
        }
    };
    H.harmonic_shield = { /* handled in G.afterDamage */ };
    H.tailwind_accel = {
        tick(p, n, c) { projectiles.forEach(q => { if (q && q.r === p.r && !q._egTw && Math.abs((q.x || 0) - c.x) < 14) { q._egTw = 1; if (q.speed) q.speed *= 1 + .75 * n; q.dmgMul = (q.dmgMul || 1) * (1 + .25 * n); } }); }
    };
    H.hallowed_lane = {
        tick(p) { zombies.forEach(z => { if ((z.isTomb || z.type === 'tomb') && z.r === p.r && z.hp > 0) z.hp = 0; }); }
    };

    // ------------------------------------------------------------------ plant-level drivers
    G.active = () => !!window.__ENDLESS;
    G.abilitiesOf = abilitiesOf; G.archOf = archOf; G.list = LIST; G.by = BY; G.H = H; G.count = has; G.counts = counts;

    // attack-speed multiplier contributions, computed once per tick
    function computeBoosts(now) {
        const b = G.boost; b.clear(); const add = (q, v) => b.set(q.id, (b.get(q.id) || 0) + v);
        const real = plants.filter(q => q.hp > 0 && q.type !== 'tileturnip');
        real.forEach(q => {
            const sy = has(q, 'symbiotic_aura');
            if (sy) real.forEach(o => { if (o !== q && Math.abs(o.r - q.r) + Math.abs(o.c - q.c) === 1) add(o, .22 * sy); });
            const tw = has(q, 'twin_bioreactor');
            if (tw) real.filter(o => o !== q && o.r === q.r).sort((a, c) => Math.abs(a.c - q.c) - Math.abs(c.c - q.c)).slice(0, 2).forEach(o => { add(o, .28 * tw); if (G.fxN < 12 && Math.random() < .05) bolt(px(q), py(q), px(o), py(o), '#fde047'); });
            if (has(q, 'gyro_focus') && q._eg && q._eg.a.gy && q._eg.a.gy.focus) add(q, .65);
            if (q._egHarm && q._egHarm.until > now) add(q, q._egHarm.v);
        });
    }
    function speedMul(p) {
        let m = 1 + (G.boost.get(p.id) || 0); const a = has(p, 'adrenaline_horde'); if (a) m *= H.adrenaline_horde.spd(p, a);
        return Math.min(4, m);
    }
    G.speedMul = speedMul;

    function safe(fn, tag) { try { return fn(); } catch (e) { if (G.errors.length < 40) G.errors.push(tag + ': ' + (e && e.message)); } }
    function runList(p, fnName, a, b, c2, d) {
        const cs = counts(p); if (!cs) return; const cx = ctx(p);
        for (const id in cs) { const h = H[id]; if (h && h[fnName]) safe(() => h[fnName](p, cs[id], cx, a, b, c2, d), id + '.' + fnName); }
    }
    function pulse(p, now, dmgToo) {
        const z = targetOf(p); if (!z) return; const c = ctx(p), s = st(p); s.hit++;
        if (dmgToo) { hurt(z, c.atk, p); spr(PLANT_EMO(p), c.x, c.y, zx(z), zy(z), { size: 30 }); }
        runList(p, 'atk', z, 'pulse', now);
    }
    const PLANT_EMO = p => (PLANT_TYPES[p.type] && PLANT_TYPES[p.type].emoji) || '✨';

    // per-tick driver for one plant (or totem). Called by the splicer after updateGame.
    G.tickPlant = function (p, now, dt) {
        const cs = counts(p); const s = st(p);
        if (p._egLA == null) p._egLA = p.lastActionTime;
        const arch = archOf(p.type);
        if (!cs) { p._egLA = p.lastActionTime; return; }
        const sp = speedMul(p);
        // ---- attack detection / synthetic pulses
        const attacker = arch === 'SHOOTER' || arch === 'LOBBER' || arch === 'MELEE_TRAP';
        const hasAtk = Object.keys(cs).some(id => H[id] && H[id].atk);
        if (attacker) {
            if (p.lastActionTime > p._egLA + 1) { p._egLA = p.lastActionTime; s.atkAt = now; const z = targetOf(p); if (z) { s.hit++; runList(p, 'atk', z, 'atk', now); } }
            else if (hasAtk && now - (s.atkAt || 0) > 3600 && now >= (s.pulseAt || 0) && targetOf(p)) { s.pulseAt = now + 2600 / sp; pulse(p, now, true); }
        } else if (arch === 'ECON_SUPPORT') {
            if (now >= (s.pulseAt || 0)) { if (targetOf(p)) { s.pulseAt = now + 2200 / sp; pulse(p, now, true); } else s.pulseAt = now + 400; }
        } else if (arch === 'WALL_TANK') {
            const near = zombies.some(z => alive(z) && z.r === p.r && z.x >= px(p) - 4 && z.x - px(p) <= 2.5 * TW);
            if (near && now >= (s.pulseAt || 0)) { s.pulseAt = now + 2500 / sp; pulse(p, now, true); }
        }
        // ---- attack-speed boost: advance the cooldown clock
        if (sp > 1.001 && attacker && dt > 0) { p.lastActionTime -= dt * (sp - 1); p._egLA = p.lastActionTime; }
        runList(p, 'tick', now, dt);
    };
    // bitten / damaged
    G.onDamaged = function (p, d, now) {
        const arch = archOf(p.type);
        if (arch === 'WALL_TANK') { const s = st(p); if (now >= (s.bitePulse || 0) && has(p, 'tesla_arc') + Object.keys(counts(p) || {}).length > 0) { s.bitePulse = now + 700; pulse(p, now, true); } }
        runList(p, 'hit', d, now);
        // harmonic shield: nearby front-row plants share damage
        plants.forEach(q => { const hs = has(q, 'harmonic_shield'); if (!hs || q === p || q.r !== p.r || p.c < q.c) return; const take = Math.min(d, d * .35 * Math.min(2, hs)); p.hp = Math.min(p.maxHp, p.hp + take); if (p._eg) p._egHp = p.hp; q._egHarm = { v: .2 * hs, until: now + 5000 }; });
    };
    G.onDeploy = p => { st(p).hit = 0; runList(p, 'dep'); };
    G.onDead = p => { runList(p, 'dead'); };
    G.onKill = function (z, killer, now) {
        // kills near any plant with the economy trigger
        plants.forEach(q => { const n = has(q, 'mutagen_photo'); if (n && Math.abs(q.r - z.r) <= 1 && Math.abs(px(q) - z.x) <= 1.5 * TW + 3) safe(() => H.mutagen_photo.killNear(q, n, ctx(q), z), 'mutagen_photo'); });
        if (killer) { st(killer).kills++; runList(killer, 'kill', z); }
        if (z._egTag) { G.mutagen(3 * z._egTag); const low = plantsOfRow(z.r).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (low) { heal(low, 30 * M(killer ? killer.level : 1)); } label('+3🧬', zx(z), zy(z) - 6, '#facc15', 16); }
    };
    // click-active abilities
    G.click = function (p) {
        const now = tnow();
        if (has(p, 'solar_battery')) { const s = sub(p, 'sb'); if ((s.ch || 0) >= 100 && now >= (s.cd || 0)) { s.ch = 0; s.cd = now + 25000; G.mutagen(12 * has(p, 'solar_battery')); plantsOfRow(p.r).forEach(q => heal(q, q.maxHp * .25)); ring(px(p), py(p), '#fde047', 140, 2.4); label('+12🧬', px(p), py(p) - 10, '#4ade80', 22); return true; } }
        if (has(p, 'gyro_focus')) { const s = sub(p, 'gy'); s.focus = !s.focus; label(s.focus ? 'FOCUS +65%' : 'WIDE SPREAD', px(p), py(p) - 10, '#38bdf8', 16); ring(px(p), py(p), '#38bdf8', 90); return true; }
        return false;
    };
    G.clickable = p => (has(p, 'solar_battery') && (sub(p, 'sb').ch || 0) >= 100 && tnow() >= (sub(p, 'sb').cd || 0)) ? 'ready' : (has(p, 'gyro_focus') ? 'gyro' : (has(p, 'solar_battery') ? 'charging' : null));
    // plant-food ultimate hook (called by the splicer when triggerPlantSuperAbility fires)
    G.onUltimate = function (p, now, mini) {
        const hv = has(p, 'mycelial_hivemind');
        if (hv && !mini) plants.forEach(q => { if (q !== p && q.type === p.type && q.hp > 0) { const c = ctx(q); const dm = 350 * c.M * .45 * hv; zombies.forEach(z => { if (alive(z) && Math.abs(z.r - q.r) <= 1) hurt(z, dm, q); }); ring(px(q), py(q), '#a78bfa', 120, 2.2); } });
        plants.forEach(q => { const n = has(q, 'quantum_relay'); if (n && powered(p)) { const s = sub(q, 'qr'); s.b = Math.min(2, (s.b || 0) + .08 * n); label('+8%', px(q), py(q) - 8, '#c084fc', 14); } });
    };
    // fatal damage interception (runs after the engine already removed the plant).
    // returns true when the plant was saved/resurrected (caller re-adds it).
    G.fatal = function (p, now) {
        const s = st(p), c = ctx(p), cs = counts(p); if (!cs) return false;
        const attackers = () => zombies.filter(z => alive(z) && z.r === p.r && Math.abs(z.x - c.x) < 14);
        if (cs.chameleon_cloak) { p.hp = Math.max(p.hp, p.maxHp * .5); return true; }
        const ss = sub(p, 'ss'); if (cs.stasis_shell && (ss.sh || 0) > p.maxHp * .05) { ss.sh = 0; p.hp = Math.max(1, p.maxHp * .25); attackers().forEach(z => stun(z, 3000)); ring(c.x, c.y, '#67e8f9', 130, 2.4); label('NEGATED', c.x, c.y - 10, '#67e8f9', 18); return true; }
        const dp = sub(p, 'dp'); if (cs.diamond_plating && (dp.ch || 0) > 0) { dp.ch--; p.hp = Math.max(1, p.maxHp * .3); attackers().forEach(z => stun(z, 1500)); label('IMMUNE', c.x, c.y - 10, '#67e8f9', 18); return true; }
        if (cs.phoenix_rekindle && !s.phx) {
            s.phx = true; const n = cs.phoenix_rekindle; splash(c.x, p.r, 1, 1.6 * TW, 800 * c.M * n, p); ring(c.x, c.y, '#fb923c', 170, 2.8); label('PHOENIX!', c.x, c.y - 10, '#fb923c', 22);
            G.respawn && G.respawn(p, 8000); return false;
        }
        return false;
    };
    // pre-pass before the engine tick: heavy smashers adjacent to a shielded plant get stunned
    G.pre = function (now) {
        plants.forEach(p => { if (p.hp <= 0 || p.type === 'tileturnip') return; const cs = counts(p); if (!cs) return; if (!(cs.stasis_shell || cs.diamond_plating || cs.chameleon_cloak)) return;
            const hv = zombies.find(z => alive(z) && z.eating && z.r === p.r && Math.abs(z.x - px(p)) < 12 && HEAVY.test(z.type || ''));
            if (!hv) return; const s = sub(p, 'ss'), d = sub(p, 'dp');
            if (cs.stasis_shell && (s.sh || 0) > p.maxHp * .05) { s.sh = 0; stun(hv, 3000); label('NEGATED', px(p), py(p) - 10, '#67e8f9', 16); }
            else if (cs.diamond_plating && (d.ch || 0) > 0) { d.ch--; stun(hv, 2000); label('IMMUNE', px(p), py(p) - 10, '#67e8f9', 16); }
        });
        // shields behave as an HP overflow so ordinary bites are absorbed first
        plants.forEach(p => { if (p._egShield > 0 && p.hp > 0 && p.hp <= p.maxHp + 1) { /* applied post-tick */ } });
    };

    // global system tick: zones, DoTs, confusion, golems, tombstones in hallowed lanes, caltrops etc.
    G.tickWorld = function (now, dt) {
        G.fxN = 0;
        computeBoosts(now);
        // burns
        zombies.forEach(z => {
            const b = z._egBurn;
            if (b && b.until > now && alive(z)) {
                z.hp -= b.dps * dt / 1000; z.hitFlash = z.hitFlash || (now % 400 < 60);
                if (b.wild && now >= b.next) { b.next = now + 1000; zombies.forEach(o => { if (o !== z && alive(o) && o.r === z.r && Math.abs(o.x - z.x) < 7 && !(o._egBurn && o._egBurn.until > now)) burn(o, b.dps, 3500, true); }); }
            }
            if (z._egIce && z._egIce > now && (z.frozenUntil || 0) > now) {
                zombies.forEach(o => { if (o !== z && alive(o) && o.r === z.r && o.x > z.x && o.x < z.x + 8) o.x = z.x + 8; });
            }
            if (z._conf && z._conf > now && alive(z)) {
                z.x = Math.min(104, z.x + .35); const t = zombies.find(o => o !== z && alive(o) && o.r === z.r && o.x > z.x && o.x - z.x < 9);
                if (t && now >= (z._confAt || 0)) { z._confAt = now + 500; hurt(t, Math.max(8, (z.damage || 20) * .8), null); z.hitFlash = true; }
                z.eating = false; if (z.speed > 0) { z._spd = z.speed; }
            }
        });
        // zones
        for (let i = G.zones.length - 1; i >= 0; i--) {
            const zn = G.zones[i]; if (now > zn.until) { G.zones.splice(i, 1); continue; }
            if (now < zn.next) continue; zn.next = now + (zn.every || 400);
            for (const z of zombies) { if (alive(z) && z.r === zn.r && z.x >= zn.x0 && z.x <= zn.x1) { const r = zn.fn(z, now); if (zn.once && r) { G.zones.splice(i, 1); break; } } }
            if (zn.kind === 'magma' && fxOk() && Math.random() < .4) pf((zn.x0 + zn.x1) / 2 + 3, (zn.r + .5) * RH, ['🔥'], 1);
        }
        // golems
        for (let i = G.golems.length - 1; i >= 0; i--) {
            const g = G.golems[i]; g.x += .12 * (dt / 50);
            zombies.forEach(z => { if (alive(z) && z.r === g.r && Math.abs(z.x - g.x) < 5) { hurt(z, 120 * g.M * dt / 1000, null); g.hp -= (z.damage || 20) * dt / 1000 * .6; } });
            if (g.el) { g.el.style.left = g.x + '%'; g.el.style.top = g.r * RH + '%'; }
            if (g.hp <= 0 || g.x > 106) { if (g.el) g.el.remove(); G.golems.splice(i, 1); }
        }
        // totems (instant-bomb lingering pulses)
        for (let i = G.totems.length - 1; i >= 0; i--) {
            const t = G.totems[i]; if (now > t.until) { G.totems.splice(i, 1); continue; }
            if (t.pulses.length && now >= t.pulses[0]) { t.pulses.shift(); pulse(t, now, true); ring(px(t), py(t), '#a78bfa', 80); }
        }
    };
    G.addTotem = function (key, level, r, c) {
        const now = tnow(), t = { id: 'tot' + Math.random(), type: key, level, r, c, hp: 1, maxHp: 1, _totem: true, until: now + 6000, pulses: [now + 2000, now + 4200], lastActionTime: now };
        G.totems.push(t); st(t); // immediate full-scale detonation pulse (3x3 / full lane)
        const cs = counts(t); if (cs) { const cx = ctx(t); cx.atk *= 1; const z = zombies.filter(alive).filter(z => Math.abs(z.r - r) <= 1).sort((a, b) => Math.abs(a.x - px(t)) - Math.abs(b.x - px(t)))[0]; if (z) { hurt(z, cx.atk, t); runList(t, 'atk', z, 'pulse', now); } }
        return t;
    };
    G.reset = function () { G.zones.length = 0; G.golems.forEach(g => g.el && g.el.remove()); G.golems.length = 0; G.totems.length = 0; G.boost.clear(); };
    G.stageReset = function () {
        G.zones.length = 0; G.golems.forEach(g => g.el && g.el.remove()); G.golems.length = 0; G.totems.length = 0;
        plants.forEach(p => { if (p._eg) { p._eg.phx = false; const q = p._eg.a.qr; if (q) q.b = 0; const d = p._eg.a.dp; if (d) d.ch = 0; } });
    };
    G.relicBonusDmg = p => { const q = p._eg && p._eg.a.qr; return q ? q.b || 0 : 0; };
    window.EGA = G;
})();
