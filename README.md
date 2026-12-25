# Pakka Deal

A voice game where shy people practise bargaining with Indian sellers, and learn which words win a better price.

The game is played by voice only. The web app is in `web/`. Until the Python voice server is connected, a stand-in seller in the browser answers in captions and can't hear you. To play against it, add `?type` to the address, such as http://localhost:3000/play/1/?type. That opens a typing box for developers.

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
  lib/          server messages, connection, audio, progress, formatting
  mock/         the stand-in seller
```

## Connect the voice server

Copy `web/.env.example` to `web/.env.local`, set `NEXT_PUBLIC_ROUND_URL` to the server's address, such as `ws://localhost:8000/ws/round`, and restart. The messages are listed in `web/src/lib/protocol.ts`. Once the server works, delete `web/src/mock/` and `TypedLine.tsx`.
