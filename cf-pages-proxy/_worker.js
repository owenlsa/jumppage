const DEFAULT_UPSTREAM = "https://sub.cttctt.com";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function rewriteBody(text, proxyOrigin, upstreamHost) {
  const escaped = upstreamHost.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let out = text
    .replaceAll("https://cttctt.com", proxyOrigin)
    .replaceAll("http://cttctt.com", proxyOrigin)
    .replaceAll("https://www.cttctt.com", proxyOrigin)
    .replaceAll("https://xx.cttctt.com", proxyOrigin)
    .replaceAll("https:\\/\\/cttctt.com", proxyOrigin.replaceAll("/", "\\/"))
    .replaceAll("https:\\/\\/www.cttctt.com", proxyOrigin.replaceAll("/", "\\/"))
    .replaceAll("https:\\/\\/xx.cttctt.com", proxyOrigin.replaceAll("/", "\\/"));
  if (upstreamHost) {
    out = out
      .replace(new RegExp(`https://${escaped}`, "gi"), proxyOrigin)
      .replace(new RegExp(`https:\\\\/\\\\/${escaped}`, "gi"), proxyOrigin.replaceAll("/", "\\/"));
  }
  return out;
}

export default {
  async fetch(request, env) {
    const upstreamBase = (env && env.UPSTREAM ? String(env.UPSTREAM) : DEFAULT_UPSTREAM).replace(/\/+$/, "");
    const upstreamUrl = new URL(upstreamBase);
    const reqUrl = new URL(request.url);
    const proxyOrigin = reqUrl.origin;

    const targetUrl = new URL(reqUrl.pathname + reqUrl.search, upstreamUrl.origin);

    const headers = new Headers();
    for (const [k, v] of request.headers.entries()) {
      const lk = k.toLowerCase();
      if (HOP_BY_HOP.has(lk) || lk === "host" || lk.startsWith("cf-") || lk === "x-forwarded-for") {
        continue;
      }
      if (lk === "origin") {
        headers.set(k, upstreamUrl.origin);
      } else if (lk === "referer") {
        headers.set(k, v.replace(proxyOrigin, upstreamUrl.origin));
      } else {
        headers.set(k, v);
      }
    }
    headers.set("Host", upstreamUrl.host);
    headers.set("X-Forwarded-Proto", "https");
    headers.set("X-Forwarded-Host", reqUrl.host);

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const upstreamResp = await fetch(targetUrl.toString(), {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      redirect: "manual",
    });

    const respHeaders = new Headers();
    for (const [k, v] of upstreamResp.headers.entries()) {
      const lk = k.toLowerCase();
      if (HOP_BY_HOP.has(lk) || lk === "content-security-policy" || lk === "strict-transport-security") {
        continue;
      }
      if (lk === "location") {
        let loc = v
          .replace(upstreamUrl.origin, proxyOrigin)
          .replace("https://cttctt.com", proxyOrigin)
          .replace("https://www.cttctt.com", proxyOrigin);
        respHeaders.set(k, loc);
      } else if (lk === "set-cookie") {
        const cleaned = v.replace(/;\s*domain=[^;]+/gi, "");
        respHeaders.append(k, cleaned);
      } else if (lk === "access-control-allow-origin" && v !== "*") {
        respHeaders.set(k, proxyOrigin);
      } else {
        respHeaders.set(k, v);
      }
    }

    const contentType = (upstreamResp.headers.get("content-type") || "").toLowerCase();
    const isSubscribePath =
      reqUrl.pathname.startsWith("/api/v1/client/subscribe") ||
      reqUrl.pathname.startsWith("/s/");
    const shouldRewriteText =
      !isSubscribePath &&
      (contentType.includes("text/html") ||
        contentType.includes("application/json"));

    if (shouldRewriteText && upstreamResp.status >= 200 && upstreamResp.status < 400) {
      respHeaders.delete("content-length");
      respHeaders.delete("content-encoding");
      const rawText = await upstreamResp.text();
      const rewritten = rewriteBody(rawText, proxyOrigin, upstreamUrl.host);
      return new Response(rewritten, {
        status: upstreamResp.status,
        statusText: upstreamResp.statusText,
        headers: respHeaders,
      });
    }

    return new Response(upstreamResp.body, {
      status: upstreamResp.status,
      statusText: upstreamResp.statusText,
      headers: respHeaders,
    });
  },
};
