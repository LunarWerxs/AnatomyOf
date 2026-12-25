"""Regression tests for scripts/run.py: dependency installs, ports and exit codes.

Run with: python -m unittest scripts/test_run_deps.py
"""

from __future__ import annotations

import hashlib
import importlib.util
import socket
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

RUN_PATH = Path(__file__).resolve().parent / "run.py"
spec = importlib.util.spec_from_file_location("run", RUN_PATH)
run = importlib.util.module_from_spec(spec)
spec.loader.exec_module(run)


class EnsureDepsTest(unittest.TestCase):
    def test_reinstalls_when_lockfile_changed_since_last_install(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp)
            (app / "bun.lock").write_text("new lockfile")
            node_modules = app / "node_modules"
            node_modules.mkdir()
            # node_modules exists, but was installed from an older lockfile.
            (node_modules / ".lock-sha256").write_text(hashlib.sha256(b"old lockfile").hexdigest())

            with mock.patch.object(run, "APP_DIR", app), mock.patch.object(run.subprocess, "run") as sub_run:
                run.ensure_deps("bun")

            sub_run.assert_called_once()
            self.assertEqual(sub_run.call_args.args[0], ["bun", "install"])


def listener(family: socket.AddressFamily, host: str) -> socket.socket:
    sock = socket.socket(family, socket.SOCK_STREAM)
    try:
        sock.bind((host, 0))
    except OSError as error:
        sock.close()
        raise unittest.SkipTest(f"no {host} here: {error}") from error
    sock.listen()
    return sock


class PortTest(unittest.TestCase):
    def test_finds_a_server_on_either_loopback_address(self) -> None:
        for family, host in ((socket.AF_INET, "127.0.0.1"), (socket.AF_INET6, "::1")):
            names = {info[4][0] for info in socket.getaddrinfo("localhost", None)}
            if host not in names:
                continue
            with self.subTest(host=host), listener(family, host) as sock:
                self.assertTrue(run.port_is_open(sock.getsockname()[1]))

    def test_refuses_a_port_that_is_taken_before_starting_anything(self) -> None:
        with listener(socket.AF_INET, "127.0.0.1") as sock:
            port = sock.getsockname()[1]
            with (
                mock.patch.object(run, "PORT", port),
                mock.patch.object(sys, "argv", ["run.py"]),
                mock.patch.object(run.subprocess, "Popen") as popen,
                mock.patch.object(run, "ensure_deps"),
                mock.patch.object(run.webbrowser, "open") as browser,
            ):
                self.assertEqual(run.main(), 1)
            popen.assert_not_called()
            browser.assert_not_called()


class ServerExitTest(unittest.TestCase):
    def test_reports_a_server_that_dies_instead_of_opening_a_browser(self) -> None:
        dying = subprocess.Popen([sys.executable, "-c", "raise SystemExit(3)"])
        with (
            mock.patch.object(sys, "argv", ["run.py"]),
            mock.patch.object(run, "port_is_open", return_value=False),
            mock.patch.object(run, "find_bun", return_value="bun"),
            mock.patch.object(run, "ensure_deps"),
            mock.patch.object(run.subprocess, "Popen", return_value=dying),
            mock.patch.object(run.webbrowser, "open") as browser,
        ):
            self.assertEqual(run.main(), 3)
        browser.assert_not_called()


if __name__ == "__main__":
    unittest.main()
