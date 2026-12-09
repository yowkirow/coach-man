import { and, eq, isNull, max } from "drizzle-orm";
import { slugify } from "../../shared/domain";
import { uuidv7 } from "../../shared/ids";
import type { Db } from "../db/client";
import { auditLog, organization, packageTemplate, trainingGroup, venue } from "../db/schema";
import { badRequest, conflict } from "../lib/errors";
import type { Ctx } from "../types";
import { runBatch } from "./credits";

const starterId = (workspaceId: string) => `pickle-spot-rates:${workspaceId}`;

export async function canAddRatesStarter(db: Db, org: { id: string; name: string }) {
  if (slugify(org.name) !== "the-pickle-spot-academy") return false;
  const added = await db.query.auditLog.findFirst({
    where: eq(auditLog.id, starterId(org.id)),
    columns: { id: true },
  });
  return !added;
}

const tiers = [
  {
    name: "First Rally",
    priceMinor: 150_000,
    credits: 1,
    sessionsLabel: "1 session",
    audience: "A trial session to build confidence and understand your game.",
  },
  {
    name: "Match Prep",
    priceMinor: 600_000,
    credits: 6,
    sessionsLabel: "4–6 sessions",
    audience: "Players and teams preparing for a particular tournament.",
  },
  {
    name: "Performance Track",
    priceMinor: 700_000,
    credits: 9,
    sessionsLabel: "7–9 sessions per month",
    audience: "Competitive players and teams building toward a higher level of play.",
    commitmentNote: "Plan to train for at least two months.",
  },
];

export async function addRatesStarter(ctx: Ctx) {
  const { db, workspaceId } = ctx;
  const org = await db.query.organization.findFirst({
    where: eq(organization.id, workspaceId),
    columns: { id: true, name: true },
  });
  if (!org || !(await canAddRatesStarter(db, org))) {
    throw conflict("The Pickle Spot starter is not available for this academy.");
  }
  if (ctx.settings.currency !== "PHP") throw badRequest("This rate sheet is priced in PHP.");
  const court = "Tivoli Royale Tennis Court";
  const [existingVenue, [lastProgram], [lastTier]] = await Promise.all([
    db.query.venue.findFirst({
      where: and(
        eq(venue.workspaceId, workspaceId),
        eq(venue.name, court),
        isNull(venue.archivedAt),
      ),
      columns: { id: true },
    }),
    db
      .select({ order: max(trainingGroup.sortOrder) })
      .from(trainingGroup)
      .where(eq(trainingGroup.workspaceId, workspaceId)),
    db
      .select({ order: max(packageTemplate.sortOrder) })
      .from(packageTemplate)
      .where(eq(packageTemplate.workspaceId, workspaceId)),
  ]);
  const venueId = existingVenue?.id ?? uuidv7();
  const single = uuidv7();
  const monthly = uuidv7();
  const programs = [
    { id: single, name: "Single-session training", scheduleNote: "Tuesday or Thursday, 7–10 PM" },
    { id: monthly, name: "Monthly training", scheduleNote: "Tuesday and Thursday, 7–10 PM" },
  ];
  try {
    await runBatch(ctx, [
      // The marker and drafts commit together; simultaneous imports cannot duplicate the sheet.
      db.insert(auditLog).values({
        id: starterId(workspaceId),
        workspaceId,
        userId: ctx.userId,
        action: "create",
        entity: "rates_starter",
        entityId: workspaceId,
      }),
      ...(existingVenue
        ? []
        : [db.insert(venue).values({ id: venueId, workspaceId, name: court })]),
      ...programs.map((program, i) =>
        db.insert(trainingGroup).values({
          ...program,
          workspaceId,
          defaultVenueId: venueId,
          isPublic: false,
          level: "All ages and levels",
          sortOrder: (lastProgram?.order ?? -10) + 10 * (i + 1),
        }),
      ),
      ...tiers.map((tier, i) =>
        db.insert(packageTemplate).values({
          ...tier,
          id: uuidv7(),
          workspaceId,
          programId: i === 0 ? single : monthly,
          lessonKinds: ["group"],
          validityMode: i === 0 ? "days" : "month_end",
          active: false,
          isPublic: false,
          asksSelfRating: true,
          includesUniform: i > 0,
          inclusions: [
            "Three hours of intensive coaching with an RPO-licensed coach",
            "Progressive drills and in-game analysis",
            "Court and guest fees for all three hours",
          ],
          sortOrder: (lastTier?.order ?? -10) + 10 * (i + 1),
        }),
      ),
    ]);
  } catch (error) {
    if (!(await canAddRatesStarter(db, org)))
      throw conflict("The starter rates have already been added.");
    throw error;
  }
}
