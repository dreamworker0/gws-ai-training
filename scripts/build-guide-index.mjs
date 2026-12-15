// 그림·실습 페이지(guides/*.html) 본문을 소제목(section) 단위로 잘라 검색 색인을 만든다.
//
//   node scripts/build-guide-index.mjs          # guide-index.js 를 다시 쓴다
//   node scripts/build-guide-index.mjs --check  # 낡았으면 실패(커밋 훅·CI)
//
// 왜 (2026-12-15 사용자님): 검색창이 항목 제목·요약만 찾아서 「숨은참조」「보내기 취소」처럼
// 페이지 본문에만 있는 말로는 아무것도 안 걸렸다. 본문은 iframe 안이라 find.js 가 못 본다.
// → 페이지를 고칠 때마다 이 색인을 다시 만든다(커밋 훅에서 자동).

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "guide-index.js");
const MAX = 1500; // 소제목 하나당 본문 글자 수 상한(색인 크기를 묶어 둔다)

const data = readFileSync(join(ROOT, "data.js"), "utf8");
const { CURRICULUM } = new Function(data + "return {CURRICULUM};")();

const decode = (s) => s
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const text = (html) => decode(html
  .replace(/<(script|style|svg|template|figure)[\s\S]*?<\/\1>/gi, " ")
  .replace(/<[^>]+>/g, " "))
  .replace(/\s+/g, " ").trim();

const rows = [];
for (const it of CURRICULUM) {
  const main = (it.pages || []).find((p) => p.main);
  if (!main || !/^guides\/[^/]+\.html$/.test(main.u)) continue;
  const file = join(ROOT, main.u);
  if (!existsSync(file)) continue;
  const html = readFileSync(file, "utf8");
  const re = /<section\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/gi;
  let m;
  while ((m = re.exec(html))) {
    const h2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>/i.exec(m[2]);
    if (!h2) continue;
    const head = text(h2[1]).replace(/^\d{1,2}\s+/, "");
    const body = text(m[2].replace(h2[0], " ")).slice(0, MAX);
    rows.push([it.id, m[1], head, body]);
  }
}

const out =
  "/* 자동 생성 — scripts/build-guide-index.mjs. 손으로 고치지 마세요.\n" +
  "   그림·실습 페이지 본문 검색 색인: [항목 id, 소제목 id, 소제목, 본문] */\n" +
  "var GUIDE_INDEX = " + JSON.stringify(rows).replace(/\],\[/g, "],\n[") + ";\n";

if (process.argv.includes("--check")) {
  const now = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (now !== out) {
    console.error("본문 검색 색인이 낡았습니다 — node scripts/build-guide-index.mjs");
    process.exit(1);
  }
  console.log(`본문 검색 색인 그대로 · 소제목 ${rows.length}개`);
} else {
  writeFileSync(OUT, out);
  console.log(`본문 검색 색인을 만들었습니다 · 소제목 ${rows.length}개 · ${Math.round(out.length / 1024)}KB`);
}
