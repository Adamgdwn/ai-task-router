import type { ComponentProps } from "react";
import type { TaskRoutingController } from "../ui/state/useTaskRouting";
import { choiceDraft } from "./coaching";
import { YourAiGuide } from "./YourAiGuide";

type RouterGuideProps = Omit<ComponentProps<typeof YourAiGuide>, "onChoose" | "localOnly"> & {
  routing: TaskRoutingController;
  onResults: () => void;
};

// Optional mounting point for the Router host. Never seed a check from a saved task.
export function RouterGuide({ routing, onResults, ...guide }: RouterGuideProps) {
  const localOnly = routing.draft.sensitivityClass !== "public" || routing.draft.requestedSourceIds.length > 0;
  return <>
    <YourAiGuide {...guide} localOnly={localOnly} onChoose={async (text, choice) => {
      if (!routing.canRoute || localOnly) return;
      const input = choiceDraft(routing.draft, text, choice);
      if (await routing.generateRoute(input, choice ? "jev" : "local")) onResults();
    }} />
    {localOnly && <p>Use the standard Router for private tasks or attached sources.</p>}
    {(routing.routingStatus === "error" || routing.routingStatus === "invalid") &&
      <p role="alert">{routing.validationErrors.form?.[0] ?? routing.routingMessage}</p>}
  </>;
}
