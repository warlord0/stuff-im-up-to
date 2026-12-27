import { navigate } from "astro:transitions/client";

type Item = { title: string; hint?: string; url?: string; run?: () => void };
type Result = { url: string; excerpt: string; meta: { title: string } };

// ponytail: the RSS feed doubles as the post index; emit a JSON one if it gets heavy
let posts: Promise<Item[]> | undefined;
let items: Item[] = [];
let active = 0;
let query = 0;

const dialog = () => document.querySelector<HTMLDialogElement>("#palette");

function getPosts(url: string) {
  posts ??= fetch(url)
    .then(r => r.text())
    .then(xml =>
      [
        ...new DOMParser()
          .parseFromString(xml, "text/xml")
          .querySelectorAll("item"),
      ].map(item => ({
        title: item.querySelector("title")?.textContent ?? "",
        url: new URL(item.querySelector("link")?.textContent ?? "/").pathname,
      }))
    )
    .catch(() => ((posts = undefined), []));
  return posts;
}

async function search(d: HTMLDialogElement, term: string) {
  // A full URL stops Vite trying to transform this public/ file in dev
  const src = new URL(d.dataset.pagefind!, location.origin).href;
  const pagefind = await import(/* @vite-ignore */ src);
  const found = await pagefind.debouncedSearch(term, {}, 120);
  if (!found) return null; // superseded by newer typing
  const data: Result[] = await Promise.all(
    found.results.slice(0, 7).map((r: { data: () => Result }) => r.data())
  );
  return data.map(r => ({
    title: r.meta.title,
    hint: r.excerpt,
    url: r.url,
  }));
}

function commands(d: HTMLDialogElement): Item[] {
  const pages: Item[] = JSON.parse(d.dataset.pages!);
  return [
    ...pages,
    {
      title: "Toggle light / dark",
      run: () => document.querySelector<HTMLElement>("#theme-btn")?.click(),
    },
    {
      title: "Surprise me (random post)",
      run: async () => {
        const all = await getPosts(d.dataset.rss!);
        const pick = all[Math.floor(Math.random() * all.length)];
        if (pick?.url) navigate(pick.url);
      },
    },
  ];
}

async function update() {
  const d = dialog();
  if (!d) return;
  const term = d.querySelector("input")!.value.trim();
  const mine = ++query;
  const matching = commands(d).filter(c =>
    c.title.toLowerCase().includes(term.toLowerCase())
  );
  let next: Item[];
  if (!term) {
    next = [...matching, ...(await getPosts(d.dataset.rss!)).slice(0, 5)];
  } else {
    try {
      const results = await search(d, term);
      if (!results) return;
      next = [...results, ...matching];
    } catch {
      next = [
        ...matching,
        { title: "Search index missing: run `npm run build` once" },
      ];
    }
  }
  if (mine !== query) return;
  items = next;
  active = 0;
  render(d);
}

function render(d: HTMLDialogElement) {
  d.querySelector("ul")!.replaceChildren(
    ...items.map((item, i) => {
      const li = document.createElement("li");
      li.id = `palette-item-${i}`;
      li.role = "option";
      li.style.setProperty("--i", String(i));
      const title = document.createElement("span");
      title.textContent = item.title;
      li.append(title);
      if (item.hint) {
        const hint = document.createElement("small");
        hint.innerHTML = item.hint; // Pagefind excerpt: escaped text plus <mark>
        li.append(hint);
      }
      li.addEventListener("pointermove", () => select(d, i));
      li.addEventListener("click", () => choose(d, i));
      return li;
    })
  );
  select(d, active);
}

function select(d: HTMLDialogElement, i: number) {
  if (!items.length) return;
  active = (i + items.length) % items.length;
  d.querySelectorAll("li").forEach((li, n) =>
    li.setAttribute("aria-selected", String(n === active))
  );
  d.querySelector("input")!.setAttribute(
    "aria-activedescendant",
    `palette-item-${active}`
  );
}

function choose(d: HTMLDialogElement, i: number) {
  const item = items[i];
  if (!item) return;
  d.close();
  if (item.run) item.run();
  else if (item.url) navigate(item.url);
}

function open() {
  const d = dialog();
  if (!d || d.open) return;
  const input = d.querySelector("input")!;
  input.value = "";
  d.showModal();
  update();
}

function bind() {
  const d = dialog();
  if (!d || d.dataset.bound) return;
  d.dataset.bound = "true";
  d.querySelector("input")!.addEventListener("input", update);
  d.addEventListener("click", e => e.target === d && d.close());
  d.addEventListener("keydown", e => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      select(d, active + step);
      d.querySelector(`#palette-item-${active}`)?.scrollIntoView({
        block: "nearest",
      });
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(d, active);
    }
  });
}

document.addEventListener("astro:page-load", bind);

document.addEventListener("keydown", e => {
  const typing = (e.target as HTMLElement).closest(
    "input, textarea, select, [contenteditable]"
  );
  if (
    (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) ||
    (e.key === "/" && !typing)
  ) {
    e.preventDefault();
    open();
  }
});

// Capture phase, so this runs before the view-transition router follows the link
document.addEventListener(
  "click",
  e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!(e.target as HTMLElement).closest("[data-open-palette]")) return;
    e.preventDefault();
    open();
  },
  true
);
