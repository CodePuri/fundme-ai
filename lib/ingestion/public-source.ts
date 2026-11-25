import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP } from "node:net";
import { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";

const forbidden = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) forbidden.addSubnet(address, prefix);
for (const [address, prefix] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) {
  forbidden.addSubnet(address, prefix, "ipv6");
}
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !forbidden.check(address);
  return family === 6 && globalV6.check(address, "ipv6") && !forbidden.check(address, "ipv6");
}

const invalidAddress = "Only public website addresses are allowed.";
const maxBytes = 1_000_000;

function validateUrl(rawUrl: string, allowHttp: boolean) {
  const url = URL.parse(rawUrl);
  if (!url || url.username || url.password || url.port
    || (url.protocol !== "https:" && (!allowHttp || url.protocol !== "http:"))) throw new Error(invalidAddress);
  return url;
}

function isPublicHostname(host: string) {
  return isIP(host) ? isPublicAddress(host)
    : host.includes(".") && !/\.(localhost|local|internal|home\.arpa)\.?$/i.test(host);
}

export function isPublicWebsiteUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = validateUrl(value.trim(), false);
    return isPublicHostname(url.hostname.replace(/^\[|\]$/g, "")) ? url.href : null;
  } catch {
    return null;
  }
}

export async function resolvePublicAddress(hostname: string, resolve = lookup) {
  const host = hostname.replace(/^\[|\]$/g, "");
  const family = isIP(host);
  if (!isPublicHostname(host)) throw new Error(invalidAddress);
  const addresses = family ? [{ address: host, family }] : await resolve(host, { all: true });
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) throw new Error(invalidAddress);
  return addresses[0];
}

type SourceResponse =
  | { location: string }
  | { status: number; contentType: string; body: Buffer; url: string };

function createDecompressor(encoding: string) {
  if (encoding === "gzip" || encoding === "x-gzip") return createGunzip();
  if (encoding === "deflate") return createInflate();
  return createBrotliDecompress();
}

export async function readPublicSourceBody(response: IncomingMessage): Promise<Buffer> {
  const limitError = "Website response exceeded the supported limits.";
  const rawEncoding = response.headers["content-encoding"];
  const encoding = typeof rawEncoding === "string"
    ? rawEncoding.split(",")[0].trim().toLowerCase()
    : "";
  const supportedEncodings = new Set(["", "identity", "gzip", "x-gzip", "deflate", "br"]);

  if (Number(response.headers["content-length"]) > maxBytes || !supportedEncodings.has(encoding)) {
    response.destroy();
    throw new Error(limitError);
  }

  let received = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of response as AsyncIterable<Buffer>) {
    received += chunk.length;
    if (received > maxBytes) {
      response.destroy();
      throw new Error(limitError);
    }
    chunks.push(chunk);
  }

  const rawBuffer = Buffer.concat(chunks, received);
  if (!encoding || encoding === "identity") {
    return rawBuffer;
  }

  const decompressor = createDecompressor(encoding);
  const decodedChunks: Buffer[] = [];
  let decodedBytes = 0;
  try {
    Readable.from([rawBuffer]).pipe(decompressor);
    for await (const outChunk of decompressor as AsyncIterable<Buffer>) {
      decodedBytes += outChunk.length;
      if (decodedBytes > maxBytes) {
        decompressor.destroy();
        response.destroy();
        throw new Error(limitError);
      }
      decodedChunks.push(outChunk);
    }
    return Buffer.concat(decodedChunks, decodedBytes);
  } catch {
    decompressor.destroy();
    response.destroy();
    throw new Error(limitError);
  }
}

function readSource(url: URL, target: Awaited<ReturnType<typeof resolvePublicAddress>>, signal: AbortSignal): Promise<SourceResponse> {
  return new Promise((resolve, reject) => {
    const send = url.protocol === "https:" ? httpsRequest : httpRequest;
    const request = send(url, {
      agent: false,
      family: target.family,
      lookup: (_hostname, _options, callback) => callback(null, target.address, target.family),
      signal,
      headers: {
        "User-Agent": "FundMeBot/1.0 (+https://tryfundme.in)",
        "Accept": "text/html,application/xhtml+xml,application/pdf,text/plain",
        "Accept-Encoding": "gzip, deflate, br, identity",
      },
    }, (response) => {
      const status = response.statusCode ?? 0;
      const contentType = response.headers["content-type"] ?? "";
      const base = { status, contentType, url: url.href };
      if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
        resolve({ location: response.headers.location });
        response.destroy();
        return;
      }
      if (status < 200 || status >= 300) {
        resolve({ ...base, body: Buffer.alloc(0) });
        response.destroy();
        return;
      }
      void readPublicSourceBody(response).then(
        (bytes) => resolve({ ...base, body: bytes }),
        reject,
      );
    });
    request.on("error", reject);
    request.end();
  });
}

export async function fetchPublicSource(
  rawUrl: string,
  { allowHttp = false } = {},
  io = { resolve: lookup, read: readSource },
) {
  let url = validateUrl(rawUrl, allowHttp);
  const signal = AbortSignal.timeout(6000);
  const dnsTimeout = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(new Error("Website request timed out (6s).")), { once: true }));
  for (let redirects = 0; redirects <= 3; redirects++) {
    const target = await Promise.race([resolvePublicAddress(url.hostname, io.resolve), dnsTimeout]);
    const response = await io.read(url, target, signal);
    if (!("location" in response)) return response;
    const next = new URL(response.location, url);
    url = validateUrl(next.href, allowHttp && url.protocol === "http:");
  }
  throw new Error("Website redirected too many times.");
}
