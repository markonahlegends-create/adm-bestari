"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

export default function DeleteButton({
  action,
  confirmText = "Hapus data ini? Tindakan ini tidak dapat dibatalkan.",
  label,
  small = true,
}: {
  action: () => Promise<void>;
  confirmText?: string;
  label?: string;
  small?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const onClick = () => {
    if (!window.confirm(confirmText)) return;
    startTransition(async () => {
      await action();
    });
  };
  return (
    <button type="button" onClick={onClick} disabled={pending} className={`btn btn-ghost text-rose-600 hover:bg-rose-50 ${small ? "btn-sm" : ""}`} title={label ?? "Hapus"}>
      <Trash2 className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
