// app/(app)/coffee/new/page.tsx
import { CoffeeLogForm } from "@/components/parcels/coffee/CoffeeLogForm";
import { getAllBeans, getAllTags } from "@/lib/parcels/coffee/queries";

// Server Component: fetches on the server during the request, so the form
// arrives with its data already in the HTML (no client-side loading state)
export default async function NewBrewPage() {
  const [beans, tags] = await Promise.all([getAllBeans(), getAllTags()]);
  return <CoffeeLogForm beans={beans} tags={tags} />;
}
