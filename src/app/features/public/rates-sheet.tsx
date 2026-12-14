import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { Button, buttonClass } from "../../components/ui/button";
import { InlineError } from "../../components/ui/feedback";
import type { Format } from "../../lib/format";
import { AcademyLogo, PreviewBanner } from "./public-ui";
import type { PublicPage } from "./queries";
import { RatesBooking } from "./rates-booking";
import { type RateTier, rateSheetData } from "./rates-data";
import { canEnroll } from "./site";

function TierSection({ tier, children }: { tier: RateTier; children: ReactNode }) {
  const id = `sheet-tier-${tier.id}`;
  const columnTitle = "mb-2 text-[0.8125rem] font-semibold";
  return (
    <section
      aria-labelledby={id}
      className="rates-tier mt-4 break-inside-avoid border border-line-strong [overflow-wrap:anywhere]"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line-strong bg-panel px-4 py-3 print:bg-transparent">
        <h3 id={id} className="text-[1.375rem] leading-tight font-light tracking-[-0.01em]">
          {tier.name}
          {tier.featured ? (
            <span className="ml-2 text-[0.75rem] font-medium text-ink-2">· Featured</span>
          ) : null}
        </h3>
        <p className="num text-[0.875rem] text-ink-2">{tier.sessions}</p>
      </header>
      <div
        className={`grid text-[0.9375rem] ${tier.inclusions.length ? "sm:grid-cols-2 print:grid-cols-2" : ""}`}
      >
        <div className="min-w-0 px-4 py-3">
          <h4 className={columnTitle}>Rates and schedule</h4>
          <p className="num mb-2">
            <strong className="text-[1.75rem] leading-none font-light tracking-[-0.02em]">
              {tier.price}
            </strong>{" "}
            per head
          </p>
          {tier.schedule.map((s) => (
            <p key={s} className="num">
              {s}
            </p>
          ))}
          <p className="mt-2 text-ink-2">{tier.validity}</p>
          {tier.notes.length ? (
            <div className="mt-3 space-y-1">
              {tier.notes.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </div>
          ) : null}
        </div>
        {tier.inclusions.length ? (
          <div className="min-w-0 border-t border-line px-4 py-3 sm:border-t-0 sm:border-l print:border-t-0 print:border-l">
            <h4 className={columnTitle}>Inclusions</h4>
            <ul className="list-disc space-y-1 pl-4 marker:text-ink-2">
              {tier.inclusions.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function RatesSheet({ page, slug, fmt }: { page: PublicPage; slug: string; fmt: Format }) {
  const academy = page.academy;
  const preview = page.kind === "preview";
  const publicUrl = preview
    ? page.academy.listed
      ? page.academy.publicUrl
      : null
    : `${window.location.origin}/a/${academy.slug}`;
  const ratesUrl = publicUrl ? `${publicUrl}/rates` : null;
  const sheet = useMemo(
    () => rateSheetData(academy, fmt, canEnroll(academy) ? ratesUrl : null),
    [academy, fmt, ratesUrl],
  );
  const word = useMutation({
    meta: { silent: true },
    mutationFn: async () => {
      const { ratesWordFile } = await import("./rates-word");
      const url = URL.createObjectURL(await ratesWordFile(sheet));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${academy.slug}-rates.docx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
  });
  return (
    <main className="min-h-dvh px-3 py-4 sm:px-6 sm:py-6 print:p-0">
      <div className="mx-auto flex max-w-[880px] flex-col gap-3 print:max-w-none">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <Link
            to="/a/$slug"
            params={{ slug }}
            search={preview ? { preview: 1 } : {}}
            className={buttonClass("light", "md", "max-w-full min-w-0")}
          >
            <ArrowLeft aria-hidden className="size-4.5 shrink-0" />
            <span className="min-w-0 truncate">{academy.name}</span>
          </Link>
          <div className="flex flex-wrap gap-2">
            {sheet.groups.length ? (
              <Button
                variant="light"
                className="max-sm:px-3"
                icon={<Download aria-hidden className="size-4.5" />}
                isPending={word.isPending}
                onPress={() => word.mutate()}
              >
                Download Word
              </Button>
            ) : null}
            <Button
              variant="dark"
              className="max-sm:px-3"
              icon={<Printer aria-hidden className="size-4.5" />}
              onPress={() => window.print()}
            >
              Print or save as PDF
            </Button>
          </div>
        </div>
        {word.isError ? (
          <div className="print:hidden">
            <InlineError>Couldn't create the Word file. Try the download again.</InlineError>
          </div>
        ) : null}
        {preview ? (
          <div className="print:hidden">
            <PreviewBanner
              listed={page.academy.listed}
              publicUrl={page.academy.publicUrl}
              page="rates"
            />
          </div>
        ) : null}
        <article
          aria-labelledby="sheet-title"
          className="rates-sheet rounded-[28px] bg-card p-5 sm:p-10 print:rounded-none print:p-0"
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div className="flex min-w-0 items-center gap-4">
              <AcademyLogo name={academy.name} logoKey={academy.logoKey} size={64} onLight />
              <div className="min-w-0">
                <p className="text-[1.375rem] leading-tight font-light tracking-[-0.01em] break-words">
                  {sheet.academy}
                </p>
                {sheet.tagline ? (
                  <p className="mt-1 text-[0.9375rem] text-ink-2">{sheet.tagline}</p>
                ) : null}
              </div>
            </div>
            {sheet.contact.length ? (
              <address className="min-w-0 text-[0.8125rem] break-words text-ink-2 not-italic sm:text-right">
                {sheet.contact.map((s) => (
                  <span key={s} className="num block">
                    {s}
                  </span>
                ))}
              </address>
            ) : null}
          </header>
          <div className="pt-6">
            <h1
              id="sheet-title"
              className="text-[2.5rem] leading-[1.1] font-light tracking-[-0.02em]"
            >
              Rates and packages
            </h1>
            <p className="mt-2 text-[0.9375rem] text-ink-2">{sheet.dateline}</p>
            {!preview && sheet.groups.length ? (
              <p className="mt-2 text-[0.9375rem] print:hidden">
                {academy.enrollmentOpen
                  ? "The academy reviews your request before you pay."
                  : "Online enrollment is closed for now."}
              </p>
            ) : null}
          </div>
          {sheet.groups.map((g) => (
            <section key={g.id} aria-labelledby={`sheet-${g.id}`} className="rates-program mt-6">
              <div className="break-after-avoid">
                <h2 id={`sheet-${g.id}`} className="text-[1.375rem] font-light tracking-[-0.01em]">
                  {g.name}
                </h2>
                {g.meta ? <p className="text-[0.875rem] text-ink-2">{g.meta}</p> : null}
              </div>
              {g.tiers.map((tier) => (
                <TierSection key={tier.id} tier={tier}>
                  {!preview && sheet.booking ? (
                    <RatesBooking slug={academy.slug} tier={tier} fmt={fmt} />
                  ) : null}
                </TierSection>
              ))}
            </section>
          ))}
          {!sheet.groups.length ? (
            <p className="mt-5 text-ink-2">No rates are published yet.</p>
          ) : null}
          <footer className="mt-8 flex break-inside-avoid items-center justify-between gap-3 border-t border-line pt-4 text-[0.8125rem] text-ink-2">
            <div className="min-w-0">
              {sheet.booking ? (
                <p className="mb-1 text-[1rem] font-medium text-ink">
                  Scan to check dates and book
                </p>
              ) : null}
              {ratesUrl ? <span className="block break-all">{ratesUrl}</span> : null}
              Generated from {academy.name}'s live catalog on {fmt.date(academy.today)}.
            </div>
            {sheet.booking ? (
              <img
                src={sheet.booking.qr}
                width={112}
                height={112}
                alt={`Booking QR code for ${academy.name}`}
                className="shrink-0"
              />
            ) : null}
          </footer>
        </article>
      </div>
    </main>
  );
}
