import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button, buttonClass } from "../../components/ui/button";
import { ErrorState } from "../../components/ui/feedback";
import type { Format } from "../../lib/format";
import { usePublicSessions } from "../enrollment/queries";
import type { RateTier } from "./rates-data";
import { sessionAvailability, sessionLine } from "./text";

interface BookingProps {
  slug: string;
  tier: RateTier;
  fmt: Format;
}

/** Monthly and start-date packages join the program, not one specific session. */
function TrainingDates({ slug, tier, fmt }: BookingProps) {
  const sessions = usePublicSessions(slug, tier.programId, true);
  const [showAll, setShowAll] = useState(false);
  const trial = tier.mode === "session";
  if (sessions.isPaused) return <p role="status">Reconnect to check availability.</p>;
  if (sessions.isPending || sessions.isFetching) return <p role="status">Checking availability…</p>;
  if (sessions.isError)
    return (
      <ErrorState
        title="Couldn't load training dates"
        message="Check your connection and try again."
        onRetry={() => void sessions.refetch()}
      />
    );
  const dates = sessions.data;
  if (!dates.length)
    return <p role="status">No sessions scheduled in the next six weeks. Check back for dates.</p>;

  const allFull = dates.every((s) => s.seatsLeft === 0);
  return (
    <>
      <p className="text-[0.875rem] text-ink-2">
        {trial
          ? allFull
            ? "All upcoming sessions are full. Check back for new dates."
            : "Choose a time to request. The academy confirms your place after review."
          : `Choose your start ${tier.mode === "month" ? "month" : "date"} when you enroll, not an individual session.`}
      </p>
      <ul aria-label={`${tier.name} training dates`} className="mt-2 divide-y divide-line">
        {(showAll ? dates : dates.slice(0, 4)).map((s) => (
          <li
            key={s.id}
            className="num grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3"
          >
            <div className="col-span-full sm:col-span-1">
              <p className="font-medium">{fmt.longDay(s.date)}</p>
              <p className="text-[0.875rem] text-ink-2">{sessionLine(s, fmt)}</p>
            </div>
            <p className="col-start-1 text-[0.8125rem] font-medium">
              {sessionAvailability(s.seatsLeft)}
            </p>
            {trial && s.seatsLeft !== 0 ? (
              <Link
                to="/a/$slug/enroll"
                params={{ slug }}
                search={{ package: tier.id, session: s.id }}
                className={buttonClass("dark", "md", "sm:col-start-2 sm:row-span-2 sm:row-start-1")}
              >
                Select
                <span className="sr-only">
                  {" "}
                  {tier.name} on {fmt.longDay(s.date)} at {sessionLine(s, fmt)}
                </span>
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      {dates.length > 4 ? (
        <Button variant="light" onPress={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer dates" : `Show all ${dates.length} dates`}
        </Button>
      ) : null}
    </>
  );
}

export function RatesBooking(props: BookingProps) {
  const { tier, slug } = props;
  const [open, setOpen] = useState(false);
  const trial = tier.mode === "session";
  const id = `dates-${tier.id}`;
  return (
    <div className="border-t border-line px-4 py-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tier.programId ? (
          <Button
            variant={trial ? "dark" : "light"}
            className="max-sm:px-3"
            aria-expanded={open}
            aria-controls={id}
            onPress={() => setOpen(!open)}
            icon={<CalendarDays aria-hidden className="size-4.5" />}
          >
            {trial ? "Book a session" : "View dates"}
            <span className="sr-only"> for {tier.name}</span>
            <ChevronDown aria-hidden className={`size-4 ${open ? "rotate-180" : ""}`} />
          </Button>
        ) : null}
        {!trial ? (
          <Link
            to="/a/$slug/enroll"
            params={{ slug }}
            search={{ package: tier.id }}
            className={buttonClass("dark", "md", "ml-auto max-sm:px-3")}
          >
            Enroll<span className="sr-only"> in {tier.name}</span>
            <ArrowRight aria-hidden className="hidden size-4 sm:block" />
          </Link>
        ) : null}
      </div>
      <div id={id} hidden={!open} className="mt-4 text-[0.9375rem]">
        {open ? <TrainingDates {...props} /> : null}
      </div>
    </div>
  );
}
