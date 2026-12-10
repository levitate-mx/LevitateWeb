// These files are served by the Workers Static Assets binding, which can return
// the entire MP4 even for the two-byte probe sent by WebKit.
import paths from "../shared/public-video-paths.json" with { type: "json" };

export const publicVideoPaths = new Set(paths);
// ASSETS can omit Content-Length on its internal response even when the HTTP
// client ultimately receives it. Vite reads the exact sizes from the shipped files.
const videoSizes = typeof __LEVITATE_VIDEO_SIZES__ === "undefined" ? {} : __LEVITATE_VIDEO_SIZES__;

function resolveByteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return { start, end };
}

function matchesIfRange(value, headers) {
  if (!value) return true;
  if (value.startsWith('"')) return value === headers.get("etag");
  return value === headers.get("last-modified");
}

function sliceStream(body, start, length) {
  let skip = start;
  let remaining = length;
  const partial = body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      if (skip >= chunk.length) {
        skip -= chunk.length;
        return;
      }
      const part = chunk.subarray(skip, skip + remaining);
      controller.enqueue(part);
      skip = 0;
      remaining -= part.length;
      if (!remaining) controller.terminate();
    },
  }));

  // workerd derives Content-Length from the stream instead of the response header.
  if (typeof FixedLengthStream === "undefined") return partial;
  const fixed = new FixedLengthStream(length);
  void partial.pipeTo(fixed.writable).catch(() => {});
  return fixed.readable;
}

export async function servePublicVideo(request, assets) {
  const range = request.headers.get("range");
  const ifRange = request.headers.get("if-range");
  let assetRequest = request;
  if (range && (ifRange || request.method === "HEAD")) {
    const headers = new Headers(request.headers);
    headers.delete("range");
    headers.delete("if-range");
    assetRequest = new Request(request, { headers });
  }
  const asset = await assets.fetch(assetRequest);
  if (asset.status !== 200 || !asset.headers.get("content-type")?.startsWith("video/mp4")) return asset;

  const headers = new Headers(asset.headers);
  headers.set("accept-ranges", "bytes");
  if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=3600");
  const length = headers.get("content-length") ?? videoSizes[new URL(request.url).pathname];
  if (length != null) headers.set("content-length", String(length));
  if (request.method !== "GET" || !range || !matchesIfRange(ifRange, headers)) {
    return new Response(asset.body, { headers });
  }

  // Supports running the source directly in Wrangler without the Vite build.
  const blob = length == null ? await asset.blob() : null;
  const size = blob ? blob.size : Number(length);
  const source = blob ? blob.stream() : asset.body;
  const bytes = resolveByteRange(range, size);
  if (!bytes) return new Response(source, { headers });

  const { start, end } = bytes;
  if (start > end || start >= size) {
    void source?.cancel().catch(() => {});
    headers.set("content-range", `bytes */${size}`);
    headers.set("content-length", "0");
    return new Response(null, { status: 416, headers });
  }
  const count = end - start + 1;
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(count));
  const body = count === size ? source : sliceStream(source, start, count);
  return new Response(body, { status: 206, headers });
}
