/* ============================================================
   Общий скрипт темы — Rise of the Republic
   Подключать в конце <body>.
     • звёздное небо (#starfield), мерцание ярких звёзд и метеоры (#skyfx)
     • появление блоков при прокрутке
     • мобильное меню (из .site-nav .nav-links)
     • подсветка активного пункта меню по URL
   ============================================================ */
(function () {
    'use strict';

    const body = document.body;

    // ── Звёздное небо ──────────────────────────────────────────
    // Мелкие звёзды рисуются один раз; яркие мерцают на отдельном слое.
    const canvas = document.createElement('canvas');
    canvas.id = 'starfield';
    canvas.setAttribute('aria-hidden', 'true');
    const fx = canvas.cloneNode();
    fx.id = 'skyfx';
    body.prepend(canvas, fx);
    const ctx = canvas.getContext('2d');
    const fxCtx = fx.getContext('2d');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let bright = [];

    // белый, холодный голубой и тёплый — чтобы небо не было одноцветным
    const STAR_COLORS = ['#ffffff', '#ffffff', '#c9d8ff', '#a9c0ff', '#ffe3b0'];

    // генератор с постоянным зерном: узор звёзд одинаков на всех страницах
    const seeded = (seed) => () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };

    const drawSky = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const dpr = window.devicePixelRatio || 1;
        // учёт плотности пикселей — без него звёзды мылятся на HiDPI
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        fx.width = canvas.width;
        fx.height = canvas.height;
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bright = [];
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#0b0e1c');
        sky.addColorStop(1, '#171b38');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        const rnd = seeded(2026);
        const count = Math.min(420, Math.round(w * h / 5000));
        for (let i = 0; i < count; i++) {
            const x = rnd() * w;
            const y = rnd() * h;
            const size = rnd();
            const alpha = 0.6 + rnd() * 0.4;
            const color = STAR_COLORS[Math.floor(rnd() * STAR_COLORS.length)];
            if (size > 0.9) {
                bright.push({ x, y, color, phase: rnd() * Math.PI * 2, speed: 0.5 + rnd() });
                continue;
            }
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(x, y, 0.6 + size * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (calm) drawFx(0);
    };

    // ── Мерцание и метеоры ─────────────────────────────────────
    let meteor = null;
    let nextMeteor = 3000;

    const drawFx = (t) => {
        fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (const s of bright) {
            fxCtx.globalAlpha = calm ? 1 : 0.7 + 0.3 * Math.sin(t / 1000 * s.speed + s.phase);
            fxCtx.fillStyle = s.color;
            fxCtx.beginPath();
            fxCtx.arc(s.x, s.y, 1.5, 0, Math.PI * 2);
            fxCtx.fill();
        }
        if (calm) return;

        if (!meteor && t > nextMeteor) {
            meteor = { start: t, x: Math.random() * window.innerWidth * 0.7, y: Math.random() * window.innerHeight * 0.4 };
        }
        if (meteor) {
            const p = (t - meteor.start) / 900;
            if (p >= 1) {
                meteor = null;
                nextMeteor = t + 6000 + Math.random() * 8000;
            } else {
                const x = meteor.x + p * 420;
                const y = meteor.y + p * 190;
                const tail = fxCtx.createLinearGradient(x, y, x - 130, y - 59);
                tail.addColorStop(0, '#ffffff');
                tail.addColorStop(0.3, '#a9c0ff');
                tail.addColorStop(1, 'rgba(217, 155, 224, 0)');
                fxCtx.globalAlpha = Math.sin(p * Math.PI);
                fxCtx.strokeStyle = tail;
                fxCtx.lineWidth = 1.6;
                fxCtx.beginPath();
                fxCtx.moveTo(x, y);
                fxCtx.lineTo(x - 130, y - 59);
                fxCtx.stroke();
            }
        }
    };

    window.addEventListener('resize', drawSky);
    drawSky();
    if (!calm) {
        const loop = (t) => { drawFx(t); requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
    }

    // ── Появление блоков и пауза анимаций вне экрана ───────────
    const blocks = document.querySelectorAll('.card, .section-title, .hero > *, .page-head > *, .zone-photo-card');
    if (!calm && 'IntersectionObserver' in window) {
        blocks.forEach((el) => el.classList.add('reveal'));
        const seen = new IntersectionObserver((entries) => {
            let order = 0;
            entries.forEach(({ target: el, isIntersecting }) => {
                el.classList.toggle('off', !isIntersecting);
                if (!isIntersecting || !el.classList.contains('reveal')) return;
                el.classList.remove('reveal');
                // через Web Animations, чтобы не перебить CSS-перелив заголовков
                el.animate(
                    [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }],
                    { duration: 700, delay: order++ * 80, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'backwards' }
                );
            });
        });
        blocks.forEach((el) => seen.observe(el));
    }

    // ── Мобильное меню ─────────────────────────────────────────
    const navInner = document.querySelector('.site-nav .nav-inner');
    const navLinks = document.querySelector('.site-nav .nav-links');
    if (navInner && navLinks) {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'menu-toggle';
        toggle.setAttribute('aria-label', 'Меню');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<span></span><span></span><span></span>';
        navInner.appendChild(toggle);

        const menu = document.createElement('div');
        menu.className = 'mobile-menu';
        menu.innerHTML = navLinks.innerHTML;
        body.appendChild(menu);

        const setOpen = (open) => {
            toggle.classList.toggle('open', open);
            menu.classList.toggle('open', open);
            toggle.setAttribute('aria-expanded', String(open));
        };
        toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
        menu.addEventListener('click', (e) => { if (e.target.tagName === 'A') setOpen(false); });
    }

    // ── Активный пункт меню по текущему URL ────────────────────
    const page = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.site-nav .nav-link, .mobile-menu a').forEach((a) => {
        a.classList.toggle('active', a.getAttribute('href') === page);
    });
})();
