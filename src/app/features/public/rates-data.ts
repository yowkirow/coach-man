import type { PublicAcademyDto, PublicProgramDto } from "@shared/api-types";
import { enrollmentMode } from "@shared/enrollment";
import encodeQR from "qr";
import type { Format } from "../../lib/format";
import { programVenue, tierInclusions } from "./site-data";
import {
  agesLabel,
  MONTH_END_NOTE,
  scheduleLines,
  sessionLength,
  sessionsLabel,
  tiersOf,
  validityLine,
} from "./text";

/** One projection keeps the printable page and its editable Word copy in sync. */
export function rateSheetData(academy: PublicAcademyDto, fmt: Format, bookingUrl: string | null) {
  const group = (p: PublicProgramDto | null) => {
    const venue = p && programVenue(p);
    const schedule = p ? scheduleLines(p, fmt) : [];
    if (venue) schedule.push([venue.name, venue.address].filter(Boolean).join(", "));
    const minutes = p?.schedule[0]?.durationMinutes;
    return {
      id: p?.id ?? "others",
      name: p?.name ?? (academy.programs.length ? "Other packages" : "Packages"),
      meta: p ? [p.level, agesLabel(p.ageMin, p.ageMax)].filter(Boolean).join(" · ") : "",
      tiers: tiersOf(academy.packages, p?.id ?? null).map((t) => ({
        id: t.id,
        programId: t.programId,
        mode: enrollmentMode(t),
        name: t.name,
        featured: t.highlight,
        price: fmt.moneyShort(t.priceMinor),
        sessions: sessionsLabel(t),
        schedule: minutes ? [...schedule, sessionLength(minutes)] : schedule,
        validity: t.validityMode === "month_end" ? MONTH_END_NOTE : validityLine(t),
        notes: [t.audience, t.commitmentNote, t.coach && `With ${t.coach.name}.`].filter(
          (s): s is string => !!s,
        ),
        inclusions: [
          ...tierInclusions(t),
          ...(t.asksSelfRating ? ["Give your self-rating when you enroll."] : []),
        ],
      })),
    };
  };
  return {
    academy: academy.name,
    tagline: academy.tagline,
    contact: [academy.contactPhone, academy.contactEmail, academy.address].filter(
      (s): s is string => !!s,
    ),
    dateline: `As of ${fmt.month(academy.today.slice(0, 7))} · Prices per head in ${academy.currency}`,
    booking: bookingUrl
      ? { url: bookingUrl, qr: encodeQR(bookingUrl, "data-url", { border: 4, scale: 6 }) }
      : null,
    groups: [...academy.programs.map(group), group(null)].filter((g) => g.tiers.length),
  };
}

export type RateSheetData = ReturnType<typeof rateSheetData>;
export type RateTier = RateSheetData["groups"][number]["tiers"][number];
