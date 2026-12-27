"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

const ReactQuill = dynamic(() => import("react-quill-new"), {
  ssr: false,
  loading: () => (
    <div
      className="min-h-28 animate-pulse bg-slate-50"
      aria-label="Loading editor"
    />
  ),
});

const modules = {
  toolbar: [
    [{ header: [3, false] }],
    ["bold", "italic", "underline"],
    [{ list: "ordered" }, { list: "bullet" }],
  ],
};

const formats = ["bold", "italic", "underline", "header", "list"];

const allowedTags = new Set([
  "A",
  "B",
  "BLOCKQUOTE",
  "BR",
  "DIV",
  "EM",
  "H2",
  "H3",
  "H4",
  "I",
  "LI",
  "OL",
  "P",
  "S",
  "STRIKE",
  "STRONG",
  "U",
  "UL",
]);

function safeLink(href: string | null) {
  if (!href) return null;
  try {
    const url = new URL(href, window.location.origin);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol)
      ? href
      : null;
  } catch {
    return null;
  }
}

export function sanitizeRichTextHtml(html: string) {
  const parsed = new DOMParser().parseFromString(html, "text/html");

  function clean(node: Node): Node[] {
    if (node.nodeType === Node.TEXT_NODE) {
      return [document.createTextNode(node.textContent ?? "")];
    }
    if (!(node instanceof HTMLElement)) return [];

    const tagName = node.tagName;
    if (
      ["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG", "MATH"].includes(tagName)
    ) {
      return [];
    }

    const children = Array.from(node.childNodes).flatMap(clean);
    if (!allowedTags.has(tagName)) return children;

    const isBulletList =
      tagName === "OL" &&
      Array.from(node.children).some(
        (child) =>
          child.tagName === "LI" && child.getAttribute("data-list") === "bullet",
      );
    const element = document.createElement(
      isBulletList ? "ul" : tagName.toLowerCase(),
    );
    if (tagName === "A") {
      const href = safeLink(node.getAttribute("href"));
      if (href) element.setAttribute("href", href);
    }
    children.forEach((child) => element.appendChild(child));
    return [element];
  }

  const fragment = document.createDocumentFragment();
  Array.from(parsed.body.childNodes)
    .flatMap(clean)
    .forEach((node) => fragment.appendChild(node));

  const container = document.createElement("div");
  container.appendChild(fragment);
  const sanitizedHtml = container.innerHTML;
  return sanitizedHtml.replace(/<[^>]*>/g, "").trim() ? sanitizedHtml : "";
}

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  minHeightClassName?: string;
  sanitizeOnChange?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  ariaLabel,
  placeholder = "Write here...",
  minHeightClassName = "min-h-28",
  sanitizeOnChange = true,
}: RichTextEditorProps) {
  const heightClass =
    minHeightClassName === "min-h-32" ? "rich-text-editor--tall" : "";
  const [sanitizedEdit, setSanitizedEdit] = useState<string | null>(null);
  const sanitizedValue = useMemo(() => {
    if (sanitizedEdit === value) return value;
    return typeof window === "undefined" ? "" : sanitizeRichTextHtml(value);
  }, [sanitizedEdit, value]);

  return (
    <div
      className={`rich-text-editor mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#31a69c] focus-within:ring-2 focus-within:ring-[#31a69c]/20 ${heightClass}`}
    >
      <ReactQuill
        theme="snow"
        value={sanitizedValue}
        onChange={(html) => {
          const nextValue = sanitizeOnChange
            ? sanitizeRichTextHtml(html)
            : html;
          setSanitizedEdit(nextValue);
          onChange(nextValue);
        }}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
    </div>
  );
}
