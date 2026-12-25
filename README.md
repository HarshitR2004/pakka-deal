# Pakka Deal

A voice game where shy people practise bargaining with Indian sellers, and learn that staying quiet can win a better price.

This repo holds the web app only for now. The Python server is not built yet, so a stand-in seller in the browser plays the other side: you type or tap your lines, and the seller answers in captions.

## Run it

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

`npm run build` writes plain HTML, CSS and JS to `web/out/`, ready for the server to host. `npm run lint` and `npm run typecheck` check the code.

## Where things are

```text
web/src/
  app/          routes: the start page and /play/[level]
  components/   ui (buttons, stars), art (SVG stalls and sellers), start, round, reveal
  content/      levels, moods and the text on the reveal
  hooks/        round state, microphone, saved stars
  lib/          server messages, connection, progress, formatting
  mock/         the stand-in seller
```

## Connect the real server

1. In `web/src/lib/connection.ts`, return a connection that opens a WebSocket to `/ws/round`, sends the `ClientMessage` types and passes each `ServerMessage` to `onMessage`. Both are in `web/src/lib/protocol.ts`.
2. Set `hasVoice` to `true`. Captions then start off and the "can't hear you" note disappears.
3. Delete `web/src/mock/`.

Streaming mic audio, playing the seller's voice and replaying the player's own recording still need to be added with the server.
