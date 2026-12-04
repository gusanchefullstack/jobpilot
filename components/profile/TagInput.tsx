"use client";

import { useState } from "react";
import { X } from "lucide-react";

import { inputClassName } from "@/components/profile/FormField";

type Props = {
  id: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
};

export function TagInput({ id, tags, onChange, placeholder }: Props) {
  const [draft, setDraft] = useState("");

  function addTag() {
    const tag = draft.trim();
    if (!tag) return;
    const exists = tags.some((existing) => existing.toLowerCase() === tag.toLowerCase());
    if (!exists) onChange([...tags, tag]);
    setDraft("");
  }

  function removeTag(tag: string) {
    onChange(tags.filter((existing) => existing !== tag));
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the tag instead of submitting the profile form
            if (event.key === "Enter") {
              event.preventDefault();
              addTag();
            }
          }}
          className={inputClassName}
        />
        <button
          type="button"
          onClick={addTag}
          className="shrink-0 rounded-md bg-surface-tertiary px-4 py-2 text-sm font-medium text-text-primary hover:bg-border"
        >
          Add
        </button>
      </div>
      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <li
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-secondary px-2.5 py-1 text-sm font-medium text-text-primary"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove ${tag}`}
                className="rounded-sm text-text-muted hover:text-text-primary"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
