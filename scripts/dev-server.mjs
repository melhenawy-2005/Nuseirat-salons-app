import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { LIVE, TEST } from "./projects.mjs";

const PORT = 8080;
const HOST = "0.0.0.0";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const DEV_CONFIG = path.join(ROOT, "dev", "dev-config.local.js");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
};

function isIpv4(entry) {
  return entry.family === "IPv4" || entry.family === 4;
}

function phoneAddresses() {
  const all = [];
  for (const [name, entries] of Object.entries(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (isIpv4(entry) && !entry.internal) {
        all.push({ name, address: entry.address });
      }
    }
  }
  const wifi = all.filter((item) => /wi-?fi|wlan|wireless/i.test(item.name));
  return wifi.length > 0 ? wifi : all;
}

function safePublicPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const resolved = path.resolve(PUBLIC_DIR, relative);
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

async function sendFile(res, filePath, contentType) {
  const data = await fs.readFile(filePath);
  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(data);
}

function notFound(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end();
    return;
  }

  try {
    const url = new URL(req.url ?? "/", "http://localhost");

    if (url.pathname === "/dev-config.js") {
      let stat;
      try {
        stat = await fs.stat(DEV_CONFIG);
      } catch {
        notFound(res);
        return;
      }
      if (!stat.isFile()) {
        notFound(res);
        return;
      }
      if (req.method === "HEAD") {
        res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
        res.end();
        return;
      }
      await sendFile(res, DEV_CONFIG, "text/javascript; charset=utf-8");
      return;
    }

    const filePath = safePublicPath(url.pathname);
    if (!filePath) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    let stat;
    try {
      stat = await fs.stat(filePath);
    } catch {
      notFound(res);
      return;
    }
    if (!stat.isFile()) {
      notFound(res);
      return;
    }

    const type = TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream";
    if (req.method === "HEAD") {
      res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
      res.end();
      return;
    }
    await sendFile(res, filePath, type);
  } catch {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Server error");
  }
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`المنفذ ${PORT} مستخدم. أغلق البرنامج الذي يستخدمه ثم أعد التشغيل.`);
  } else {
    console.error(err.message);
  }
  process.exit(1);
});

// Local work must never read the public site's data
const devConfig = await fs.readFile(DEV_CONFIG, "utf8").catch(() => "");
const project = devConfig.match(/projectId["']?\s*:\s*["']([^"']+)["']/)?.[1];
if (project === LIVE) {
  console.error(`الملف dev/dev-config.local.js ما زال على مشروع الموقع العام (${LIVE}). ضعي فيه إعدادات مشروع التجارب (${TEST}) ثم أعيدي التشغيل.`);
  process.exit(1);
}

server.listen(PORT, HOST, () => {
  console.log(`مشروع Firebase: ${project ?? "غير محدد، أنشئي dev/dev-config.local.js"}`);
  console.log(`على هذا الجهاز: http://localhost:${PORT}`);
  const phones = phoneAddresses();
  if (phones.length === 0) {
    console.log("لم يُعثر على عنوان واي فاي. تأكد أن الجهاز متصل بالشبكة.");
    return;
  }
  console.log("من الجوال على نفس الواي فاي افتح:");
  for (const item of phones) {
    console.log(`http://${item.address}:${PORT}`);
  }
});
