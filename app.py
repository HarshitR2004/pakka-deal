"""Where Vercel finds the game server. On your own computer, run server/main.py instead."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "server"))

from main import app  # noqa: E402, F401
