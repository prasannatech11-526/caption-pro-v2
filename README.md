# CAPTION PRO (Phase 1)

Upload MP4, MOV, WebM, MP3 or WAV, get timed captions from Whisper, edit them, and export SRT or VTT.

## Run locally
```
npm install
npm run dev
```
The local dev server does not run `/api/transcribe`. To test transcription locally, install the Vercel CLI and run `vercel dev`, with `OPENAI_API_KEY` set in `.env.local`.

## Deploy to Vercel
1. Push this folder to a GitHub repo, then import it at vercel.com/new.
2. Add `OPENAI_API_KEY` under Environment Variables.
3. Deploy.

## Roadmap
- Phase 2: multilingual options, word-by-word timing, Tanglish handling
- Phase 3: caption styling studio (fonts, effects, presets)
- Phase 4: timeline with waveform, drag-to-position, undo/redo
- Phase 5: burn captions into video, large file uploads
