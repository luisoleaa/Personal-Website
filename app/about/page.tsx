import Crossing from "@/components/home/Crossing";
import { getRoom } from "@/lib/room";

// New projects, candles and approved marks show up within a minute.
export const revalidate = 60;

// The same room, facing the wall the About text is cut into.
export default async function AboutPage() {
  return <Crossing {...await getRoom()} />;
}
