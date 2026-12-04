import "server-only";

import { renderToBuffer } from "@react-pdf/renderer";
import { PDFParse } from "pdf-parse";

import { ResumeDocument } from "@/components/resume/ResumeDocument";
import type { GeneratedResumeText } from "@/lib/generated-resume-schema";
import {
  buildResumeContent,
  DEFAULT_RESUME_CAPS,
  TIGHT_RESUME_CAPS,
} from "@/lib/resume-generation";
import type { ProfileFormData } from "@/types";

// Renders the resume PDF and keeps it to one page (Feature 08). Content flows normally
// (no wrap={false}, which clips); if it spills onto a second page, render once more
// with tighter caps. Still too long after that is a failure, never a clipped page.

export class ResumeTooLongError extends Error {
  constructor(pages: number) {
    super(`Generated resume is ${pages} pages after tight caps`);
    this.name = "ResumeTooLongError";
  }
}

async function countPages(pdf: Uint8Array): Promise<number> {
  // pdf-parse may detach the buffer it reads — give it a copy
  const parser = new PDFParse({ data: pdf.slice() });
  try {
    const info = await parser.getInfo();
    return info.total;
  } finally {
    await parser.destroy();
  }
}

export async function renderResumePdf(
  profile: ProfileFormData,
  email: string,
  rewritten: GeneratedResumeText | null,
): Promise<Uint8Array> {
  let pages = 0;
  for (const caps of [DEFAULT_RESUME_CAPS, TIGHT_RESUME_CAPS]) {
    const content = buildResumeContent(profile, email, rewritten, caps);
    const pdf = new Uint8Array(await renderToBuffer(<ResumeDocument content={content} />));
    pages = await countPages(pdf);
    if (pages <= 1) return pdf;
  }
  throw new ResumeTooLongError(pages);
}
