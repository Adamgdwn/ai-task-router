// Public route names only. The host still checks access when the learner opens a lesson.
const paths = new Set<string>();
const core = ["what-ai-can-do", "safe-use", "first-prompts", "reviewing-outputs", "first-workflow"];
for (const lesson of core) paths.add("/learn/start-from-zero/" + lesson);
for (const area of ["finance", "operations-supply-chain", "hr", "marketing", "it", "sales", "project-management", "hse"]) {
  for (const lesson of [...core, "governed-capstone"]) paths.add("/learn/work/" + area + "/" + lesson);
}
for (const lesson of ["what-ai-can-and-cannot-do", "safe-use-in-practice", "prompting-without-jargon",
  "review-before-you-trust-it", "first-repeatable-workflow"]) {
  paths.add("/courses/workplace-ai-confidence/lessons/" + lesson);
}
for (const lesson of ["the-boards-two-jobs-with-ai", "what-ai-can-and-cannot-do-for-a-board",
  "using-ai-to-sharpen-board-judgment", "the-confidential-boardroom", "your-duty-in-the-age-of-ai",
  "overseeing-the-organizations-ai", "ai-risk-through-a-board-lens", "the-rulebook-frameworks-and-canadian-regulation",
  "seeing-around-corners-monitoring-and-assurance", "leading-the-whole-system-capstone"]) {
  paths.add("/courses/board-ai-governance/lessons/" + lesson);
}

export function lessonPath(value?: string) {
  return value && paths.has(value) ? value : undefined;
}

// The host adds one pathname in a fragment. It stays out of requests, referrers and storage.
export function returnLesson(hash: string) {
  if (!hash.startsWith("#returnTo=") || hash.includes("&")) return undefined;
  return lessonPath(new URLSearchParams(hash.slice(1)).get("returnTo") ?? undefined);
}
