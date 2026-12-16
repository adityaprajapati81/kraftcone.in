"""Tests for saving uploaded files INSIDE PostgreSQL (db_storage.py).

Run them with:   python manage.py test uploads
"""
import os
import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from .db_storage import CHUNK_SIZE
from .models import StoredFile, StoredFileChunk, UploadedFile

TEST_MEDIA = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=TEST_MEDIA)
class DatabaseStorageTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEST_MEDIA, ignore_errors=True)

    def test_big_file_is_saved_in_postgresql_and_read_back_exactly(self):
        content = os.urandom(2 * CHUNK_SIZE + 12345)  # 3 pieces, the last one partly filled
        upload = SimpleUploadedFile("raw video.mp4", content, content_type="video/mp4")
        uploaded = UploadedFile.objects.create(file=upload, original_name=upload.name, size=upload.size)

        stored = StoredFile.objects.get(name=uploaded.file.name)
        self.assertEqual(stored.size, len(content))
        self.assertEqual(StoredFileChunk.objects.filter(stored_file=stored).count(), 3)
        # nothing was written to the disk
        self.assertEqual(sum(len(files) for _, _, files in os.walk(TEST_MEDIA)), 0)

        with uploaded.file.open("rb") as f:
            self.assertEqual(f.read(), content)
        with uploaded.file.open("rb") as f:  # reading in small blocks, like a download
            got = b"".join(iter(lambda: f.read(8192), b""))
        self.assertEqual(got, content)

        uploaded.remove()
        self.assertEqual(StoredFile.objects.count(), 0)
        self.assertEqual(StoredFileChunk.objects.count(), 0)

    def test_same_name_twice_keeps_both_files(self):
        a = UploadedFile.objects.create(file=SimpleUploadedFile("clip.mp4", b"first"), original_name="clip.mp4", size=5)
        b = UploadedFile.objects.create(file=SimpleUploadedFile("clip.mp4", b"second"), original_name="clip.mp4", size=6)
        self.assertNotEqual(a.file.name, b.file.name)
        with a.file.open("rb") as f:
            self.assertEqual(f.read(), b"first")
        with b.file.open("rb") as f:
            self.assertEqual(f.read(), b"second")


class StreamingTests(TestCase):
    """Playing a video in the page: ?inline=1 and "Range" requests (see streaming.py)."""

    def setUp(self):
        self.content = os.urandom(CHUNK_SIZE + 5000)  # crosses a 4 MB piece
        self.uploaded = UploadedFile.objects.create(
            file=SimpleUploadedFile("raw clip.mp4", self.content), original_name="raw clip.mp4", size=len(self.content)
        )

    def respond(self, query="", range_header=None):
        from django.test import RequestFactory

        from .streaming import send_stored_file

        headers = {"HTTP_RANGE": range_header} if range_header else {}
        request = RequestFactory().get("/x/" + query, **headers)
        f = UploadedFile.objects.get(id=self.uploaded.id).file
        return send_stored_file(request, f, "raw clip.mp4", f.size)

    @staticmethod
    def body(response):
        return b"".join(response.streaming_content)

    def test_whole_file_download_and_inline(self):
        r = self.respond()
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Content-Type"], "video/mp4")
        self.assertTrue(r["Content-Disposition"].startswith("attachment"))
        self.assertEqual(r["Accept-Ranges"], "bytes")
        self.assertEqual(self.body(r), self.content)
        self.assertTrue(self.respond("?inline=1")["Content-Disposition"].startswith("inline"))

    def test_range_across_two_pieces(self):
        start, end = CHUNK_SIZE - 10, CHUNK_SIZE + 99
        r = self.respond("?inline=1", f"bytes={start}-{end}")
        self.assertEqual(r.status_code, 206)
        self.assertEqual(r["Content-Range"], f"bytes {start}-{end}/{len(self.content)}")
        self.assertEqual(self.body(r), self.content[start:end + 1])

    def test_open_ended_and_last_bytes_and_bad_range(self):
        r = self.respond("", "bytes=100-")
        self.assertEqual(self.body(r), self.content[100:])
        r = self.respond("", "bytes=-50")
        self.assertEqual(self.body(r), self.content[-50:])
        r = self.respond("", f"bytes={len(self.content) + 1}-")
        self.assertEqual(r.status_code, 416)
