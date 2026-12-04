"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { endElevation, requestElevation, type ActionState } from "@/lib/auth/actions";
import { Icon } from "./icons";

type Props = { elevation?: { reason: string; until: number }; canRequest: boolean };

function remaining(until: number) {
  const ms = Math.max(until - Date.now(), 0);
  const m = Math.floor(ms / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return { ms, text: `${m}:${String(s).padStart(2, "0")}` };
}

export function ElevationControl({ elevation, canRequest }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, form) => {
    const result = await requestElevation(prev, form);
    if (!result?.error) dialog.current?.close();
    return result;
  }, undefined);
  // Starts empty and is filled after mount, so server and client render the same markup.
  const [left, setLeft] = useState<{ ms: number; text: string } | null>(null);
  const until = elevation?.until;

  useEffect(() => {
    if (!until) return;
    const tick = () => {
      const r = remaining(until);
      setLeft(r);
      if (r.ms === 0) {
        clearInterval(t);
        router.refresh(); // the server drops the expired elevation on the next render
      }
    };
    const t = setInterval(tick, 1000);
    tick();
    return () => clearInterval(t);
  }, [until, router]);

  if (elevation && (left === null || left.ms > 0)) {
    return (
      <div role="status" className="flex items-center gap-3 rounded-full bg-lavender-soft py-1 pl-3 pr-1 text-xs text-lavender ring-1 ring-lavender/30">
        <Icon name="key" size={14} />
        <span className="max-w-72 truncate">
          Elevated · <span className="tabular font-semibold">{left?.text ?? "--:--"}</span> left
          <span className="ml-2 text-ink-2">“{elevation.reason}”</span>
        </span>
        <form action={endElevation}>
          <button className="rounded-full bg-lavender px-3 py-1 font-semibold text-canvas hover:bg-lavender/90">End now</button>
        </form>
      </div>
    );
  }

  if (!canRequest) return null;

  return (
    <>
      <button
        onClick={() => dialog.current?.showModal()}
        className="inline-flex items-center gap-2 rounded-full bg-lavender-soft px-4 py-2 text-xs font-semibold text-lavender ring-1 ring-lavender/30 hover:bg-lavender/20"
      >
        <Icon name="key" size={14} /> Request elevated access
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="elevate-title"
        className="m-auto w-[30rem] rounded-3xl border border-line bg-surface p-0 text-ink backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <form action={action} className="flex flex-col gap-5 p-6">
          <div className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lavender text-canvas">
              <Icon name="key" size={20} />
            </span>
            <div>
              <h2 id="elevate-title" className="font-display text-xl font-bold">Request elevated access</h2>
              <p className="mt-1 text-sm text-ink-2">
                Needed to reveal personal data, change accounts, refund, or change flags. Your reason and the duration go into the audit log.
              </p>
            </div>
          </div>
          <label className="flex flex-col gap-2 text-sm font-medium">
            Reason
            <textarea
              name="reason"
              required
              minLength={10}
              maxLength={300}
              rows={3}
              placeholder="e.g. Support ticket SUP-1042: verify account owner before unlocking"
              className="rounded-2xl border border-line bg-canvas px-4 py-3 text-sm font-normal placeholder:text-ink-3 focus:border-lavender focus:outline-none"
            />
          </label>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Duration</legend>
            <div className="flex gap-2">
              {["5", "15", "30"].map((m) => (
                <label key={m} className="cursor-pointer">
                  <input type="radio" name="minutes" value={m} defaultChecked={m === "15"} className="peer sr-only" />
                  <span className="inline-block rounded-full border border-line px-4 py-1.5 text-sm text-ink-2 peer-checked:border-lavender peer-checked:bg-lavender peer-checked:font-semibold peer-checked:text-canvas peer-focus-visible:ring-2 peer-focus-visible:ring-lavender">
                    {m} min
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {state?.error && (
            <p role="alert" className="rounded-xl bg-critical/10 px-3 py-2 text-sm text-critical">
              {state.error}
              {state.requestId && <span className="block text-xs text-ink-3">Request id {state.requestId}</span>}
            </p>
          )}
          <div className="flex gap-3">
            <button disabled={pending} className="flex-1 rounded-full bg-lavender py-3 text-sm font-bold text-canvas disabled:opacity-60">
              {pending ? "Granting…" : "Elevate access"}
            </button>
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink-2 hover:text-ink">
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
