import { Share } from "react-native";
import type { CertificateItem } from "../types";

export function buildDemoQrPayload(uniqueCode: string, slot: number): string {
  const checksum = ((slot * 7919) % 9973).toString(36).toUpperCase().padStart(3, "0");
  return `CC-DEMO|${uniqueCode}|T${slot}|V${checksum}`;
}

export function formatCountdown(targetIso: string) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export async function shareDemoCertificate(cert: CertificateItem): Promise<void> {
  try {
    await Share.share({
      title: `Certificado · ${cert.title}`,
      message: `CAMPOREE CONNECT — Certificado de ${cert.type}\nParticipante: ${cert.recipient}\nLogro: ${cert.title}\nEmisor: ${cert.issuer}\nFecha: ${cert.issuedDate}\nCódigo de verificación (Demo): ${cert.verificationId}`,
    });
  } catch {
    // User cancelled share sheet
  }
}
