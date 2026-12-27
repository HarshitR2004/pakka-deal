"""The game server: one WebSocket per round, and the built web app when there is one. Run with: python main.py"""

import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlsplit

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles

import characters
import clips
import say_again
from round_manager import LEVELS, RoundManager

ORIGINS = {"http://localhost:3000", "http://localhost:8000"}  # and the address the server itself is reached at, online
MAX_ROUNDS = 3  # Sarvam allows 60 calls a minute to the 105B model, at up to two a turn
ONLINE = "VERCEL" in os.environ
WEB = Path(__file__).parent.parent / "web" / "out"

open_rounds: set[WebSocket] = set()


async def prepare_clips() -> None:
    """Hindi first, then one language at a time, so a round being played never waits behind all of them."""
    for code in sorted(characters.LANGUAGES, key=lambda code: code != characters.HINDI):
        await clips.prepare([characters.load(name, code) for name in LEVELS.values()])


@asynccontextmanager
async def lifespan(_: FastAPI):
    if ONLINE:  # Every new copy of the server would pay for any missing clips. They are made when needed instead.
        yield
        return
    preparing = asyncio.create_task(prepare_clips())
    yield
    preparing.cancel()


app = FastAPI(lifespan=lifespan)


def allowed(origin: str, host: str | None) -> bool:
    return origin in ORIGINS or (ONLINE and origin.startswith("https://") and urlsplit(origin).netloc == host)


@app.websocket("/ws/round")
async def play_round(socket: WebSocket) -> None:
    if not allowed(socket.headers.get("origin", ""), socket.headers.get("host")):
        return await socket.close(1008)
    await socket.accept()
    if len(open_rounds) >= MAX_ROUNDS:
        await socket.send_json({"type": "trouble", "reason": "crowded"})
        return await socket.close()
    open_rounds.add(socket)
    try:
        start = json.loads(await asyncio.wait_for(socket.receive_text(), 10))
        if start["type"] == "say_again":
            before = say_again.use(start["id"])
            if not before:
                raise ValueError
            manager = RoundManager(socket.send_json, socket.send_bytes, before.level, False, before)
        elif start["type"] == "start_round" and type(start["level"]) is int and start["level"] in LEVELS:
            manager = RoundManager(socket.send_json, socket.send_bytes, start["level"], start["first_ever"] is True, language=characters.pick(start.get("language")))
        else:
            raise ValueError
    except WebSocketDisconnect:
        return
    except (KeyError, TypeError, ValueError, TimeoutError):
        return await socket.close(1008)
    else:
        await run(socket, manager)
    finally:
        open_rounds.discard(socket)


async def run(socket: WebSocket, manager: RoundManager) -> None:
    playing = asyncio.create_task(manager.run())
    reading = asyncio.create_task(read(socket, manager))
    try:
        await asyncio.wait({playing, reading}, return_when=asyncio.FIRST_COMPLETED)
        if playing.done():
            if playing.exception():
                logging.error("A round failed", exc_info=playing.exception())
                await socket.send_json({"type": "trouble", "reason": "lost"})
            await socket.close()
    except (WebSocketDisconnect, RuntimeError):
        pass  # The browser left first.
    finally:
        playing.cancel()
        reading.cancel()
        await asyncio.gather(playing, reading, return_exceptions=True)


async def read(socket: WebSocket, manager: RoundManager) -> None:
    """Pass on mic audio and playback reports until the browser leaves."""
    while (message := await socket.receive())["type"] != "websocket.disconnect":
        if message.get("bytes"):
            manager.hear(message["bytes"])
        elif message.get("text"):
            try:
                said = json.loads(message["text"])
                if said["type"] == "playback_done":
                    manager.playback_done(said["line_id"])
                elif said["type"] == "buy":
                    await manager.buy(said.get("price"))
            except (KeyError, TypeError, ValueError):
                logging.warning("Skipped a message that isn't in the contract")


if WEB.is_dir():
    app.mount("/", StaticFiles(directory=WEB, html=True))


if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING)
    uvicorn.run(app, host="localhost", port=int(os.environ.get("PORT", 8000)))
