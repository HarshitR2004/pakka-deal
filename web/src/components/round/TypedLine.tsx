import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";

/** For developers only: opens with ?type in the address, to play against the stand-in seller. */
export function TypedLine({ onSay }: { onSay: (text: string) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("line")).trim();
    if (!text) return;
    onSay(text);
    form.reset();
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        name="line"
        autoComplete="off"
        maxLength={160}
        aria-label="Developer: type the player's line"
        placeholder="Developer: type a line"
        className="min-h-12 min-w-0 flex-1 rounded-lg bg-malai px-4 pt-1 text-lg text-neel placeholder:text-neel/65"
      />
      <Button type="submit" tone="haldi">
        Send
      </Button>
    </form>
  );
}
