import { HttpError } from "./http-error";

export const MAX_TRANSCRIBE_AUDIO_BYTES = 12 * 1024 * 1024;
export const DEFAULT_DEEPGRAM_MODEL = "nova-3";

const ALLOWED_AUDIO_MIME_PREFIXES = [
  "audio/webm",
  "video/webm",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/flac",
];

export interface DeepgramTranscriptionResult {
  transcript: string;
  confidence: number;
  model: string;
  engine: "deepgram";
}

export function isSupportedAudioMimeType(rawMime: string): boolean {
  const baseMime = rawMime.split(";")[0]?.trim().toLowerCase() ?? "";
  return ALLOWED_AUDIO_MIME_PREFIXES.includes(baseMime);
}

export async function transcribeAudioWithDeepgram(params: {
  bytes: Uint8Array;
  mimeType: string;
  apiKey?: string;
  language?: string;
  fetchImpl?: typeof fetch;
}): Promise<DeepgramTranscriptionResult> {
  const apiKey = params.apiKey?.trim();
  if (!apiKey) {
    throw new HttpError(
      400,
      "DEEPGRAM_NOT_CONFIGURED",
      "Deepgram API key is not configured. Add your key inside Settings & AI Keys first.",
    );
  }

  if (params.bytes.byteLength === 0) {
    throw new HttpError(400, "EMPTY_AUDIO", "Recorded audio clip is empty.");
  }

  if (params.bytes.byteLength > MAX_TRANSCRIBE_AUDIO_BYTES) {
    throw new HttpError(
      400,
      "AUDIO_TOO_LARGE",
      "Audio clip exceeds the 12 MB transcription limit. Record shorter segments.",
    );
  }

  const normalizedMime = params.mimeType.trim() || "audio/webm";
  if (!isSupportedAudioMimeType(normalizedMime)) {
    throw new HttpError(
      400,
      "UNSUPPORTED_AUDIO_FORMAT",
      "Unsupported audio format. Record with your browser microphone (WebM, MP4, OGG, WAV, or MP3).",
    );
  }

  const language = params.language?.trim() || "en";
  const url = `https://api.deepgram.com/v1/listen?model=${DEFAULT_DEEPGRAM_MODEL}&smart_format=true&punctuate=true&language=${encodeURIComponent(language)}`;
  const fetchFn = params.fetchImpl ?? fetch;

  let res: Response;
  try {
    res = await fetchFn(url, {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": normalizedMime,
      },
      body: Buffer.from(params.bytes),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network request failed";
    throw new HttpError(
      502,
      "DEEPGRAM_NETWORK_ERROR",
      `Could not reach Deepgram transcription service: ${message}`,
    );
  }

  if (res.status === 401 || res.status === 403) {
    throw new HttpError(
      400,
      "DEEPGRAM_AUTH_ERROR",
      "Deepgram rejected the saved API key. Verify or replace your key in Settings & AI Keys.",
    );
  }

  if (!res.ok) {
    throw new HttpError(
      502,
      "DEEPGRAM_UPSTREAM_ERROR",
      `Deepgram transcription failed with status ${res.status}.`,
    );
  }

  const payload = (await res.json().catch(() => null)) as {
    results?: {
      channels?: Array<{
        alternatives?: Array<{
          transcript?: string;
          confidence?: number;
        }>;
      }>;
    };
  } | null;

  const alt = payload?.results?.channels?.[0]?.alternatives?.[0];
  const transcript = typeof alt?.transcript === "string" ? alt.transcript.trim() : "";
  const confidence = typeof alt?.confidence === "number" ? alt.confidence : 0;

  return {
    transcript,
    confidence,
    model: DEFAULT_DEEPGRAM_MODEL,
    engine: "deepgram",
  };
}
