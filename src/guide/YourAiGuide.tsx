import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { promptParts } from "../domain/prompting/promptParts";
import { lessonPath } from "./lessonPath";
import { descriptionLimit, guideKinds, localOnlyReason, type GuideDecision, type GuideKind, type LessonReference } from "./contract";
import { requestGuide, type GuideOutcome } from "./client";
import { coachingHint, examples, localHints, names, promptFocus, questions } from "./coaching";
import "./guide.css";

export type GuideProps = {
  // Supplied by the host for presentation. These values grant no server permissions.
  access: "standard" | "available" | "assessment";
  context?: LessonReference;
  initialKind?: GuideKind;
  returnPath?: string;
  // The website supplies the next permitted unfinished lesson from its own progress data.
  nextLesson?: { path: string; title: string };
  localOnly?: boolean;
  onChoose?: (text: string, result?: Extract<GuideDecision, { kind: "choose" }>) => void;
  // Approved lesson text only. Never supply a learner response or generated prose.
  hintFor?: (decision: Extract<GuideDecision, { kind: "stuck" }>) => string | undefined;
  resourceFor?: (decision: Extract<GuideDecision, { kind: "stuck" }>) => { title: string; path: string } | undefined;
};

const fallback = {
  blocked: "Nothing was sent. Here’s a general tip.",
  access: "Enhanced checks need current course access. The free Router is still available.",
  unavailable: "The Guide couldn’t finish this check. Here’s a general tip.",
  limit: "The check limit has been reached. You can still practise here.",
  unclear: "I’m unsure which suggestion fits. Here’s a general tip.",
  offline: "You’re offline. Here’s a general tip.",
};

export function YourAiGuide(props: GuideProps) {
  const back = lessonPath(props.returnPath);
  const next = props.access !== "assessment" && lessonPath(props.nextLesson?.path);
  return <section className="aiGuide" aria-label="Your AI Guide">
    <h2>Your AI Guide</h2>
    {props.access === "assessment"
      ? <p>Use your own judgement for this activity. Return to the lesson to review the skill.</p>
      : <GuideForm {...props} key={JSON.stringify([props.access, props.context, props.localOnly, props.returnPath, props.initialKind])} />}
    {next && props.nextLesson?.title && <p><a href={next}>What should I do next? {props.nextLesson.title}</a></p>}
    {back && <a href={back}>Back to your lesson</a>}
  </section>;
}

