"use client";

import { MicPanel } from "@/components/ui/MicPanel";
import { useMic } from "@/hooks/useMic";

export function MicCheck() {
  const { status, start, meterRef } = useMic();
  return <MicPanel status={status} meterRef={meterRef} onStart={start} />;
}
