import { isIP } from "node:net";

const MAX_URL_LENGTH = 2048;
const BLOCKED_SUFFIXES = [".local", ".internal", ".localhost", ".onion", ".test", ".invalid"];
const BLOCKED_HOSTNAMES = new Set(["localhost", "ip6-localhost", "metadata.google.internal", "metadata"]);

function isPrivateIPv4(host: string): boolean {
  const parts = host.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

function isPrivateIPv6(host: string): boolean {
  const h = host.toLowerCase();
  return (
    h === "::1" ||
    h === "::" ||
    h.startsWith("fc") ||
    h.startsWith("fd") ||
    h.startsWith("fe8") ||
    h.startsWith("fe9") ||
    h.startsWith("fea") ||
    h.startsWith("feb") ||
    h.startsWith("::ffff:127.") ||
    h.startsWith("::ffff:10.") ||
    h.startsWith("::ffff:192.168.") ||
    h.startsWith("::ffff:169.254.") ||
    h.startsWith("::ffff:0.")
  );
}

export function isPrivateOrLocalHost(host: string): boolean {
  const clean = host.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (BLOCKED_HOSTNAMES.has(clean)) return true;
  if (BLOCKED_SUFFIXES.some((s) => clean.endsWith(s))) return true;
  const ipVersion = isIP(clean);
  if (ipVersion === 4) return isPrivateIPv4(clean);
  if (ipVersion === 6) return isPrivateIPv6(clean);
  // Strip IPv4-mapped host suffix used in SSRF bypass attempts (e.g. 127.0.0.1.nip.io)
  if (/^\d+\.\d+\.\d+\.\d+$/.test(clean.split(".").slice(-4).join("."))) {
    const tail = clean.split(".").slice(-4).join(".");
    return isPrivateIPv4(tail);
  }
  return false;
}

/** Returns a normalized public http(s) URL, or null when unsafe/malformed. */
export function safeExternalUrl(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== "string" || raw.length > MAX_URL_LENGTH) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    if (!url.hostname || isPrivateOrLocalHost(url.hostname)) return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

/** Extra-strict check for URLs that the server itself will fetch. */
export function safeFetchUrl(raw: string): string | null {
  const url = safeExternalUrl(raw);
  if (!url) return null;
  const parsed = new URL(url);
  if (parsed.port && parsed.port !== "443" && parsed.port !== "80") return null;
  return url;
}

/** Strip potentially dangerous control characters from free-text user input. */
export function sanitizeText(input: string, maxLength: number): string {
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}
