/* Endless Gene Splicer — visual + sound effects (window.EGFX).
   Purely cosmetic: every call is wrapped by the caller, so a failure here can never break the game. */
(function () {
    'use strict';
    const FX = window.EGFX = {};
    const $ = id => document.getElementById(id);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const reduce = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
    let live = 0; const MAXLIVE0 = 260;
    // Adaptive quality: a cheap frame-time monitor scales particle counts down when the device struggles and
    // back up when it recovers, so effects stay as rich as the machine allows without ever freezing the game.
    let Q = 1, ema = 16.7, lastT = 0, monOn = false;
    function monitor(ts) {
        if (lastT) { const d = Math.min(120, ts - lastT); ema += (d - ema) * .06; const tgt = ema > 38 ? .25 : ema > 30 ? .45 : ema > 24 ? .7 : 1; Q += (tgt - Q) * (tgt < Q ? .25 : .03); }
        lastT = ts; requestAnimationFrame(monitor);
    }
    function startMon() { if (!monOn) { monOn = true; requestAnimationFrame(monitor); } }
    FX.quality = () => Q;
    const cnt = n => Math.max(1, Math.round(n * Q * Math.max(.35, 1 - live / 300)));   // fewer new particles while many are already alive
    // create big batches over a few frames instead of all at once (avoids a single long frame)
    function chunked(n, fn) { let i = 0; (function step() { const end = Math.min(n, i + 14); for (; i < end; i++) fn(i); if (i < n) setTimeout(step, 16); })(); }
    const maxLive = () => Math.round(MAXLIVE0 * Math.max(.4, Q));
    const TIER_COL = ['#cd7f32', '#cbd5e1', '#fbbf24', '#22d3ee', '#a855f7'];
    const tierIdx = L => L >= 11 ? 4 : L >= 8 ? 3 : L >= 5 ? 2 : L >= 3 ? 1 : 0;
    const CAT_COL = { A: '#fb7185', B: '#38bdf8', C: '#fbbf24', D: '#4ade80' };

    // ------------------------------------------------------------------ sounds
    (function sounds() {
        try {
            if (typeof SFX === 'undefined' || typeof tn !== 'function' || typeof nz !== 'function') return;
            const r = (a, b) => a + Math.random() * (b - a);
            const chord = (fs, dur, o) => fs.forEach((f, i) => tn(f, dur, Object.assign({ delay: (o && o.step || .06) * i, type: 'triangle', vol: .14 }, o)));
            SFX.eg_merge = () => { chord([392, 523, 659, 784, 1047], .32, { step: .055, vol: .16 }); tn(98, .4, { to: 196, type: 'sawtooth', lp: 600, vol: .2 }); nz(.3, { ft: 'highpass', f1: 5000, vol: .07, delay: .22 }); [2093, 2637, 3136].forEach((f, i) => tn(f, .25, { delay: .3 + i * .05, vol: .045 })); };
            SFX.eg_merge_big = () => { nz(.7, { ft: 'lowpass', f1: 1800, f2: 80, vol: .4 }); tn(70, .6, { to: 32, vol: .5 }); chord([262, 330, 392, 523, 659, 784, 1047], .5, { step: .07, vol: .17 }); chord([1319, 1568, 2093, 2637], .45, { step: .06, delay: .5, vol: .06, type: 'sine' }); nz(.5, { ft: 'highpass', f1: 6000, vol: .1, delay: .4 }); };
            SFX.eg_dna = () => { for (let i = 0; i < 8; i++) tn(r(450, 1500), .09, { to: r(700, 1900), delay: i * .045, vol: .085 }); chord([880, 1175, 1568], .35, { step: .09, delay: .35, vol: .08, type: 'sine' }); };
            SFX.eg_graft = () => { tn(180, .5, { to: 1300, type: 'sawtooth', lp: 2600, vol: .1 }); nz(.3, { ft: 'bandpass', f1: 1500, f2: 4000, vol: .12 }); chord([1047, 1319, 1568, 2093], .4, { step: .07, delay: .4, vol: .09, type: 'sine' }); tn(110, .5, { to: 60, vol: .3, delay: .38 }); };
            SFX.eg_drop = () => { chord([784, 988, 1319, 1760], .22, { step: .055, vol: .12 }); nz(.18, { ft: 'highpass', f1: 6000, vol: .07, delay: .1 }); };
            SFX.eg_land = () => { tn(1319, .12, { type: 'sine', vol: .1 }); tn(1976, .25, { delay: .06, type: 'sine', vol: .08 }); nz(.12, { ft: 'highpass', f1: 5500, vol: .06 }); };
            SFX.eg_newspecies = () => { chord([523, 659, 784, 1047, 784, 1047, 1319, 1568], .3, { step: .09, type: 'square', lp: 2500, vol: .09 }); chord([523, 659, 784, 1047], 1, { delay: .75, step: .02, vol: .12 }); nz(.5, { ft: 'highpass', f1: 5000, vol: .08, delay: .75 }); };
            SFX.eg_stage = () => { chord([392, 523, 659, 784, 1047, 1319], .4, { step: .1, type: 'square', lp: 2600, vol: .085 }); chord([523, 659, 784, 1047], 1.2, { delay: .7, step: .02, vol: .13 }); tn(65, .9, { to: 55, vol: .3, delay: .7 }); };
            SFX.eg_relic = () => { tn(110, 1.6, { to: 96, type: 'sine', vol: .34 }); tn(220, 1.3, { to: 192, type: 'sine', vol: .12 }); nz(.9, { ft: 'bandpass', f1: 900, f2: 300, vol: .1 }); chord([784, 988, 1175, 1568], .6, { step: .08, delay: .3, vol: .1, type: 'sine' }); };
            SFX.eg_reroll = () => { for (let i = 0; i < 7; i++) { nz(.035, { ft: 'bandpass', f1: r(1500, 3200), q: 2, vol: .2, delay: i * .05 }); tn(r(200, 420), .05, { to: 120, type: 'square', lp: 900, vol: .06, delay: i * .05 }); } tn(660, .18, { delay: .38, type: 'triangle', vol: .13 }); };
            SFX.eg_wave = () => { tn(78, .26, { to: 40, vol: .42 }); tn(78, .26, { to: 40, vol: .42, delay: .22 }); tn(190, .7, { to: 420, type: 'sawtooth', lp: 700, vol: .1, delay: .32 }); };
            SFX.eg_mut = () => { for (let i = 0; i < 4; i++) tn(r(700, 1300), .07, { to: r(900, 1700), delay: i * .04, vol: .07 }); };
            SFX.eg_spend = () => { tn(520, .12, { to: 260, type: 'triangle', vol: .1 }); };
            SFX.eg_deploy = () => { tn(220, .12, { to: 120, vol: .22 }); tn(880, .1, { delay: .04, type: 'triangle', vol: .07 }); nz(.1, { ft: 'lowpass', f1: 800, vol: .12 }); };
            SFX.eg_modal = () => { tn(520, .12, { to: 780, type: 'sine', vol: .08 }); };
        } catch (_) { }
    })();
    const snd = (n, a) => { try { playSound(n, a); } catch (_) { } };

    // ------------------------------------------------------------------ primitives
    function layer() {
        let l = $('egfx-screen');
        if (!l) { l = document.createElement('div'); l.id = 'egfx-screen'; document.body.appendChild(l); }
        return l;
    }
    function lawnPt(xp, yp) {
        const lay = $('eg-fx-layer') || $('lawn-wrap'); if (!lay) return [innerWidth / 2, innerHeight / 2];
        const r = lay.getBoundingClientRect(); return [r.left + xp / 100 * r.width, r.top + yp / 100 * r.height];
    }
    function rectOf(el) { try { const r = el.getBoundingClientRect(); if (r.width || r.height) return r; } catch (_) { } return null; }
    function centre(el) { const r = rectOf(el); return r ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, innerHeight / 2]; }
    function mk(css, html, cls) {
        startMon(); const e = document.createElement('div'); e.className = 'egfx-p' + (cls ? ' ' + cls : ''); e.style.cssText = css; if (html != null) e.textContent = html;
        layer().appendChild(e); live++; return e;
    }
    function run(e, frames, opt, done) {
        let a; try { a = e.animate(frames, opt); } catch (_) { e.remove(); live--; return; }
        a.onfinish = () => { e.remove(); live--; if (done) done(); };
        a.oncancel = () => { try { e.remove(); } catch (_) { } };
    }
    function ring(x, y, col, size, dur, w) {
        if (live > maxLive()) return;
        const e = mk(`left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;border:${w || 4}px solid ${col};box-shadow:0 0 24px ${col},inset 0 0 18px ${col}`);
        run(e, [{ transform: 'scale(.1)', opacity: .95 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: dur || 650, easing: 'cubic-bezier(.1,.7,.3,1)' });
    }
    function glow(x, y, col, size, dur) {
        if (live > maxLive()) return;
        const e = mk(`left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(circle,${col} 0%,transparent 68%)`);
        run(e, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .35 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: dur || 700, easing: 'ease-out' });
    }
    function beam(x, y, col, w, dur) {
        if (live > maxLive()) return;
        w = w || 46; const h = Math.max(innerHeight, 600);
        const e = mk(`left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h + 30}px;background:linear-gradient(to top,${col},${col}00);transform-origin:50% 100%`);
        run(e, [{ transform: 'scaleX(.1) scaleY(.2)', opacity: 0 }, { transform: 'scaleX(1) scaleY(1)', opacity: .95, offset: .25 }, { transform: 'scaleX(.2) scaleY(1)', opacity: 0 }], { duration: dur || 900, easing: 'ease-out' });
    }
    function burst(x, y, o) {
        o = o || {}; if (reduce()) o.n = Math.min(o.n || 10, 4);
        const n = Math.min(cnt(o.n || 14), Math.max(0, maxLive() - live)), syms = o.syms || ['✨', '⭐'], cols = o.cols || ['#fde68a'];
        chunked(n, i => {
            const a = rnd(0, Math.PI * 2), d = rnd(o.dist ? o.dist * .5 : 40, o.dist || 120), sz = rnd(o.min || 12, o.max || 26);
            const dot = !syms.length || Math.random() < (o.dots || 0);
            const e = dot ? mk(`left:${x}px;top:${y}px;width:${sz * .5}px;height:${sz * .5}px;border-radius:50%;background:${pick(cols)}${Q > .8 ? ';box-shadow:0 0 8px ' + pick(cols) : ''}`) : mk(`left:${x}px;top:${y}px;font-size:${sz}px`, pick(syms));
            const dx = Math.cos(a) * d, dy = Math.sin(a) * d, g = o.gravity == null ? 40 : o.gravity;
            run(e, [{ transform: 'translate(-50%,-50%) scale(.2) rotate(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * .7}px),calc(-50% + ${dy * .7}px)) scale(1.1) rotate(${rnd(-120, 120)}deg)`, opacity: 1, offset: .55 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy + g}px)) scale(.4) rotate(${rnd(-240, 240)}deg)`, opacity: 0 }], { duration: rnd(o.t0 || 550, o.t1 || 1000), easing: 'cubic-bezier(.15,.7,.3,1)', delay: rnd(0, 120) });
        });
    }
    function text(x, y, str, col, size, dur, rise) {
        const e = mk(`left:${x}px;top:${y}px;font-size:${size || 22}px;font-weight:900;color:${col || '#fff'};white-space:nowrap;text-shadow:0 0 12px ${col || '#fff'},0 2px 0 #000,0 0 3px #000;letter-spacing:.02em`, str);
        run(e, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-80%) scale(1.25)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-110%) scale(1)', opacity: 1, offset: .7 }, { transform: `translate(-50%,${-110 - (rise || 40)}%) scale(.95)`, opacity: 0 }], { duration: dur || 1500, easing: 'ease-out' });
    }
    function flash(col, a, dur) {
        const e = mk(`inset:0;left:0;top:0;width:100%;height:100%;background:${col}`);
        run(e, [{ opacity: 0 }, { opacity: a || .45, offset: .15 }, { opacity: 0 }], { duration: dur || 600, easing: 'ease-out' });
    }
    function vignette(col, dur) {
        const e = mk(`left:0;top:0;width:100%;height:100%;background:radial-gradient(ellipse at center,transparent 45%,${col} 120%)`);
        run(e, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: dur || 1200 });
    }
    function shake(el, px, dur) {
        if (!el || reduce()) return; try {
            const f = []; for (let i = 0; i < 9; i++) f.push({ transform: `translate(${rnd(-px, px)}px,${rnd(-px, px)}px)` }); f.push({ transform: 'none' });
            el.animate(f, { duration: dur || 380, easing: 'linear' });
        } catch (_) { }
    }
    function confetti(n, o) {
        if (reduce()) n = Math.min(n, 12); n = Math.min(cnt(n), Math.max(0, maxLive() - live)); o = o || {};
        const cols = o.cols || ['#f472b6', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#fb7185'];
        chunked(n, () => {
            const x = rnd(0, innerWidth), w = rnd(6, 12), h = rnd(8, 16), dx = rnd(-120, 120), t = rnd(1500, 3000);
            const e = mk(`left:${x}px;top:-24px;width:${w}px;height:${h}px;background:${pick(cols)};border-radius:2px`);
            run(e, [{ transform: 'translate(0,0) rotate(0) rotateY(0)', opacity: 1 }, { transform: `translate(${dx}px,${innerHeight * .55}px) rotate(${rnd(180, 540)}deg)${Q > .8 ? ' rotateY(' + rnd(180, 720) + 'deg)' : ''}`, opacity: 1, offset: .75 }, { transform: `translate(${dx * 1.3}px,${innerHeight + 40}px) rotate(${rnd(360, 900)}deg)`, opacity: .9 }], { duration: t, delay: rnd(0, o.spread || 700), easing: 'cubic-bezier(.3,.1,.6,1)' });
        });
    }
    function banner(main, sub, col, dur) {
        const e = mk(`left:50%;top:34%;transform:translate(-50%,-50%);text-align:center;white-space:nowrap`, null, 'egfx-banner');
        e.innerHTML = `<div style="font-size:clamp(26px,6vw,54px);font-weight:900;letter-spacing:.08em;color:${col};text-shadow:0 0 22px ${col},0 4px 0 #000,0 0 4px #000">${main}</div>${sub ? `<div style="font-size:clamp(12px,2.4vw,18px);font-weight:800;color:#e2e8f0;text-shadow:0 2px 0 #000;margin-top:4px">${sub}</div>` : ''}`;
        run(e, [{ transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .16 }, { transform: 'translate(-50%,-50%) scale(1.04)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-62%) scale(.9)', opacity: 0 }], { duration: dur || 1700, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
    function fly(from, to, sym, size, dur, done, trail) {
        const e = mk(`left:0;top:0;font-size:${size || 34}px;filter:drop-shadow(0 0 10px #fde68a)`, sym);
        const mx = (from[0] + to[0]) / 2, my = Math.min(from[1], to[1]) - 90;
        let tick = null;
        if (trail !== false && !reduce()) { tick = setInterval(() => { const r = e.getBoundingClientRect(); if (r.width) burst(r.left + r.width / 2, r.top + r.height / 2, { n: 1, syms: ['✨'], dist: 18, min: 10, max: 16, t0: 300, t1: 500, gravity: 10 }); }, 70); }
        run(e, [{ transform: `translate(${from[0]}px,${from[1]}px) translate(-50%,-50%) scale(.4)`, opacity: 0 }, { transform: `translate(${from[0]}px,${from[1] - 30}px) translate(-50%,-50%) scale(1.3)`, opacity: 1, offset: .15 }, { transform: `translate(${mx}px,${my}px) translate(-50%,-50%) scale(1.15) rotate(180deg)`, opacity: 1, offset: .55 }, { transform: `translate(${to[0]}px,${to[1]}px) translate(-50%,-50%) scale(.7) rotate(360deg)`, opacity: 1 }], { duration: dur || 900, easing: 'cubic-bezier(.4,0,.3,1)' }, () => { if (tick) clearInterval(tick); if (done) done(); });
        if (!tick) return;
        setTimeout(() => { if (tick) clearInterval(tick); }, (dur || 900) + 80);
    }
    function helix(x, y, col) {
        if (reduce()) return; const n = cnt(10);
        for (let i = 0; i < n; i++) {
            const e = mk(`left:${x}px;top:${y}px;font-size:${rnd(16, 24)}px;text-shadow:0 0 8px ${col}`, i % 2 ? '🧬' : '✨'), fr = [];
            for (let k = 0; k <= 10; k++) { const t = k / 10, ang = t * Math.PI * 3 + i * 0.63; fr.push({ transform: `translate(calc(-50% + ${Math.sin(ang) * (30 + 20 * t)}px),calc(-50% - ${t * 150}px)) scale(${.5 + Math.sin(ang) * .3 + .4})`, opacity: k === 0 || k === 10 ? 0 : 1 }); }
            run(e, fr, { duration: 1300, delay: i * 60, easing: 'ease-out' });
        }
    }
    function pulseEl(el, cls, ms) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => { try { el.classList.remove(cls); } catch (_) { } }, ms || 900); }
    function cardFor(key) { return document.querySelector('#game-seeds-bar .eg-pill[data-k="' + key + '"]') ? document.querySelector('#game-seeds-bar .eg-pill[data-k="' + key + '"]').closest('.eg-card') : null; }

    // ------------------------------------------------------------------ public effects
    FX.deploy = function (c, r, level) {
        const [x, y] = lawnPt((c + .5) * 12.5, (r + .5) * 20), L = level || 1, col = TIER_COL[tierIdx(L)];
        ring(x, y + 14, col, 90, 500, 3); burst(x, y + 16, { n: 7, syms: ['🍃', '✨'], dist: 55, min: 10, max: 18, gravity: 25 }); snd('eg_deploy');
        return true;
    };
    FX.mergeLawn = function (to, xp, yp) {
        const [x, y] = lawnPt(xp, yp), col = TIER_COL[tierIdx(to)], big = to >= 5;
        glow(x, y, col, 190, 800); ring(x, y, col, 120, 700, 5); ring(x, y, '#fff', 80, 500, 3);
        burst(x, y, { n: 10 + Math.min(to, 12) * 2, syms: ['✨', '⭐', '🧬', '💫'], cols: [col, '#fff'], dots: .3, dist: 110 + to * 6, gravity: 50 });
        helix(x, y, col); text(x, y - 30, '⬆ Lv.' + to, col, 24 + Math.min(to, 10), 1500);
        if (big) { beam(x, y, col, 60, 1000); ring(x, y, col, 220, 950, 6); }
        if (to >= 8) { flash(col, .25, 700); shake($('lawn-wrap'), 5, 400); }
    };
    FX.mergeLab = function (to, btn) {
        const b = btn && btn.closest ? (btn.closest('button') || btn) : null, [x, y] = b ? centre(b) : centre(document.querySelector('#eg-modal .eg-panel')), col = TIER_COL[tierIdx(to)], big = to >= 5;
        glow(x, y, col, 260, 900); ring(x, y, col, 160, 750, 6); ring(x, y, '#fff', 100, 550, 3); ring(x, y, col, 240, 1000, 3);
        burst(x, y, { n: 18 + Math.min(to, 12) * 3, syms: ['✨', '⭐', '🧬', '💫', '🌟'], cols: [col, '#fff', '#f0abfc'], dots: .35, dist: 150 + to * 8, gravity: 60 });
        helix(x, y, col); text(x, y - 36, 'LEVEL ' + to + '!', col, 28 + Math.min(to, 10) * 1.5, 1700);
        flash(col, big ? .38 : .22, big ? 800 : 500); shake(document.querySelector('#eg-modal .eg-panel'), big ? 7 : 3.5, big ? 520 : 320);
        if (big) { beam(x, y, col, 80, 1100); confetti(26 + to * 3, { cols: [col, '#fff', '#fbbf24'], spread: 500 }); }
        if (to >= 8) vignette(col, 1300);
        pulseEl(document.querySelector('#eg-modal .eg-panel'), 'eg-fuse', 900);
        snd(big ? 'eg_merge_big' : 'eg_merge'); if (big) setTimeout(() => snd('eg_merge'), 180);
        return true;
    };
    FX.dnaPick = function (ab) {
        const col = CAT_COL[ab && ab.cat] || '#a78bfa', x = innerWidth / 2, y = innerHeight / 2;
        flash(col, .3, 700); glow(x, y, col, 420, 1000); helix(x, y + 60, col); ring(x, y, col, 220, 900, 5); ring(x, y, '#fff', 140, 700, 3);
        burst(x, y, { n: 22, syms: ['🧬', '✨', '💫'], cols: [col, '#fff'], dots: .3, dist: 190, gravity: 40 });
        if (ab) { const e = mk(`left:${x}px;top:${y}px;font-size:96px;filter:drop-shadow(0 0 24px ${col})`, ab.icon); run(e, [{ transform: 'translate(-50%,-50%) scale(.1) rotate(-90deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.5) rotate(10deg)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-90%) scale(.6)', opacity: 0 }], { duration: 1200, easing: 'ease-out' }); text(x, y + 90, ab.name, col, 24, 1300, 20); }
        snd('eg_dna');
        return true;
    };
    FX.graft = function (ab, btn) {
        const b = btn && btn.closest ? (btn.closest('button') || btn) : null, [x, y] = b ? centre(b) : [innerWidth / 2, innerHeight / 2], col = CAT_COL[ab && ab.cat] || '#a78bfa';
        beam(x, y, col, 70, 1100); glow(x, y, col, 300, 900); ring(x, y, col, 150, 800, 6); ring(x, y, '#fff', 90, 600, 3);
        burst(x, y, { n: 26, syms: ['🧬', '✨', '⚡', '💫'], cols: [col, '#fff'], dots: .3, dist: 170, gravity: 50 });
        text(x, y - 30, (ab ? ab.icon + ' ' : '') + 'GRAFTED!', col, 30, 1600); flash(col, .3, 650); confetti(30, { cols: [col, '#fff', '#fbbf24'], spread: 500 });
        pulseEl(b, 'eg-fuse', 900); snd('eg_graft');
        return true;
    };
    FX.drop = function (xp, yp, seed, info) {
        const from = lawnPt(xp, yp), card = cardFor(seed.plantKey), to = card ? centre(card) : centre($('game-seeds-bar')), col = seed.isNewSpecies ? '#fbbf24' : TIER_COL[tierIdx(seed.level)];
        ring(from[0], from[1], col, 80, 600, 4); glow(from[0], from[1], col, 130, 600); snd('eg_drop');
        fly(from, to, '🎁', 38, 950, () => {
            const c2 = cardFor(seed.plantKey), t2 = c2 ? centre(c2) : to;
            ring(t2[0], t2[1], col, 110, 650, 4); burst(t2[0], t2[1], { n: seed.isNewSpecies ? 26 : 14, syms: [info.emoji, '✨', '⭐'], cols: [col, '#fff'], dots: .25, dist: 90, gravity: 30 });
            text(t2[0], t2[1] - 10, (seed.isNewSpecies ? '✨ NEW! ' : '+1 ') + info.emoji + ' Lv.' + seed.level, col, 18, 1500); pulseEl(c2, 'eg-newdrop', 1400); snd(seed.isNewSpecies ? 'eg_newspecies' : 'eg_land');
            if (seed.isNewSpecies) { banner('✨ NEW SPECIES', info.emoji + ' ' + info.name + ' joined your roster!', '#fbbf24', 2000); confetti(36, { spread: 600 }); }
            else if (seed.level >= 5) { banner('⭐ RARE DROP', info.emoji + ' ' + info.name + ' Lv.' + seed.level, col, 1600); flash(col, .22, 600); }
        });
        return true;
    };
    FX.wave = function (n, final, boss, stage) {
        const col = final ? '#fb7185' : '#fde68a';
        banner(boss ? '👑 ELITE WAVE' : '🔥 INCOMING WAVE', 'Stage ' + stage + (boss ? ' · bosses approach' : ' · hold the lawn'), col, 2000);
        if (final) { vignette('#be123c88', 1600); shake($('lawn-wrap'), 5, 450); snd(boss ? 'roar' : 'wave'); } else snd('eg_wave');
        return true;
    };
    FX.stageClear = function (S) {
        banner('🏆 STAGE ' + S + ' CLEARED', 'The lawn is safe… for now', '#fbbf24', 2200); confetti(70, { spread: 900 }); flash('#fbbf24', .3, 800); snd('eg_stage');
        return true;
    };
    FX.reward = function (isNew, lvl) {
        const d = document.querySelector('#eg-modal .eg-drop'), col = isNew ? '#fbbf24' : TIER_COL[tierIdx(lvl)];
        if (d) { const [x, y] = centre(d); glow(x, y, col, 320, 1100); ring(x, y, col, 160, 800, 5); burst(x, y, { n: 20, syms: ['✨', '⭐', '🧬'], cols: [col, '#fff'], dots: .3, dist: 150, gravity: 40 }); if (lvl >= 5 || isNew) beam(x, y, col, 70, 1100); pulseEl(d, 'eg-fuse', 1200); }
        if (isNew) { setTimeout(() => snd('eg_newspecies'), 700); confetti(40, { spread: 700 }); } else if (lvl >= 4) snd('eg_merge');
        return true;
    };
    FX.relicOpen = function () { const x = innerWidth / 2, y = innerHeight * .35; glow(x, y, '#fbbf24', 460, 1200); burst(x, y, { n: 24, syms: ['✨', '🏺', '💫'], cols: ['#fbbf24', '#fff'], dots: .3, dist: 220, gravity: 30 }); ring(x, y, '#fbbf24', 200, 900, 5); snd('eg_relic'); };
    FX.relicPick = function (btn) {
        const b = btn && btn.closest ? (btn.closest('button') || btn) : null, [x, y] = b ? centre(b) : [innerWidth / 2, innerHeight / 2];
        beam(x, y, '#fbbf24', 80, 1000); glow(x, y, '#fbbf24', 320, 900); ring(x, y, '#fbbf24', 160, 800, 6); burst(x, y, { n: 28, syms: ['✨', '⭐', '💫'], cols: ['#fbbf24', '#fff'], dots: .3, dist: 180, gravity: 50 }); flash('#fbbf24', .28, 600); snd('eg_merge_big');
    };
    FX.reroll = function () { const p = document.querySelector('#eg-modal .eg-panel'); shake(p, 6, 420); const [x, y] = centre(p); burst(x, y, { n: 12, syms: ['🎲', '✨'], dist: 140, gravity: 30 }); snd('eg_reroll'); };
    FX.mutagen = function (delta) {
        const chip = $('eg-mut'); if (!chip || !delta) return; const [x, y] = centre(chip);
        if (delta > 0) { text(x, y + 6, '+' + delta + ' 🧬', '#4ade80', 18, 1300, 60); burst(x, y, { n: Math.min(10, 3 + Math.floor(delta / 4)), syms: ['🧬', '✨'], cols: ['#4ade80'], dots: .3, dist: 60, min: 10, max: 18, gravity: 20 }); pulseEl(chip.parentNode, 'eg-pulse', 800); snd('eg_mut'); }
        else { text(x, y + 6, delta + ' 🧬', '#f87171', 16, 1000, 40); pulseEl(chip.parentNode, 'eg-pulse', 600); }
    };
})();
