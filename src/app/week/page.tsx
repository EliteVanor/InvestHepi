/** V_49: the last finished week on one page. */
import { weekMeta, WeekRoute, type WeekSearch } from "@/components/week-route";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Props = { searchParams: WeekSearch };
export const generateMetadata = ({ searchParams }: Props) => weekMeta(undefined, searchParams);
export default function Page({ searchParams }: Props) {
  return <WeekRoute search={searchParams} />;
}