function GuideForm({ access, context, initialKind, onChoose, hintFor, resourceFor, localOnly }: GuideProps) {
  const [kind, setKind] = useState<GuideKind>(initialKind && guideKinds.includes(initialKind) ? initialKind : "choose");
  const fieldId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<GuideOutcome>();
  const active = useRef<AbortController | null>(null);
  const resultPanel = useRef<HTMLDivElement>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (outcome) resultPanel.current?.scrollIntoView({ block: "nearest" });
  }, [outcome]);
  const limit = descriptionLimit(kind);
  const block = localOnlyReason(text, kind);
  const canSend = access === "available" && !localOnly && !block;
  const decision = outcome?.source === "guide" ? outcome.decision : undefined;
  const lessonHint = decision?.kind === "stuck" ? hintFor?.(decision) : undefined;
  const hint = typeof lessonHint === "string" ? lessonHint.trim() : "";
  const resource = decision?.kind === "stuck" ? resourceFor?.(decision) : undefined;
  const resourcePath = lessonPath(resource?.path);

  function clear() {
    active.current?.abort();
    active.current = null;
    setOutcome(undefined);
    setConsent(false);
    setBusy(false);
  }
  async function check(event: FormEvent) {
    event.preventDefault();
    if (active.current) return;
    setConsent(false);
    if (!canSend || !consent) {
      setOutcome({ source: "local", reason: "blocked" });
      return;
    }
    const current = new AbortController();
    active.current = current;
    setBusy(true);
    setOutcome(undefined);
    const result = await requestGuide({
      version: 1, kind, description: text.trim(), consent: true, sensitivity: "public",
      ...(context ? { context } : {}),
    }, current.signal);
    if (!current.signal.aborted) {
      active.current = null;
      setBusy(false);
      setOutcome(result);
    }
  }
  return <form onSubmit={check}>
    <label>What would help?
      <select value={kind} onChange={event => { clear(); setKind(event.target.value as GuideKind); }}>
        {guideKinds.map(key => <option key={key} value={key}>{names[key]}</option>)}
      </select>
    </label>
    <label htmlFor={fieldId}>{questions[kind]}</label>
    <textarea id={fieldId} ref={field} rows={kind === "prompt" ? 4 : 3} autoComplete="off" maxLength={limit}
      aria-describedby={fieldId + "-count " + fieldId + "-privacy"} placeholder={examples[kind]}
      spellCheck={false} value={text} onChange={event => { clear(); setText(event.target.value); }} />
    <small id={fieldId + "-count"}>{text.length} / {limit} characters</small>
    <p id={fieldId + "-privacy"}>Use a public or invented example. Leave out names, addresses, other contact details, private work and course answers. The privacy check can miss things.</p>
    {text.trim() && block && <p role="status">{block === "assessment"
      ? "Do assessed work yourself. Review the lesson before trying again."
      : text.trim().length > limit ? "Shorten this example to " + limit + " characters for this check."
      : block === "unclear" ? "Describe one concrete result you want."
      : "This may be sensitive or outside the guide’s scope. Keep it local and check with an authorized person."}</p>}
    {canSend && <div className="guideNotice">
      <p><strong>OldSkoolAI doesn’t save your text or the answer.</strong> TypeSafe may keep your text and process it outside Canada.</p>
      <p>For about 40 days we keep your account ID, time, course, kind of help, whether you got an answer, cost and a scrambled one-time key to prevent double counting. We keep daily totals without account IDs for 13 months.</p>
    </div>}
    {canSend && <label className="guideConsent"><input type="checkbox" checked={consent} disabled={busy}
      onChange={event => { setOutcome(undefined); setConsent(event.target.checked); }} />
      <span>I confirm this example is public. Send only the text above to TypeSafe, an outside AI service, for this one check.
        {context && " OldSkoolAI also checks your course and lesson access."}</span>
    </label>}
    {block !== "assessment" && <button type="submit" disabled={busy}>
      {busy ? "Checking…" : consent && canSend ? "Check it" : "Show a general tip"}</button>}
    <div role="status" aria-live="polite" aria-atomic="true">
      {outcome && <div className="guideHint" ref={resultPanel}>
        {outcome.source === "local" && <p>{fallback[outcome.reason]}
          {outcome.retrySeconds && " Try again in about " + Math.ceil(outcome.retrySeconds / 60) + " min."}</p>}
        {decision && <strong>{decision.kind === "prompt" ? promptFocus[decision.label] :
          hint ? "This lesson’s hint" : "Try this"}</strong>}
        <p>{hint || (decision ? coachingHint(decision) : localHints[kind])}</p>
        {resource && resourcePath && <a href={resourcePath}>{resource.title}</a>}
        {kind === "choose" && onChoose && !block && !localOnly &&
          <button type="button" onClick={() => onChoose(text.trim(), decision?.kind === "choose" ? decision : undefined)}>
            Match my tools locally</button>}
      </div>}
    </div>
    {kind === "prompt" && outcome && <div className="guidePractice">
      <details>
        <summary>Check all eight parts yourself</summary>
        <p>Pick the question that matters most for your task. You can do this without sending anything.</p>
        <dl>{Object.entries(promptParts).map(([name, question]) =>
          <div key={name}><dt>{name}</dt><dd>{question}</dd></div>)}</dl>
        <p>Afterwards, check the answer against your facts.</p>
      </details>
      {text && <button className="guideEdit" type="button" onClick={() => field.current?.focus()}>
        Edit my prompt</button>}
    </div>}
    <p>{kind === "safety" ? "This check can miss risks. It never grants permission or certifies safety." :
      "Use your own judgement. The guide can miss details."}</p>
  </form>;
}
