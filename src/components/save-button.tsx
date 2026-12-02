"use client";

import { useFormStatus } from "react-dom";

export function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="rounded-md bg-[var(--seal)] px-4 py-2 text-white disabled:opacity-60">
      {pending ? "保存中" : "保存する"}
    </button>
  );
}
