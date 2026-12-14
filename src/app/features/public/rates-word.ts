import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { RateSheetData } from "./rates-data";

/** A real Word table per tier: names, figures and terms remain individually editable. */
export function ratesWordFile(sheet: RateSheetData): Promise<Blob> {
  const line = (text: string, bold = false) =>
    new Paragraph({
      children: [new TextRun({ text, bold })],
      spacing: { after: 35 },
    });
  const heading = (text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]) =>
    new Paragraph({ text, heading: level, keepNext: true, spacing: { before: 110, after: 45 } });
  const border = { style: BorderStyle.SINGLE, size: 5, color: "CAD2CF" };
  const children: (Table | Paragraph)[] = [
    heading(sheet.academy, HeadingLevel.TITLE),
    ...(sheet.tagline ? [line(sheet.tagline)] : []),
    ...sheet.contact.map((s) => line(s)),
    heading("Rates and packages", HeadingLevel.HEADING_1),
    line(sheet.dateline),
  ];
  for (const group of sheet.groups) {
    children.push(
      heading([group.name, group.meta].filter(Boolean).join(" · "), HeadingLevel.HEADING_2),
    );
    for (const t of group.tiers) {
      const cell = (paragraphs: Paragraph[], fill?: string) =>
        new TableCell({
          children: paragraphs,
          shading: fill ? { fill } : undefined,
          width: { size: 50, type: WidthType.PERCENTAGE },
        });
      children.push(
        heading(t.name + (t.featured ? " · Featured" : ""), HeadingLevel.HEADING_3),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          columnWidths: [4950, 4950],
          borders: {
            top: border,
            bottom: border,
            left: border,
            right: border,
            insideHorizontal: border,
            insideVertical: border,
          },
          margins: { top: 65, bottom: 45, left: 120, right: 120 },
          rows: [
            new TableRow({
              tableHeader: true,
              children: ["Rates and schedule", "Inclusions"].map((s) =>
                cell([line(s, true)], "ECF2F0"),
              ),
            }),
            new TableRow({
              children: [
                cell([
                  line(`${t.price} per head · ${t.sessions}`, true),
                  ...[...t.schedule, t.validity, ...t.notes].map((s) => line(s)),
                ]),
                cell(
                  t.inclusions.length
                    ? t.inclusions.map(
                        (s) =>
                          new Paragraph({ text: s, bullet: { level: 0 }, spacing: { after: 45 } }),
                      )
                    : [line("—")],
                ),
              ],
            }),
          ],
        }),
      );
    }
  }
  if (sheet.booking) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 120 },
        children: [
          new ImageRun({
            type: "gif",
            data: sheet.booking.qr,
            transformation: { width: 104, height: 104 },
            altText: { name: "Booking QR code", description: `Book at ${sheet.academy}` },
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ExternalHyperlink({
            link: sheet.booking.url,
            children: [new TextRun({ text: "Check dates and book online", style: "Hyperlink" })],
          }),
        ],
      }),
    );
  }
  const doc = new Document({
    creator: sheet.academy,
    title: `${sheet.academy} — Rates and packages`,
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 21, color: "182A25" },
          paragraph: { spacing: { after: 35 } },
        },
        title: { run: { size: 38, bold: true, color: "163F34" } },
        heading1: { run: { size: 32, color: "182A25" } },
        heading2: { run: { size: 23, bold: true, color: "36594F" } },
        heading3: { run: { size: 24, bold: true, color: "182A25" } },
      },
    },
    sections: [
      {
        properties: { page: { margin: { top: 580, bottom: 580, left: 700, right: 700 } } },
        children,
      },
    ],
  });
  return Packer.toBlob(doc);
}
