import { useSyncExternalStore } from "react";

const never = () => () => {};

/** For developers only: ?type in the address opens a typing box, to play against the stand-in seller. */
export const useTyping = () =>
  useSyncExternalStore(never, () => new URLSearchParams(location.search).has("type"), () => false);
