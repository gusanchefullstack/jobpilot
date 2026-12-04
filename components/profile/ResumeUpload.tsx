"use client";

import { useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  CloudUpload,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  LoaderCircle,
  Sparkles,
  X,
} from "lucide-react";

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
  // Why Generate is unavailable right now (unsaved changes / missing name + phone)
  generateBlockedReason: string | null;
};

// A generated resume held only in the browser until the user keeps or discards it
type GeneratedPreview = {
  blob: Blob;
  url: string;
};

type UploadStatus = "idle" | "uploading" | "uploaded";

const UPLOAD_ERROR = "We couldn't upload your resume. Please try again.";
const EXTRACT_ERROR = "We couldn't read your resume. Please try again.";
const GENERATE_ERROR = "We couldn't generate your resume. Please try again.";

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
export function ResumeUpload({
  userId,
  existingResumeKey,
  onExtracted,
  generateBlockedReason,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [preview, setPreview] = useState<GeneratedPreview | null>(null);

  const isUploading = status === "uploading";
  const isBusy = isUploading || isExtracting || isGenerating;

  // Free the object URL whenever the preview is replaced, discarded or unmounted
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  // Returns whether the file is now the resume on file
  async function uploadResume(candidate: File): Promise<boolean> {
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
      return true;
    } catch (uploadFailure) {
      console.error("[ResumeUpload]", uploadFailure);
      setError(UPLOAD_ERROR);
      setStatus("idle");
      return false;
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

  // Server renders a PDF from the saved profile; nothing is stored until "Use as my resume"
  async function generateResume() {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await fetch("/api/resume/generate", { method: "POST" });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        setError(readError(body) ?? GENERATE_ERROR);
        return;
      }
      const blob = await response.blob();
      if (blob.type !== "application/pdf" || blob.size === 0) {
        setError(GENERATE_ERROR);
        return;
      }
      setPreview({ blob, url: URL.createObjectURL(blob) });
    } catch (generateFailure) {
      console.error("[ResumeUpload] generate failed", generateFailure);
      setError(GENERATE_ERROR);
    } finally {
      setIsGenerating(false);
    }
  }

  // Same path as a manual upload: browser → resumes/{user_id}/resume.pdf → saveResume()
  async function keepGenerated() {
    if (!preview) return;
    const generated = new File([preview.blob], "resume.pdf", { type: "application/pdf" });
    if (await uploadResume(generated)) setPreview(null);
  }

  function handleFile(candidate: File | undefined) {
    if (!candidate || isBusy) return;
    const problem = validateResume(candidate);
    if (problem) {
      setError(problem);
      return;
    }
    void uploadResume(candidate);
  }

  function openPicker() {
    if (!isBusy) inputRef.current?.click();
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
            disabled={isBusy}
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

      <div className="mt-6 border-t border-border pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-text-secondary">
              Need a fresh document based on the fields below?
            </p>
            {generateBlockedReason && (
              <p id="generate-resume-hint" className="mt-1 text-xs text-text-muted">
                {generateBlockedReason}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void generateResume()}
            disabled={generateBlockedReason !== null || isBusy}
            aria-describedby={generateBlockedReason ? "generate-resume-hint" : undefined}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-accent"
          >
            {isGenerating ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : (
              <FileText aria-hidden className="size-4" />
            )}
            {isGenerating ? "Generating…" : "Generate Resume from Profile"}
          </button>
        </div>

        {preview && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-accent/30 bg-accent-muted p-4"
          >
            <div className="flex items-start gap-3">
              <FileCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text-primary">Your new resume is ready</p>
                <p className="mt-1 text-sm text-text-secondary">
                  Review it, then keep it as your resume or discard it.
                  {hasResume && " Keeping it replaces the resume on file."}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a
                    href={preview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-dark"
                  >
                    <ExternalLink aria-hidden className="size-4" />
                    Open preview
                  </a>
                  <a
                    href={preview.url}
                    download="resume.pdf"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-dark"
                  >
                    <Download aria-hidden className="size-4" />
                    Download
                  </a>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPreview(null)}
                disabled={isUploading}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary shadow-sm hover:bg-surface-secondary disabled:opacity-60"
              >
                <X aria-hidden className="size-4" />
                Discard
              </button>
              <button
                type="button"
                onClick={() => void keepGenerated()}
                disabled={isUploading}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground shadow-sm hover:bg-accent-dark focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
              >
                {isUploading && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
                {isUploading ? "Saving…" : hasResume ? "Replace my resume" : "Use as my resume"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
