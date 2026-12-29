// app/(app)/coffee/[id]/page.tsx
import { notFound } from "next/navigation";
import { CoffeeLogForm } from "@/components/parcels/coffee/CoffeeLogForm";
import { BeanNotFoundError } from "@/lib/parcels/coffee/errors";
import { formatDateTime } from "@/lib/format";
import {
  getAllBeanAggregates,
  getAllBeans,
  getAllTags,
  getCoffeeLog,
} from "@/lib/parcels/coffee/queries";
import { logIdSchema } from "@/lib/parcels/coffee/schemas";

type BrewPageProps = { params: Promise<{ id: string }> };

export default async function BrewPage({ params }: BrewPageProps) {
  const { id } = await params;
  if (!logIdSchema.safeParse(id).success) notFound();

  const [log, beans, tags, aggregates] = await Promise.all([
    getCoffeeLog(id),
    getAllBeans(),
    getAllTags(),
    // every bean's: the form can switch the brew to another bean
    getAllBeanAggregates(),
  ]);
  // Cups get their own form in the next PR; until then the app can't make one
  if (!log || log.kind === "cup") notFound();

  // The foreign key guarantees the bean exists
  const bean = beans.find((b) => b.id === log.beanId);
  if (!bean) throw new BeanNotFoundError(log.beanId);

  // tags come sorted by name, so these are too
  const tagNames = tags
    .filter((tag) => log.tagIds.includes(tag.id))
    .map((tag) => tag.name);

  return (
    <CoffeeLogForm
      beans={beans}
      tags={tags}
      brew={{
        log,
        beanName: bean.name,
        brewedAtText: formatDateTime(log.brewedAt),
        tagNames,
        aggregates,
      }}
    />
  );
}
