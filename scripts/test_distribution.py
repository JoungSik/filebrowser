"""배포 검사에서 누락·변조가 차단되는지 확인합니다."""

import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch
import zipfile

SPEC = importlib.util.spec_from_file_location("distribution", Path(__file__).with_name("verify-distribution.py"))
distribution = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(distribution)


class DistributionTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.licenses = self.root / "frontend/public/licenses"
        self.licenses.mkdir(parents=True)
        (self.licenses / "fonts.json").write_text('{"files": []}')
        (self.root / "LICENSE").write_text("라이선스 원문")
        self.manifest = {"files": [{"path": "LICENSE", "sha256": distribution.hashlib.sha256((self.root / "LICENSE").read_bytes()).hexdigest()}], "release_blockers": [], "toolchain": "go1.26.5"}
        self.save_manifest()

    def save_manifest(self):
        (self.licenses / "manifest.json").write_text(json.dumps(self.manifest))

    def test_missing_or_changed_notice_blocks_build(self):
        self.assertEqual(distribution.verify(self.root), [])
        (self.root / "LICENSE").write_text("변경한 원문")
        self.assertTrue(distribution.verify(self.root))
        (self.root / "LICENSE").unlink()
        self.assertTrue(distribution.verify(self.root))

    def test_release_rejects_blockers_and_unreviewed_toolchain(self):
        self.manifest["release_blockers"] = ["미해결 고지"]
        self.save_manifest()
        with patch.object(distribution.subprocess, "check_output", return_value="go1.26.6\n"):
            errors = distribution.verify(self.root, True)
        self.assertEqual(len(errors), 2)

    def test_archive_checks_contents_and_binary(self):
        archive_path = self.root / "release.tar.gz"
        with tarfile.open(archive_path, "w:gz") as archive:
            for source in [self.root / "LICENSE", *self.licenses.iterdir()]:
                archive.add(source, arcname=source.relative_to(self.root))
            binary = tarfile.TarInfo("filebrowser")
            binary.size = 1
            archive.addfile(binary, io.BytesIO(b"x"))
        self.assertEqual(distribution.verify_archive(self.root, archive_path), [])
        (self.root / "LICENSE").write_text("변조한 원문")
        self.assertTrue(distribution.verify_archive(self.root, archive_path))
        empty_archive = self.root / "empty.zip"
        with zipfile.ZipFile(empty_archive, "w"):
            pass
        self.assertTrue(distribution.verify_archive(self.root, empty_archive))


if __name__ == "__main__":
    unittest.main()
