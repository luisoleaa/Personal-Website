import Crossing from "@/components/home/Crossing";
import { getRoom } from "@/lib/room";

// New projects, candles and approved marks show up within a minute.
export const revalidate = 60;

// The front page: facing the choir screen.
export default async function HomePage() {
  return <Crossing {...await getRoom()} />;
}
