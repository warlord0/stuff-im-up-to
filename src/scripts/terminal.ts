import { navigate } from "astro:transitions/client";

type Post = {
  slug: string;
  year: string;
  date: string;
  title: string;
  tags: string[];
  size: number;
  url: string;
};

const HELP = `ls [-lahtr] [year]  list years, or the posts in one (also: ll)
pwd            where am I
cd <year>      change directory (cd .. to go back)
cat <post>     read a post here
open <post>    open a post in the normal view
grep <words>   full-text search
tags [tag]     list tags, or the posts with one
random         a post at random
theme          light / dark
clear          clear the screen
exit           back to the home page`;

function terminal(root: HTMLElement) {
  const posts: Post[] = JSON.parse(root.dataset.posts!);
  const out = root.querySelector<HTMLElement>(".out")!;
  const input = root.querySelector("input")!;
  const prompt = root.querySelector(".prompt")!;
  const years = [...new Set(posts.map(p => p.year))].sort();
  const history: string[] = [];
  let cursor = 0;
  let cwd = "";

  // textContent everywhere: nothing typed or fetched is ever parsed as HTML
  const print = (text: string, url?: string, label = "") => {
    const line = document.createElement("div");
    line.textContent = label;
    if (url) {
      const a = document.createElement("a");
      a.href = url;
      a.textContent = text;
      line.append(a);
    } else line.textContent += text;
    out.append(line);
    root.scrollTop = root.scrollHeight;
  };
  const list = (found: Post[]) => {
    found.forEach(p => {
      print(`${p.year}/${p.slug}`, p.url, `${p.date}  `);
      print(`            ${p.title}`);
    });
    print(`${found.length} post(s)`);
  };
  type Entry = {
    name: string;
    dir: boolean;
    size: number;
    date: string;
    url?: string;
    title?: string;
  };
  // "Dec 25  2026", as ls prints anything not from the last six months
  const stamp = (date: string) => {
    const d = new Date(date);
    const month = d.toLocaleString("en-US", {
      month: "short",
      timeZone: "UTC",
    });
    const day = String(d.getUTCDate()).padStart(2);
    return `${month} ${day}  ${d.getUTCFullYear()}`;
  };
  const human = (n: number) =>
    n < 1024 ? String(n) : `${(n / 1024).toFixed(1)}K`;

  const ls = (arg: string) => {
    const words = arg.split(" ").filter(Boolean);
    const flags = words
      .filter(w => w.startsWith("-"))
      .join("")
      .replaceAll("-", "");
    const bad = [...flags].find(f => !"lahtr1".includes(f));
    if (bad) return print(`ls: invalid option -- '${bad}'`);

    const path = words.find(w => !w.startsWith("-"));
    const year = (path ?? cwd).replace(/^~?\/|\/$/g, "");
    let entries: Entry[];
    if (["", "~", ".."].includes(year))
      entries = years.map(y => {
        const inside = posts.filter(p => p.year === y);
        const date = inside.map(p => p.date).sort();
        return {
          name: `${y}/`,
          dir: true,
          size: 4096,
          date: date.at(-1)!,
        };
      });
    else if (years.includes(year))
      entries = posts
        .filter(p => p.year === year)
        .map(p => ({ ...p, name: p.slug, dir: false }));
    else {
      // a single file: slug, year/slug, or a slug in this directory
      const parts = year.split("/");
      const slug = parts.pop();
      const dir = parts.join("/") || cwd;
      const file = posts.find(p => p.slug === slug && (!dir || p.year === dir));
      if (!file)
        return print(`ls: cannot access '${path}': No such file or directory`);
      entries = [{ ...file, name: path!, dir: false }];
    }
    const single = entries.length === 1 && !entries[0].dir && !!path;

    entries.sort((a, b) =>
      flags.includes("t")
        ? b.date.localeCompare(a.date)
        : a.name.localeCompare(b.name)
    );
    if (flags.includes("r")) entries.reverse();
    if (flags.includes("a") && !single) {
      const today = new Date().toISOString().slice(0, 10);
      entries.unshift(
        ...[".", ".."].map(name => ({
          name,
          dir: true,
          size: 4096,
          date: today,
        }))
      );
    }

    const long = flags.includes("l");
    if (long && !single) print(`total ${entries.length}`);
    const size = flags.includes("h") ? human : String;
    const width = Math.max(...entries.map(e => size(e.size).length));
    for (const e of entries) {
      const meta = long
        ? `${e.dir ? "drwxr-xr-x" : "-rw-r--r--"} ${root.dataset.owner} ${size(e.size).padStart(width)} ${stamp(e.date)} `
        : "";
      print(e.name, e.url, meta);
      if (e.title) out.lastElementChild!.querySelector("a")!.title = e.title;
    }
  };

  const find = (name = "") => {
    const slug = name.replace(/\/$/, "").split("/").at(-1);
    const post = posts.find(p => p.slug === slug);
    if (!post) print(`${name || "?"}: no such post (try ls)`);
    return post;
  };

  const commands: Record<string, (arg: string) => void | Promise<void>> = {
    help: () => print(HELP),
    clear: () => out.replaceChildren(),
    ls,
    ll: arg => ls(`-l ${arg}`),
    pwd: () => print(`/home/${root.dataset.owner}/blog${cwd && `/${cwd}`}`),
    cd: arg => {
      const year = arg.replace(/\/$/, "");
      if (["", "..", "~", "/"].includes(year)) cwd = "";
      else if (years.includes(year)) cwd = year;
      else print(`cd: ${arg}: no such directory`);
      prompt.textContent = `~${cwd && `/${cwd}`} $`;
    },
    cat: async arg => {
      const post = find(arg);
      if (!post) return;
      const res = await fetch(post.url);
      if (!res.ok) return print(`cat: ${arg}: ${res.status}`);
      const doc = new DOMParser().parseFromString(
        await res.text(),
        "text/html"
      );
      print(`# ${post.title}\n`);
      doc
        .querySelectorAll("#article > *")
        .forEach(el => print(`${el.textContent?.trim()}\n`));
      print("read it properly →", post.url);
    },
    open: arg => {
      const post = find(arg);
      if (post) navigate(post.url);
    },
    grep: async arg => {
      if (!arg) return print("usage: grep <words>");
      try {
        // A full URL stops Vite trying to transform this public/ file in dev
        const src = new URL(root.dataset.pagefind!, location.origin).href;
        const pagefind = await import(/* @vite-ignore */ src);
        const { results } = await pagefind.search(arg);
        const found = await Promise.all(
          results.map((r: { data: () => unknown }) => r.data())
        );
        // like grep -r: path:matching text, and only below the current directory
        const hits = (found as { url: string; excerpt: string }[]).flatMap(
          ({ url, excerpt }) => {
            const post = posts.find(p => p.url === url);
            if (!post || (cwd && post.year !== cwd)) return [];
            const path = cwd ? post.slug : `${post.year}/${post.slug}`;
            // textContent drops the <mark> tags and decodes entities
            const text = new DOMParser().parseFromString(excerpt, "text/html")
              .body.textContent;
            return [{ path, url, text }];
          }
        );
        hits.slice(0, 20).forEach(h => {
          print(h.path, h.url);
          out.lastElementChild!.append(`: ${h.text}`);
        });
        print(`${hits.length} match(es)`);
      } catch {
        print("grep: no search index, run `npm run build` once");
      }
    },
    tags: arg => {
      if (arg)
        return list(
          posts.filter(p =>
            p.tags.some(t => t.toLowerCase() === arg.toLowerCase())
          )
        );
      const all = posts.flatMap(p => p.tags.map(t => t.toLowerCase()));
      print([...new Set(all)].sort().join("  "));
    },
    random: () => list([posts[Math.floor(Math.random() * posts.length)]]),
    theme: () => document.querySelector<HTMLElement>("#theme-btn")?.click(),
    exit: () => void navigate("/"),
    whoami: () => print("a curious visitor"),
    sudo: () => print("Nice try. This incident will be reported."),
  };

  // what can follow each command
  const candidates = (command: string, word: string) => {
    const dirs = years.map(y => `${y}/`);
    if (command === "cd") return dirs;
    if (command === "tags")
      return [...new Set(posts.flatMap(p => p.tags.map(t => t.toLowerCase())))];
    if (!["ls", "ll", "cat", "open"].includes(command)) return [];
    // 2026/some-post, a slug in this directory, or from the top any slug
    if (word.includes("/")) return posts.map(p => `${p.year}/${p.slug}`);
    if (cwd) return posts.filter(p => p.year === cwd).map(p => p.slug);
    return word ? [...dirs, ...posts.map(p => p.slug)] : dirs;
  };

  const complete = () => {
    const words = input.value.split(" ");
    const word = words.at(-1)!;
    const pool =
      words.length === 1 ? Object.keys(commands) : candidates(words[0], word);
    const hits = pool.filter(c => c.startsWith(word)).sort();
    if (!hits.length) return;
    let common = hits[0];
    while (!hits.every(h => h.startsWith(common))) common = common.slice(0, -1);
    words[words.length - 1] = common;
    // a finished word gets a space; a directory waits for what's inside
    const done = hits.length === 1 && !common.endsWith("/");
    input.value = words.join(" ") + (done ? " " : "");
    if (hits.length > 1 && common === word) {
      print(`${prompt.textContent} ${input.value}`);
      print(hits.slice(0, 60).join("  "));
      if (hits.length > 60) print(`…and ${hits.length - 60} more`);
    }
  };

  input.addEventListener("keydown", async e => {
    if (e.key === "Tab" && !e.shiftKey && input.value) {
      e.preventDefault();
      complete();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      cursor = Math.max(
        0,
        Math.min(history.length, cursor + (e.key === "ArrowUp" ? -1 : 1))
      );
      input.value = history[cursor] ?? "";
    } else if (e.key === "Enter") {
      const line = input.value.trim();
      input.value = "";
      print(`${prompt.textContent} ${line}`);
      if (!line) return;
      cursor = history.push(line);
      const [name, ...rest] = line.split(/\s+/);
      if (Object.hasOwn(commands, name)) await commands[name](rest.join(" "));
      else print(`${name}: command not found (try help)`);
    }
  });
  root.addEventListener("click", () => {
    if (!getSelection()?.toString()) input.focus();
  });

  print("Welcome. Type help, or try: ls 2026\n");
  input.focus({ preventScroll: true });
}

document.addEventListener("astro:page-load", () => {
  const root = document.querySelector<HTMLElement>(".term");
  if (!root || root.dataset.bound) return;
  root.dataset.bound = "true";
  terminal(root);
});
