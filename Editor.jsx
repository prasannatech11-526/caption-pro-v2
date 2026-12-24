import { useEffect, useMemo, useRef, useState } from "react";
import { formatTime } from "../utils/time.js";
import { toSRT, toVTT, download } from "../utils/subtitles.js";

export default function Editor({ media, captions, setCaptions }) {
  const mediaRef = useRef(null);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const sorted = useMemo(() => [...captions].sort((a, b) => a.start - b.start), [captions]);
  const activeCaption = sorted.find((c) => current >= c.start && current < c.end);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    const onTime = () => setCurrent(el.currentTime);
    const onMeta = () => setDuration(el.duration || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
    };
  }, [media.url]);

  function togglePlay() {
    const el = mediaRef.current;
    if (!el) return;
    el.paused ? el.play() : el.pause();
  }

  function seek(time) {
    if (mediaRef.current) mediaRef.current.currentTime = time;
  }

  function update(id, patch) {
    setCaptions((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function remove(id) {
    setCaptions((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function add() {
    const start = current;
    const end = Math.min(start + 2, duration || start + 2);
    const c = { id: crypto.randomUUID(), start, end, text: "New caption" };
    setCaptions((prev) => [...prev, c]);
    setSelectedId(c.id);
  }

  // Split a caption at its midpoint by words, creating two captions.
  function split(caption) {
    const words = caption.text.trim().split(/\s+/);
    if (words.length < 2) return;
    const mid = Math.ceil(words.length / 2);
    const midTime = (caption.start + caption.end) / 2;
    const first = { ...caption, end: midTime, text: words.slice(0, mid).join(" ") };
    const second = { id: crypto.randomUUID(), start: midTime, end: caption.end, text: words.slice(mid).join(" ") };
    setCaptions((prev) => prev.flatMap((c) => (c.id === caption.id ? [first, second] : [c])));
  }

  const canExport = captions.length > 0;
  const baseName = media.file.name.replace(/\.[^.]+$/, "");

  return (
    <section className="editor">
      <div className="preview">
        {media.kind === "video" ? (
          <video ref={mediaRef} src={media.url} controls={false} onClick={togglePlay} />
        ) : (
          <audio ref={mediaRef} src={media.url} />
        )}
        {media.kind === "audio" && <div className="audio-badge">AUDIO</div>}
        {activeCaption && media.kind === "video" && (
          <div className="caption-overlay">{activeCaption.text}</div>
        )}
      </div>

      <div className="transport">
        <button onClick={togglePlay}>{playing ? "Pause" : "Play"}</button>
        <span className="time">{formatTime(current)} / {formatTime(duration)}</span>
        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.01"
          value={current}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </div>

      <div className="toolbar">
        <button onClick={add}>+ Add caption</button>
        <button
          onClick={() => {
            const c = captions.find((x) => x.id === selectedId);
            if (c) split(c);
          }}
          disabled={!selectedId}
        >
          Split selected
        </button>
        <button
          className="danger"
          onClick={() => selectedId && remove(selectedId)}
          disabled={!selectedId}
        >
          Delete selected
        </button>
        <span className="spacer" />
        <button onClick={() => download(`${baseName}.srt`, toSRT(captions))} disabled={!canExport}>
          Export SRT
        </button>
        <button onClick={() => download(`${baseName}.vtt`, toVTT(captions))} disabled={!canExport}>
          Export VTT
        </button>
      </div>

      <div className="caption-list">
        {sorted.length === 0 && <p className="empty">No captions yet. Add one at the playhead.</p>}
        {sorted.map((c) => (
          <div
            key={c.id}
            className={`caption-row ${c.id === selectedId ? "selected" : ""} ${c === activeCaption ? "active" : ""}`}
            onClick={() => { setSelectedId(c.id); seek(c.start); }}
          >
            <div className="times">
              <input
                type="number"
                step="0.1"
                min="0"
                value={c.start.toFixed(2)}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => update(c.id, { start: Math.max(0, Number(e.target.value)) })}
              />
              <input
                type="number"
                step="0.1"
                min="0"
                value={c.end.toFixed(2)}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => update(c.id, { end: Number(e.target.value) })}
              />
            </div>
            <textarea
              value={c.text}
              rows={2}
              onClick={(e) => e.stopPropagation()}
              onFocus={() => setSelectedId(c.id)}
              onChange={(e) => update(c.id, { text: e.target.value })}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
