"""원본 태그와 포크 버전을 구분하고 잘못된 릴리스를 차단합니다."""

from pathlib import Path
import subprocess
import tempfile
import unittest

import release_version


class ReleaseVersionTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.git("init", "-q")
        self.git("-c", "user.name=테스트", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-qm", "테스트 기준 커밋")
        self.git("update-ref", "refs/remotes/origin/master", "HEAD")
        self.git("tag", "v2.63.23")
        self.git("tag", "v1.0.0")

    def git(self, *arguments):
        return release_version.git(self.root, *arguments)

    def test_stable_and_prerelease_versions(self):
        for tag, version in (("fork-v1.0.0", "1.0.0"), ("fork-v1.0.0-rc.1", "1.0.0-rc.1")):
            with self.subTest(tag=tag):
                self.git("tag", tag)
                self.assertEqual(release_version.resolve_version(self.root, tag), version)

    def test_invalid_or_upstream_tags_are_rejected(self):
        for tag in ("v1.0.0", "fork-v1.0", "fork-v01.0.0", "fork-v1.0.0-01", "fork-v1.0.0+build", "fork-v1.0.0/invalid"):
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                release_version.parse_tag(tag)

    def test_development_version_ignores_upstream_tags(self):
        self.assertRegex(release_version.resolve_version(self.root), r"^0\.0\.0-dev\.[0-9a-f]+$")
        self.git("tag", "fork-v1.2.3-rc.1")
        self.assertRegex(release_version.resolve_version(self.root), r"^1\.2\.3-dev\.[0-9a-f]+$")

    def test_dirty_tree_cannot_be_released(self):
        self.git("tag", "fork-v1.0.0")
        (self.root / "uncommitted.txt").write_text("미커밋 변경")
        with self.assertRaisesRegex(ValueError, "커밋하지 않은 변경"):
            release_version.resolve_version(self.root, "fork-v1.0.0")
        self.assertTrue(release_version.resolve_version(self.root).endswith(".dirty"))

    def test_tag_must_point_to_current_commit(self):
        self.git("tag", "fork-v1.0.0")
        self.git("-c", "user.name=테스트", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-qm", "다음 테스트 커밋")
        with self.assertRaisesRegex(ValueError, "현재 커밋"):
            release_version.resolve_version(self.root, "fork-v1.0.0")

    def test_unmerged_commit_cannot_be_released(self):
        self.git("-c", "user.name=테스트", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-qm", "미머지 테스트 커밋")
        self.git("tag", "fork-v1.0.0")
        with self.assertRaises(subprocess.CalledProcessError):
            release_version.resolve_version(self.root, "fork-v1.0.0")


if __name__ == "__main__":
    unittest.main()
