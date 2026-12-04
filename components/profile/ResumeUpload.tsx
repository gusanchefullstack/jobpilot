"use client";

import { useRef, useState } from "react";
import { CircleAlert, CloudUpload, FileText, X } from "lucide-react";

type Props = {
  // Name of the resume already on file, if any (Feature 06 passes it in)
  existingFileName?: string | null;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function validateResume(file: File): string | null {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "Please choose a PDF file.";
  if (file.size > MAX_FILE_SIZE) return "That file is larger than 5MB. Please choose a smaller PDF.";
  return null;
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Visual only in Feature 05 — the file is kept locally, nothing is uploaded.
export function ResumeUpload({ existingFileName = null }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFile(candidate: File | undefined) {
    if (!candidate) return;
    const problem = validateResume(candidate);
    setError(problem);
    setFile(problem ? null : candidate);
  }

  function clearFile() {
    setFile(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const fileName = file?.name ?? existingFileName;

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm md:p-8">
      <h2 className="text-base font-semibold text-text-primary">Resume</h2>
      <p className="mt-1 text-sm text-text-secondary">
        Upload an existing resume to auto-fill the profile, or generate a new tailored one from your
        details below.
      </p>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleFile(event.dataTransfer.files[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`mt-6 flex cursor-pointer flex-col items-center rounded-xl border border-dashed px-6 py-10 text-center ${
          isDragging ? "border-accent bg-accent-muted" : "border-border-muted bg-surface"
        }`}
      >
        <span className="flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
          <CloudUpload aria-hidden className="size-5 text-accent" />
        </span>
        <p className="mt-4 text-sm font-semibold text-text-primary">
          Click to upload or drag and drop
        </p>
        <p className="mt-1 text-xs text-text-secondary">PDF formatting only. Maximum file size 5MB.</p>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            inputRef.current?.click();
          }}
          className="mt-5 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary focus-visible:ring-1 focus-visible:ring-accent focus-visible:outline-none"
        >
          Select Resume
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label="Resume PDF"
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-sm text-error"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      {fileName && (
        <div className="mt-4 flex items-center gap-3 rounded-md border border-border bg-surface-secondary px-3 py-2.5">
          <FileText aria-hidden className="size-4 shrink-0 text-accent" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-text-primary">
            {fileName}
          </span>
          {file && <span className="text-xs text-text-muted">{formatSize(file.size)}</span>}
          {file && (
            <button
              type="button"
              onClick={clearFile}
              aria-label="Remove selected resume"
              className="rounded-sm text-text-muted hover:text-text-primary"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-text-secondary">Need a fresh document based on the fields below?</p>
        {/* Wired up in Feature 08 */}
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <FileText aria-hidden className="size-4" />
          Generate Resume from Profile
        </button>
      </div>
    </section>
  );
}
