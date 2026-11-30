import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { buildDemoQrPayload, formatCountdown } from "../utils/helpers";

export function useDynamicQrMatrix(uniqueCode: string) {
  const [nowSeconds, setNowSeconds] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const id = setInterval(() => {
      setNowSeconds(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const slot = Math.floor(nowSeconds / 30);
  const secondsLeft = 30 - (nowSeconds % 30);
  const payload = buildDemoQrPayload(uniqueCode, slot);

  const matrix = useMemo(() => {
    const qr = QRCode.create(payload, { errorCorrectionLevel: "M" });
    const size = qr.modules.size;
    const rows: boolean[][] = [];
    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        row.push(Boolean(qr.modules.get(r, c)));
      }
      rows.push(row);
    }
    return { size, rows };
  }, [payload]);

  return {
    matrix,
    secondsLeft,
    payload,
    progressPct: (secondsLeft / 30) * 100,
  };
}

export function useStaticQrMatrix(payload: string) {
  return useMemo(() => {
    const safePayload = payload.trim() || "CAMPODEX:DEMO";
    const qr = QRCode.create(safePayload, { errorCorrectionLevel: "M" });
    const size = qr.modules.size;
    const rows: boolean[][] = [];
    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        row.push(Boolean(qr.modules.get(r, c)));
      }
      rows.push(row);
    }
    return { size, rows };
  }, [payload]);
}

export function useCountdown(targetIso: string) {
  const [timeLeft, setTimeLeft] = useState(() => formatCountdown(targetIso));
  useEffect(() => {
    const id = setInterval(() => {
      setTimeLeft(formatCountdown(targetIso));
    }, 1000);
    return () => clearInterval(id);
  }, [targetIso]);
  return timeLeft;
}
