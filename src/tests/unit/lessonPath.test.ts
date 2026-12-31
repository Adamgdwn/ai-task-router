import { returnLesson } from "../../guide/lessonPath";

const marketing = "/learn/work/marketing/first-prompts";
it.each([marketing, "/learn/start-from-zero/safe-use", "/learn/work/operations-supply-chain/governed-capstone",
  "/courses/workplace-ai-confidence/lessons/first-repeatable-workflow",
  "/courses/board-ai-governance/lessons/the-confidential-boardroom"])("returns only a known lesson %s", path => {
  expect(returnLesson("#returnTo=" + path)).toBe(path);
  expect(returnLesson("#returnTo=" + encodeURIComponent(path))).toBe(path);
});
it.each(["", "//external.invalid", "https://oldskoolai.com" + marketing, "javascript:alert(1)", "/account",
  "/learn/work/invalid/first-prompts", "/learn/work/hr/unknown", "/learn/work/hr/../marketing/first-prompts",
  "/learn/work/marketing%2F..%2Ffirst-prompts", "/learn/work\\marketing/first-prompts", "%252Flearn%252Fwork",
  marketing + "/..", marketing + "?next=//external.invalid", marketing + "&returnTo=" + marketing, marketing + "#fragment",
  marketing + "%00", marketing + "&text=example"])("drops untrusted navigation %s", path => {
  expect(returnLesson("#returnTo=" + path)).toBeUndefined();
});
