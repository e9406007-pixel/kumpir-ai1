const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

// =============================================
//  GROQ API ANAHTARINI BURAYA YAPISTIR
//  https://console.groq.com/keys adresinden al
//  Tamamen UCRETSIZ!
// =============================================
const GROQ_API_KEY = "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";

const PORT = 3000;

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Ana sayfa
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    const htmlPath = path.join(__dirname, "kumpir.html");
    if (fs.existsSync(htmlPath)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(fs.readFileSync(htmlPath));
    } else {
      res.writeHead(404);
      res.end("kumpir.html bulunamadi. server.js ile ayni klasorde olmali.");
    }
    return;
  }

  // API proxy - Groq
  if (req.method === "POST" && req.url === "/api/chat") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body);

        // Anthropic formatından Groq formatına çevir
        const groqPayload = JSON.stringify({
          model: "llama-3.3-70b-versatile",
          max_tokens: 1000,
          messages: [
            { role: "system", content: parsed.system || "Sen Kumpir adinda yardimci bir asistansin. Turkce konus." },
            ...parsed.messages
          ]
        });

        const payload = Buffer.from(groqPayload);

        const options = {
          hostname: "api.groq.com",
          path: "/openai/v1/chat/completions",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": payload.length,
            "Authorization": `Bearer ${GROQ_API_KEY}`,
          },
        };

        const apiReq = https.request(options, (apiRes) => {
          let data = "";
          apiRes.on("data", (chunk) => (data += chunk));
          apiRes.on("end", () => {
            try {
              console.log("Groq yaniti:", data); // DEBUG
              const groqRes = JSON.parse(data);
              // Groq yanıtını Anthropic formatına çevir
              const converted = {
                content: [
                  { type: "text", text: groqRes.choices?.[0]?.message?.content || "Bir hata olustu." }
                ]
              };
              res.writeHead(200, { "Content-Type": "application/json" });
              res.end(JSON.stringify(converted));
            } catch (e) {
              res.writeHead(500, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ content: [{ type: "text", text: "Yanit isle hatasi: " + e.message }] }));
            }
          });
        });

        apiReq.on("error", (err) => {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ content: [{ type: "text", text: "Baglanti hatasi: " + err.message }] }));
        });

        apiReq.write(payload);
        apiReq.end();

      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ content: [{ type: "text", text: "Istek hatasi: " + e.message }] }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log("╔════════════════════════════════════════╗");
  console.log("║     🥔  Kumpir AI - Groq Sunucu       ║");
  console.log("╠════════════════════════════════════════╣");
  console.log(`║  http://localhost:${PORT}  adresini ac    ║`);
  console.log("╚════════════════════════════════════════╝");
});
