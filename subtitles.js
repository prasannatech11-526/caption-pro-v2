import { formatTime } from "./time.js";

function sorted(captions) {
  return [...captions].sort((a, b) => a.start - b.start);
}

export function toSRT(captions) {
  return sorted(captions)
    .map((c, i) => `${i + 1}\n${formatTime(c.start, true)} --> ${formatTime(c.end, true)}\n${c.text}\n`)
    .join("\n");
}

export function toVTT(captions) {
  const body = sorted(captions)
    .map((c) => `${formatTime(c.start, "vtt")} --> ${formatTime(c.end, "vtt")}\n${c.text}\n`)
    .join("\n");
  return `WEBVTT\n\n${body}`;
}

export function download(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
