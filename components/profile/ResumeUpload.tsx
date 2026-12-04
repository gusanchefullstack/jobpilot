"use client";

import { useRef, useState } from "react";
import { CircleAlert, CloudUpload, FileText, LoaderCircle, Sparkles } from "lucide-react";

import { saveResume } from "@/actions/profile";
import {
  extractedProfileSchema,
  type ExtractedProfile,
} from "@/lib/extracted-profile-schema";
import { insforge } from "@/lib/insforge-client";

type Props = {
  userId: string;
  // profiles.resume_pdf_key — set once a resume has been uploaded before
  existingResumeKey: string | null;
  onExtracted: (extracted: ExtractedProfile) => void;
};

type UploadStatus = "idle" | "uploading" | "uploaded";

const UPLOAD_ERROR = "We couldn't upload your resume. Please try again.";
const EXTRACT_ERROR = "We couldn't read your resume. Please try again.";

// Route returns { success, data?, error? }; read the error text without trusting the shape
function readError(body: unknown): string | null {
  if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
    return body.error;
  }
  return null;
}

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

// Uploads straight from the browser to resumes/{user_id}/resume.pdf (the private
// bucket's path-scoped RLS allows only the owner's folder; same key = overwrite),
// then records url + key on the profile via the saveResume Server Action.
export function ResumeUpload({ userId, existingResumeKey, onExtracted }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isExtracting, setIsExtracting] = useState(false);

  const isUploading = status === "uploading";

  async function uploadResume(candidate: File) {
    setStatus("uploading");
    setError(null);
    try {
      const { data, error: uploadError } = await insforge.storage
        .from("resumes")
        .upload(`${userId}/resume.pdf`, candidate);
      if (uploadError || !data) {
        console.error("[ResumeUpload] upload failed", uploadError);
        throw new Error("upload failed");
      }

      const result = await saveResume({ url: data.url, key: data.key });
      if (!result.success) throw new Error(result.error ?? "save failed");

      setFile(candidate);
      setStatus("uploaded");
    } catch (uploadFailure) {
      console.error("[ResumeUpload]", uploadFailure);
      setError(UPLOAD_ERROR);
      setStatus("idle");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  // Asks the server to read the stored resume; the result only fills the form
  async function extractResume() {
    setIsExtracting(true);
    setError(null);
    try {
      const response = await fetch("/api/resume/extract", { method: "POST" });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readError(body) ?? EXTRACT_ERROR);
        return;
      }
      const data =
        typeof body === "object" && body !== null && "data" in body ? body.data : null;
      // Re-validate on the client so the form only ever receives the expected shape
      const parsed = extractedProfileSchema.safeParse(data);
      if (!parsed.success) {
        setError(EXTRACT_ERROR);
        return;
      }
      onExtracted(parsed.data);
    } catch (extractFailure) {
      console.error("[ResumeUpload] extract failed", extractFailure);
      setError(EXTRACT_ERROR);
    } finally {
      setIsExtracting(false);
    }
  }

  function handleFile(candidate: File | undefined) {
    if (!candidate || isUploading || isExtracting) return;
    const problem = validateResume(candidate);
    if (problem) {
      setError(problem);
      return;
    }
    void uploadResume(candidate);
  }

  function openPicker() {
    if (!isUploading && !isExtracting) inputRef.current?.click();
  }

  const hasResume = status === "uploaded" || existingResumeKey !== null;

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
        onClick={openPicker}
        aria-busy={isUploading}
        className={`mt-6 flex flex-col items-center rounded-xl border border-dashed px-6 py-10 text-center ${
          isUploading ? "cursor-wait opacity-70" : "cursor-pointer"
        } ${isDragging ? "border-accent bg-accent-muted" : "border-border-muted bg-surface"}`}
      >
        <span className="flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-sm">
          {isUploading ? (
            <LoaderCircle aria-hidden className="size-5 animate-spin text-accent" />
          ) : (
            <CloudUpload aria-hidden className="size-5 text-accent" />
          )}
        </span>
        <p className="mt-4 text-sm font-semibold text-text-primary">
          {isUploading ? "Uploading…" : "Click to upload or drag and drop"}
        </p>
        <p className="mt-1 text-xs text-text-secondary">PDF formatting only. Maximum file size 5MB.</p>
        <button
          type="button"
          disabled={isUploading}
          onClick={(event) => {
            event.stopPropagation();
            openPicker();
          }}
          className="mt-5 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary focus-visible:ring-1 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
        >
          {hasResume ? "Replace Resume" : "Select Resume"}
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

      {hasResume && !isUploading && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-border bg-surface-secondary px-3 py-2.5">
          <FileText aria-hidden className="size-4 shrink-0 text-accent" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-text-primary">
            {file?.name ?? "resume.pdf"}
          </span>
          <span className="text-xs text-text-muted">
            {file ? `${formatSize(file.size)} · Uploaded` : "Resume on file"}
          </span>
          <button
            type="button"
            onClick={() => void extractResume()}
            disabled={isExtracting}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-accent/30 bg-accent-muted px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent-light disabled:opacity-60"
          >
            {isExtracting ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : (
              <Sparkles aria-hidden className="size-4" />
            )}
            {isExtracting ? "Extracting…" : "Extract from Resume"}
          </button>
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
