import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import { getLevel, levelPath, type Level } from "@/content/levels";
import type { MicStatus } from "@/hooks/useMic";
import { useProgress } from "@/hooks/useProgress";
import { useText } from "@/hooks/useText";
import type { Trouble } from "@/lib/protocol";

interface ReadyBarProps {
  level: Level;
  trouble: Trouble | null;
  mic: MicStatus;
  onStart: () => void;
}

/** Before a round: start here, or go on to the seller on either side, also with the arrow keys. */
export function ReadyBar({ level, trouble, mic, onStart }: ReadyBarProps) {
  const text = useText();
  const router = useRouter();
  const newcomer = Object.keys(useProgress()).length === 0;
  const before = getLevel(level.id - 1);
  const after = getLevel(level.id + 1);

  useEffect(() => {
    const onKey = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent) => {
      if (altKey || ctrlKey || metaKey) return; // a browser shortcut, such as Alt+Left for Back
      const to = key === "ArrowLeft" ? before : key === "ArrowRight" ? after : undefined;
      if (to) router.push(levelPath(to));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [before, after, router]);

  const refused = mic === "blocked" || mic === "asking";
  const note = trouble ? text.trouble[trouble] : newcomer && text.howTo;

  return (
    <div className="flex animate-turn-up flex-col items-center gap-3">
      {note && !refused && (
        <p
          role={trouble ? "alert" : undefined}
          className="max-w-3xl rounded-2xl bg-neel px-5 py-2 text-center leading-snug text-balance text-malai"
        >
          {note}
        </p>
      )}
      <div className="flex w-full items-center justify-between gap-4 px-4">
        <div className="flex-1">
          {before && (
            <ButtonLink href={levelPath(before)} tone="malai">
              <span aria-hidden>◀</span> {text.sellers[before.seller].title}
            </ButtonLink>
          )}
        </div>
        {refused ? (
          <div className="rounded-2xl border-3 border-malai bg-neel px-5 py-3 text-malai">
            <MicPanel status={mic} onStart={onStart} />
          </div>
        ) : (
          <Button onClick={onStart} className="shrink-0 text-2xl">
            {text.startBargaining}
          </Button>
        )}
        <div className="flex flex-1 justify-end">
          {after && (
            <ButtonLink href={levelPath(after)} tone="malai">
              {text.sellers[after.seller].title} <span aria-hidden>▶</span>
            </ButtonLink>
          )}
        </div>
      </div>
    </div>
  );
}
