import type { RefObject } from "react";
import type { MicStatus } from "@/hooks/useMic";
import { Button } from "./Button";

const MESSAGES: Record<MicStatus, string> = {
  off: "Mic is off",
  asking: "Allow the mic when your browser asks",
  on: "Mic is on. Say something and watch the bars.",
  blocked: "The mic didn't open",
};

const BARS = [0.5, 0.8, 1, 0.7, 0.45];

interface MicPanelProps {
  status: MicStatus;
  meterRef: RefObject<HTMLDivElement | null>;
  onStart: () => void;
}

export function MicPanel({ status, meterRef, onStart }: MicPanelProps) {
  return (
    <div>
      <div className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-3">
        <div ref={meterRef} aria-hidden className="flex h-9 items-center gap-1">
          {BARS.map((reach, i) => (
            <span
              key={i}
              className={`w-1.5 rounded-full transition-[height] duration-75 ${status === "on" ? "bg-haldi" : "bg-current opacity-40"}`}
              style={{ height: `calc(20% + var(--level, 0) * ${reach * 80}%)` }}
            />
          ))}
        </div>
        <p role="status" className="font-semibold max-sm:flex-1 max-sm:basis-40">
          {MESSAGES[status]}
        </p>
        {(status === "off" || status === "blocked") && (
          <Button tone="haldi" onClick={onStart}>
            {status === "off" ? "Check mic" : "Retry mic"}
          </Button>
        )}
      </div>
      {status === "blocked" && (
        <p className="mt-2 max-w-prose">
          Check that a mic is connected, then open the site settings beside the address bar and set Microphone to Allow.
          The game is played by voice, so it needs the mic.
        </p>
      )}
    </div>
  );
}
