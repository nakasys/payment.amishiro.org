"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      className="block w-full whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-[#cfc4b6] hover:bg-white/10 disabled:opacity-60"
      onClick={async () => {
        setPending(true);
        try {
          const supabase = createBrowserSupabase();
          await supabase.auth.signOut();
        } catch {
          // デモモードで Supabase が無い場合もログイン画面へ戻す。
        }
        router.push("/login");
        router.refresh();
      }}
    >
      {pending ? "ログアウト中" : "ログアウト"}
    </button>
  );
}
