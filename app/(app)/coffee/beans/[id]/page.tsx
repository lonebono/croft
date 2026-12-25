// app/(app)/coffee/beans/[id]/page.tsx
import { notFound } from "next/navigation";
import { BeanForm } from "@/components/parcels/coffee/BeanForm";
import { getBean, getBeanAggregate } from "@/lib/parcels/coffee/queries";
import { beanIdSchema } from "@/lib/parcels/coffee/schemas";

type BeanPageProps = { params: Promise<{ id: string }> };

export default async function BeanPage({ params }: BeanPageProps) {
  const { id } = await params;
  if (!beanIdSchema.safeParse(id).success) notFound();

  const [bean, aggregate] = await Promise.all([
    getBean(id),
    getBeanAggregate(id),
  ]);
  if (!bean) notFound();

  // no aggregate row until the bean has a brew
  return <BeanForm bean={bean} brewCount={aggregate?.brewCount ?? 0} />;
}
