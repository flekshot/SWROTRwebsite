/* ============================================================
   Эффекты карточек фракций (sector3.html).
   Тип задаётся атрибутом data-fx: fire, blood, sparks, dust, frost, ascend.
   Один canvas на карточку; рисуется, только пока карточка на экране.
   ============================================================ */
(function () {
    'use strict';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rnd = (a, b) => a + Math.random() * (b - a);

    // rate — частиц в секунду; make — новая частица; draw(ctx, p, k), k = возраст 0..1
    const dot = (ctx, p, color, r, glow) => {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * glow);
        g.addColorStop(0, color);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - r * glow, p.y - r * glow, r * glow * 2, r * glow * 2);
    };

    const EFFECTS = {
        fire: {
            rate: 34,
            make: (w, h) => {
                const ember = Math.random() < 0.3;
                return { ember, x: rnd(0, w), y: h + 8, vx: rnd(-12, 12), vy: ember ? rnd(-150, -80) : rnd(-85, -40), r: ember ? 1.6 : rnd(12, 26), life: ember ? 2.4 : 1.5, hue: rnd(8, 42) };
            },
            draw: (ctx, p, k) => {
                ctx.globalAlpha = (1 - k) * (p.ember ? 1 : 0.32);
                // пламя переливается от жёлтого к красному
                dot(ctx, p, `hsl(${p.hue * (1 - k)}, 100%, ${62 - k * 20}%)`, p.r * (1 - k * 0.5), p.ember ? 3 : 1.5);
            }
        },
        blood: {
            rate: 7,
            make: (w) => ({ x: rnd(4, w - 4), y: 0, vx: 0, vy: rnd(35, 75), r: rnd(1.2, 2.4), life: rnd(2, 3.2) }),
            draw: (ctx, p, k) => {
                const len = Math.min(p.y, 70);
                const g = ctx.createLinearGradient(0, p.y - len, 0, p.y);
                g.addColorStop(0, 'transparent');
                g.addColorStop(1, '#d3224a');
                ctx.globalAlpha = (1 - k) * 0.9;
                ctx.fillStyle = g;
                ctx.fillRect(p.x - p.r / 2, p.y - len, p.r * 1.3, len);
                ctx.fillStyle = '#e63a60';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        },
        sparks: {
            rate: 3,
            make: (w, h) => {
                // ломаная молния из случайной точки
                const pts = [[rnd(0, w), rnd(0, h * 0.8)]];
                const dir = rnd(0, Math.PI * 2);
                for (let i = 0; i < 7; i++) {
                    const [x, y] = pts[i];
                    const a = dir + rnd(-0.9, 0.9);
                    pts.push([x + Math.cos(a) * 16, y + Math.sin(a) * 16]);
                }
                return { x: 0, y: 0, vx: 0, vy: 0, pts, hue: rnd(235, 300), life: 0.45 };
            },
            draw: (ctx, p, k) => {
                ctx.globalAlpha = 1 - k;
                ctx.strokeStyle = `hsl(${p.hue}, 100%, 80%)`;
                ctx.shadowColor = `hsl(${p.hue}, 100%, 60%)`;
                ctx.shadowBlur = 12;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
        },
        dust: {
            rate: 9,
            make: (w, h) => ({ x: rnd(0, w), y: rnd(h * 0.3, h), vx: rnd(-10, 10), vy: rnd(-32, -12), r: rnd(1, 2.2), life: rnd(2.5, 4), hue: rnd(30, 60) }),
            draw: (ctx, p, k) => {
                ctx.globalAlpha = Math.sin(k * Math.PI);
                dot(ctx, p, `hsl(${p.hue}, 95%, 70%)`, p.r, 3);
            }
        },
        ascend: {
            // шевроны, поднимающиеся вверх: рост организации
            rate: 7,
            make: (w, h) => ({ x: rnd(0, w), y: h + 10, vx: 0, vy: rnd(-95, -45), r: rnd(5, 11), life: rnd(3, 5), hue: rnd(200, 225) }),
            draw: (ctx, p, k) => {
                ctx.globalAlpha = Math.sin(k * Math.PI) * 0.55;
                ctx.strokeStyle = `hsl(${p.hue}, 60%, 80%)`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                for (const dy of [0, p.r * 0.8]) {
                    ctx.moveTo(p.x - p.r, p.y + dy + p.r * 0.6);
                    ctx.lineTo(p.x, p.y + dy);
                    ctx.lineTo(p.x + p.r, p.y + dy + p.r * 0.6);
                }
                ctx.stroke();
            }
        },
        frost: {
            rate: 22,
            make: (w) => ({ x: rnd(0, w), y: -4, vx: rnd(-10, 10), vy: rnd(28, 60), r: rnd(1, 2.2), life: rnd(4, 6), hue: rnd(190, 230) }),
            draw: (ctx, p, k) => {
                ctx.globalAlpha = 1 - k;
                dot(ctx, p, `hsl(${p.hue}, 100%, 80%)`, p.r, 3);
            }
        }
    };

    document.querySelectorAll('[data-fx]').forEach((card) => {
        const effect = EFFECTS[card.dataset.fx];
        if (!effect) return;

        const canvas = document.createElement('canvas');
        canvas.className = 'fx-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        card.insertBefore(canvas, card.querySelector('.faction-body'));
        const ctx = canvas.getContext('2d');

        let w = 0, h = 0, parts = [], debt = 0, last = 0, raf = 0;

        new ResizeObserver(() => {
            const dpr = window.devicePixelRatio || 1;
            w = card.clientWidth;
            h = card.clientHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }).observe(card);

        const tick = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            debt += dt * effect.rate;
            while (debt >= 1) { parts.push({ age: 0, ...effect.make(w, h) }); debt--; }

            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, w, h);
            parts = parts.filter((p) => (p.age += dt) < p.life);
            for (const p of parts) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                effect.draw(ctx, p, p.age / p.life);
            }
            raf = requestAnimationFrame(tick);
        };

        new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(raf);
            if (entry.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick); }
        }).observe(card);
    });
})();
