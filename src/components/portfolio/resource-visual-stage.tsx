import Image from "next/image";
import { Download, FolderGit2, Play, PlayCircle, Wrench } from "lucide-react";
import type { Resource } from "@/lib/schemas/content";

const TYPE_META = {
  repository: { label: "Repository", icon: FolderGit2 },
  video: { label: "Video", icon: PlayCircle },
  download: { label: "Download", icon: Download },
  tool: { label: "Tool", icon: Wrench },
} as const;

export function ResourceVisualStage({
  resource,
  className = "",
}: {
  resource: Pick<Resource, "title" | "category" | "type" | "previewImage">;
  className?: string;
}) {
  const meta = TYPE_META[resource.type];
  const Icon = meta.icon;

  if (resource.previewImage) {
    return (
      <div
        className={`relative aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] ${className}`.trim()}
      >
        <Image
          src={resource.previewImage}
          alt={resource.title}
          fill
          unoptimized
          className="object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
        />
        {resource.type === "video" ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/65 text-white backdrop-blur-sm transition-transform duration-200 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105">
              <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={1.75} />
            </span>
          </span>
        ) : null}
      </div>
    );
  }

  // Uniform 16:9 branded fallback when no custom previewImage is uploaded yet.
  return (
    <div
      className={`relative flex aspect-[16/9] w-full flex-col justify-between overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 ${className}`.trim()}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-text)]">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{meta.label}</span>
        </span>
        <span className="truncate font-mono text-[11px] text-[var(--text-muted)]">
          {resource.category}
        </span>
      </div>

      <p className="line-clamp-2 text-base font-semibold leading-snug text-[var(--text-primary)]">
        {resource.title}
      </p>

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 font-mono text-[10px] text-[var(--text-muted)]">
        <span>Free Resource</span>
        <span className="text-[var(--accent-text)]">Ready to use</span>
      </div>
    </div>
  );
}
