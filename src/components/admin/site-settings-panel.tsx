"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Database, KeyRound, Mic, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import type { IntegrationSettingsPublic } from "@/lib/schemas/studio";
import { formatAdminError, INPUT_CLASSES } from "./admin-types";

interface SiteSettingsPanelProps {
  onRefreshAll: () => Promise<void>;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

const GROQ_MODELS = [
  { value: "llama-3.3-70b-versatile", label: "llama-3.3-70b-versatile (Recommended)" },
  { value: "llama-3.1-8b-instant", label: "llama-3.1-8b-instant (Fastest)" },
  { value: "mixtral-8x7b-32768", label: "mixtral-8x7b-32768" },
  { value: "gemma2-9b-it", label: "gemma2-9b-it" },
];

export function SiteSettingsPanel({
  onRefreshAll,
  onNotify,
  onError,
}: SiteSettingsPanelProps) {
  const [settings, setSettings] = useState<IntegrationSettingsPublic | null>(null);
  const [groqApiKey, setGroqApiKey] = useState("");
  const [groqModel, setGroqModel] = useState("llama-3.3-70b-versatile");
  const [deepgramApiKey, setDeepgramApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadSettings = useCallback(async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.settings) {
      throw new Error(formatAdminError(body, "Failed to load integration settings"));
    }
    return body.settings as IntegrationSettingsPublic;
  }, []);

  useEffect(() => {
    let active = true;
    loadSettings()
      .then((data) => {
        if (!active) return;
        setSettings(data);
        setGroqModel(data.groqModel);
      })
      .catch((error) => {
        if (!active) return;
        onError(error instanceof Error ? error.message : "Could not load settings");
      });
    return () => {
      active = false;
    };
  }, [loadSettings, onError]);

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          groqApiKey: groqApiKey.trim() || undefined,
          groqModel,
          deepgramApiKey: deepgramApiKey.trim() || undefined,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.settings) {
        throw new Error(formatAdminError(body, "Could not save AI settings"));
      }
      setSettings(body.settings as IntegrationSettingsPublic);
      setGroqApiKey("");
      setDeepgramApiKey("");
      onNotify("AI & Voice settings saved and encrypted.");
    } catch (error) {
      onError(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleClearKey(target: "groq" | "deepgram") {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          groqModel,
          ...(target === "groq" ? { clearGroqKey: true } : { clearDeepgramKey: true }),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.settings) {
        throw new Error(formatAdminError(body, `Could not clear stored ${target} key`));
      }
      setSettings(body.settings as IntegrationSettingsPublic);
      onNotify(
        target === "groq"
          ? "Removed saved Groq API key from dashboard storage."
          : "Removed saved Deepgram API key from dashboard storage.",
      );
    } catch (error) {
      onError(error instanceof Error ? error.message : "Clear key failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleSeedStarter() {
    setSeeding(true);
    try {
      const res = await fetch("/api/admin/seed", { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(formatAdminError(body, "Could not load starter content"));
      const summary = body?.summary ?? {
        projectsAdded: 0,
        insightsAdded: 0,
        resourcesAdded: 0,
        skillsAdded: 0,
        testimonialsAdded: 0,
      };
      onNotify(
        `Starter content synced: +${summary.projectsAdded} projects, +${summary.insightsAdded} insights, +${summary.resourcesAdded} resources, +${summary.skillsAdded} skills, +${summary.testimonialsAdded} testimonials.`,
      );
      await onRefreshAll();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Starter content load failed");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          AI Keys, Voice Dictation & Integrations
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Configure your free Groq API key (CV & social drafting) and Deepgram API key (Studio voice dictation), verify live services, and load starter content.
        </p>
      </div>

      {/* Integration Status */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-[var(--text-muted)]">Groq AI</span>
            <KeyRound className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
            {settings?.groqConfigured
              ? settings.groqKeyHint
                ? `Active (${settings.groqKeyHint})`
                : "Active (Environment Key)"
              : "Not Configured"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Model: {settings?.groqModel ?? groqModel}
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-[var(--text-muted)]">
              Deepgram Voice
            </span>
            <Mic className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
            {settings?.deepgramConfigured
              ? settings.deepgramKeyHint
                ? `Active (${settings.deepgramKeyHint})`
                : "Active (Environment Key)"
              : "Not Configured"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Nova-3 speech-to-text across writing fields
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-[var(--text-muted)]">Convex DB</span>
            <Database className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
            {settings?.convexConfigured ? "Connected (Live Cloud)" : "In-Memory Local Mode"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Server-side queries & media storage
          </p>
        </div>

        <div className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-[var(--text-muted)]">Resend Email</span>
            <ShieldCheck className="h-4 w-4 text-[var(--accent-text)]" strokeWidth={1.75} />
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
            {settings?.resendConfigured ? "Configured" : "Not Configured"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Enquiry notifications & digests
          </p>
        </div>
      </div>

      {/* Groq & Deepgram API Keys Form */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-5 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
      >
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            AI & Speech API Keys (Encrypted at Rest)
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Both keys are encrypted with AES-256-GCM on the server and never sent back to your browser in plaintext after saving.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Groq API Key {settings?.groqKeyHint ? `(current: ${settings.groqKeyHint})` : ""}
            </span>
            <input
              type="password"
              value={groqApiKey}
              onChange={(e) => setGroqApiKey(e.target.value)}
              placeholder={settings?.groqKeyHint ? "Paste new Groq key to replace..." : "gsk_..."}
              className={INPUT_CLASSES}
            />
          </label>
          <CustomSelect
            label="Default Groq Model"
            value={groqModel}
            options={GROQ_MODELS}
            onChange={setGroqModel}
          />
        </div>

        <div className="border-t border-[var(--border-subtle)] pt-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Deepgram API Key{" "}
              {settings?.deepgramKeyHint ? `(current: ${settings.deepgramKeyHint})` : "(for Studio microphone dictation)"}
            </span>
            <input
              type="password"
              value={deepgramApiKey}
              onChange={(e) => setDeepgramApiKey(e.target.value)}
              placeholder={
                settings?.deepgramKeyHint ? "Paste new Deepgram key to replace..." : "Deepgram secret key..."
              }
              className={INPUT_CLASSES}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving}>
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            {saving ? "Saving..." : "Save API Settings"}
          </Button>
          {settings?.groqKeyHint ? (
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => void handleClearKey("groq")}
            >
              Remove Groq Key
            </Button>
          ) : null}
          {settings?.deepgramKeyHint ? (
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => void handleClearKey("deepgram")}
            >
              Remove Deepgram Key
            </Button>
          ) : null}
        </div>
      </form>

      {/* Starter Portfolio Seeder */}
      <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Load Starter Portfolio Content
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Safely populates missing starter Projects, Insights, Resources, Skills, and Testimonials without overwriting items you already created.
          </p>
        </div>
        <Button type="button" variant="secondary" disabled={seeding} onClick={handleSeedStarter}>
          <Sparkles className="h-4 w-4" strokeWidth={1.75} />
          {seeding ? "Loading..." : "Load Starter Content"}
        </Button>
      </div>
    </div>
  );
}
