import { jevEnabled } from "../state/quickRoute";
import { ScreenHeader } from "./SetupScreens";
import type { ScreenDefinition } from "./screenDefinitions";

/**
 * The one screen a confused user clicks. It has to answer the questions the rest of the app
 * assumes are already settled: what this is, what it will never do, what the three routes mean,
 * what the dollar and energy figures are, and where the saved records live.
 *
 * Deliberately a single static page. No search, no linked reference pages, no version-gate
 * diagrams - those were the placeholder's promise, and promising them again is the same defect.
 */
export function HelpScreen({ definition }: { definition: ScreenDefinition }) {
  return (
    <article className="screenPanel">
      <ScreenHeader definition={definition} />

      <p className="setupBoundaryNote">
        Local routing never sends your task anywhere. You decide what to copy and which tool to use.
        {jevEnabled && " If you opt in for one public task, TypeSafe Jev receives its description through our server to classify the work and check for evidence needs. Your tool list and saved records stay in this browser. If the check fails or is uncertain, local rules take over."}
      </p>

      <section className="plainPromise" aria-labelledby="help-what-heading">
        <h3 id="help-what-heading">What this app does</h3>
        <ul>
          <li>Takes the job you describe and breaks it into stages.</li>
          <li>Suggests how much AI help each stage actually needs, from none at all up to the strongest option.</li>
          <li>Shows what each way of working would cost and roughly what energy it would use, so the comparison is concrete.</li>
          <li>Gives you a Decision Card and copy-ready prompts to carry into the AI tools you already have.</li>
          <li>Builds the habit of asking whether a smaller route would have been enough.</li>
        </ul>
      </section>

      <section className="plainPromise" aria-labelledby="help-never-heading">
        <h3 id="help-never-heading">What it will never do</h3>
        <ul>
          <li>Sign in to an AI provider, connect an account, or check whether you really have a paid plan.</li>
          <li>Send a prepared prompt to your tools or run the task for you.</li>
          <li>Read, scan, or upload your files.</li>
          <li>Fetch live prices or live model lists. Every number here comes from reviewed figures stored in the app.</li>
          <li>Track you. There are no analytics, no telemetry, and no tracking cookies.</li>
        </ul>
      </section>

      <section className="plainPromise" aria-labelledby="help-routes-heading">
        <h3 id="help-routes-heading">What the three routes mean</h3>
        <ul>
          <li><strong>Lean route</strong> starts with the lightest suitable tool. Allow time to check its work.</li>
          <li><strong>Balanced route</strong> aims for a useful first draft at a reasonable cost.</li>
          <li><strong>Premium route</strong> gives harder decisions more reasoning or review. It can help when mistakes would be expensive.</li>
        </ul>
        <p>
          If a route is unavailable, open Recommendation audit on Best Options. It shows which tool or privacy rule ruled it out.
        </p>
      </section>

      <section className="plainPromise" aria-labelledby="help-styles-heading">
        <h3 id="help-styles-heading">What "How To Choose" changes</h3>
        <p>Choose what matters most. The Router recommends a starting route and you can switch.</p>
        <ul>
          <li><strong>Lower energy and cost</strong> favours lighter tools and more of your own review.</li>
          <li><strong>Balanced for everyday work</strong> weighs speed, effort and quality together.</li>
          <li><strong>Best quality when it matters</strong> favours stronger tools and extra checks.</li>
        </ul>
      </section>

      <section className="plainPromise" aria-labelledby="help-numbers-heading">
        <h3 id="help-numbers-heading">What the numbers mean</h3>
        <ul>
          <li>
            <strong>If you paid per token</strong> estimates the whole route at representative public API prices,
            even for steps your plan covers. This is not your bill and not money you saved.
          </li>
          <li>
            <strong>Added to your bill</strong> estimates extra charges on metered accounts. Steps included
            in a subscription or free plan count as zero here.
          </li>
          <li>
            <strong>Estimated energy</strong> compares routes using published figures and a small allowance for
            local device use. The light-bulb comparison expresses the same estimate in minutes of running
            a 10-watt LED. Neither figure measures your device.
          </li>
          <li>
            <strong>Accepted or edited choices</strong> counts only routes you marked Accepted or Edited.
            If the total looks low, open Review saved choices and update “What happened?” in Past Choices.
            Deferred and Rejected choices stay out of the total.
          </li>
          <li>
            <strong>Your pattern on Past Choices</strong> compares the estimated costs of the routes you followed
            with the heaviest alternatives offered. Only choices with both estimates and a heavier alternative count.
          </li>
          <li>
            <strong>The worked examples on Task Router</strong> use published figures. They show why a light
            tool can cost more if you need several attempts. They never use your own history.
          </li>
        </ul>
        <p>Actual costs depend on your model, prompt length, plan limits, taxes, search fees, caching and retries.</p>
      </section>

      <section className="plainPromise" aria-labelledby="help-storage-heading">
        <h3 id="help-storage-heading">Where your data lives</h3>
        <ul>
          <li>Your tools, choosing style, saved plans, ratings, and Past Choices are stored in this browser, on this device.</li>
          <li>Saved records stay local. The router does not require a sign-in.</li>
          <li>Another browser, another device, or a private window will not see any of it.</li>
          <li>Clearing your site data deletes it, and there is no copy anywhere else. Export a Decision Card first if you want to keep it.</li>
        </ul>
      </section>

      <section className="plainPromise" aria-labelledby="help-stuck-heading">
        <h3 id="help-stuck-heading">If something looks wrong</h3>
        <ul>
          <li>
            No options at all usually means no tool is saved yet, or every route was ruled out as too sensitive for the
            tools you saved. Add a tool in My AI Tools, or say less about the sensitive material in the task.
          </li>
          <li>
            A premium route marked as a comparison benchmark means you have not saved a premium-capacity tool. It is
            shown so you can see what you would be trading, not as something you can run today.
          </li>
          <li>
            A model or price that looks out of date probably is. Nothing here is fetched live, and the catalog is
            refreshed by hand in a deliberate review pass.
          </li>
        </ul>
      </section>
    </article>
  );
}
