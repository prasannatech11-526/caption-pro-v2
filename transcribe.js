// Vercel serverless function. Requires OPENAI_API_KEY in the project's env vars.
// Whisper accepts files up to 25 MB. Vercel's request body limit is ~4.5 MB,
// so larger uploads need direct-to-storage upload in a later phase.

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST." });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: "Server is missing OPENAI_API_KEY." });
  }

  try {
    const contentType = req.headers["content-type"] || "";
    const raw = await readBody(req);
    const { file, filename, mime } = extractFile(raw, contentType);

    const form = new FormData();
    form.append("file", new Blob([file], { type: mime }), filename);
    form.append("model", "whisper-1");
    form.append("response_format", "verbose_json");
    form.append("timestamp_granularities[]", "segment");

    const r = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: form,
    });

    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ error: data.error?.message || "Transcription failed." });
    }

    return res.status(200).json({
      language: data.language,
      segments: (data.segments || []).map((s) => ({ start: s.start, end: s.end, text: s.text })),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

// Minimal multipart parser for a single "file" field.
function extractFile(buffer, contentType) {
  const boundaryMatch = contentType.match(/boundary=(.+)$/);
  if (!boundaryMatch) throw new Error("Expected multipart form data.");
  const boundary = Buffer.from(`--${boundaryMatch[1]}`);

  const headerEnd = buffer.indexOf("\r\n\r\n", buffer.indexOf(boundary));
  const headers = buffer.slice(buffer.indexOf(boundary) + boundary.length, headerEnd).toString();
  const filename = (headers.match(/filename="([^"]+)"/) || [])[1] || "audio";
  const mime = (headers.match(/Content-Type:\s*([^\r\n]+)/i) || [])[1] || "application/octet-stream";

  const dataStart = headerEnd + 4;
  const dataEnd = buffer.indexOf(boundary, dataStart) - 2; // strip trailing CRLF
  return { file: buffer.slice(dataStart, dataEnd), filename, mime };
}
