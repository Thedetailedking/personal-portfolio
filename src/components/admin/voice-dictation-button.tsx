"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";

/**
 * Joins newly transcribed voice text onto existing content without auto-submitting forms,
 * leaving full editorial review and editing to the user.
 */
export function appendDictatedText(current: string, dictated: string): string {
  const cleanDictated = dictated.trim();
  if (!cleanDictated) return current;
  if (!current.trim()) return cleanDictated;
  const separator = /\s$/.test(current) ? "" : " ";
  return `${current}${separator}${cleanDictated}`;
}

interface VoiceDictationButtonProps {
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
  label?: string;
  language?: string;
  disabled?: boolean;
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "audio/webm";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? "";
}

export function VoiceDictationButton({
  onTranscript,
  onError,
  label = "Voice Dictate",
  language = "en",
  disabled = false,
}: VoiceDictationButtonProps) {
  const [status, setStatus] = useState<"idle" | "recording" | "transcribing">("idle");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore unmount stop errors
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function uploadAudioForTranscription(blob: Blob) {
    setStatus("transcribing");
    setLocalError(null);
    try {
      const formData = new FormData();
      const extension = blob.type.includes("mp4")
        ? "m4a"
        : blob.type.includes("ogg")
          ? "ogg"
          : "webm";
      formData.append("audio", blob, `dictation.${extension}`);
      formData.append("language", language);

      const res = await fetch("/api/admin/transcribe", {
        method: "POST",
        body: formData,
      });
      const payload = (await res.json().catch(() => null)) as {
        transcript?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        const message =
          payload?.error?.message ?? "Voice transcription failed. Check Deepgram key in Settings.";
        setLocalError(message);
        onError?.(message);
        return;
      }

      const transcript = payload?.transcript?.trim() ?? "";
      if (!transcript) {
        const msg = "No clear speech detected in that clip. Try speaking closer to your mic.";
        setLocalError(msg);
        onError?.(msg);
        return;
      }

      onTranscript(transcript);
    } catch {
      const msg = "Network issue reaching Deepgram transcription endpoint.";
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setStatus("idle");
      setElapsedSeconds(0);
    }
  }

  async function startRecording() {
    setLocalError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      const msg = "Browser voice recording is unavailable on this device.";
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const recorded = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];
        void uploadAudioForTranscription(recorded);
      };

      recorder.start();
      setElapsedSeconds(0);
      setStatus("recording");
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      const msg = "Microphone access denied. Allow mic permission in your browser to dictate.";
      setLocalError(msg);
      onError?.(msg);
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = String(elapsedSeconds % 60).padStart(2, "0");

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={disabled || status === "transcribing"}
        onClick={status === "recording" ? stopRecording : () => void startRecording()}
        aria-label={status === "recording" ? `Stop recording (${mins}:${secs})` : label}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 text-xs font-medium select-none touch-manipulation transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.97] disabled:opacity-50 ${
          status === "recording"
            ? "border-[var(--status-danger)] bg-[var(--bg-surface)] text-[var(--status-danger)]"
            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--accent)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--accent-text)]"
        }`}
      >
        {status === "recording" ? (
          <>
            <Square className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-mono tabular-nums">Stop · {mins}:{secs}</span>
          </>
        ) : status === "transcribing" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} aria-hidden="true" />
            <span>Transcribing...</span>
          </>
        ) : (
          <>
            <Mic className="h-3.5 w-3.5 text-[var(--accent-text)]" strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </button>
      {localError ? (
        <span className="text-xs text-[var(--status-danger)]" role="status">
          {localError}
        </span>
      ) : null}
    </div>
  );
}
