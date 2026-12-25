#!/usr/bin/env python3
"""Start the AnatomyOf dev server and open it in a browser.

Usage:
    python scripts/run.py          # start dev server, open http://localhost:5173
    python scripts/run.py --build  # build for production and preview it instead

Requires Bun (https://bun.sh). Runs `bun install` on first launch if needed.
"""

from __future__ import annotations

import argparse
import hashlib
import shutil
import socket
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent / "app"
PORT = 5173
URL = f"http://localhost:{PORT}"


def find_bun() -> str:
    bun = shutil.which("bun")
    if bun:
        return bun
    sys.exit(
        "Error: 'bun' was not found on your PATH.\n"
        "Install it from https://bun.sh and try again."
    )


def lockfile_digest() -> str:
    lock = APP_DIR / "bun.lock"
    return hashlib.sha256(lock.read_bytes()).hexdigest() if lock.is_file() else ""


def ensure_deps(bun: str) -> None:
    # The stamp records the lockfile that the last successful install used.
    # It lives inside node_modules, so deleting node_modules also forces a reinstall.
    node_modules = APP_DIR / "node_modules"
    stamp = node_modules / ".lock-sha256"
    digest = lockfile_digest()
    if node_modules.is_dir() and stamp.is_file() and stamp.read_text().strip() == digest:
        return
    if node_modules.is_dir():
        print("Lockfile changed since the last install; updating dependencies...")
    else:
        print("Installing dependencies (first run)...")
    subprocess.run([bun, "install"], cwd=APP_DIR, check=True)
    stamp.write_text(digest)


def port_is_open(port: int) -> bool:
    # By name, so both 127.0.0.1 and ::1 are tried: Vite listens on whichever "localhost"
    # resolves to first, and on Windows that is usually only the IPv6 one.
    try:
        with socket.create_connection(("localhost", port), timeout=0.5):
            return True
    except OSError:
        return False


def wait_for_server(server: subprocess.Popen, timeout: float = 60.0) -> bool:
    """True once the server answers; False if it exits or stays silent for `timeout` seconds."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline and server.poll() is None:
        if port_is_open(PORT):
            try:
                urllib.request.urlopen(URL, timeout=1).read(1)
            except Exception:
                pass  # server up but still warming, good enough to open
            return True
        time.sleep(0.4)
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--build",
        action="store_true",
        help="build for production and serve the preview instead of dev mode",
    )
    args = parser.parse_args()

    # Checked first: the server would fail on a taken port, and the browser would open on
    # whatever is already there as if it were this site.
    if port_is_open(PORT):
        print(
            f"Error: port {PORT} is already in use, perhaps by another copy of this server.\n"
            f"Stop it, or open {URL} if it is the one you want.",
            file=sys.stderr,
        )
        return 1

    bun = find_bun()
    ensure_deps(bun)

    if args.build:
        print("Building for production...")
        subprocess.run([bun, "run", "build"], cwd=APP_DIR, check=True)
        cmd = [bun, "run", "preview", "--", "--port", str(PORT), "--strictPort"]
    else:
        cmd = [bun, "run", "dev"]

    print(f"Starting server ({'preview' if args.build else 'dev'})...")
    # Use shell=False; on Windows bun is a real exe so this works directly.
    server = subprocess.Popen(cmd, cwd=APP_DIR)

    try:
        if wait_for_server(server):
            print(f"Opening {URL}")
            webbrowser.open(URL)
        elif server.poll() is None:
            print(f"Server did not respond in time; open {URL} manually.")
        if server.poll() is None:
            print("Server is running. Press Ctrl+C to stop.")
        code = server.wait()
        if code:
            print(f"Error: the server stopped with exit code {code}.", file=sys.stderr)
        return code
    except KeyboardInterrupt:
        print("\nStopping server...")
        return 0
    finally:
        if server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()


if __name__ == "__main__":
    raise SystemExit(main())
