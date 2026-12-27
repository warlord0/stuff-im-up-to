import { navigate } from "astro:transitions/client";

type Node = {
  name: string;
  count: number;
  url: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
};

function sky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const graph = JSON.parse(canvas.dataset.graph!);
  const nodes: Node[] = graph.nodes;
  const edges: [number, number, number][] = graph.edges;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = canvas.clientWidth;
  let h = canvas.clientHeight;
  let hover = -1;
  let drag = -1;
  let moved = false;
  let heat = 1;

  nodes.forEach((n, i) => {
    // golden-angle spiral: busiest tags start in the middle, same every visit
    const a = i * 2.4;
    const r = Math.sqrt(i / nodes.length) * 0.45;
    n.x = w / 2 + Math.cos(a) * r * w;
    n.y = h / 2 + Math.sin(a) * r * h;
    n.vx = n.vy = 0;
  });

  const radius = (n: Node) => 2.5 + Math.sqrt(n.count) * 0.9;

  const step = () => {
    // repulsion scales with the canvas, so a phone and a desktop both fill out
    const spread = w * h * 0.000025;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.vx += (w / 2 - a.x) * 0.002;
      a.vy += (h / 2 - a.y) * 0.002;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x || 0.1;
        const dy = a.y - b.y || 0.1;
        const d = Math.hypot(dx, dy);
        // long-range repulsion, plus a firm shove if two stars are touching
        const overlap = radius(a) + radius(b) + 14 - d;
        const push =
          Math.min(spread / (d * d), 0.1) + Math.max(0, overlap / d) * 0.1;
        a.vx += dx * push;
        a.vy += dy * push;
        b.vx -= dx * push;
        b.vy -= dy * push;
      }
    }
    for (const [i, j, weight] of edges) {
      const a = nodes[i];
      const b = nodes[j];
      const pull = Math.min(weight, 6) * 0.00012;
      a.vx += (b.x - a.x) * pull;
      a.vy += (b.y - a.y) * pull;
      b.vx -= (b.x - a.x) * pull;
      b.vy -= (b.y - a.y) * pull;
    }
    nodes.forEach((n, i) => {
      if (i !== drag) {
        n.x += n.vx * heat;
        n.y += n.vy * heat;
      }
      n.vx *= 0.8;
      n.vy *= 0.8;
      n.x = Math.max(30, Math.min(w - 30, n.x));
      n.y = Math.max(20, Math.min(h - 20, n.y));
    });
    heat = Math.max(0.05, heat * 0.99);
  };

  const draw = (time: number) => {
    const style = getComputedStyle(canvas);
    const colour = (name: string) => style.getPropertyValue(name);
    const near = new Set([hover]);
    for (const [i, j] of edges) {
      if (i === hover) near.add(j);
      if (j === hover) near.add(i);
    }
    ctx.clearRect(0, 0, w, h);
    for (const [i, j, weight] of edges) {
      const lit = i === hover || j === hover;
      ctx.strokeStyle = colour(lit ? "--highlight" : "--accent");
      ctx.globalAlpha = lit
        ? 0.9
        : hover < 0
          ? 0.04 * Math.min(weight, 5)
          : 0.03;
      ctx.beginPath();
      ctx.moveTo(nodes[i].x, nodes[i].y);
      ctx.lineTo(nodes[j].x, nodes[j].y);
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.font = `12px ${style.fontFamily}`;
    // busiest tags claim their label space first; later ones give way
    const taken: { x: number; y: number; half: number }[] = [];
    nodes.forEach((n, i) => {
      const dim = hover >= 0 && !near.has(i);
      const twinkle = still ? 1 : 0.85 + Math.sin(time / 600 + i * 7) * 0.15;
      ctx.globalAlpha = dim ? 0.2 : twinkle;
      ctx.fillStyle = colour(i === hover ? "--highlight" : "--accent");
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = dim ? 0 : 12;
      ctx.beginPath();
      ctx.arc(n.x, n.y, radius(n), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      const label = i === hover ? `${n.name} · ${n.count}` : n.name;
      const half = ctx.measureText(label).width / 2 + 3;
      const x = Math.max(half, Math.min(w - half, n.x));
      const y = n.y - radius(n) - 5;
      const clash = taken.some(
        t => Math.abs(t.x - x) < t.half + half && Math.abs(t.y - y) < 13
      );
      if (!dim && (i === hover || !clash)) {
        taken.push({ x, y, half });
        ctx.globalAlpha = 1;
        ctx.fillStyle = colour("--foreground");
        ctx.fillText(label, x, y);
      }
    });
  };

  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * devicePixelRatio;
    canvas.height = h * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    heat = 1;
    draw(0);
  };
  const resizer = new ResizeObserver(resize);
  resizer.observe(canvas);

  if (still) for (let i = 0; i < 300; i++) step();
  const loop = (time: number) => {
    if (!canvas.isConnected) return resizer.disconnect();
    if (!still) step();
    draw(time);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const pick = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const found = nodes.findIndex(
      n => Math.hypot(n.x - x, n.y - y) < radius(n) + 8
    );
    return { x, y, found };
  };
  canvas.addEventListener("pointerdown", e => {
    const { found } = pick(e);
    drag = hover = found;
    moved = false;
    if (found >= 0) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    const { x, y, found } = pick(e);
    if (drag >= 0) {
      moved ||= Math.hypot(nodes[drag].x - x, nodes[drag].y - y) > 4;
      nodes[drag].x = x;
      nodes[drag].y = y;
      heat = Math.max(heat, 0.4);
    } else {
      hover = found;
      canvas.style.cursor = found >= 0 ? "pointer" : "default";
    }
  });
  canvas.addEventListener("pointerup", () => {
    if (drag >= 0 && !moved) navigate(nodes[drag].url);
    drag = -1;
  });
  canvas.addEventListener("pointerleave", () => drag < 0 && (hover = -1));
}

document.addEventListener("astro:page-load", () => {
  const canvas = document.querySelector<HTMLCanvasElement>("canvas.sky");
  if (!canvas || canvas.dataset.bound) return;
  canvas.dataset.bound = "true";
  sky(canvas);
});
