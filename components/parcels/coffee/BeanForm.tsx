"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DeleteControl } from "@/components/ui/DeleteControl";
import { TextField } from "@/components/ui/TextField";
import type { DeleteResult, SaveResult } from "@/lib/last-change/types";
import { editBean, removeBean } from "@/lib/parcels/coffee/actions";
import type { Bean, NewBean } from "@/lib/parcels/coffee/types";
import { BeanFields } from "./BeanFields";

type BeanFormProps = {
  bean: Bean;
  brewCount: number;
};

const describeUse = (brewCount: number): string => {
  if (brewCount === 0) return "no brews use this bean yet";
  if (brewCount === 1) return "changes apply to its 1 brew";
  return `changes apply to all ${brewCount} brews`;
};

export const BeanForm = ({ bean, brewCount }: BeanFormProps) => {
  const router = useRouter();
  const [details, setDetails] = useState<NewBean>({
    name: bean.name,
    roaster: bean.roaster,
    originType: bean.originType,
    roastProfile: bean.roastProfile,
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const change = (changed: Partial<NewBean>) =>
    setDetails((current) => ({ ...current, ...changed }));

  // UX only: the server re-checks everything in updateBeanSchema
  const canSubmit =
    details.name.trim().length > 0 &&
    details.roaster.trim().length > 0 &&
    !isPending;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      let result: SaveResult;
      try {
        result = await editBean({ id: bean.id, ...details });
      } catch {
        // Uncaught, this would hit the error boundary and lose the entries
        setError("couldn't confirm the save. try again.");
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "failed to save bean");
        return;
      }
      router.push("/coffee");
    });
  };

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      let result: DeleteResult;
      try {
        result = await removeBean(bean.id);
      } catch (err) {
        // A successful delete redirects, which arrives here as an error that
        // Next has to handle itself
        unstable_rethrow(err);
        setError("couldn't confirm the delete. try again.");
        return;
      }
      setError(result.error ?? "failed to delete bean");
    });
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-4 px-4 py-8 md:px-0">
      <div>
        <h1 className="text-lg">Edit bean</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {describeUse(brewCount)}
        </p>
      </div>

      <div className="space-y-3 border-t border-[var(--divider)] pt-4">
        <TextField
          label="bean name"
          value={details.name}
          onChange={(name) => change({ name })}
        />
        <BeanFields value={details} onChange={change} />
      </div>

      {error && <p className="text-sm text-[var(--highlight)]">{error}</p>}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="w-full border border-[var(--divider)] py-2 text-sm text-[var(--text-primary)] disabled:opacity-40 enabled:hover:border-[var(--accent)]"
      >
        save changes
      </button>
      <Link
        href="/coffee"
        className="block w-full py-2 text-center text-sm text-[var(--text-muted)] hover:text-[var(--accent)]"
      >
        cancel
      </Link>

      {brewCount === 0 && (
        <DeleteControl
          label="delete bean"
          question="delete this bean for good?"
          disabled={isPending}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
};
