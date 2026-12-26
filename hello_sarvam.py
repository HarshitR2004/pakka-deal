import os
import sys
from pathlib import Path

from sarvamai import SarvamAI

env_file = Path(__file__).with_name(".env")
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        name, separator, value = line.partition("=")
        if separator:
            os.environ.setdefault(name.strip(), value.strip())

api_key = os.environ.get("SARVAM_API_KEY")
if not api_key:
    sys.exit("SARVAM_API_KEY is empty. Paste your key into .env.")

client = SarvamAI(api_subscription_key=api_key)
response = client.chat.completions_v2(
    model="sarvam-105b-conversations",
    messages=[{"role": "user", "content": "Say hello in Hindi in one short sentence."}],
    max_tokens=100,
)

sys.stdout.reconfigure(encoding="utf-8")  # Windows terminals may not default to UTF-8
print(response.choices[0].message.content)
