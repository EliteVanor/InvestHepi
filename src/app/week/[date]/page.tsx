/** V_49: the week a date belongs to. */
import { weekMeta, WeekRoute, type WeekSearch } from "@/components/week-route";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Props = { params: Promise<{ date: string }>; searchParams: WeekSearch };
export const generateMetadata = async ({ params, searchParams }: Props) => weekMeta((await params).date, searchParams);
export default async function Page({ params, searchParams }: Props) {
  return <WeekRoute asked={(await params).date} search={searchParams} />;
}
