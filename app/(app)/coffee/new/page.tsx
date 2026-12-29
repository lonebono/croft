// app/(app)/coffee/new/page.tsx
import { CoffeeLogForm } from "@/components/parcels/coffee/CoffeeLogForm";
import { manilaDay } from "@/lib/parcels/coffee/format";
import {
  getAllBeans,
  getAllTags,
  getCupSuggestions,
} from "@/lib/parcels/coffee/queries";

// Server Component: fetches on the server during the request, so the form
// arrives with its data already in the HTML (no client-side loading state)
export default async function NewLogPage() {
  const [beans, tags, suggestions] = await Promise.all([
    getAllBeans(),
    getAllTags(),
    getCupSuggestions(),
  ]);
  return (
    <CoffeeLogForm
      beans={beans}
      tags={tags}
      suggestions={suggestions}
      today={manilaDay(new Date())}
    />
  );
}
