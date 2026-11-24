import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface VoiceButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({
  onTranscript,
  disabled,
}) => {
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      setHint('Голосовой ввод доступен в Chrome / Edge / Яндекс Браузере');
      window.setTimeout(() => setHint(null), 3500);
      return;
    }

    const rec = new SpeechCtor();
    rec.lang = 'ru-RU';
    rec.interimResults = false;
    rec.continuous = false;

    rec.onresult = (event) => {
      const lastIndex = event.results.length - 1;
      const transcript = event.results[lastIndex]?.[0]?.transcript?.trim();
      if (transcript) {
        onTranscript(transcript);
      }
    };

    rec.onerror = (ev) => {
      setListening(false);
      if (ev.error === 'not-allowed') {
        setHint('Разрешите доступ к микрофону в браузере');
        window.setTimeout(() => setHint(null), 3500);
      }
    };

    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggleVoice}
        disabled={disabled}
        title={listening ? 'Остановить запись голоса' : 'Надиктовать ответ голосом'}
        className={`relative p-2.5 rounded-xl border transition cursor-pointer disabled:opacity-50 ${
          listening
            ? 'bg-rose-500 border-rose-500 text-white shadow-md shadow-rose-500/30'
            : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
        }`}
      >
        {listening && (
          <span className="animate-pulse-ring absolute inset-0 rounded-xl border-2 border-rose-400" />
        )}
        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </button>

      {hint && (
        <div className="absolute bottom-full right-0 mb-2 w-56 rounded-xl bg-slate-900 text-white text-[11px] px-3 py-2 shadow-lg z-20">
          {hint}
        </div>
      )}
    </div>
  );
};
