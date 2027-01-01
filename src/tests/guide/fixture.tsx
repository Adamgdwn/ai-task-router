import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { RouterGuide } from "../../guide/RouterGuide";
import { createLocalStore } from "../../storage/localStore";
import { useSetupConfiguration } from "../../ui/state/useSetupConfiguration";
import { useTaskRouting } from "../../ui/state/useTaskRouting";
import { routeReadyModels } from "../fixtures/routeReadyModels";
import { FirstStep } from "../../ui/screens/FirstStep";
import { createEverydayToolModel } from "../../domain/defaults/everydayToolCatalog";

// Test-only shell. The Playwright runner intercepts every request. There is no live endpoint.
const store = createLocalStore();
function GuideFixture() {
  const setup = useSetupConfiguration(store);
  const routing = useTaskRouting({ setup, store });
  const [access, setAccess] = useState<"available" | "standard" | "assessment">("standard");
  const [returned, setReturned] = useState(false);
  const [unsafe, setUnsafe] = useState(false);
  const [lesson, setLesson] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const [calls, setCalls] = useState<string[]>([]);
  const [pilot, setPilot] = useState(false);
  useEffect(() => {
    if (setup.status === "ready" && !setup.dirty) {
      setup.updateModelInventory([routeReadyModels[0], createEverydayToolModel({
        id: "fixture-free", providerId: "chatgpt", accountId: "basic", frequencyId: "weekly",
      })]);
    }
  }, [setup.status, setup.dirty, setup.updateModelInventory]);
  if (!setup.dirty) return <p>Loading fixture…</p>;
  const result = routing.routeResult;
  return <>
    <button onClick={() => setAccess("available")}>Grant fixture</button>
    <button onClick={() => setAccess("standard")}>Revoke fixture</button>
    <button onClick={() => setAccess("assessment")}>Assessment fixture</button>
    <button onClick={() => routing.updateDraftField("sensitivityClass", "confidential")}>Private fixture</button>
    <button onClick={() => routing.toggleRequestedSource("example")}>Source fixture</button>
    <button onClick={() => setUnsafe(!unsafe)}>Untrusted link fixture</button>
    <button onClick={() => setLesson(!lesson)}>Lesson fixture</button>
    <button onClick={() => { setPrepared(!prepared); setCalls([]); }}>Prepared fixture</button>
    {prepared && <output id="lookups">{calls.join(",")}</output>}
    <button onClick={() => setPilot(!pilot)}>Pilot fixture</button>
    {returned && result ?
      <FirstStep result={result} option={result.selectedRoute} routing={routing} setup={setup} edit={() => setReturned(false)} /> :
      <RouterGuide access={access} routing={routing} context={{ track: "work-marketing", lesson: "first-prompts" }}
        initialKind={prepared ? "stuck" : lesson ? "prompt" : undefined}
        remoteKinds={pilot ? undefined : ["choose", "prompt", "safety", "stuck"]}
        noAnswer={prepared ? "None of our answers fits that. Try other words." : undefined}
        hintFor={prepared ? ({ answer }) => {
          if (!answer) return;
          setCalls(ids => [...ids, answer]);
          if (answer === "a7") return { title: "Where do I start?", text: "Read the first note." };
          if (answer === "page-length") return { title: "How long can it be?", text: "Look for the word limit." };
          if (answer === "plain") return "A plain lesson hint.";
        } : lesson ? ({ label }) => label === "example" ? "Compare the two poster titles. Which one names the reader?" : " " : undefined}
        onResults={() => setReturned(true)} returnPath={unsafe ? "//external.invalid" : "/learn/work/marketing/first-prompts"}
        nextLesson={{ title: "Reviewing outputs", path: unsafe ? "//external.invalid" : "/learn/work/marketing/reviewing-outputs" }}
        resourceFor={() => ({ title: "Practice example", path: unsafe ? "/account/../other" : "/learn/work/marketing/what-ai-can-do" })} />}
  </>;
}
createRoot(document.getElementById("root")!).render(<GuideFixture />);
