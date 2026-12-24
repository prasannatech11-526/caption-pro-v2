import { useRef, useState } from "react";

const ACCEPTED = ".mp4,.mov,.webm,.mp3,.wav,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav";

export default function UploadPanel({ onFile }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function pick(files) {
    const file = files?.[0];
    if (file) onFile(file);
  }

  return (
    <section className="upload">
      <h1>Auto captions for your video or audio</h1>
      <p className="sub">Upload a file, get timed captions, then edit and export.</p>

      <div
        className={`dropzone ${dragging ? "dragging" : ""}`}
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files); }}
      >
        <strong>Drop a file here or click to browse</strong>
        <span>MP4, MOV, WebM, MP3, WAV</span>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          hidden
          onChange={(e) => pick(e.target.files)}
        />
      </div>
    </section>
  );
}
