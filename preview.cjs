const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const port = Number(process.argv[2] || 3217);
const root = path.join(__dirname, "out");
http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let p;
    try {
      p = path.resolve(
        root,
        "." +
          decodeURIComponent(
            url.pathname.endsWith("/")
              ? url.pathname + "index.html"
              : path.extname(url.pathname)
                ? url.pathname
                : url.pathname + "/index.html",
          ),
      );
    } catch {
      res.statusCode = 400;
      return res.end();
    }
    if (
      !p.startsWith(root + path.sep) ||
      !fs.existsSync(p) ||
      !fs.statSync(p).isFile()
    ) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html; charset=utf-8",
        ".txt": "text/plain; charset=utf-8",
        ".js": "application/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
        ".json": "application/json",
        ".woff2": "font/woff2",
      }[path.extname(p)] || "application/octet-stream",
    );
    fs.createReadStream(p).pipe(res);
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
