import Crossing from "@/components/home/Crossing";
import { getRoom } from "@/lib/room";

// New projects, candles and approved marks show up within a minute.
export const revalidate = 60;

// The same room, facing the stalls where the projects sit.
export default async function PortfolioPage() {
  return <Crossing {...await getRoom()} />;
}
