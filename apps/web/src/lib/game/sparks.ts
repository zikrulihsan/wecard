/**
 * Percikan kecil dari tempat yang diketuk saat jawabannya benar. Digambar di
 * satu kanvas sekali pakai di atas halaman, jadi React tidak ikut bekerja.
 */
const COLORS = ["#ffd45e", "#f97316", "#ef5a8f", "#2a9d8f", "#fff1c2"];

type Spark = {
  x: number; y: number; vx: number; vy: number;
  spin: number; angle: number; size: number; color: string; star: boolean; life: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** `streak`: benar beruntun sebelum jawaban ini; makin panjang makin ramai. */
export function burstSparks(area: DOMRect, streak = 0) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  const draw = canvas.getContext("2d");
  if (!draw) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50";
  draw.scale(ratio, ratio);
  document.body.append(canvas);

  const level = Math.min(streak, 4);
  const power = 300 + level * 60;
  const sparks: Spark[] = Array.from({ length: 26 + level * 12 }, (_, i) => {
    const direction = between(0, Math.PI * 2);
    const speed = between(0.35, 1) * power;
    return {
      x: area.left + area.width / 2 + between(-0.35, 0.35) * area.width,
      y: area.top + area.height / 2,
      vx: Math.cos(direction) * speed,
      vy: Math.sin(direction) * speed - power * 0.35,
      spin: between(-7, 7),
      angle: between(0, 6),
      size: between(4, 9),
      color: COLORS[i % COLORS.length],
      star: i % 3 !== 0,
      life: between(0.6, 1.1),
    };
  });

  let age = 0;
  let last = performance.now();
  requestAnimationFrame(function tick(now) {
    const step = Math.min(0.034, Math.max(0, now - last) / 1000);
    last = now;
    age += step;
    draw.clearRect(0, 0, width, height);
    let alive = false;
    for (const spark of sparks) {
      if (age >= spark.life) continue;
      alive = true;
      spark.vx *= 1 - 1.6 * step;
      spark.vy = (spark.vy + 620 * step) * (1 - 0.8 * step);
      spark.x += spark.vx * step;
      spark.y += spark.vy * step;
      spark.angle += spark.spin * step;
      draw.save();
      draw.globalAlpha = Math.min(1, (spark.life - age) / 0.3);
      draw.translate(spark.x, spark.y);
      draw.rotate(spark.angle);
      draw.fillStyle = spark.color;
      if (spark.star) {
        draw.beginPath();
        for (let i = 0; i < 8; i++) {
          const radius = i % 2 ? spark.size * 0.35 : spark.size;
          draw.lineTo(Math.cos((i * Math.PI) / 4) * radius, Math.sin((i * Math.PI) / 4) * radius);
        }
        draw.fill();
      } else {
        draw.fillRect(-spark.size / 2, -spark.size * 0.7, spark.size, spark.size * 1.4);
      }
      draw.restore();
    }
    if (alive) requestAnimationFrame(tick);
    else canvas.remove();
  });
}
