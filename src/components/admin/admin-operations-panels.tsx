"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, FileUp, RefreshCw, ShieldCheck, Sparkles, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { CvExtractionDraft, CvUploadRecord, SiteProfile } from "@/lib/schemas/admin";
import { normalizeHttpUrlInput, type Enquiry } from "@/lib/schemas/content";
import { formatAdminError, INPUT_CLASSES, TEXTAREA_CLASSES } from "./admin-types";
import { MediaUploadField } from "./media-upload-field";
import { appendDictatedText, VoiceDictationButton } from "./voice-dictation-button";

interface OperationsCallbacks {
  onRefresh: () => Promise<void>;
  onAskDelete: (opts: { title: string; description: string; endpoint: string }) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

const ENQUIRY_STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "completed", label: "Completed" },
];

export function EnquiriesAdminPanel({
  items,
  callbacks,
}: {
  items: Enquiry[];
  callbacks: OperationsCallbacks;
}) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = items
    .filter((item) => (typeFilter === "all" ? true : item.type === typeFilter))
    .filter((item) => (statusFilter === "all" ? true : item.status === statusFilter));

  async function updateStatus(id: string, status: Enquiry["status"]) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Could not update enquiry status"));
      }
      callbacks.onNotify(`Enquiry marked as ${status}.`);
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to update enquiry");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Enquiries Inbox</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Track 1-on-1 training, organizational engagement, and general contact enquiries.
        </p>
      </div>

      <div className="space-y-3">
        <SegmentedTabs
          ariaLabel="Filter enquiries by type"
          selected={typeFilter}
          onSelect={setTypeFilter}
          options={[
            { value: "all", label: "All Types", count: items.length },
            {
              value: "mentorship",
              label: "1-on-1 Training",
              count: items.filter((i) => i.type === "mentorship").length,
            },
            {
              value: "organization",
              label: "Organization",
              count: items.filter((i) => i.type === "organization").length,
            },
            {
              value: "general",
              label: "General",
              count: items.filter((i) => i.type === "general").length,
            },
          ]}
        />

        <SegmentedTabs
          ariaLabel="Filter enquiries by status"
          selected={statusFilter}
          onSelect={setStatusFilter}
          options={[
            { value: "all", label: "All Statuses", count: items.length },
            {
              value: "new",
              label: "New",
              count: items.filter((i) => i.status === "new").length,
            },
            {
              value: "contacted",
              label: "Contacted",
              count: items.filter((i) => i.status === "contacted").length,
            },
            {
              value: "completed",
              label: "Completed",
              count: items.filter((i) => i.status === "completed").length,
            },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No enquiries in this view"
          description="Incoming 1-on-1 training, organization, and contact submissions appear here and trigger Resend alerts."
          action={
            typeFilter !== "all" || statusFilter !== "all" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setTypeFilter("all");
                  setStatusFilter("all");
                }}
              >
                Show all enquiries
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid min-w-0 gap-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="card-surface min-w-0 space-y-3 rounded-[var(--radius-card)] p-4 sm:p-5"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                      {item.type === "mentorship" ? "1-on-1 training" : item.type}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="break-words text-base font-semibold text-[var(--text-primary)]">
                    {item.fullName}{" "}
                    <span className="break-all font-normal text-[var(--text-secondary)]">({item.email})</span>
                  </p>
                  {item.organizationName ? (
                    <p className="break-words text-xs text-[var(--text-muted)]">
                      Organization: {item.organizationName}
                    </p>
                  ) : null}
                  {item.roleOrGoal ? (
                    <p className="break-words text-xs text-[var(--text-muted)]">Goal: {item.roleOrGoal}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <div className="w-40">
                    <CustomSelect
                      value={item.status}
                      disabled={busyId === item.id}
                      options={ENQUIRY_STATUS_OPTIONS}
                      onChange={(next) => void updateStatus(item.id, next as Enquiry["status"])}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      callbacks.onAskDelete({
                        title: `Delete enquiry from ${item.fullName}?`,
                        description: "This removes the enquiry permanently.",
                        endpoint: `/api/admin/enquiries/${item.id}`,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                    <span>Delete</span>
                  </Button>
                </div>
              </div>

              <p className="rounded-[var(--radius-control)] bg-[var(--bg-subtle)] p-3.5 text-sm leading-6 text-[var(--text-primary)] break-words">
                {item.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Private CV Upload & Review Panel ---

export function CvImportAdminPanel({
  items,
  callbacks,
}: {
  items: CvUploadRecord[];
  callbacks: OperationsCallbacks;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reextractingId, setReextractingId] = useState<string | null>(null);
  const [draftEdits, setDraftEdits] = useState<Record<string, CvExtractionDraft>>({});
  const [aboutHighlight, setAboutHighlight] = useState<Record<string, string>>({});

  function getDraftFor(item: CvUploadRecord): CvExtractionDraft {
    return (
      draftEdits[item.id] ??
      item.extractedData ?? {
        skills: [],
        experienceHighlights: [],
        educationHighlights: [],
        projectDrafts: [],
        rawTextPreview: "",
        warnings: [],
      }
    );
  }

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!selectedFile) {
      callbacks.onError("Choose a .pdf, .txt, or .md CV file first.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("file", selectedFile);
      const res = await fetch("/api/admin/cv-uploads", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "CV upload failed"));
      }
      setSelectedFile(null);
      callbacks.onNotify("CV stored privately and extracted for review.");
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to upload CV");
    } finally {
      setUploading(false);
    }
  }

  async function handleReextract(item: CvUploadRecord) {
    setReextractingId(item.id);
    try {
      const res = await fetch(`/api/admin/cv-uploads/${item.id}/reextract`, {
        method: "POST",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(formatAdminError(body, "Could not re-extract CV"));
      }
      setDraftEdits((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      const engine = body?.item?.extractedData?.extractorEngine;
      callbacks.onNotify(
        engine === "groq"
          ? "Re-extracted CV cleanly using Groq AI."
          : "Re-extracted CV using local PDF parser (add Groq key in Settings for richer AI insights).",
      );
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Re-extraction failed");
    } finally {
      setReextractingId(null);
    }
  }

  async function handleApprove(item: CvUploadRecord) {
    setReviewingId(item.id);
    const draft = getDraftFor(item);
    try {
      const res = await fetch(`/api/admin/cv-uploads/${item.id}/approve`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          skills: draft.skills,
          projectDrafts: draft.projectDrafts,
          experienceHighlights: draft.experienceHighlights,
          educationHighlights: draft.educationHighlights,
          aboutHighlight: aboutHighlight[item.id]?.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Could not approve CV data"));
      }
      const result = (await res.json()) as { addedSkills: number; addedProjects: number };
      callbacks.onNotify(
        `CV approved: added ${result.addedSkills} skill(s), ${result.addedProjects} draft project(s), and synced experience/education to Profile.`,
      );
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Approval failed");
    } finally {
      setReviewingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Private CV Import</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Upload a CV for automated extraction, edit the extracted items, and approve what enters
          your public portfolio.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-4 text-sm text-[var(--accent-text)]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <p>
          Privacy invariant: CV files are stored privately in Convex File Storage. No public CV
          download link is ever generated or served.
        </p>
      </div>

      <form
        onSubmit={handleUpload}
        className="card-surface flex flex-col gap-4 rounded-[var(--radius-card)] p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="cv-file-input"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            CV File (.pdf, .txt, or .md — max 5 MB)
          </label>
          <input
            id="cv-file-input"
            type="file"
            accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] file:mr-3 file:rounded-[var(--radius-chip)] file:border-0 file:bg-[var(--accent-soft)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--accent-text)]"
          />
        </div>
        <Button type="submit" disabled={uploading || !selectedFile}>
          <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{uploading ? "Uploading..." : "Upload & Extract"}</span>
        </Button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title="No CV uploads yet"
          description="Upload a CV above to extract candidate skills, experience, and project drafts."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const draft = getDraftFor(item);
            return (
              <div
                key={item.id}
                className="card-surface min-w-0 space-y-4 rounded-[var(--radius-card)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileUp className="h-4 w-4 shrink-0 text-[var(--accent-text)]" strokeWidth={1.75} />
                      <p className="min-w-0 break-all font-semibold text-[var(--text-primary)]">{item.fileName}</p>
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs text-[var(--accent-text)]">
                        {item.status}
                      </span>
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {draft.extractorEngine === "groq" ? "Groq AI" : "Local Parser"}
                      </span>
                    </div>
                    <p className="mt-1 break-all font-mono text-xs text-[var(--text-muted)]">
                      {item.mimeType} · uploaded {new Date(item.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      disabled={reextractingId === item.id}
                      onClick={() => void handleReextract(item)}
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${reextractingId === item.id ? "animate-spin" : ""}`}
                        strokeWidth={1.75}
                      />
                      <span>
                        {reextractingId === item.id ? "Extracting..." : "Re-extract with Groq AI"}
                      </span>
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        callbacks.onAskDelete({
                          title: `Delete private CV "${item.fileName}"?`,
                          description:
                            "This removes both the extraction record and the private file from Convex File Storage.",
                          endpoint: `/api/admin/cv-uploads/${item.id}`,
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4 text-[var(--status-danger)]" strokeWidth={1.75} />
                      <span>Reject & Delete</span>
                    </Button>
                  </div>
                </div>

                {draft.warnings.length > 0 ? (
                  <div className="rounded-[var(--radius-control)] border border-[var(--status-warning)]/40 bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]">
                    {draft.warnings.join(" ")}
                  </div>
                ) : null}

                <div className="grid min-w-0 gap-4 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 font-mono text-xs text-[var(--text-muted)]">
                      EXTRACTED SKILLS ({draft.skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.skills.map((skill, idx) =>
                        item.status === "pending" ? (
                          <button
                            key={`${skill.name}-${idx}`}
                            type="button"
                            onClick={() =>
                              setDraftEdits((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...draft,
                                  skills: draft.skills.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            title="Click to exclude skill before approval"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs text-[var(--text-primary)]"
                          >
                            <span>{skill.name}</span>
                            <span className="text-[var(--text-muted)]">×</span>
                          </button>
                        ) : (
                          <span
                            key={`${skill.name}-${idx}`}
                            className="inline-flex min-h-11 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-xs text-[var(--text-primary)]"
                          >
                            {skill.name}
                          </span>
                        ),
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 font-mono text-xs text-[var(--text-muted)]">
                      EXPERIENCE & EDUCATION
                    </p>
                    <ul className="space-y-1 text-xs leading-5 text-[var(--text-secondary)]">
                      {draft.experienceHighlights.slice(0, 4).map((line, i) => (
                        <li key={`exp-${i}-${line.slice(0, 16)}`}>• {line}</li>
                      ))}
                      {draft.educationHighlights.slice(0, 2).map((line, i) => (
                        <li key={`edu-${i}-${line.slice(0, 16)}`} className="text-[var(--text-muted)]">
                          • {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {item.status === "pending" ? (
                  <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`cv-about-${item.id}`}
                          className="text-xs font-medium text-[var(--text-secondary)]"
                        >
                          Optional About Story Highlight to Append on Approval
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <VoiceDictationButton
                            label="Dictate Highlight"
                            onTranscript={(text) =>
                              setAboutHighlight((prev) => ({
                                ...prev,
                                [item.id]: appendDictatedText(prev[item.id] ?? "", text),
                              }))
                            }
                            onError={callbacks.onError}
                          />
                          {draft.aboutSuggestion ? (
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() =>
                                setAboutHighlight((prev) => ({
                                  ...prev,
                                  [item.id]: draft.aboutSuggestion ?? "",
                                }))
                              }
                              className="px-2.5 text-xs"
                            >
                              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                              Use AI Summary
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      <textarea
                        id={`cv-about-${item.id}`}
                        rows={2}
                        value={aboutHighlight[item.id] ?? ""}
                        onChange={(e) =>
                          setAboutHighlight((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Optional summary paragraph distilled from your CV..."
                        className={TEXTAREA_CLASSES}
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        disabled={reviewingId === item.id}
                        onClick={() => void handleApprove(item)}
                      >
                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          {reviewingId === item.id ? "Applying..." : "Approve & Apply to Portfolio"}
                        </span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// --- Profile & Social Links Panel ---

export function ProfileAdminPanel({
  profile,
  callbacks,
}: {
  profile: SiteProfile;
  callbacks: OperationsCallbacks;
}) {
  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [tagline, setTagline] = useState(profile.tagline);
  const [availabilityLabel, setAvailabilityLabel] = useState(profile.availabilityLabel);
  const [location, setLocation] = useState(profile.location);
  const [mentorshipFeeNgn, setMentorshipFeeNgn] = useState(profile.mentorshipFeeNgn);
  const [portraitUrl, setPortraitUrl] = useState(profile.portraitUrl ?? profile.portraitPath ?? "");
  const [defaultSeoDescription, setDefaultSeoDescription] = useState(
    profile.defaultSeoDescription ?? "",
  );
  const [aboutStoryText, setAboutStoryText] = useState(profile.aboutStory.join("\n\n"));
  const [highlights, setHighlights] = useState(profile.highlights);
  const [mentorshipIncludesText, setMentorshipIncludesText] = useState(
    (profile.mentorshipIncludes ?? []).join("\n"),
  );
  const [mentorshipSteps, setMentorshipSteps] = useState(profile.mentorshipSteps ?? []);
  const [experienceEntries, setExperienceEntries] = useState(profile.experienceEntries ?? []);
  const [educationEntries, setEducationEntries] = useState(profile.educationEntries ?? []);
  const [careerJourney, setCareerJourney] = useState(() =>
    (profile.careerJourney ?? []).map((item) => ({
      ...item,
      toolsText: item.tools.join(", "),
    })),
  );
  const [socialLinks, setSocialLinks] = useState(profile.socialLinks);
  const [saving, setSaving] = useState(false);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const cleanedIncludes = mentorshipIncludesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const cleanedSteps = mentorshipSteps
        .map((item) => ({
          step: item.step.trim(),
          title: item.title.trim(),
          text: item.text.trim(),
        }))
        .filter((item) => item.step && item.title && item.text);
      const cleanedExperience = experienceEntries
        .map((item) => ({
          role: item.role.trim(),
          organization: item.organization.trim(),
          period: item.period.trim(),
          summary: item.summary.trim(),
        }))
        .filter((item) => item.role && item.organization && item.period && item.summary);
      const cleanedEducation = educationEntries
        .map((item) => ({
          credential: item.credential.trim(),
          institution: item.institution.trim(),
          period: item.period.trim(),
          details: item.details?.trim() || undefined,
        }))
        .filter((item) => item.credential && item.institution && item.period);
      const cleanedJourney = careerJourney
        .map((item) => ({
          year: item.year.trim(),
          stage: item.stage.trim(),
          title: item.title.trim(),
          summary: item.summary.trim(),
          tools: item.toolsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }))
        .filter((item) => item.year && item.stage && item.title && item.summary);

      const payload = {
        name: name.trim(),
        role: role.trim(),
        tagline: tagline.trim(),
        availabilityLabel: availabilityLabel.trim(),
        location: location.trim(),
        mentorshipFeeNgn: mentorshipFeeNgn.trim(),
        portraitUrl: portraitUrl.trim() || undefined,
        defaultSeoDescription: defaultSeoDescription.trim() || undefined,
        showTestimonialsOnHome: profile.showTestimonialsOnHome,
        aboutStory: aboutStoryText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean),
        highlights: highlights
          .map((h) => ({ label: h.label.trim(), value: h.value.trim() }))
          .filter((h) => h.label && h.value),
        mentorshipIncludes: cleanedIncludes.length > 0 ? cleanedIncludes : undefined,
        mentorshipSteps: cleanedSteps.length > 0 ? cleanedSteps : undefined,
        experienceEntries: cleanedExperience,
        educationEntries: cleanedEducation,
        careerJourney: cleanedJourney,
        socialLinks: socialLinks
          .map((item) => ({
            label: item.label.trim(),
            href: String(normalizeHttpUrlInput(item.href)),
          }))
          .filter((item) => item.label && item.href),
      };
      const res = await fetch("/api/admin/site-profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(formatAdminError(body, "Could not update profile"));
      }
      callbacks.onNotify("Profile and social links saved.");
      await callbacks.onRefresh();
    } catch (error) {
      callbacks.onError(error instanceof Error ? error.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="min-w-0 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          Site, Bio, Experience & 1-on-1 Training
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Update public positioning, experience, education, career journey stages, 1-on-1 training program, and social links.
        </p>
      </div>

      <div className="card-surface space-y-4 rounded-[var(--radius-card)] p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-display-name"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Display Name
            </label>
            <input
              id="profile-display-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label
              htmlFor="profile-role-title"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Role Title
            </label>
            <input
              id="profile-role-title"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label
              htmlFor="profile-availability"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Availability Badge
            </label>
            <input
              id="profile-availability"
              required
              value={availabilityLabel}
              onChange={(e) => setAvailabilityLabel(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label
              htmlFor="profile-location"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Location
            </label>
            <input
              id="profile-location"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="profile-tagline"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Hero Tagline
              </label>
              <VoiceDictationButton
                label="Dictate"
                onTranscript={(text) => setTagline((prev) => appendDictatedText(prev, text))}
                onError={callbacks.onError}
              />
            </div>
            <input
              id="profile-tagline"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label
              htmlFor="profile-training-fee"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              1-on-1 Training Fee
            </label>
            <input
              id="profile-training-fee"
              required
              value={mentorshipFeeNgn}
              onChange={(e) => setMentorshipFeeNgn(e.target.value)}
              className={INPUT_CLASSES}
            />
          </div>
        </div>

        <MediaUploadField
          label="Homepage & About Portrait"
          value={portraitUrl}
          onChange={setPortraitUrl}
          helperText="Upload a portrait image or keep /images/augustine-ezekiel.jpg."
          onNotify={callbacks.onNotify}
          onError={callbacks.onError}
        />

        <div>
          <label
            htmlFor="profile-seo-desc"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Default SEO Meta Description (optional)
          </label>
          <input
            id="profile-seo-desc"
            value={defaultSeoDescription}
            onChange={(e) => setDefaultSeoDescription(e.target.value)}
            placeholder="Portfolio, AI engineering case studies, free resources, and 1-on-1 personal training by Augustine Ezekiel."
            className={INPUT_CLASSES}
          />
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="profile-about-story"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              About Story (separate paragraphs with a blank line)
            </label>
            <VoiceDictationButton
              label="Dictate Story"
              onTranscript={(text) => setAboutStoryText((prev) => appendDictatedText(prev, text))}
              onError={callbacks.onError}
            />
          </div>
          <textarea
            id="profile-about-story"
            required
            rows={5}
            value={aboutStoryText}
            onChange={(e) => setAboutStoryText(e.target.value)}
            className={TEXTAREA_CLASSES}
          />
        </div>

        {/* Highlights */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs text-[var(--text-muted)]">HERO & ABOUT HIGHLIGHT CARDS</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setHighlights((prev) => [...prev, { label: "", value: "" }])}
            >
              Add Highlight
            </Button>
          </div>
          <div className="grid min-w-0 gap-3">
            {highlights.map((item, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                <input
                  value={item.label}
                  onChange={(e) =>
                    setHighlights((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                    )
                  }
                  placeholder="Specialty"
                  className={INPUT_CLASSES}
                />
                <input
                  value={item.value}
                  onChange={(e) =>
                    setHighlights((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row)),
                    )
                  }
                  placeholder="AI Systems, Full-Stack Products, Workflows"
                  className={INPUT_CLASSES}
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Training Deliverables & Onboarding Steps */}
        <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="profile-training-deliverables"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                1-on-1 Training Deliverables (one per line, shown on /training)
              </label>
              <VoiceDictationButton
                label="Dictate"
                onTranscript={(text) =>
                  setMentorshipIncludesText((prev) => appendDictatedText(prev, text))
                }
                onError={callbacks.onError}
              />
            </div>
            <textarea
              id="profile-training-deliverables"
              rows={4}
              value={mentorshipIncludesText}
              onChange={(e) => setMentorshipIncludesText(e.target.value)}
              className={TEXTAREA_CLASSES}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs text-[var(--text-muted)]">TRAINING ONBOARDING STEPS</p>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setMentorshipSteps((prev) => [
                    ...prev,
                    { step: `0${prev.length + 1}`, title: "", text: "" },
                  ])
                }
              >
                Add Step
              </Button>
            </div>
            <div className="grid min-w-0 gap-3">
              {mentorshipSteps.map((stepRow, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-[80px_200px_1fr_auto]">
                  <input
                    value={stepRow.step}
                    onChange={(e) =>
                      setMentorshipSteps((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, step: e.target.value } : row)),
                      )
                    }
                    placeholder="01"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={stepRow.title}
                    onChange={(e) =>
                      setMentorshipSteps((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row)),
                      )
                    }
                    placeholder="Apply"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={stepRow.text}
                    onChange={(e) =>
                      setMentorshipSteps((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, text: e.target.value } : row)),
                      )
                    }
                    placeholder="Share your background and learning goals..."
                    className={INPUT_CLASSES}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMentorshipSteps((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Experience Entries */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs text-[var(--text-muted)]">EXPERIENCE TIMELINE</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Displayed on Home & About (also auto-populated when approving a CV).
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setExperienceEntries((prev) => [
                  ...prev,
                  { role: "", organization: "", period: "", summary: "" },
                ])
              }
            >
              Add Experience
            </Button>
          </div>
          <div className="grid min-w-0 gap-3">
            {experienceEntries.map((exp, idx) => (
              <div
                key={idx}
                className="min-w-0 space-y-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    value={exp.role}
                    onChange={(e) =>
                      setExperienceEntries((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, role: e.target.value } : row)),
                      )
                    }
                    placeholder="Role (e.g. AI Engineer)"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={exp.organization}
                    onChange={(e) =>
                      setExperienceEntries((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, organization: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Company / Organization"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={exp.period}
                    onChange={(e) =>
                      setExperienceEntries((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, period: e.target.value } : row)),
                      )
                    }
                    placeholder="2024 – Present"
                    className={INPUT_CLASSES}
                  />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <textarea
                    rows={2}
                    value={exp.summary}
                    onChange={(e) =>
                      setExperienceEntries((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, summary: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Key responsibilities & outcomes..."
                    className={TEXTAREA_CLASSES}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      setExperienceEntries((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="shrink-0 text-xs text-[var(--status-danger)]"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Education Entries */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs text-[var(--text-muted)]">EDUCATION & CREDENTIALS</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setEducationEntries((prev) => [
                  ...prev,
                  { credential: "", institution: "", period: "", details: "" },
                ])
              }
            >
              Add Education
            </Button>
          </div>
          <div className="grid min-w-0 gap-3">
            {educationEntries.map((edu, idx) => (
              <div
                key={idx}
                className="min-w-0 space-y-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    value={edu.credential}
                    onChange={(e) =>
                      setEducationEntries((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, credential: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Degree / Certification"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={edu.institution}
                    onChange={(e) =>
                      setEducationEntries((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, institution: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="School / Institution"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={edu.period}
                    onChange={(e) =>
                      setEducationEntries((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, period: e.target.value } : row)),
                      )
                    }
                    placeholder="2020 – 2024"
                    className={INPUT_CLASSES}
                  />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    value={edu.details ?? ""}
                    onChange={(e) =>
                      setEducationEntries((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, details: e.target.value } : row)),
                      )
                    }
                    placeholder="Focus areas or distinction (optional)"
                    className={INPUT_CLASSES}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setEducationEntries((prev) => prev.filter((_, i) => i !== idx))}
                    className="shrink-0 text-xs text-[var(--status-danger)]"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Career Journey Milestones */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs text-[var(--text-muted)]">
                INTERACTIVE CAREER JOURNEY (/about)
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Powers the animated step-by-step progression timeline on your About page.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setCareerJourney((prev) => [
                  ...prev,
                  {
                    year: "",
                    stage: `Stage 0${prev.length + 1}`,
                    title: "",
                    summary: "",
                    tools: [],
                    toolsText: "",
                  },
                ])
              }
            >
              Add Stage
            </Button>
          </div>
          <div className="grid min-w-0 gap-3">
            {careerJourney.map((step, idx) => (
              <div
                key={idx}
                className="min-w-0 space-y-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="grid gap-2 sm:grid-cols-[100px_130px_1fr]">
                  <input
                    value={step.year}
                    onChange={(e) =>
                      setCareerJourney((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, year: e.target.value } : row)),
                      )
                    }
                    placeholder="2020"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={step.stage}
                    onChange={(e) =>
                      setCareerJourney((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, stage: e.target.value } : row)),
                      )
                    }
                    placeholder="Stage 01"
                    className={INPUT_CLASSES}
                  />
                  <input
                    value={step.title}
                    onChange={(e) =>
                      setCareerJourney((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row)),
                      )
                    }
                    placeholder="Web Foundations (HTML & CSS)"
                    className={INPUT_CLASSES}
                  />
                </div>
                <textarea
                  rows={2}
                  value={step.summary}
                  onChange={(e) =>
                    setCareerJourney((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, summary: e.target.value } : row)),
                    )
                  }
                  placeholder="What changed at this stage..."
                  className={TEXTAREA_CLASSES}
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    value={step.toolsText}
                    onChange={(e) =>
                      setCareerJourney((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, toolsText: e.target.value } : row)),
                      )
                    }
                    placeholder="Tools (comma-separated: HTML5, CSS3, Figma)"
                    className={INPUT_CLASSES}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setCareerJourney((prev) => prev.filter((_, i) => i !== idx))}
                    className="shrink-0 text-xs text-[var(--status-danger)]"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs text-[var(--text-muted)]">SOCIAL LINKS</p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Enter full links (e.g. https://linkedin.com/in/your-name) — https:// is added automatically if omitted.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => setSocialLinks((prev) => [...prev, { label: "", href: "" }])}
            >
              Add Link
            </Button>
          </div>
          <div className="grid min-w-0 gap-3">
            {socialLinks.map((social, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                <input
                  value={social.label}
                  onChange={(e) =>
                    setSocialLinks((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                    )
                  }
                  placeholder="LinkedIn"
                  className={INPUT_CLASSES}
                />
                <input
                  value={social.href}
                  onChange={(e) =>
                    setSocialLinks((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, href: e.target.value } : row)),
                    )
                  }
                  onBlur={(e) => {
                    const normalized = String(normalizeHttpUrlInput(e.target.value));
                    if (normalized !== e.target.value) {
                      setSocialLinks((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, href: normalized } : row)),
                      );
                    }
                  }}
                  placeholder="https://linkedin.com/in/..."
                  className={INPUT_CLASSES}
                />
                <Button
                  variant="ghost"
                  onClick={() => setSocialLinks((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </div>
    </form>
  );
}
