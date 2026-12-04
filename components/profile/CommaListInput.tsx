"use client";

import { useState } from "react";

import { inputClassName } from "@/components/profile/FormField";

type Props = {
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
};

// Plain text box stored as string[] (split on commas). Keeps its own text so
// typing a trailing comma isn't erased by re-joining the parsed list.
export function CommaListInput({ id, values, onChange, placeholder }: Props) {
  const [text, setText] = useState(values.join(", "));

  function handleChange(next: string) {
    setText(next);
    onChange(
      next
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    );
  }

  return (
    <input
      id={id}
      type="text"
      value={text}
      placeholder={placeholder}
      onChange={(event) => handleChange(event.target.value)}
      className={inputClassName}
    />
  );
}
