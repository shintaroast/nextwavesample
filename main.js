// オープニング：初回だけ表示。2回目以降と「動きを減らす」設定では出さない
(() => {
  const op = document.getElementById('opening');
  if (!op) return;
  let seen = false;
  try { seen = sessionStorage.getItem('nw-op') === '1'; sessionStorage.setItem('nw-op', '1'); } catch (e) {}
  if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) { op.remove(); return; }
  setTimeout(() => op.classList.add('is-done'), 1500);
  setTimeout(() => op.remove(), 2500);
})();

{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover:hover)');
  const root = document.documentElement;
  const hdr = document.getElementById('hdr');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = id => document.getElementById(id);

  // 表示時のフェードイン（同じ親の中で少しずつ遅らせる）
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.rv').forEach(el => {
    const sib = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
    const i = sib.indexOf(el);
    if (i > 0) el.style.transitionDelay = Math.min(i, 3) * 0.08 + 's';
    io.observe(el);
  });

  // MVの表示切り替え（3Dの波の形と説明を、6秒ごとに切り替える）
  const dots = [...document.querySelectorAll('#dots button')];
  const CAPS = [['Research', '仕組みから理解する'], ['Design', '使われる形に設計する'], ['Engineering', '現場で動くまで実装する']];
  const DUR = 6000;
  let cur = 0, timer;
  const show = i => {
    cur = (i + CAPS.length) % CAPS.length;
    if (window.NWHero) window.NWHero.setMode(cur);
    dots.forEach((d, k) => { d.setAttribute('aria-current', String(k === cur)); d.firstElementChild.style.animation = 'none'; void d.offsetWidth; d.firstElementChild.style.animation = ''; });
    const c = CAPS[cur]; $('capTxt').innerHTML = '';
    const b = document.createElement('b'); b.textContent = c[0]; $('capTxt').append(b, c[1]);
    clearTimeout(timer);
    if (!reduce) timer = setTimeout(() => show(cur + 1), DUR);
  };
  root.style.setProperty('--dur', DUR / 1000 + 's');
  dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
  show(0);

  // ドロップダウン
  const btns = [...document.querySelectorAll('.gnav button.gl')];
  const close = except => btns.forEach(b => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); $(b.getAttribute('aria-controls')).classList.remove('is-open'); } });
  btns.forEach(b => {
    const d = $(b.getAttribute('aria-controls'));
    const set = v => { close(b); b.setAttribute('aria-expanded', String(v)); d.classList.toggle('is-open', v); };
    b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
    b.parentElement.addEventListener('mouseenter', () => canHover.matches && set(true));
    b.parentElement.addEventListener('mouseleave', () => canHover.matches && set(false));
    d.addEventListener('click', () => set(false));
  });
  document.addEventListener('click', e => { if (!e.target.closest('.gnav')) close(); });

  // スマホメニュー
  const burger = $('burger');
  const toggleMenu = v => {
    root.classList.toggle('is-menu', v);
    burger.setAttribute('aria-expanded', String(v));
    burger.querySelector('.sr').textContent = v ? 'メニューを閉じる' : 'メニューを開く';
    document.body.style.overflow = v ? 'hidden' : '';
    if (window.lenis) v ? window.lenis.stop() : window.lenis.start();
  };
  burger.addEventListener('click', () => toggleMenu(!root.classList.contains('is-menu')));
  document.querySelectorAll('#spnav a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); toggleMenu(false); } });

  // Approach：工程の内容
  const STEPS = [
    { t: '解く課題と、成功の基準を決める', p: '現場のヒアリングと既存のデータから、解くべき課題を1つに絞ります。技術を選ぶのはそのあとです。', spec: [['期間の目安', '1〜2週間'], ['成果物', '課題の整理表、成功の基準（KPI案）'], ['担当', 'プロジェクトマネージャー、テックリード']] },
    { t: '小さく作って、触れる形にする', p: '必要最小限の機能で試作し、実際に操作できる状態で判断材料をそろえます。', spec: [['期間の目安', '2〜4週間'], ['成果物', '操作できる試作品'], ['担当', 'エンジニア、デザイナー']] },
    { t: '使われ方を見て、磨き込む', p: '利用データと利用者の反応から、続ける・変える・やめるを数字で決めます。', spec: [['期間の目安', '1〜2か月'], ['成果物', '検証の結果と改善の計画'], ['判断の材料', '最初に決めたKPI']] },
    { t: '本番に載せて、運用まで担当する', p: '本番環境の構築から運用ルールの設計、改善のサイクルまで。社内チームへの引き継ぎにも対応します。', spec: [['期間の目安', '要件により個別に相談'], ['成果物', '本番のシステム、運用手順書'], ['担当', '専任チーム']] }
  ];
  const pin = $('pin'), stage = $('stage'), fill = $('railFill');
  const stEls = [...document.querySelectorAll('#rail .st')];
  let step = -1, swapT;
  const render = i => {
    const s = STEPS[i];
    $('sgNum').textContent = '0' + (i + 1); $('sgTtl').textContent = s.t; $('sgTxt').textContent = s.p;
    const dl = $('sgSpec'); dl.textContent = '';
    s.spec.forEach(([k, v]) => { const d = document.createElement('div'); const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; d.append(dt, dd); dl.append(d); });
  };
  const setStep = i => {
    if (i === step) return;
    const first = step < 0; step = i;
    stEls.forEach((el, k) => {
      el.classList.toggle('is-done', k < i); el.classList.toggle('is-now', k === i);
      const b = el.querySelector('button'); k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
    });
    if (first || reduce) { render(i); return; }
    stage.classList.add('is-swap'); clearTimeout(swapT);
    swapT = setTimeout(() => { render(i); stage.classList.remove('is-swap'); }, 240);
  };
  stEls.forEach((el, k) => el.querySelector('button').addEventListener('click', () => {
    const top = pin.getBoundingClientRect().top + scrollY;
    const y = top + (pin.offsetHeight - innerHeight) * ((k + .5) / STEPS.length);
    window.lenis ? window.lenis.scrollTo(y) : scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }));

  // 価値観：本文の語と脚注を連動
  document.querySelectorAll('.mfv').forEach(a => {
    const note = $(a.getAttribute('aria-describedby'));
    const on = v => { a.classList.toggle('is-hl', v); note.classList.toggle('is-hl', v); };
    ['pointerenter', 'focus'].forEach(t => a.addEventListener(t, () => on(true)));
    ['pointerleave', 'blur'].forEach(t => a.addEventListener(t, () => on(false)));
  });

  // スクロール連動
  const cards = [...document.querySelectorAll('.tcard')];
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = innerHeight;
    hdr.classList.toggle('is-scrolled', scrollY > 40);
    if (window.NWHero) window.NWHero.setScroll(scrollY / (innerHeight * .9));
    const pr = pin.getBoundingClientRect();
    const p = clamp(-pr.top / (pin.offsetHeight - vh));
    setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
    fill.style.setProperty('--p', clamp((p * STEPS.length - .5) / (STEPS.length - 1)));
    if (!reduce) cards.forEach((c, k) => {
      const next = cards[k + 1]; if (!next) return;
      const d = clamp(1 - (next.getBoundingClientRect().top - c.getBoundingClientRect().top) / (c.offsetHeight || 1));
      c.style.transform = `scale(${1 - d * .04})`; c.style.filter = `brightness(${1 - d * .1})`;
    });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
}

// 3Dが6秒たっても始まらないときは写真に切り替える
setTimeout(() => { const m = document.querySelector('.mv-media'); if (m && !m.classList.contains('has-gl')) m.classList.add('no-gl'); }, 6000);
