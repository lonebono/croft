// app/(app)/coffee/[id]/not-found.tsx
import Link from "next/link";

export default function LogNotFound() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8 text-sm md:px-0">
      <h1 className="mb-4 text-lg">Log not found</h1>
      <Link
        href="/coffee"
        className="text-[var(--text-muted)] hover:text-[var(--accent)]"
      >
        back to coffee
      </Link>
    </main>
  );
}
