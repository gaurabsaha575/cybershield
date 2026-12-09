import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.toLowerCase().trim();
  if (clean === "::1" || clean === "::" || clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) {
    return true;
  }

  // Handle IPv4-mapped IPv6 ::ffff:127.0.0.1
  const v4 = clean.startsWith("::ffff:") ? clean.slice(7) : clean;
  if (!net.isIPv4(v4)) {
    return net.isIPv6(clean) ? false : true;
  }

  const parts = v4.split(".").map(Number);
  const a = parts[0] ?? 0;
  const b = parts[1] ?? 0;

  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  options: { resolveDns?: boolean } = { resolveDns: true }
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("SSRF_INVALID_URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("SSRF_UNSUPPORTED_PROTOCOL");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("SSRF_BLOCKED_HOST");
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error("SSRF_PRIVATE_IP");
    }
    return parsed;
  }

  if (options.resolveDns !== false) {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0) {
      throw new Error("SSRF_DNS_EMPTY");
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        throw new Error("SSRF_PRIVATE_IP");
      }
    }
  }

  return parsed;
}
