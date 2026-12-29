// app/(app)/coffee/[id]/page.tsx
import { notFound } from "next/navigation";
import {
  CoffeeLogForm,
  type EditableLog,
} from "@/components/parcels/coffee/CoffeeLogForm";
import { formatDateTime, formatDay } from "@/lib/format";
import { manilaDay } from "@/lib/parcels/coffee/format";
import {
  getAllBeanAggregates,
  getAllBeans,
  getAllTags,
  getCoffeeLog,
  getCupSuggestions,
} from "@/lib/parcels/coffee/queries";
import { logIdSchema } from "@/lib/parcels/coffee/schemas";

type LogPageProps = { params: Promise<{ id: string }> };

export default async function LogPage({ params }: LogPageProps) {
  const { id } = await params;
  if (!logIdSchema.safeParse(id).success) notFound();

  // All at once, though each kind leaves some of it unused: waiting for the
  // log first would add a second round trip to every page
  const [log, beans, tags, aggregates, suggestions] = await Promise.all([
    getCoffeeLog(id),
    getAllBeans(),
    getAllTags(),
    // every bean's: the form can switch the brew to another bean
    getAllBeanAggregates(),
    getCupSuggestions(),
  ]);
  if (!log) notFound();

  // tags come sorted by name, so these are too
  const tagNames = tags
    .filter((tag) => log.tagIds.includes(tag.id))
    .map((tag) => tag.name);

  const saved: EditableLog =
    log.kind === "brew"
      ? {
          kind: "brew",
          log,
          dateText: formatDateTime(log.brewedAt),
          tagNames,
          aggregates,
        }
      : {
          kind: "cup",
          log,
          dateText: formatDay(log.brewedAt),
          tagNames,
          day: manilaDay(new Date(log.brewedAt)),
        };

  return (
    <CoffeeLogForm
      beans={beans}
      tags={tags}
      suggestions={suggestions}
      today={manilaDay(new Date())}
      saved={saved}
    />
  );
}
