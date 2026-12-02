import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const data = await readFile(new URL("data.js", root), "utf8");
const find = await readFile(new URL("find.js", root), "utf8");
const Find = new Function(`${data}\n${find}\nreturn Find;`)();

assert.equal(typeof Find.tagMatches, "function", "태그 교집합 검색을 제공해야 함");
assert.equal(typeof Find.tagOptions, "function", "태그 목록을 제공해야 함");
assert.equal(typeof Find.toggleTag, "function", "태그 선택을 제공해야 함");

assert.deepEqual(Find.tagMatches([]).map((item) => item.id), [], "선택 전에는 결과를 펼치지 않음");
assert.deepEqual(
  Find.tagMatches(["협업", "클라우드"]).map((item) => item.id),
  ["a01", "a02"],
  "고른 태그가 모두 붙은 강의 항목만 표시",
);
assert.deepEqual(Find.tagMatches(["없는 태그"]).map((item) => item.id), []);

const cloud = Find.tagOptions(["협업"], "클라 우드");
assert.deepEqual(cloud.map((option) => option.tag), ["클라우드"], "공백 차이를 무시하고 태그 이름 검색");
assert.equal(cloud[0].count, 2, "태그 사용 강의 항목 수 표시");
assert.equal(cloud[0].disabled, false);
assert.equal(Find.tagOptions(["협업"], "앱 만들기")[0].disabled, true,
  "현재 선택과 겹치는 강의 항목이 없는 태그는 선택 불가");

assert.deepEqual(Find.toggleTag(["협업"], "클라우드"), ["협업", "클라우드"]);
assert.deepEqual(Find.toggleTag(["협업", "클라우드"], "협업"), ["클라우드"], "선택 해제");
assert.deepEqual(Find.toggleTag(["협업"], "앱 만들기"), ["협업"], "결과가 없는 조합은 추가하지 않음");
assert.deepEqual(Find.toggleTag(["협업", "클라우드", "기초"], "메모"),
  ["협업", "클라우드", "기초"], "네 번째 태그는 추가하지 않음");

const desktopDriveVideo = Find.search("윈도우탐색기");
assert.deepEqual(
  desktopDriveVideo.map(({ kind, label, hash }) => ({ kind, label, hash })),
  [{
    kind: "영상",
    label: "구글 드라이브+윈도우탐색기 동기화 및 폴더, 파일 정리 방법 소개 📂",
    hash: "#a02",
  }],
  "데스크톱용 구글 드라이브 영상은 해당 강의 항목에서 검색되어야 함",
);
/* 옛 태그 검색어는 항목별 keywords 로 원래 항목에만 — 12-02 사용자님 결정(개념 absorbs 는 검색어 아님) */
const hashes = (q) => Find.search(q).filter((e) => e.kind === "항목").map((e) => e.hash);
assert.equal(hashes("회의")[0], "#a08", "「회의」로 찾으면 구글 미트 항목이 1등");
assert.ok(hashes("설문").includes("#a10"), "「설문」으로 설문지 항목이 찾아져야 함");
/* 「개인정보」는 옛 태그로는 dxax 하나뿐 — 1등이어야 하고, 본문에 그 말이 없는 계정·보안 항목(a05-gcpw 등)으로 퍼지면 안 됨.
   본문(강의 정리)에 「개인정보」가 나오는 항목은 글자 검색이라 함께 걸린다(태그와 무관). */
const privacy = hashes("개인정보");
assert.equal(privacy[0], "#dxax", "「개인정보」는 원래 항목(dxax)이 1등");
for (const id of ["#a05-gcpw", "#a05-flex", "#setup", "#a05"]) {
  assert.ok(!privacy.includes(id), `「개인정보」가 개념(계정·보안)을 타고 ${id} 로 퍼지면 안 됨`);
}
assert.ok(hashes("보안").includes("#b06-sec"), "「보안」으로 앱 보안 점검 항목이 찾아져야 함");
assert.ok(hashes("앱스스크립트").includes("#b03"), "도구 absorbs 「앱스스크립트」도 검색어");
assert.ok(!Find.conceptNames(Find.tagMatches(["협업"])[0]).includes("회의"), "absorbs 는 화면 표시에 안 나옴");
console.log("tag search: ok");
