/** Who the player can be. Only the looks differ. Names are in content/text, under `players`. */
export const PLAYERS = ["ananya", "harpreet", "zoya", "sunita", "mohan", "lalita"] as const;

export type PlayerId = (typeof PLAYERS)[number];
