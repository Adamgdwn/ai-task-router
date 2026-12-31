import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  applyEverydayToolSelection, getEverydayToolProvider, inferEverydayToolSelection, isEverydayToolSelected,
} from "../../domain/defaults/everydayToolCatalog";
import { canClassify, localClassification } from "../../domain/routing/taskIntent";
import { sensitivityClasses } from "../../domain/schemas";
import { Icon } from "../Icon";
import { jevEnabled, quickRoute } from "../state/quickRoute";
import type { SetupConfigurationController } from "../state/useSetupConfiguration";
import type { TaskRoutingController } from "../state/useTaskRouting";
import { BrowserStorageNotice, PwaInstallPanel, WhyRoutingMattersPanel } from "./SetupScreens";
import type { ScreenDefinition } from "./screenDefinitions";

const tools = [
  ["chatgpt", "ChatGPT", "openai"], ["claude", "Claude", "claude-color"],
  ["gemini", "Gemini", "gemini-color"], ["copilot", "Copilot", "copilot-color"],
  ["perplexity", "Perplexity", "perplexity-color"],
] as const;
const clarify = "What should the result be? Add a detail or continue as written.";
const examples = [
  ["mail", "Rewrite an email", "Turn a long email into a friendly reply under 100 words. Keep the deadline and the request clear."],
  ["notes", "Summarize meeting notes", "Summarize these meeting notes into decisions and action items. List each owner and due date, flagging anything missing."],
  ["search", "Compare products", "Compare the latest prices and features of three entry-level cameras for a community class. Cite the sources and recommend one."],
  ["plan", "Plan a project", "Plan a four-week community repair café launch with milestones, owners, dependencies and a checklist for opening day."],
] as const;

type Props = {
  definition: ScreenDefinition;
  onNavigate: (screen: string) => void;
  routing: TaskRoutingController;
  setup: SetupConfigurationController;
};

