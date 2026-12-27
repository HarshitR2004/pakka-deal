import type { ReactNode } from "react";
import type { SellerId } from "@/content/levels";
import { CityRoad } from "./CityRoad";
import { ColonyLane } from "./ColonyLane";
import { ElectronicsLane } from "./ElectronicsLane";
import { GlassOffice, Partition } from "./GlassOffice";
import { Mall } from "./Mall";
import { Mandi } from "./Mandi";

interface Setting {
  /** Drawn in the space that kit.tsx describes. */
  Back: () => ReactNode;
  /** Stands beside the stall, in front of the onlookers. */
  Front?: () => ReactNode;
  /** Fills the place above and behind the drawing. */
  sky: string;
  /** The colour of the cut ends of a building that the road runs through. */
  wall?: string;
}

/** Where each seller works, in the order of the road. */
export const SETTINGS: Record<SellerId, Setting> = {
  sabzi: { Back: Mandi, sky: "#ffd766" },
  jacket: { Back: Mall, sky: "#f5d9ea", wall: "#b0709c" },
  auto: { Back: CityRoad, sky: "#c4e6ef" },
  mobile: { Back: ElectronicsLane, sky: "#cdc1ec", wall: "#7566ad" },
  landlord: { Back: ColonyLane, sky: "#ffdcc2" },
  hr: { Back: GlassOffice, Front: Partition, sky: "#dcecf6", wall: "#5d8bb0" },
};
