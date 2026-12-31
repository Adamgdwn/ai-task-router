import { useEffect, useRef, useState, type FormEvent } from "react";
import { guideKinds, localOnlyReason, type GuideDecision, type GuideKind, type LessonReference } from "./contract";
import { requestGuide, type GuideOutcome } from "./client";
import { coachingHint, localHints, names } from "./coaching";
import "./guide.css";

export type GuideProps = {
  // Supplied by the host for presentation. These values grant no server permissions.
  access: "standard" | "available" | "assessment";
  context?: LessonReference;
  returnPath?: string;
  localOnly?: boolean;
  onChoose?: (text: string, result?: Extract<GuideDecision, { kind: "choose" }>) => void;
  resourceFor?: (decision: Extract<GuideDecision, { kind: "stuck" | "next" }>) => { title: string; path: string } | undefined;
};

function coursePath(path?: string) {
  return path && /^\/(?:learn\/work|courses|account)(?:\/[a-z0-9-]+)*\/?$/.test(path) ? path : undefined;
}

const fallback = {
  blocked: "This check stays on your device.",
  access: "Enhanced checks need current course access. The free Router is still available.",
  unavailable: "The guide isn’t available right now. Try this local step instead.",
  limit: "The check limit has been reached. You can still practise here.",
  unclear: "I couldn’t confidently match that. Try naming one outcome.",
  offline: "You’re offline. You can still use this local tip.",
};

export function YourAiGuide(props: GuideProps) {
  const back = coursePath(props.returnPath);
  return <section className="aiGuide" aria-label="Your AI Guide">
    <h2>Your AI Guide</h2>
    {props.access === "assessment"
      ? <p>Use your own judgement for this activity. Return to the lesson to review the skill.</p>
      : <GuideForm {...props} key={JSON.stringify([props.access, props.context, props.localOnly, props.returnPath])} />}
    {back && <a href={back}>Return to your course</a>}
  </section>;
}

function GuideForm({ access, context, onChoose, resourceFor, localOnly }: GuideProps) {
  const [kind, setKind] = useState<GuideKind>("choose");
  const [text, setText] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<GuideOutcome>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const block = localOnlyReason(text);
  const canSend = access === "available" && !localOnly && !block;
  const decision = outcome?.source === "guide" ? outcome.decision : undefined;
  const resource = decision && (decision.kind === "stuck" || decision.kind === "next") ? resourceFor?.(decision) : undefined;
  const resourcePath = coursePath(resource?.path);
  const isPractice = block !== "assessment" && block !== "sensitive" && block !== "limited";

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
    <label>{kind === "prompt" ? "Your fictional practice prompt" : "Describe a public practice task"}
      <textarea rows={3} autoComplete="off" maxLength={600} value={text}
        onChange={event => { clear(); setText(event.target.value); }} />
    </label>
    <p>Use invented details. Leave out names, private information, documents and course answers.</p>
    {text.trim() && block && <p role="status">{block === "assessment"
      ? "Do assessed work yourself. Review the lesson before trying again."
      : block === "unclear" ? "Describe one concrete result you want."
      : "This may be sensitive or outside the guide’s scope. Keep it local and check with an authorized person."}</p>}
    {canSend && <label className="guideConsent"><input type="checkbox" checked={consent} disabled={busy}
      onChange={event => { setOutcome(undefined); setConsent(event.target.checked); }} />
      I confirm this example is public. Send only the text above to TypeSafe Jev through OldSkoolAI for this one check.
      {context && " OldSkoolAI also checks which course and lesson you can use."}
    </label>}
    {block !== "assessment" && <button type="submit" disabled={busy}>
      {busy ? "Checking…" : consent && canSend ? "Check with Jev" : "Show a local tip"}</button>}
    <div role="status" aria-live="polite">
      {outcome && <div className="guideHint">
        {outcome.source === "local" && <p>{fallback[outcome.reason]}
          {outcome.retrySeconds && " Try again in about " + Math.ceil(outcome.retrySeconds / 60) + " min."}</p>}
        <p>{decision ? coachingHint(decision) : localHints[kind]}</p>
        {resource && resourcePath && <a href={resourcePath}>{resource.title}</a>}
        {kind === "choose" && onChoose && isPractice && !block && !localOnly &&
          <button type="button" onClick={() => onChoose(text.trim(), decision?.kind === "choose" ? decision : undefined)}>
            Match my tools locally</button>}
      </div>}
    </div>
    <p>{kind === "safety" ? "This check can miss risks. It never grants permission or certifies safety." :
      "Use your own judgement. The guide can miss details."}</p>
  </form>;
}
