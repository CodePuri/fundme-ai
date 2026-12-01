# Exhaustive Diagnostic & Remediation Plan: Complete Voice Recognition & State Lifecycle Overhaul

I sincerely apologize for the oversight in the voice lifecycle logic. My previous attempt failed to account for how native `SpeechRecognition` triggers an immediate `onerror` with `event.error === 'no-speech'` or `event.error === 'aborted'` followed immediately by `onend` on macOS Chrome/Safari setups. Because the code mutated state within `onerror` while leaving the auto-restart loop running inside `onend`, it caused conflicting lifecycle loops, dropping standard captures after 2 seconds while freezing visual indicators in a confusing "Captured!" layout state. 

Furthermore, using `.split(/\s+/).filter(Boolean).length` on an empty pristine note sets the word count to `0`. However, when typing a single word like `"bug"`, the word count evaluates to `1`. Since `1` is greater than `0` but less than `35`, our logic disabled the continue button without providing clear inline guidance on the word target.

***

## 🔍 Comprehensive Root-Cause Audit

### 1. Voice Recognition State Corruption
- **Root Cause**: When the `onerror` callback detects `no-speech` or an internal audio pause, it called `stopRecognition()`, setting `listening = false` and morphing `voiceState` to `"captured"`. Milliseconds later, the native browser runtime inevitably calls `onend`. In `onend`, the script saw that `recognitionTimeoutRef.current` was still active, so it aggressively tried to call `recognition.start()`. This threw an unhandled exception because the stream was already detached, leaving the visual UI permanently showing a green checkmark (`"Captured!"`) while simultaneously triggering the red alert wrapper reading `"We couldn't capture your voice clearly."`
- **Resolution Path**: Fully segregate the lifecycle. If `onerror` fires with any error (including temporary silence disconnects), we must handle stream recycling gracefully or clear the session securely. We will implement a dedicated flag `isManualStopRef` so that `onend` can perfectly distinguish between a system-level drop (which should trigger a smooth background restart) and a manual termination.

### 2. Contradictory Voice Status Labels
- **Root Cause**: `stopRecognition` forcefully sets `setVoiceState((current) => current === "listening" ? "captured" : current)`. Consequently, even when an error occurs, the UI transitions to `"captured"` mode.
- **Resolution Path**: Pass explicit status intents into our stop triggers. If an error halts recording, reset `voiceState` strictly to `"idle"` rather than `"captured"`. Renders of the checkmark layout will only appear if voice capture successfully yielded strings.

### 3. Blocking UI Copy & Word Count Lock
- **Root Cause**: The string `"Aim for 35 to 250 words describing your core value proposition."` was only shown if `wordCount === 0`. The moment a single letter or word was typed, it flipped to `"Add a little more context so we can understand what you're building."` while rendering a tiny `1 / 250 words` indicator. Users were confused as to why the continue button was disabled because the target limit (`35` minimum words) was obscured.
- **Resolution Path**: Clarify validation feedback. If `wordCount < 35`, explicitly render the minimum target threshold in the copy: `"Aim for at least 35 words describing your core value proposition (currently 1 word)."` Ensure the validation button remains clear about what is missing.

***

## 🛠️ Targeted Implementation Modifications

### [MODIFY] `app/onboarding/page.tsx`

We will rewrite the entire Voice Input management section to employ foolproof instance checks and state reset triggers:

```typescript
  // Voice feature state
  const [listening, setListening] = useState(false);
  const [voiceState, setVoiceState] = useState<"idle" | "listening" | "processing" | "captured">("idle");
  const [voiceErrorText, setVoiceErrorText] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const recognitionTimeoutRef = useRef<number | null>(null);
  const baseNotesRef = useRef<string>("");
  const isManualStopRef = useRef<boolean>(false); // Track absolute termination intent

  // Forceful session teardown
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
        
        // Ensure hard ceiling of exactly 2 minutes
        if (!recognitionTimeoutRef.current) {
          recognitionTimeoutRef.current = window.setTimeout(() => {
            terminateSession("captured");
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
          // Soft native audio drop; rely on onend to auto-restart smoothly
          return;
        }
        console.error("Speech recognition error", event.error);
        terminateSession("idle");
        setVoiceErrorText("We couldn’t capture your voice clearly. Please try again or type your idea instead.");
      };

      recognition.onend = () => {
        if (isManualStopRef.current) return;

        // If not manually halted and timeout hasn't elapsed, auto-restart the listener loop seamlessly
        if (recognitionTimeoutRef.current) {
          try {
            baseNotesRef.current = notes ? notes.trim() : "";
            recognition.start();
          } catch {
            terminateSession("idle");
          }
        } else {
          terminateSession("captured");
        }
      };

      recognition.start();
    } catch (e) {
      console.error(e);
      setVoiceErrorText("Voice input is unavailable in this browser. Please type your idea instead.");
      terminateSession("idle");
    }
  };
```

Additionally, update the helper string block to display detailed limit metrics:

```tsx
                    {/* Word Counter Rules Display */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mt-2 px-1 text-[11px] sm:text-[12px]">
                      <span className={`font-medium transition-colors ${
                        wordCount === 0 ? "text-black/40" : wordCount < 35 || wordCount > 250 ? "text-[#ff6b3d]" : "text-[#22c55e]"
                      }`}>
                        {wordCount === 0
                          ? "Aim for at least 35 words describing your core value proposition."
                          : wordCount < 35 
                          ? `Please add at least ${35 - wordCount} more word${35 - wordCount > 1 ? "s" : ""} to provide enough funding signal.` 
                          : wordCount > 250 
                          ? `You are ${wordCount - 250} words over the limit. Keep it under 250 words for now.`
                          : "Excellent pitch context. Ready to proceed."}
                      </span>
                      <span className={`font-semibold tracking-tight self-end sm:self-auto transition-colors ${
                        wordCount > 0 && (wordCount < 35 || wordCount > 250) ? "text-[#ff6b3d]" : "text-black/40"
                      }`}>
                        {wordCount} / 250 words (Min: 35)
                      </span>
                    </div>
```

***

## 🔬 Strict Verification & Walkthrough Protocol

1. **Verify State Recoupling**: Ensure clicking "Stop recording" immediately clears timeouts, unhooks callbacks, and forces state to `"idle"` or `"captured"` without firing background loops.
2. **Local Compilation Audits**: Run `pnpm build` to verify standard build integrity.
3. **Commit History Maintenance**: Push changes directly to `feature/early-access-intake-preview`.
4. **Handoff**: Provide updated Vercel preview release links with clear multi-device layout assurances.
