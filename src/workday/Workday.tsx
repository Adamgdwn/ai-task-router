import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { coachingHint } from "../guide/coaching";
import { descriptionLimit, localOnlyReason } from "../guide/contract";
import { PromptPractice } from "../guide/PromptPractice";
import { firstBlank, prepareEdit, type PromptPart } from "../guide/practice";
import "../guide/guide.css";
import "./workday.css";

const routines = [
  {
    name: "Plan my day", intent: "planning", start: "Facts",
    sample: [
      "JOB: Plan my first 90 minutes.",
      "FACTS: I start at 9. My 20-minute call starts at 9:45. Drafting takes 30 minutes and review takes 15.",
      "LIMITS: Draft before the call. Review afterwards. Leave a buffer.",
      "SHAPE: A short schedule. Flag any conflict.",
    ],
    verify: "Add up the minutes. Can you keep the call fixed and still leave a buffer?",
  },
  {
    name: "Compare options", intent: "analysis", start: "Why",
    sample: [
      "JOB: Compare two rooms for a workshop.",
      "WHY: We need space for 18 people and want to keep costs low.",
      "FACTS: One room costs $80 and seats 16. The other costs $120 and seats 24.",
      "LIMITS: Flag any option that misses a requirement. Leave the decision to me.",
      "SHAPE: Give me one row per option and a question to check before booking.",
    ],
    verify: "Which requirement rules an option out, even if it looks cheaper?",
  },
  {
    name: "Write a follow-up", intent: "writing", start: "Reader",
    sample: [
      "JOB: Draft a short follow-up after a workshop.",
      "READER: Volunteers who are new to the group.",
      "FACTS: We agreed to share a checklist. The next date is still open.",
      "LIMITS: Leave the date open. Ask the reader for one suggestion.",
      "SHAPE: A friendly email in under 80 words.",
    ],
    verify: "Check for promises nobody made. Would the reader know what to do next?",
  },
] as const;
const limit = descriptionLimit("prompt");

function Workday() {
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState(() => routines.map(item => item.sample.join("\n")));
  const [notice, setNotice] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const current = routines[index];
  const text = drafts[index];
  const blank = firstBlank(text);
  const block = localOnlyReason(text, "prompt");
  const blocked = block && block !== "unclear";
  const note = blocked ? "Keep this private. Try a made-up example and do assessed work yourself." :
    blank ? "Finish or remove the " + blank.part + " line before copying." :
    block ? "Describe what you want to do first." : "";
  function change(value: string) {
    setNotice("");
    setDrafts(old => old.map((draft, i) => i === index ? value : draft));
  }
  function edit(part?: PromptPart) {
    const target = field.current;
    if (!target || !part) { target?.focus(); return; }
    const edit = prepareEdit(text, part, limit);
    if (!edit) { setNotice("Shorten your brief to make room for another line."); return; }
    change(edit.text);
    requestAnimationFrame(() => {
      if (target.value !== edit.text) return;
      target.focus();
      target.setSelectionRange(edit.start, edit.end);
    });
  }
  async function copy() {
    if (note) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      if (field.current?.value === text) setNotice("Copied. Check what you share before pasting.");
    } catch {
      if (field.current?.value !== text) return;
      field.current.select();
      setNotice("Use your device’s Copy command on the selected brief.");
    }
  }
  return <main className="aiGuide workday">
    <header>
      <div><strong className="eyebrow">Your AI Guide · Offline preview</strong>
        <h1>What’s on your plate?</h1>
        <p>Pick a routine, change one detail, then decide what you’ll check yourself.</p>
      </div>
      <img src={document.getElementById("computer")!.getAttribute("content")!} alt="" />
    </header>
    <nav aria-label="Daily routines">{routines.map(({ name }, i) =>
      <button type="button" key={name} aria-pressed={i === index}
        onClick={() => { setIndex(i); setNotice(""); }}>{name}</button>)}</nav>
    <div className="columns">
      <section aria-labelledby="brief">
        <h2 id="brief">Your brief</h2>
        <p id="example">Edit the fictional example. Leave out names, private details and anything confidential.</p>
        <textarea aria-labelledby="brief" aria-describedby="example feedback" ref={field} maxLength={limit}
          rows={10} autoComplete="off" spellCheck={false} value={text} placeholder="What do you want the tool to do?"
          onChange={e => change(e.target.value)} />
        <div className="actions">
          <button type="button" disabled={!!note} onClick={copy}>Copy my brief</button>
          <button type="button" className="guideEdit" onClick={() => { change(""); field.current?.focus(); }}>Clear brief</button>
        </div>
        <p id="feedback" role="status">{notice || note || "Copying puts the text on your clipboard."}</p>
        <div className="guideHint">
          <strong>How much help?</strong>
          <p>{coachingHint({ version: 1, status: "ok", kind: "choose", label: current.intent, current: false, citations: false })}</p>
          <strong>Before you act</strong>
          <p>{current.verify}</p>
        </div>
      </section>
      <section aria-label="Practice">
        <h2>Make it yours</h2>
        {!blocked && <PromptPractice key={index + (blank?.part ?? "")} focus={blank?.part ?? current.start}
          onEdit={edit} hasText={!!text} />}
        {blocked && <p>Clear this brief to practise with a different example.</p>}
      </section>
    </div>
    <footer><p>Tips follow the routine you choose. This page makes no AI calls and saves no drafts.
      Reload to reset all three examples. Your clipboard is separate.</p></footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Workday />);
