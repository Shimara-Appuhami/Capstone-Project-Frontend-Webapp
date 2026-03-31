import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const port = Number(process.env.PORT || 3000);
const gatewayBaseUrl = process.env.GATEWAY_BASE_URL || "http://localhost:8080";
const studentServiceBaseUrl = process.env.STUDENT_SERVICE_BASE_URL || "http://localhost:8081";
const subjectServiceBaseUrl = process.env.SUBJECT_SERVICE_BASE_URL || "http://localhost:8082";
const documentServiceBaseUrl = process.env.DOCUMENT_SERVICE_BASE_URL || "http://localhost:8083";
const distDir = path.join(__dirname, "dist");

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendFile(response, filePath) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    const extension = path.extname(filePath);
    response.writeHead(200, { "Content-Type": contentTypes[extension] || "application/octet-stream" });
    response.end(data);
  });
}

const server = http.createServer((request, response) => {
  if (request.url === "/runtime-config.js") {
    response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
    response.end(`window.RUNTIME_CONFIG = ${JSON.stringify({
      gatewayBaseUrl,
      studentServiceBaseUrl,
      subjectServiceBaseUrl,
      documentServiceBaseUrl
    })};`);
    return;
  }

  const requestedPath = request.url === "/" ? "/index.html" : request.url;
  const filePath = path.join(distDir, requestedPath);

  if (!filePath.startsWith(distDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.stat(filePath, (error, stats) => {
    if (!error && stats.isFile()) {
      sendFile(response, filePath);
      return;
    }

    sendFile(response, path.join(distDir, "index.html"));
  });
});

server.listen(port, () => {
  console.log(`Frontend listening on http://localhost:${port}`);
});

