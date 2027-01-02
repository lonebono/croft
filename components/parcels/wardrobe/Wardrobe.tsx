"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { RefreshOnReturn } from "@/components/layout/RefreshOnReturn";
import type { SaveResult } from "@/lib/last-change/types";
import {
  bringBack,
  deleteItem,
  sendToLaundry,
} from "@/lib/parcels/wardrobe/actions";
import type { ClothingItem } from "@/lib/parcels/wardrobe/types";
import { ClothingCard } from "./ClothingCard";
import { ClothingForm } from "./ClothingForm";
import { ClothingList } from "./ClothingList";
import { Popup } from "./Popup";

const PATH = "/wardrobe";
// takes an id's place in the address while adding a piece
const NEW = "new";

type WardrobeProps = {
  items: ClothingItem[];
  // manilaDayNumber, from the server
  today: number;
  // today's outfit: beside the clothes, and above them on phones, where a long
  // list would bury it
  aside: React.ReactNode;
};

export const Wardrobe = ({ items, today, aside }: WardrobeProps) => {
  // What is open lives in the address (?item=...), so Back closes it
  const openId = useSearchParams().get("item");
  const openItem = items.find((item) => item.id === openId);
  const isAdding = openId === NEW;

  // Whether our own click added the history entry that closing should undo
  const wasPushed = useRef(false);

  const [isEditing, setIsEditing] = useState(false);
  // Back closes the popup without going through close()
  if (isEditing && !openItem) setIsEditing(false);

  // null when not selecting
  const [selected, setSelected] = useState<ReadonlySet<string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const open = (id: string) => {
    setError(null);
    setIsEditing(false);
    wasPushed.current = true;
    window.history.pushState(null, "", `${PATH}?item=${id}`);
  };

  const close = () => {
    setError(null);
    setIsEditing(false);
    // Opened by a link or a reload: there is no entry of ours to go back to,
    // and going back could leave Croft
    if (wasPushed.current) window.history.back();
    else window.history.replaceState(null, "", PATH);
    wasPushed.current = false;
  };

  const run = (action: () => Promise<SaveResult>, onDone?: () => void) => {
    setError(null);
    startTransition(async () => {
      let result: SaveResult;
      try {
        result = await action();
      } catch {
        setError("couldn't confirm the change. try again.");
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "something went wrong");
        return;
      }
      // a new transition, so this shows together with the saved data
      if (onDone) startTransition(onDone);
    });
  };

  const pick = (id: string) => {
    if (!selected) {
      open(id);
      return;
    }
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  };

  // from the list, so a piece deleted in another tab drops out
  const picked = items.filter((item) => selected?.has(item.id));
  const home = picked.filter((item) => !item.awaySince).map((item) => item.id);
  const away = picked.filter((item) => item.awaySince).map((item) => item.id);
  const stopSelecting = () => {
    setError(null);
    setSelected(null);
  };

  const brands = [...new Set(items.flatMap((item) => item.brand ?? []))].sort();
  const isFormOpen = isAdding || isEditing;
  const title = isAdding
    ? "New item"
    : isEditing
      ? "Edit item"
      : openItem?.name;

  return (
    <>
      {/* never during a form: see RefreshOnReturn */}
      {!isFormOpen && <RefreshOnReturn />}

      <div className="mb-8 flex items-baseline justify-between">
        <h1 className="text-lg">Wardrobe</h1>
        <button
          type="button"
          onClick={() => open(NEW)}
          className="border border-[var(--divider)] px-3 py-1 text-sm text-[var(--accent)] hover:border-[var(--accent)] hover:bg-[var(--bg-raised)]"
        >
          new item
        </button>
      </div>

      <div className="grid grid-cols-1 gap-10 md:grid-cols-[2fr_1fr]">
        <section className="min-w-0">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-base">Clothes</h2>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  selected ? stopSelecting() : setSelected(new Set())
                }
                className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
              >
                {selected ? "cancel" : "select"}
              </button>
            )}
          </div>

          <ClothingList
            items={items}
            today={today}
            selected={selected}
            onPick={pick}
          />

          {/* stays in view while scrolling through a long list */}
          {selected && (
            <div className="sticky bottom-0 mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-[var(--divider)] bg-[var(--bg-base)] py-4 text-sm">
              {picked.length === 0 && (
                <p className="py-1 text-xs text-[var(--text-muted)]">
                  tap the pieces to send or bring back
                </p>
              )}
              {home.length > 0 && (
                <SelectionButton
                  disabled={isPending}
                  onClick={() => run(() => sendToLaundry(home), stopSelecting)}
                >
                  send {home.length} to laundry
                </SelectionButton>
              )}
              {away.length > 0 && (
                <SelectionButton
                  disabled={isPending}
                  onClick={() => run(() => bringBack(away), stopSelecting)}
                >
                  bring {away.length} back
                </SelectionButton>
              )}
              {error && (
                <p className="w-full text-[var(--highlight)]">{error}</p>
              )}
            </div>
          )}
        </section>
        <div className="min-w-0 max-md:order-first">{aside}</div>
      </div>

      {title !== undefined && (
        <Popup
          // a new one for each piece, so nothing carries over
          key={openId}
          label={title}
          onClose={close}
          closesOnOutsideClick={!isFormOpen}
        >
          {openItem && !isEditing ? (
            <ClothingCard
              item={openItem}
              today={today}
              isPending={isPending}
              error={error}
              onEdit={() => {
                setError(null);
                setIsEditing(true);
              }}
              onSend={() => run(() => sendToLaundry([openItem.id]))}
              onBringBack={() => run(() => bringBack([openItem.id]))}
              onDelete={() => run(() => deleteItem(openItem.id), close)}
              onClose={close}
            />
          ) : (
            <ClothingForm
              brands={brands}
              saved={openItem}
              onSaved={isAdding ? close : () => setIsEditing(false)}
              onCancel={isAdding ? close : () => setIsEditing(false)}
            />
          )}
        </Popup>
      )}
    </>
  );
};

type SelectionButtonProps = {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

const SelectionButton = ({
  disabled,
  onClick,
  children,
}: SelectionButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="border border-[var(--divider)] px-3 py-1 text-[var(--accent)] disabled:opacity-40 enabled:hover:border-[var(--accent)]"
  >
    {children}
  </button>
);
