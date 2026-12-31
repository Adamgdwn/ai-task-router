import { useEffect, useMemo, useState } from "react";
import { returnLesson } from "./guide/lessonPath";
import { createLocalStore, type LocalStore } from "./storage/localStore";
import { SavedPromptPackageScreen, SavedRouteCardScreen } from "./ui/screens/RouteArtifactScreens";
import { RouteLogScreen } from "./ui/screens/RouteLogScreen";
import { HelpScreen } from "./ui/screens/HelpScreen";
import { StartHereScreen } from "./ui/screens/StartHereScreen";
import { Icon } from "./ui/Icon";
import { PolicySettingsScreen, ToolInventoryScreen } from "./ui/screens/SetupScreens";
import { RouteResultsScreen, TaskIntakeScreen } from "./ui/screens/TaskRoutingScreens";
import { screenDefinitions } from "./ui/screens/screenDefinitions";
import { useRouteArtifacts } from "./ui/state/useRouteArtifacts";
import { useImpactCounter } from "./ui/state/useImpactCounter";
import { useSetupConfiguration } from "./ui/state/useSetupConfiguration";
import { useTaskRouting } from "./ui/state/useTaskRouting";

const browserLocalStore = createLocalStore();
const primary = ["welcome", "tool-inventory", "route-log", "reference"];
const icons = ["route", "tools", "history", "help"] as const;

type AppProps = {
  store?: LocalStore;
};

export function App({ store = browserLocalStore }: AppProps) {
  const [activeScreenId, setActiveScreenId] = useState(screenDefinitions[0].id);
  const [lesson, setLesson] = useState(() => returnLesson(window.location.hash));
  useEffect(() => {
    const refresh = () => setLesson(returnLesson(window.location.hash));
    window.addEventListener("hashchange", refresh);
    return () => window.removeEventListener("hashchange", refresh);
  }, []);
  const setup = useSetupConfiguration(store);
  const taskRouting = useTaskRouting({ setup, store });
  const routeArtifacts = useRouteArtifacts({ store });
  const impactCounter = useImpactCounter(store);
  const activeScreen = useMemo(
    () => screenDefinitions.find((screen) => screen.id === activeScreenId) ?? screenDefinitions[0],
    [activeScreenId],
  );

  useEffect(() => {
    if (activeScreenId === "route-card" || activeScreenId === "prompt-package") {
      void routeArtifacts.refresh();
    }
  }, [activeScreenId, routeArtifacts.refresh]);

  function navigate(id: string) {
    setActiveScreenId(id);
    document.documentElement.scrollTop = 0;
    document.getElementById("workspace")?.focus({ preventScroll: true });
  }

  function tab(id: string) {
    const screen = screenDefinitions.find((item) => item.id === id)!;
    const icon = icons[primary.indexOf(id)];
    return (
      <button key={id} aria-current={activeScreen.id === id ? "page" : undefined}
        type="button" onClick={() => navigate(id)}>
        {icon && <Icon name={icon} />} {screen.label}
      </button>
    );
  }

  return (
    <div className="appShell">
      <header className="masthead">
        <div>
          <a className="wordmark" href="https://oldskoolai.com/" target="_blank" rel="noopener noreferrer">
            <img src={import.meta.env.BASE_URL + "brand/owl.png"} alt="" />OldSkool<span>AI</span>
          </a>
          <nav aria-label="Main">{primary.map(tab)}</nav>
        </div>
      </header>
      <main id="workspace" className="workspace" tabIndex={-1} aria-labelledby="screen-title">
        {lesson && <a className="backToLesson" href={lesson} referrerPolicy="no-referrer">
          <span aria-hidden="true">←</span> Back to your lesson
        </a>}
        {activeScreen.id === "welcome" ? (
          <StartHereScreen definition={activeScreen} onNavigate={navigate} setup={setup} routing={taskRouting} />
        ) : null}
        {activeScreen.id === "tool-inventory" ? (
          <ToolInventoryScreen
            definition={activeScreen}
            onNextStep={() => navigate("policy-settings")}
            setup={setup}
          />
        ) : null}
        {activeScreen.id === "policy-settings" ? (
          <PolicySettingsScreen
            definition={activeScreen}
            onNextStep={() => navigate("task-intake")}
            setup={setup}
          />
        ) : null}
        {activeScreen.id === "task-intake" ? (
          <TaskIntakeScreen
            definition={activeScreen}
            onRouteGenerated={() => navigate("route-results")}
            routing={taskRouting}
            setup={setup}
          />
        ) : null}
        {activeScreen.id === "route-results" ? (
          <RouteResultsScreen
            definition={activeScreen}
            impactCounter={impactCounter}
            onOpenTaskIntake={() => navigate("task-intake")}
            onOpenPrompts={() => {
              if (taskRouting.routeResult) routeArtifacts.selectRouteCard(taskRouting.routeResult.routeCard.id);
              navigate("prompt-package");
            }}
            onOpenToolInventory={() => navigate("tool-inventory")}
            routing={taskRouting}
            setup={setup}
          />
        ) : null}
        {activeScreen.id === "route-card" ? (
          <SavedRouteCardScreen
            artifacts={routeArtifacts}
            definition={activeScreen}
            onOpenTaskIntake={() => navigate("task-intake")}
          />
        ) : null}
        {activeScreen.id === "prompt-package" ? (
          <SavedPromptPackageScreen
            artifacts={routeArtifacts}
            definition={activeScreen}
            onOpenTaskIntake={() => navigate("task-intake")}
          />
        ) : null}
        {activeScreen.id === "route-log" ? (
          <RouteLogScreen
            definition={activeScreen}
            impactCounter={impactCounter}
            onImpactChanged={() => void impactCounter.refresh()}
            onOpenRouteCard={(routeCardId) => {
              routeArtifacts.selectRouteCard(routeCardId);
              navigate("route-card");
            }}
            onOpenTaskIntake={() => navigate("task-intake")}
            store={store}
          />
        ) : null}
        {/*
          Every id in `screenDefinitions` needs a branch here. There is no placeholder fallback any
          more, so a definition without a branch renders an empty workspace; the App test that walks
          every tab is what catches it.
        */}
        {activeScreen.id === "reference" ? <HelpScreen definition={activeScreen} /> : null}
      </main>
      <footer className="footerNav">
        <span>Guided AI Labs</span>
        <nav aria-label="Planning and saved work">
          {screenDefinitions.filter(({ id }) => !primary.includes(id)).map(({ id }) => tab(id))}
        </nav>
      </footer>
    </div>
  );
}
