// スクロール演出（GSAP + ScrollTrigger + Lenis）
// GSAP が読めない・動きを減らす設定のときは、何もしない（内容はCSSだけで全部見える）
(() => {
  const g = window.gsap, ST = window.ScrollTrigger;
  if (!g || !ST) return;
  g.registerPlugin(ST);
  if (window.SplitText) g.registerPlugin(window.SplitText);
  const NAVY = '#122044';
  const mm = g.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const mobile = innerWidth < 768;
    const D = mobile ? 0.5 : 1; // スマホは移動量を半分に

    // 慣性スクロール
    if (window.Lenis) {
      const lenis = new window.Lenis({ lerp: 0.1, anchors: { offset: -100 } });
      window.lenis = lenis;
      lenis.on('scroll', ST.update);
      g.ticker.add(t => lenis.raf(t * 1000));
      g.ticker.lagSmoothing(0);
    }

    // MV：読み込み時に面が少し縮んだ状態から開く
    g.from('.mv-media', { clipPath: 'inset(3% 3% 3% 3% round 40px)', duration: 1.6, ease: 'expo.out' });
    // スクロールでコピーが少し遅れて上がる
    g.to('.mv-cut > *:not(.fil)', { y: -60 * D, ease: 'none', scrollTrigger: { trigger: '.mv', start: 'top top', end: 'bottom top', scrub: true } });

    // 導入：文字が読み進めるほど濃くなる → 写真が中央から画面いっぱいに開く
    const stmt = document.querySelector('.stmt');
    const txt = document.getElementById('stmtTxt');
    if (stmt && txt) {
      const chars = [];
      [...txt.childNodes].forEach(n => {
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; frag.append(s); chars.push(s); });
        n.replaceWith(frag);
      });
      txt.setAttribute('aria-label', txt.textContent);
      stmt.classList.add('is-anim');
      const photo = document.getElementById('stmtPhoto');
      const tl = g.timeline({ scrollTrigger: { trigger: stmt, start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
      tl.fromTo(chars, { color: '#c3ccdb' }, { color: NAVY, stagger: 0.04, duration: 0.4, ease: 'none' })
        .to({}, { duration: 0.6 })
        .fromTo(photo, { '--ct': 100, '--cr': 34, '--cb': 0, '--cl': 34, '--cr-r': 24 }, { '--ct': 64, '--cb': 4, duration: 1, ease: 'none' })
        .to(txt, { yPercent: -95, duration: 1, ease: 'none' }, '<')
        .to(photo, { '--ct': 0, '--cr': 0, '--cb': 0, '--cl': 0, '--cr-r': 28, duration: 2, ease: 'power1.inOut' })
        .to(photo.querySelector('img'), { scale: 1, duration: 2, ease: 'power1.inOut' }, '<')
        .to(txt, { autoAlpha: 0, yPercent: -160, duration: 1, ease: 'none' }, '<')
        .fromTo(photo.querySelector('.stmt-cap'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out' })
        .to({}, { duration: 0.8 });
    }

    // 見出し：1文字ずつマスクの下からせり上がる
    if (window.SplitText) {
      document.querySelectorAll('.sh h2, .engage-head h3').forEach(el => {
        const sp = window.SplitText.create(el, { type: 'chars' });
        el.classList.add('split-line');
        g.from(sp.chars, { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.035, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
    }

    // 強み：階段が下から順に組み上がる
    if (!mobile) g.utils.toArray('.scard').forEach((c, i) => {
      c.style.transition = 'opacity .9s var(--ease)';
      g.fromTo(c, { y: 70 * (i + 1) }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.steps-up', start: 'top 95%', end: 'top 35%', scrub: 0.8 } });
    });

    // 実績：画面の図が上から開く
    g.utils.toArray('.wthumb').forEach(t => {
      g.fromTo(t, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: t, start: 'top 85%', once: true } });
    });

    // ビジョン：円の弧がスクロールに合わせて回る
    g.to('.rings-svg', { rotate: 50, ease: 'none', scrollTrigger: { trigger: '.rings', start: 'top bottom', end: 'bottom top', scrub: true } });

    // 画像の読み込みで高さが変わるので、位置を測り直す
    addEventListener('load', () => ST.refresh());
  });
})();
