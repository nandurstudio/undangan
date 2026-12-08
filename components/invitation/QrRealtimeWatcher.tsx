"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function QrRealtimeWatcher({
  token,
  eventId,
  initialSignature,
}: {
  token: string;
  eventId: string;
  initialSignature: string;
}) {
  const router = useRouter();
  const signatureRef = useRef(initialSignature);

  useEffect(() => {
    signatureRef.current = initialSignature;
  }, [initialSignature]);

  useEffect(() => {
    const checkState = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(
          `/api/invitation/state?token=${encodeURIComponent(token)}&eventId=${encodeURIComponent(eventId)}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as { ok: boolean; signature?: string };
        if (data.ok && data.signature && data.signature !== signatureRef.current) {
          signatureRef.current = data.signature;
          router.refresh();
        }
      } catch {
        // Abaikan error jaringan sementara
      }
    };

    const interval = window.setInterval(() => {
      void checkState();
    }, 3000);

    return () => window.clearInterval(interval);
  }, [token, eventId, router]);

  return null;
}
