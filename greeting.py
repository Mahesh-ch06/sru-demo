"""Speak the Telugu greeting, or transcribe a short demo WAV with Sarvam."""
import argparse
import base64
import os
import wave
from pathlib import Path

from sarvamai import SarvamAI
from sarvamai.core.api_error import ApiError

ROOT = Path(__file__).resolve().parent
GREETING = (
    "నమస్కారం! నేను ఎస్ ఆర్ యూ బడ్డీ, మీ ఏఐ అసిస్టెంట్. ఇది ఒక డెమో కాల్. "
    "మీరు తెలుగులో లేదా ఇంగ్లీషులో మాట్లాడవచ్చు. మీకు ఎలా సహాయం చేయగలను?"
)


def get_client():
    env_file = ROOT / ".env"
    if not os.getenv("SARVAM_API_KEY") and env_file.is_file():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("SARVAM_API_KEY="):
                os.environ["SARVAM_API_KEY"] = line.split("=", 1)[1].strip()
                break
    if not os.getenv("SARVAM_API_KEY"):
        raise SystemExit("Set SARVAM_API_KEY in the environment or a local .env file.")

    # Keep the configured HTTPS proxy when an optional SOCKS fallback is present.
    if os.getenv("HTTPS_PROXY") and os.getenv("ALL_PROXY", "").startswith("socks"):
        os.environ["ALL_PROXY"] = os.environ["all_proxy"] = os.environ["HTTPS_PROXY"]
    return SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"], follow_redirects=False)


def speak():
    response = get_client().text_to_speech.convert(
        text=GREETING, language_code="te-IN", model="bulbul:v4-flash",
        speaker="kavitha_te_conversation", output_audio_codec="wav",
        request_options={"max_retries": 0},
    )
    audio = base64.b64decode(response.audios[0], validate=True)
    if audio[:4] != b"RIFF" or audio[8:12] != b"WAVE":
        raise SystemExit("No valid WAV received.")
    output = ROOT / "sru-demo.wav"
    output.write_bytes(audio)
    print(f"Saved {output.name} ({len(audio):,} bytes)")


def transcribe(path):
    if not path.is_file() or path.suffix.lower() != ".wav":
        raise SystemExit("Select a WAV file of up to 30 seconds.")
    with path.open("rb") as audio:
        with wave.open(audio, "rb") as wav:
            if not 0 < wav.getnframes() <= 30 * wav.getframerate():
                raise SystemExit("Select a nonempty WAV of up to 30 seconds.")
        audio.seek(0)
        result = get_client().speech_to_text.transcribe(
            file=audio, model="saaras:v4", mode="transcribe",
            request_options={"max_retries": 0},
        )
    print(result.transcript or "No speech detected.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--transcribe", type=Path, metavar="WAV", help="Send this demo clip to Sarvam.")
    args = parser.parse_args()
    try:
        if args.transcribe:
            transcribe(args.transcribe)
        else:
            speak()
    except ApiError as error:
        raise SystemExit(f"Sarvam request failed (HTTP {error.status_code}).") from None
    except (EOFError, wave.Error):
        raise SystemExit("Select a valid PCM WAV file.") from None
