"""Sellers, one TOML file each."""

import tomllib
from pathlib import Path


def load(character_id: str) -> dict:
    with open(Path(__file__).with_name(f"{character_id}.toml"), "rb") as file:
        return tomllib.load(file)
