"use client";

import Image from "next/image";
import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatAdminError, INPUT_CLASSES } from "./admin-types";

interface MediaUploadFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  helperText?: string;
  onNotify?: (message: string) => void;
  onError?: (message: string) => void;
}

export function MediaUploadField({
  label,
  value,
  onChange,
  placeholder = "https://... or /images/...",
  helperText = "Upload an image (PNG, JPG, WebP, max 4 MB) or paste an HTTPS URL.",
  onNotify,
  onError,
}: MediaUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.url) {
        throw new Error(formatAdminError(body, "Image upload failed"));
      }
      onChange(String(body.url));
      onNotify?.(`${label} uploaded.`);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Could not upload image");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const trimmed = value.trim();
  const hasPreview = trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/");

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileSelect}
          className="hidden"
          aria-label={`Upload ${label}`}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="px-3 text-xs"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            {uploading ? "Uploading..." : "Upload Image"}
          </Button>
          {trimmed ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => onChange("")}
              className="px-2.5 text-xs"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={INPUT_CLASSES}
      />

      <p className="text-xs text-[var(--text-muted)]">{helperText}</p>

      {hasPreview ? (
        <div className="relative h-32 w-full max-w-xs overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          <Image
            src={trimmed}
            alt={`${label} preview`}
            fill
            unoptimized
            className="object-cover"
          />
        </div>
      ) : null}
    </div>
  );
}

interface ScreenshotsListFieldProps {
  urls: string[];
  onChange: (nextUrls: string[]) => void;
  onNotify?: (message: string) => void;
  onError?: (message: string) => void;
}

export function ScreenshotsListField({
  urls,
  onChange,
  onNotify,
  onError,
}: ScreenshotsListFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draftUrl, setDraftUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: formData });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.url) {
        throw new Error(formatAdminError(body, "Screenshot upload failed"));
      }
      if (urls.length >= 12) {
        throw new Error("Maximum of 12 screenshots per project reached.");
      }
      onChange([...urls, String(body.url)]);
      onNotify?.("Screenshot uploaded and attached.");
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Could not upload screenshot");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function addUrl() {
    const clean = draftUrl.trim();
    if (!clean) return;
    if (urls.length >= 12) {
      onError?.("Maximum of 12 screenshots per project reached.");
      return;
    }
    onChange([...urls, clean]);
    setDraftUrl("");
  }

  return (
    <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-medium text-[var(--text-primary)]">
            Project Screenshots Gallery ({urls.length}/12)
          </span>
          <p className="text-xs text-[var(--text-muted)]">
            Shown on the project detail page so visitors can inspect real product screens.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleUpload}
          className="hidden"
          aria-label="Upload project screenshot"
        />
        <Button
          type="button"
          variant="secondary"
          disabled={uploading || urls.length >= 12}
          onClick={() => inputRef.current?.click()}
          className="px-3 text-xs"
        >
          <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          {uploading ? "Uploading..." : "Upload Screenshot"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={draftUrl}
          onChange={(e) => setDraftUrl(e.target.value)}
          placeholder="Or paste screenshot URL (https://...)"
          className={`${INPUT_CLASSES} flex-1`}
        />
        <Button
          type="button"
          variant="secondary"
          disabled={!draftUrl.trim() || urls.length >= 12}
          onClick={addUrl}
          className="px-4"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add
        </Button>
      </div>

      {urls.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {urls.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="flex flex-col justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2"
            >
              <div className="relative h-24 w-full overflow-hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                <Image
                  src={url}
                  alt={`Project screenshot ${index + 1}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                  #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(urls.filter((_, idx) => idx !== index))}
                  aria-label={`Remove screenshot ${index + 1}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded px-2.5 text-xs text-[var(--status-danger)] hover:bg-[var(--bg-subtle)]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
