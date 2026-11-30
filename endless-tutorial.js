/* Endless Gene Splicer — interactive tutorial.
   Runs a throw-away practice run on the real Endless UI using the beginner-guide engine (spotlight + steps that
   advance only when the player really does the action). It never touches the player's saved run, best stage,
   badges or discovered DNA: those are snapshotted before and restored after. */
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const DONE_KEY = 'pvzEgTutDone';
    const EE = () => window.__egState;
    const info = (title, text, target, o) => Object.assign({ title, text, target, next: true }, o || {});
    const act = (title, text, target, done, o) => Object.assign({ title, text, target, done }, o || {});
    const pill = k => () => document.querySelector('#game-seeds-bar .eg-pill[data-k="' + k + '"]');
    const cell = (r, c) => () => lawnCell(r, c);
    const modalEl = sel => () => document.querySelector('#eg-modal ' + sel);
    const modalAll = sel => () => Array.from(document.querySelectorAll('#eg-modal ' + sel));
    const placedCount = k => plants.filter(p => p.type === k && p.hp > 0 && EE() && EE().placed[p.id]).length;
    const modalOpen = sel => !!document.querySelector('#eg-modal ' + sel);
    let backup = null, startIdx = 0;

    function steps() {
        const S = [];
        S.push(info('Welcome to the Endless Rift 🧬', 'This is a <b>hands-on practice run</b>. Nothing you do here is saved &mdash; your real run, best stage and DNA discoveries are safe. In Endless mode you own a <b>finite roster</b> of plants, merge them into stronger ones, and graft <b>64 Universal DNA abilities</b> onto whole species. How far can you get?', null, { nextLabel: "Let's go!" }));
        S.push(info('Stages, waves and the HUD', 'The panel on the left tracks your run: the <b>stage</b> number, the <b>wave</b> (every stage is <b>one wave</b>), your <b>🧬 mutagen</b>, the current phase (<b>PREP</b> = build time, <b>COMBAT</b> = zombies attacking) and your <b>Start Wave</b> button. A hint line tells you what your current click will do.', () => $('eg-hud')));
        S.push(info('Sun is locked ☀️', 'No sun falls from the sky and there are <b>no Sunflowers</b> here. Instead you receive a <b>sun grant at the start of every stage</b>: 500 on stage 1, then 450 + 100 per stage (more with the Sun Dew relic). Unspent sun carries over, so spend wisely.', () => $('sun-count') && $('sun-count').parentElement));
        S.push(info('Your roster 🃏', 'Each card is a <b>species</b> you own. The <b>Lv.N ×count</b> buttons show how many copies of each level are waiting in <b>reserve</b>. The dots under the name are the <b>DNA abilities</b> grafted onto that species. Plants you lose in battle <b>regenerate into your reserve</b> after the stage, so you never lose them for good.', () => $('game-seeds-bar')));
        S.push(act('Pick a plant', 'Click the <b>Lv.1 Peashooter</b> button to select it for deployment.', pill('peashooter'), () => EE() && EE().sel && EE().sel.key === 'peashooter'));
        S.push(act('Deploy it', 'Click the highlighted tile. A Peashooter costs <b>100 ☀️</b> to deploy. Higher-level plants have <b>more health and damage</b> and show a level badge and a coloured tier ring.', cell(2, 1), () => placedCount('peashooter') >= 1));
        S.push(act('Now a wall', 'Click the <b>Wall-nut</b> button (50 ☀️). Zombies stop to chew walls while your shooters hit them.', pill('wallnut'), () => EE() && EE().sel && EE().sel.key === 'wallnut'));
        S.push(act('Place the Wall-nut', 'Put it a few tiles in front of your Peashooter.', cell(2, 3), () => placedCount('wallnut') >= 1));
        S.push(info('Your Gene Tools 🧰', 'These buttons on the right are your toolbox: <b>🧪 Lab</b> merges plants, <b>↩️ Recall</b> returns a lawn plant to reserve, <b>↔️ Move</b> repositions plants, <b>📚 DNA</b> shows every ability you have discovered, and <b>💾 Save &amp; Quit</b> saves your run (during build time only). Let&rsquo;s try them.', () => $('eg-tools')));
        S.push(act('Move a plant', 'Click <b>↔️ Move</b>. Moving plants is <b>always free</b>, in build time and in combat.', () => $('eg-move'), () => EE() && EE().tool === 'move'));
        S.push(act('Pick the plant up', 'Click your <b>Peashooter</b> on the lawn.', cell(2, 1), () => EE() && !!EE().moveFrom));
        S.push(act('Choose the new tile', 'Now click this tile. (Clicking an occupied tile swaps the two plants.)', cell(1, 1), () => plants.some(p => p.type === 'peashooter' && p.r === 1 && p.c === 1)));
        S.push(act('Recall a plant', 'Click <b>↩️ Recall</b>, then click the Wall-nut. During build time you get a <b>100% sun refund</b> (50% during combat), and the plant goes back into your reserve.', () => $('eg-recall'), () => EE() && EE().tool === 'recall'));
        S.push(act('Recall the Wall-nut', 'Click the <b>Wall-nut</b> on the lawn.', cell(2, 3), () => placedCount('wallnut') === 0));
        S.push(act('Open the Mutation Lab 🧪', 'The Lab is where plants grow. Click <b>🧪 Lab</b>.', () => $('eg-lab'), () => modalOpen('.eg-lab')));
        S.push(info('How merging works', 'Merge <b>2 plants of the same species and level</b> into <b>one plant of the next level</b> &mdash; there is <b>no level cap</b>. Reserve copies and lawn copies both count (a lawn plant is upgraded in place with full health). A merge costs <b>15 🧬 mutagen</b> (10 with the Mutation Gloves relic). You start with 25.', modalEl('.eg-lab')));
        S.push(act('Merge!', 'Click an <b>enabled merge button</b> to fuse two plants.', () => Array.from(document.querySelectorAll('#eg-modal .eg-lab button')).find(b => !b.disabled), () => EE() && EE().mutagen < 25));
        S.push(act('Close the Lab', 'Nice! Higher levels are the main way to get stronger. Click <b>Close</b>.', modalEl('.eg-actions .eg-btn'), () => !modalOpen('.eg-lab')));
        S.push(act('The DNA Library 📚', 'Click <b>📚 DNA</b> to open your ability collection.', () => document.querySelector('#eg-tools .eg-btn[onclick*="egOpenLibrary"]'), () => modalOpen('.eg-lib')));
        S.push(info('64 abilities to discover', 'Every ability you find is recorded here, along with your best stage, highest plant level, <b>badges</b> and what is grafted on each of your species. Abilities come in four families: <b>⚔️ Offensive</b>, <b>🔥 Elemental</b>, <b>🛡️ Defense &amp; Traps</b> and <b>🌿 Economy &amp; Aura</b>.', modalEl('.eg-panel')));
        S.push(act('Close the Library', 'Click <b>Close</b>.', modalEl('.eg-actions .eg-btn'), () => !modalOpen('.eg-lib')));
        S.push(act('Start the wave', 'Ready? Press <b>⚔️ Start Wave</b>. Each stage is a single wave of zombies; this practice wave is gentle.', () => $('eg-go'), () => EE() && EE().phase === 'COMBAT', { enter: () => { startIdx = tut ? tut.i : 0; } }));
        S.push(act('Defend the lawn', 'Your plants fight on their own. You can still <b>deploy, move, swap and use Plant Food</b> (the 🫘 Energy Bean button) during combat. Zombies <b>sometimes drop a free plant</b> when they die (about 6% of normal zombies, more from tough ones, always from elite bosses) &mdash; it appears <b>instantly in your roster</b>. Your first one is guaranteed here!', () => $('lawn-board'), () => EE() && EE().phase !== 'COMBAT' && EE().phase !== 'PREP'));
        S.push(act('Stage cleared! 🎉', 'You earned <b>mutagen</b> (25 + 3 per stage) and a <b>free seed</b> (80% a copy of a species you own, 20% a brand-new species). Click <b>Continue</b>.', modalEl('.eg-reward .eg-btn.go'), () => EE() && EE().phase === 'DRAFT_ABILITY'));
        S.push(act('The DNA Draft 🧬', 'Choose <b>1 of 3 abilities</b>. If none suit you, <b>🎲 Reroll</b> costs 15 🧬. Pick any card to continue.', modalAll('.eg-ccard'), () => EE() && EE().phase === 'DRAFT_TARGET_PLANT'));
        S.push(act('Graft it onto a species', 'Now choose the species that receives the ability. It is grafted <b>forever</b> onto <b>every level and every copy</b> of that species &mdash; on the lawn, in reserve and any you gain later. Duplicate abilities <b>stack</b>.', modalAll('.eg-target'), () => EE() && EE().stage >= 2 && EE().phase === 'PREP'));
        S.push(info('Every stage gets harder', 'Zombie health grows <b>22%</b> and damage <b>12%</b> per stage, and the wave gets bigger. Every <b>5th stage</b> is an <b>Elite Finale</b>: bosses with triple health, a <b>🏺 Relic Chest</b> (pick 1 of 3 permanent run perks such as Sun Dew, Mutation Gloves or Mutagen Spring) and a one-time <b>🧪 fertilizer milestone</b> reward for your main game.', null));
        S.push(info('Strategy tips 💡', '&bull; <b>Merge, don&rsquo;t spread:</b> a Lv.5 plant is far stronger than five Lv.1s.<br>&bull; <b>Graft to your strengths:</b> put abilities on the species you merge most.<br>&bull; Keep <b>walls up front</b> and shooters behind.<br>&bull; <b>Plant Food</b> (🫘) is a free emergency boost.<br>&bull; Spent instant bombs and eaten plants <b>come back</b> next stage.', null));
        S.push(info('Saving and losing', 'Use <b>💾 Save &amp; Quit</b> during build time to stop and later <b>▶️ Resume</b> from the Endless Rift menu. If zombies break through, the run ends &mdash; but your <b>best stage, highest plant level, DNA discoveries and badges</b> stay. Press <b>Finish</b> to leave the practice run and start a real one whenever you are ready!', null, { nextLabel: 'Finish tutorial' }));
        return S;
    }

    function toast(t) {
        let e = $('eg-tut-toast');
        if (!e) { e = document.createElement('div'); e.id = 'eg-tut-toast'; e.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:100010;background:#064e3b;color:#fff;border:2px solid #34d399;border-radius:12px;padding:8px 14px;font-weight:800;font-size:14px;display:none'; document.body.appendChild(e); }
        e.textContent = t; e.style.display = 'block'; clearTimeout(e._t); e._t = setTimeout(() => { e.style.display = 'none'; }, 3200);
    }

    window.egStartTutorial = function () {
        if (typeof tut !== 'undefined' && tut) return;
        try { window.egCloseMenu && window.egCloseMenu(); } catch (_) { }
        backup = JSON.stringify(plantProgress.endlessSplicer || null);
        window.__egTut = true; document.body.classList.add('eg-tut');
        window.__egDebug.startRun(null);
        const les = { id: 'endless-tutorial', eg: true, name: 'Endless Rift' };
        tutHold = true;
        tut = { i: -1, steps: steps(), pending: false, timer: null, lesson: les, label: 'Endless tutorial' };
        $('tut-root').style.display = 'block'; $('tut-skip').textContent = 'Exit tutorial';
        tut.timer = setInterval(tutTick, 120);
        addEventListener('resize', tutLayout); addEventListener('scroll', tutLayout, true);
        window.scrollTo(0, 0);
        tutGo(0);
    };
    // a zombie broke through during the practice wave: reset the wave and let the player press Start again
    window.__egTutFail = function () {
        const e = EE(); if (!e || !tut) return;
        e.phase = 'PREP'; e.q = []; e.qi = 0; zombies = []; toast('A zombie got through! Let’s try the wave again.');
        tut.pending = false; tutGo(startIdx || tut.i);
    };
    function finish(ok) {
        window.__egTut = false; document.body.classList.remove('eg-tut'); $('tut-skip').textContent = 'Skip guide';
        try { if (backup && backup !== 'null') plantProgress.endlessSplicer = JSON.parse(backup); else delete plantProgress.endlessSplicer; savePlantProgress(); } catch (_) { }
        try { window.egExit(true); } catch (e) { console.warn(e); }
        if (ok) {
            let first = false; try { first = !localStorage.getItem(DONE_KEY); localStorage.setItem(DONE_KEY, '1'); } catch (_) { }
            if (first) { plantProgress.fertilizer = (plantProgress.fertilizer || 0) + 2; try { savePlantProgress(); updateFertilizerHome(); } catch (_) { } toast('🎓 Tutorial complete! +2 🧪 fertilizer'); }
            else toast('🎓 Tutorial complete!');
        }
    }
    const _lf = window.lessonFinish;
    window.lessonFinish = function (les, ok) { if (les && les.eg) return finish(ok); return _lf ? _lf.apply(this, arguments) : undefined; };
})();