export function StartHereScreen({ definition, onNavigate, routing, setup }: Props) {
  const { draft } = routing;
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [previous, setPrevious] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const eligible = canClassify(draft.description, draft.sensitivityClass, draft.requestedSourceIds);
  const inventory = setup.configuration?.modelInventory ?? [];
  const slots = inventory.filter((model) => model.tier !== "human");
  const selected = slots.filter(isEverydayToolSelected);
  const free = slots.find((model) => !model.enabled && inferEverydayToolSelection(model).providerId === "none");
  useEffect(() => () => pending.current?.abort(), []);

  function changeDescription(value: string) {
    setConsent(false);
    setError("");
    routing.startTask(value);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    if (!draft.description.trim()) {
      setError("Describe a task or choose an example to get started.");
      input.current?.focus();
      return;
    }
    const text = draft.description.trim();
    if (!/[\p{L}\p{N}]/u.test(text) || /^(?:(?:can|could) you )?(?:hi|hello|help(?: me)?|test)[!?. ]*$/i.test(text)) {
      setError("What would you like to end up with? Try an example or describe the result you need.");
      input.current?.focus();
      return;
    }
    if (draft.sensitivityClass === "public" &&
        /\b(?:private (?:payroll|records|client|customer|patient|employee|data)|confidential (?:documents?|records?|files?|data|client|customer|patient|employee)|social security numbers?|patient records?)\b/i.test(text)) {
      setError("This sounds sensitive. Remove identifying details and choose a more private setting before continuing.");
      return;
    }
    if (!selected.length) {
      setError("Pick at least one AI tool. You can try a free plan without signing in.");
      return;
    }
    // Short topics often fall through to writing. Offer a single chance to clarify.
    if (error !== clarify && text.split(/\s+/).length <= 5 && !/\?$|^(write|draft|rewrite|translate|explain|make|create|polish|edit|shorten|turn|fix|describe)\b/i.test(text)
        && localClassification(text).intent === "writing") {
      setConsent(false);
      setError(clarify);
      input.current?.focus();
      return;
    }
    setError("");
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    try {
      const plan = await quickRoute(draft, jevEnabled && consent, request.signal);
      if (!request.signal.aborted && await routing.generateRoute(plan.draft, plan.source)) onNavigate("route-results");
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }

  return (
    <article className="startPage">
      <div className="routerHero">
        <div>
          <p className="eyebrow"><span /> OldSkoolAI tools</p>
          <h1 id="screen-title">AI Task <em>Router</em></h1>
          <p>{definition.summary}</p>
        </div>
        <img alt="" src={import.meta.env.BASE_URL + "brand/router.webp"} width="840" height="420" />
      </div>
      <div className="quickGrid">
        <form className="quickForm" onSubmit={submit}>
          <fieldset disabled={busy || !routing.canRoute}>
            <div className="question">
              <label htmlFor="task"><b>1</b> What do you want to do?</label>
              {draft.description && <button type="button" className="clearTask textLink" onClick={() => {
                setPrevious(draft.description);
                changeDescription("");
                input.current?.focus();
              }}>Clear</button>}
              <textarea id="task" ref={input} value={draft.description} rows={4} aria-describedby="task-tip"
                placeholder="e.g. Turn my meeting notes into a short email with clear next steps…"
                onChange={(event) => { setPrevious(null); changeDescription(event.target.value); }} />
              {error === clarify && <p role="alert">{error}</p>}
              <div className="inputTip" id="task-tip">
                <span>Describe the job without sharing private details.</span>
                {previous !== null && <button type="button" onClick={() => { changeDescription(previous); setPrevious(null); }}>Undo</button>}
              </div>
            </div>
            <div className="question">
              <div className="questionHead">
                <h2 id="tools-label"><b>2</b> Which AI tools do you use?</h2>
                <button type="button" className="textLink" onClick={() => onNavigate("tool-inventory")}>Manage tools</button>
              </div>
              <div className="toolPicks" role="group" aria-labelledby="tools-label">
                {tools.map(([id, label, icon]) => {
                  const active = selected.filter((m) => inferEverydayToolSelection(m).providerId === id);
                  const picked = active.length > 0;
                  return <button type="button" key={id} disabled={!picked && !free} aria-pressed={picked}
                    onClick={() => {
                      setError("");
                      setup.updateModelInventory(inventory.map((m) => {
                        if (active.includes(m)) return applyEverydayToolSelection(m, { providerId: "none" });
                        if (!picked && m === free) return applyEverydayToolSelection(m, { providerId: id, accountId: "basic" });
                        return m;
                      }));
                    }}>
                    <img src={`${import.meta.env.BASE_URL}tools/${icon}.svg`} alt="" />{label}{picked && <Icon name="tick" />}
                  </button>;
                })}
                <button type="button" onClick={() => onNavigate("tool-inventory")}><Icon name="plus" /> More</button>
              </div>
              {selected.length > 0 && <div className="planPicks">
                {selected.map((model) => {
                  const { providerId, accountId } = inferEverydayToolSelection(model);
                  const provider = getEverydayToolProvider(providerId);
                  return <label key={model.id}>{provider.label}
                    <select value={accountId} aria-label={`${provider.label} plan`} onChange={(e) =>
                      setup.updateModelInventory(inventory.map((m) => m === model ? applyEverydayToolSelection(m, { accountId: e.target.value }) : m))}>
                      {provider.accountOptions.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                    </select>
                  </label>;
                })}
              </div>}
              {setup.dirty && <button className="textLink" type="button" onClick={() => void setup.saveChanges()}>Remember these choices on this device</button>}
            </div>
            <div className="question">
              <label htmlFor="privacy"><b>3</b> How sensitive is the information?</label>
              <select id="privacy" value={draft.sensitivityClass} onChange={(event) => {
                setConsent(false);
                setError("");
                routing.updateDraftField("sensitivityClass", event.target.value as typeof draft.sensitivityClass);
              }}>
                {sensitivityClasses.map((value, i) => <option key={value} value={value}>
                  {["Public or shareable", "Internal work", "Confidential or personal", "Regulated", "Highly restricted", "For public release"][i]}
                </option>)}
              </select>
            </div>
            {jevEnabled && <div className="jevChoice">
              <label><input type="checkbox" checked={eligible && consent} disabled={!eligible}
                onChange={(event) => setConsent(event.target.checked)} /> Use TypeSafe Jev for this task</label>
              <p>{eligible ? "When you submit, send only the description above to TypeSafe to identify the work and evidence needed. Leave this off to stay local."
                : "Optional for public descriptions up to 600 characters without private details or attached sources. Routing stays local."}</p>
            </div>}
            <div className="quickActions">
              <button className="findMatch" type="submit">{busy ? "Checking task…" : error === clarify ? "Continue as written" : "Find my best match"} <Icon name="arrow" /></button>
              <button className="textLink" type="button" onClick={() => onNavigate("task-intake")}><Icon name="settings" /> Advanced options</button>
            </div>
          </fieldset>
          {!setup.dirty && setup.statusMessage === "Your choices were saved on this device." && <p role="status">{setup.statusMessage}</p>}
          {setup.status === "loading" && <p role="status">Loading your tools…</p>}
          {setup.errorMessage && <p role="alert">{setup.errorMessage} <button type="button" onClick={() => void setup.refresh()}>Retry</button></p>}
          {error !== clarify && (error || routing.routingStatus === "error" || routing.routingStatus === "invalid") &&
            <p role="alert">{error || routing.validationErrors.form?.[0] || routing.routingMessage}</p>}
        </form>

        <aside className="quickSide">
          <section className="examples">
            <h2>Try an example</h2>
            <p>Pick a task to fill in the box.</p>
            {examples.map(([icon, label, text]) => <button type="button" key={icon} disabled={busy}
              onClick={() => {
                setPrevious(draft.description);
                changeDescription(text);
                input.current?.focus();
              }}>
              <span className={icon}><Icon name={icon} /></span>{label}<Icon name="right" />
            </button>)}
          </section>
          <section className="privacyNote">
            <Icon name="lock" />
            <div><h3>Private by default</h3>
              <p>Your task stays in this browser{jevEnabled ? " unless you opt in to Jev" : ""}. No account or sign-in required.</p>
            </div>
          </section>
          <button className="textLink" type="button" onClick={() => onNavigate("policy-settings")}><Icon name="settings" /> Adjust recommendation priorities</button>
        </aside>
      </div>
      <div className="learning"><WhyRoutingMattersPanel /><BrowserStorageNotice /><PwaInstallPanel /></div>
    </article>
  );
}
