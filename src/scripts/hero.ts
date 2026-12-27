const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function network(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const mouse = { x: -999, y: -999 };
  let w = 0;
  let h = 0;
  let visible = true;
  let frame = 0;
  const dots = Array.from({ length: 70 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0008,
    vy: (Math.random() - 0.5) * 0.0012,
  }));

  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * devicePixelRatio;
    canvas.height = h * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  };

  const draw = () => {
    const accent = getComputedStyle(canvas).color;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ctx.strokeStyle = accent;
    const points = dots.map(d => {
      if (!still()) {
        d.x = (d.x + d.vx + 1) % 1;
        d.y = (d.y + d.vy + 1) % 1;
      }
      return { x: d.x * w, y: d.y * h };
    });
    points.push(mouse);
    points.forEach((a, i) => {
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
      for (const b of points.slice(i + 1)) {
        const reach = b === mouse ? 150 : 90;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > reach) continue;
        ctx.globalAlpha = (1 - dist / reach) * 0.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    });
  };

  const loop = () => {
    if (!canvas.isConnected) return observers.forEach(o => o.disconnect());
    draw();
    if (visible && !still()) frame = requestAnimationFrame(loop);
  };

  const resizer = new ResizeObserver(() => (resize(), draw()));
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) loop();
  });
  const observers = [resizer, watcher];
  resizer.observe(canvas);
  watcher.observe(canvas);

  const box = canvas.parentElement!;
  box.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  box.addEventListener("pointerleave", () => (mouse.x = mouse.y = -999));
}

function typewriter(link: HTMLAnchorElement) {
  const posts: { title: string; url: string }[] = JSON.parse(
    link.dataset.posts!
  );
  let post = 0;
  let length = posts[0].title.length;
  let step = -1;
  const tick = () => {
    if (!link.isConnected) return;
    // Hold still while someone is about to click it
    if (link.matches(":hover, :focus")) return void setTimeout(tick, 500);
    length += step;
    let wait = step > 0 ? 45 : 18;
    if (length <= 0) {
      step = 1;
      post = (post + 1) % posts.length;
      link.href = posts[post].url;
    } else if (length >= posts[post].title.length) {
      step = -1;
      wait = 2500;
    }
    link.textContent = posts[post].title.slice(0, length) || "\u00a0";
    setTimeout(tick, wait);
  };
  if (!still() && posts.length) setTimeout(tick, 2500);
}

document.addEventListener("astro:page-load", () => {
  const canvas = document.querySelector<HTMLCanvasElement>(".hero-fx canvas");
  if (!canvas || canvas.dataset.bound) return;
  canvas.dataset.bound = "true";
  network(canvas);
  typewriter(document.querySelector<HTMLAnchorElement>(".terminal a")!);
});
