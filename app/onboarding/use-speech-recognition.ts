import { useState, useRef, useEffect } from "react";

export function useSpeechRecognition({
  notes,
  setNotes,
  setVoiceTranscript,
}: {
  notes: string;
  setNotes: (val: string) => void;
  setVoiceTranscript: React.Dispatch<React.SetStateAction<string | null>>;
}) {
  const [listening, setListening] = useState(false);
  const [voiceState, setVoiceState] = useState<"idle" | "listening" | "processing" | "captured">("idle");
  const [voiceErrorText, setVoiceErrorText] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const recognitionTimeoutRef = useRef<number | null>(null);
  const baseNotesRef = useRef<string>("");
  const isManualStopRef = useRef<boolean>(false);
  const notesRef = useRef<string>(notes);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  const terminateSession = (status: "idle" | "captured" = "idle") => {
    isManualStopRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {}
    }
    if (recognitionTimeoutRef.current) {
      window.clearTimeout(recognitionTimeoutRef.current);
      recognitionTimeoutRef.current = null;
    }
    setListening(false);
    setVoiceState(status);
  };

  const stopRecognition = () => {
    const hasContent = notesRef.current.trim().split(/\s+/).filter(Boolean).length > 0;
    terminateSession(hasContent ? "captured" : "idle");
  };

  const handleListen = () => {
    setVoiceErrorText(null);

    if (listening) {
      terminateSession("captured");
      return;
    }

    if (typeof window === "undefined") return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceErrorText("Voice input is unavailable in this browser. Please type your idea instead.");
      return;
    }

    isManualStopRef.current = false;

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      baseNotesRef.current = notes ? notes.trim() : "";

      recognition.onstart = () => {
        setListening(true);
        setVoiceState("listening");
        
        if (!recognitionTimeoutRef.current) {
          recognitionTimeoutRef.current = window.setTimeout(() => {
            const hasContent = notesRef.current.trim().split(/\s+/).filter(Boolean).length > 0;
            terminateSession(hasContent ? "captured" : "idle");
          }, 120000);
        }
      };

      recognition.onresult = (event: any) => {
        let finalStr = "";
        let interimStr = "";
        for (let i = 0; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalStr += event.results[i][0].transcript;
          } else {
            interimStr += event.results[i][0].transcript;
          }
        }
        
        const base = baseNotesRef.current;
        const sep = base && !base.endsWith(" ") && !base.endsWith("\n") ? " " : "";
        const nextCombined = base + sep + finalStr + (interimStr ? " " + interimStr : "");
        setNotes(nextCombined);

        if (finalStr.trim()) {
          setVoiceTranscript((prev) => (prev ? prev + " " + finalStr.trim() : finalStr.trim()));
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error === "no-speech") {
          return;
        }
        console.error("Speech recognition error", event.error);
        terminateSession("idle");
        setVoiceErrorText("We couldn’t capture your voice clearly. Please try again or type your idea instead.");
      };

      recognition.onend = () => {
        if (isManualStopRef.current) return;

        if (recognitionTimeoutRef.current) {
          try {
            baseNotesRef.current = notesRef.current ? notesRef.current.trim() : "";
            recognition.start();
          } catch {
            terminateSession("idle");
          }
        } else {
          const hasContent = notesRef.current.trim().split(/\s+/).filter(Boolean).length > 0;
          terminateSession(hasContent ? "captured" : "idle");
        }
      };

      recognition.start();
    } catch (e) {
      console.error(e);
      setVoiceErrorText("Voice input is unavailable in this browser. Please type your idea instead.");
      terminateSession("idle");
    }
  };

  useEffect(() => {
    return () => {
      terminateSession("idle");
    };
  }, []);

  return {
    listening,
    voiceState,
    voiceErrorText,
    handleListen,
    stopRecognition,
  };
}
