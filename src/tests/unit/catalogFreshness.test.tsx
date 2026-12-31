import { cleanup, render, screen } from "@testing-library/react";
import {
  announcedCatalogChanges,
  assessCatalogFreshness,
  catalogReviewedAt,
  catalogStaleAfterDays,
} from "../../domain/catalog/catalogFreshness";
import { everydayToolCatalogReviewedAt } from "../../domain/defaults/everydayToolCatalog";
import { impactCatalogReviewedAt } from "../../domain/impact/impactEstimator";
import { CatalogStalenessNotice } from "../../ui/screens/TaskRoutingScreens";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function daysAfterReview(days: number) {
  return new Date(new Date(catalogReviewedAt).getTime() + days * 86_400_000);
}

// The age rule is exercised against an empty change list. While a change is pending there is no
// date that trips age without also tripping the change, so testing it any other way would be
// testing the calendar rather than the rule.
const noAnnouncedChanges: typeof announcedCatalogChanges = [];

describe("assessCatalogFreshness", () => {
  it("measures age from the older of the two catalog review dates", () => {
    const older =
      everydayToolCatalogReviewedAt < impactCatalogReviewedAt
        ? everydayToolCatalogReviewedAt
        : impactCatalogReviewedAt;

    expect(catalogReviewedAt).toBe(older);
  });

  it("reports a fresh catalog inside the threshold", () => {
    const freshness = assessCatalogFreshness(daysAfterReview(20), noAnnouncedChanges);

    expect(freshness.ageDays).toBe(20);
    expect(freshness.stale).toBe(false);
  });

  it("stays fresh on the threshold day and turns stale the day after", () => {
    expect(assessCatalogFreshness(daysAfterReview(catalogStaleAfterDays), noAnnouncedChanges).stale).toBe(false);
    expect(assessCatalogFreshness(daysAfterReview(catalogStaleAfterDays + 1), noAnnouncedChanges).stale).toBe(true);
  });

  it("never reports a negative age if the clock is behind the review date", () => {
    const freshness = assessCatalogFreshness(daysAfterReview(-30), noAnnouncedChanges);

    expect(freshness.ageDays).toBe(0);
    expect(freshness.stale).toBe(false);
  });
});

describe("CatalogStalenessNotice", () => {
  it("renders nothing while the catalog is inside the review threshold", () => {
    const { container } = render(
      <CatalogStalenessNotice
        freshness={assessCatalogFreshness(daysAfterReview(catalogStaleAfterDays), noAnnouncedChanges)}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("admits the age without implying the app can check current model data", () => {
    render(
      <CatalogStalenessNotice
        freshness={assessCatalogFreshness(daysAfterReview(catalogStaleAfterDays + 45), noAnnouncedChanges)}
      />,
    );

    const notice = screen.getByRole("status");

    expect(notice).toHaveTextContent(`${catalogStaleAfterDays + 45} days ago`);
    expect(notice).toHaveTextContent(/never reads live provider menus or prices/);
    expect(notice).toHaveTextContent(/check your tool's current model list/);
    expect(notice.textContent ?? "").not.toMatch(/updat|refresh|latest|fetch/i);
  });
});

/**
 * The age clock answers "how long since a human looked". It cannot answer "is this still true",
 * and a dated provider change is the one case where the app can know the answer is no.
 */
describe("announced provider changes", () => {
  const upcoming = [{
    id: "example-price-change",
    effectiveAt: daysAfterReview(5).toISOString(),
    summary: "Example pricing change",
  }];

  it("does not keep the expired Sonnet promotion in the current catalog", () => {
    expect(announcedCatalogChanges.some((entry) => entry.id.includes("sonnet-5-introductory"))).toBe(false);
  });

  it("switches on the effective date and explains the change even for a fresh review", () => {
    expect(assessCatalogFreshness(daysAfterReview(4), upcoming).stale).toBe(false);
    const freshness = assessCatalogFreshness(daysAfterReview(5), upcoming);
    expect(freshness.landedChange?.id).toBe("example-price-change");
    expect(freshness.stale).toBe(true);
    render(<CatalogStalenessNotice freshness={freshness} />);
    expect(screen.getByRole("status")).toHaveTextContent("Example pricing change");
  });
});
