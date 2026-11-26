import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};
const port = Number(process.env.PORT || 3000);

http.createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  const relativePath = pathname.replace(/^\/+/, "");
  let target = path.resolve(root, relativePath);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  if (pathname.endsWith("/") || !path.extname(target)) target = path.join(target, "index.html");

  const serveFile = (filePath) => {
    const stream = fs.createReadStream(filePath);
    stream.on("error", () => response.writeHead(404).end("Not found"));
    stream.on("open", () => {
      response.writeHead(200, {
        "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      });
    });
    stream.pipe(response);
  };

  fs.stat(target, (error, stats) => {
    if (!error && stats.isFile()) {
      serveFile(target);
      return;
    }
    serveFile(path.join(root, "404.html"));
  });
}).listen(port, "127.0.0.1", () => {
  console.log(`Serving static Gymverse export at http://127.0.0.1:${port}`);
});
