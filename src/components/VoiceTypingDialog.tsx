import type { Editor } from "@tiptap/core";
import { AlertCircle, Info, Mic, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { insertTextAtSelection, type SavedSelection, saveSelection } from "@/editor/commands";
import { Button } from "./ui/button";
import { Modal, ModalFooter } from "./ui/dialog";

interface SpeechRecognitionResult {
  isFinal: boolean;
  0?: { transcript: string };
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

const LANGUAGES = [
  { value: "ne-NP", label: "Nepali (नेपाली)" },
  { value: "en-IN", label: "English (India)" },
  { value: "en-US", label: "English (United States)" },
  { value: "hi-IN", label: "Hindi (हिन्दी)" },
];

function appendChunk(base: string, addition: string): string {
  if (!addition) return base;
  if (!base) return addition;
  if (/\s$/.test(base) || /^\s/.test(addition)) return `${base}${addition}`;
  return `${base} ${addition}`;
}

function errorMessage(error: string): string {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was blocked. Allow microphone access in your browser, then try again.";
    case "no-speech":
      return "No speech was detected. Try speaking a little closer to the microphone.";
    case "audio-capture":
      return "No microphone was found. Connect a microphone and try again.";
    case "network":
      return "Speech recognition needs a network connection in this browser.";
    default:
      return "Voice typing stopped unexpectedly. Please try again.";
  }
}

export function VoiceTypingDialog({
  open,
  onOpenChange,
  editor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor;
}) {
  const [supported] = useState(() => Boolean(getSpeechRecognition()));
  const [language, setLanguage] = useState("ne-NP");
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTextRef = useRef("");
  const interimTextRef = useRef("");
  const selectionRef = useRef<SavedSelection | null>(null);

  const teardown = useCallback((abort = true) => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.onstart = null;
      if (abort) recognition.abort();
      else recognition.stop();
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    selectionRef.current = saveSelection(editor);
    finalTextRef.current = "";
    interimTextRef.current = "";
    setFinalText("");
    setInterimText("");
    setListening(false);
    return () => {
      teardown();
    };
  }, [open, editor, teardown]);

  const startListening = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setError("This browser does not support the Web Speech API. Try Chrome or Edge.");
      return;
    }
    teardown();
    setError(null);
    let recognition: SpeechRecognitionLike;
    try {
      recognition = new Recognition();
    } catch {
      setError("Voice typing could not be started.");
      return;
    }
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let combinedFinal = finalTextRef.current;
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";
        if (result?.isFinal) {
          combinedFinal = appendChunk(combinedFinal, transcript);
        } else {
          interim = appendChunk(interim, transcript);
        }
      }
      finalTextRef.current = combinedFinal;
      interimTextRef.current = interim;
      setFinalText(combinedFinal);
      setInterimText(interim);
    };
    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      setError(errorMessage(event.error));
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      setInterimText("");
      interimTextRef.current = "";
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setError("Voice typing could not be started. Please try again.");
    }
  };

  const stopListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setListening(false);
      return;
    }
    recognition.stop();
    setListening(false);
  };

  const handleInsert = () => {
    const text = appendChunk(finalTextRef.current, interimTextRef.current)
      .replace(/\s+/g, " ")
      .trim();
    if (!text) {
      setError("Nothing has been transcribed yet. Start listening and speak first.");
      return;
    }
    teardown();
    insertTextAtSelection(editor, text, selectionRef.current ?? undefined);
    toast.success("Transcript inserted into the document");
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      teardown();
      setListening(false);
      setInterimText("");
      interimTextRef.current = "";
    }
    onOpenChange(nextOpen);
  };

  const transcript = appendChunk(finalText, interimText);

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Voice typing"
      description="Dictate using your browser's speech recognition. The transcript is inserted where your cursor was."
      size="md"
    >
      {!supported ? (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Voice typing is not available in this browser. It works best in Google Chrome or
            Microsoft Edge on desktop and Android.
          </span>
        </div>
      ) : null}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="voice-language" className="text-sm font-medium">
            Spoken language
          </label>
          <select
            id="voice-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            disabled={listening}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:opacity-60"
          >
            {LANGUAGES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Recognition quality depends on your browser and region. Some browsers send audio to
            their speech service to transcribe it.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-5">
          {listening ? (
            <button
              type="button"
              onClick={stopListening}
              className="mero-recording inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white transition-colors hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
              aria-label="Stop listening"
            >
              <Square className="h-5 w-5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={startListening}
              disabled={!supported}
              className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="Start listening"
            >
              <Mic className="h-6 w-6" />
            </button>
          )}
          <span className="text-xs font-medium text-muted-foreground">
            {listening ? "Listening… click to stop" : "Click the microphone and start speaking"}
          </span>
        </div>

        <div
          className="min-h-[96px] rounded-lg border border-dashed border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground"
          aria-live="polite"
        >
          {transcript ? (
            <>
              <span>{finalText}</span>
              {interimText ? <span className="text-muted-foreground"> {interimText}</span> : null}
            </>
          ) : (
            <span className="text-muted-foreground">Your transcript will appear here…</span>
          )}
        </div>

        {error ? (
          <p
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs leading-relaxed text-destructive"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        ) : null}
      </div>

      <ModalFooter>
        <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
          Cancel
        </Button>
        <Button type="button" onClick={handleInsert} disabled={!transcript.trim()}>
          Insert text
        </Button>
      </ModalFooter>
    </Modal>
  );
}
