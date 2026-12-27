import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import type { AstroIntegration } from "astro";

const hash = (code: string) =>
  `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
const decode = (s: string) =>
  s.replaceAll("&#39;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");

/**
 * Writes Cloudflare Pages' `_headers` after each build. Inline scripts are
 * allowed by hash, collected from the built HTML, so the policy never goes
 * stale. A post's own inline <script> is allowed too: you wrote it.
 */
export default function securityHeaders(): AstroIntegration {
  return {
    name: "security-headers",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const scripts = new Set<string>();
        const handlers = new Set<string>();
        const files = await readdir(dir, { recursive: true });
        for (const file of files.filter(f => f.endsWith(".html"))) {
          const html = await readFile(new URL(file, dir), "utf8");
          for (const [, attrs, body] of html.matchAll(
            /<script\b([^>]*)>([\s\S]*?)<\/script>/g
          )) {
            if (!/\ssrc=|json/.test(attrs)) scripts.add(hash(body));
          }
          // only look inside tags, so code samples aren't mistaken for handlers
          for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
            for (const [, code] of tag.matchAll(/\son[a-z]+="([^"]*)"/g)) {
              handlers.add(hash(decode(code)));
            }
          }
        }

        const policy = [
          "default-src 'self'",
          // wasm-unsafe-eval: Pagefind's search runs as WebAssembly
          `script-src 'self' 'wasm-unsafe-eval' ${[...scripts].sort().join(" ")}`,
          `script-src-attr 'unsafe-hashes' ${[...handlers].sort().join(" ")}`,
          // Shiki's code colouring relies on style attributes
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com",
          "img-src 'self' data: blob: https:",
          "worker-src 'self' blob:",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "frame-ancestors 'none'",
        ].join("; ");

        const headers = `/*
  Content-Security-Policy: ${policy}
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()

# no-transform stops Cloudflare injecting its analytics script into pages.
# Pages only (they all end in a slash), so asset caching is left alone.
/
  Cache-Control: public, max-age=0, must-revalidate, no-transform

/*/
  Cache-Control: public, max-age=0, must-revalidate, no-transform
`;
        // Cloudflare ignores any header line longer than 2000 characters
        const longest = Math.max(...headers.split("\n").map(l => l.length));
        if (longest > 2000) {
          throw new Error(`_headers line is ${longest} characters (max 2000)`);
        }
        await writeFile(new URL("_headers", dir), headers);
        logger.info(`CSP written with ${scripts.size} script hashes`);
      },
    },
  };
}
