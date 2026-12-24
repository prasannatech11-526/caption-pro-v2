import { useState } from "react";
import UploadPanel from "./components/UploadPanel.jsx";
import Editor from "./components/Editor.jsx";
import { transcribeFile } from "./utils/transcribe.js";

export default function App() {
  const [media, setMedia] = useState(null); // { file, url, kind }
  const [captions, setCaptions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file) {
    setError("");
    const kind = file.type.startsWith("video") ? "video" : "audio";
    const url = URL.createObjectURL(file);
    setMedia({ file, url, kind });
    setCaptions([]);
    setBusy(true);
    try {
      const result = await transcribeFile(file);
      setCaptions(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function startBlank() {
    if (!media) return;
    setCaptions([{ id: crypto.randomUUID(), start: 0, end: 2, text: "Type your caption here" }]);
  }

  function reset() {
    if (media) URL.revokeObjectURL(media.url);
    setMedia(null);
    setCaptions([]);
    setError("");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">CAPTION <span>PRO</span></div>
        {media && <button className="ghost" onClick={reset}>New project</button>}
      </header>

      {!media && <UploadPanel onFile={handleFile} />}

      {media && busy && (
        <div className="status">Transcribing {media.file.name}... this can take a minute.</div>
      )}

      {media && !busy && error && (
        <div className="status error">
          {error}
          <div className="actions">
            <button onClick={startBlank}>Start with blank captions</button>
            <button className="ghost" onClick={reset}>Try another file</button>
          </div>
        </div>
      )}

      {media && !busy && !error && (
        <Editor media={media} captions={captions} setCaptions={setCaptions} />
      )}
    </div>
  );
}
