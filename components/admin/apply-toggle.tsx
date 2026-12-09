"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getApplyStatus, setApplyOpen } from "@/app/admin/actions";

const F = "var(--font-onest), sans-serif";

/**
 * Переключатель приёма заявок для админки.
 * Открытие продлевает сезон на 30 дней, закрытие — ставит дедлайн на «сейчас».
 */
export function ApplyToggle() {
  const router = useRouter();
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getApplyStatus()
      .then((r) => {
        if (!alive) return;
        if (r.ok) setOpen(r.open);
        else setError(r.error);
      })
      .catch(() => alive && setError("Не удалось получить статус"));
    return () => {
      alive = false;
    };
  }, []);

  async function toggle() {
    if (open === null || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await setApplyOpen(!open);
      if (r.ok) {
        setOpen(r.open);
        router.refresh();
      } else {
        setError(r.error);
      }
    } catch {
      setError("Ошибка сети. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  const label = open === null ? "Проверяем…" : busy ? "Сохраняем…" : open ? "Закрыть приём" : "Открыть приём";

  return (
    <div
      style={{
        marginTop: 12,
        padding: "11px 11px 10px",
        border: "1px solid #1d1d25",
        borderRadius: 10,
        background: "#111117",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            flexShrink: 0,
            background: open === null ? "#5c5c66" : open ? "#2fbf6b" : "#e05a5a",
            boxShadow: open ? "0 0 8px #2fbf6b88" : undefined,
          }}
        />
        <p style={{ color: "#c8c8d0", fontSize: 12.5, fontWeight: 600, fontFamily: F, margin: 0 }}>
          Приём заявок
        </p>
        <span
          style={{
            marginLeft: "auto",
            color: open === null ? "#5c5c66" : open ? "#6ee7a8" : "#ff9b9b",
            fontSize: 11,
            fontWeight: 700,
            fontFamily: F,
          }}
        >
          {open === null ? "" : open ? "открыт" : "закрыт"}
        </span>
      </div>

      <button
        type="button"
        onClick={toggle}
        disabled={open === null || busy}
        style={{
          width: "100%",
          padding: "8px 10px",
          borderRadius: 8,
          border: `1px solid ${open ? "#e05a5a55" : "#2fbf6b55"}`,
          background: open ? "#e05a5a18" : "#2fbf6b18",
          color: open === null ? "#6a6a72" : open ? "#ff9b9b" : "#6ee7a8",
          fontSize: 12.5,
          fontWeight: 700,
          fontFamily: F,
          cursor: open === null || busy ? "default" : "pointer",
          opacity: open === null || busy ? 0.6 : 1,
        }}
      >
        {label}
      </button>

      {error && (
        <p style={{ color: "#ff9b9b", fontSize: 11, fontFamily: F, margin: "7px 0 0", lineHeight: 1.4 }}>
          {error}
        </p>
      )}
    </div>
  );
}
