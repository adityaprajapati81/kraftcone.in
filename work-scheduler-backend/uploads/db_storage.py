"""Saves uploaded files (raw videos, edited videos, zipped folders) INSIDE PostgreSQL.

Each file is one row in "uploads_storedfile" (its name and size) plus its content split into
pieces of CHUNK_SIZE bytes, one row per piece in "uploads_storedfilechunk" (a bytea column).
Splitting keeps memory low: a 500 MB video is written and read 4 MB at a time, never all at once.

Used as the storage of UploadedFile.file (see models.py), so the rest of the code works as
before: UploadedFile.objects.create(file=...), uploaded.file.open("rb"), uploaded.file.delete().
Nothing is saved in the media/ folder any more.
"""
import io

from django.core.files.base import File
from django.core.files.storage import Storage
from django.db import transaction
from django.utils.deconstruct import deconstructible

CHUNK_SIZE = 4 * 1024 * 1024  # 4 MB per database row


class DatabaseFile(io.RawIOBase):
    """Reads a stored file piece by piece (for downloads). Only one piece is in memory."""

    def __init__(self, stored):
        super().__init__()
        self._stored = stored
        self._size = stored.size
        self._pos = 0
        self._chunk_index = -1
        self._chunk = b""

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self._pos

    def seek(self, offset, whence=io.SEEK_SET):
        if whence == io.SEEK_SET:
            pos = offset
        elif whence == io.SEEK_CUR:
            pos = self._pos + offset
        else:
            pos = self._size + offset
        self._pos = max(0, pos)
        return self._pos

    def _load(self, index):
        if index != self._chunk_index:
            from .models import StoredFileChunk

            row = StoredFileChunk.objects.filter(stored_file=self._stored, index=index).only("data").first()
            self._chunk = bytes(row.data) if row else b""
            self._chunk_index = index

    def readinto(self, buffer):
        if self._pos >= self._size:
            return 0
        index, start = divmod(self._pos, CHUNK_SIZE)
        self._load(index)
        piece = self._chunk[start:start + len(buffer)]
        if not piece:
            return 0
        buffer[: len(piece)] = piece
        self._pos += len(piece)
        return len(piece)


class DatabaseStoredFile(File):
    """A file read from the database. It can be opened again after closing (Django's own
    File can only reopen files that are on the disk)."""

    def __init__(self, stored, name):
        self._stored_row = stored
        super().__init__(io.BufferedReader(DatabaseFile(stored), buffer_size=CHUNK_SIZE), name=name)

    def open(self, mode=None, *args, **kwargs):
        if self.closed:
            self.file = io.BufferedReader(DatabaseFile(self._stored_row), buffer_size=CHUNK_SIZE)
        else:
            self.seek(0)
        return self


@deconstructible
class DatabaseStorage(Storage):
    """A Django storage that keeps the files in PostgreSQL (see the top of this file)."""

    def _find(self, name):
        from .models import StoredFile

        return StoredFile.objects.filter(name=name).first()

    def _open(self, name, mode="rb"):
        if "w" in mode or "a" in mode or "+" in mode:
            raise ValueError("Files in the database can only be opened for reading")
        stored = self._find(name)
        if stored is None:
            raise FileNotFoundError(name)
        return DatabaseStoredFile(stored, name)

    def _save(self, name, content):
        from .models import StoredFile, StoredFileChunk

        if hasattr(content, "seek"):
            try:
                content.seek(0)
            except (OSError, ValueError):
                pass
        with transaction.atomic():
            stored = StoredFile.objects.create(name=name, size=0)
            size = 0
            index = 0
            pending = b""
            # Django's chunks() may give pieces of any size: regroup them into CHUNK_SIZE rows
            for piece in content.chunks(CHUNK_SIZE):
                pending += piece
                while len(pending) >= CHUNK_SIZE:
                    StoredFileChunk.objects.create(stored_file=stored, index=index, data=pending[:CHUNK_SIZE])
                    size += CHUNK_SIZE
                    index += 1
                    pending = pending[CHUNK_SIZE:]
            if pending:
                StoredFileChunk.objects.create(stored_file=stored, index=index, data=pending)
                size += len(pending)
            stored.size = size
            stored.save(update_fields=["size"])
        return name

    def delete(self, name):
        from .models import StoredFile

        StoredFile.objects.filter(name=name).delete()  # its pieces are deleted with it (CASCADE)

    def exists(self, name):
        from .models import StoredFile

        return StoredFile.objects.filter(name=name).exists()

    def size(self, name):
        stored = self._find(name)
        if stored is None:
            raise FileNotFoundError(name)
        return stored.size

    def url(self, name):
        # Files are only downloaded through the API (with the permission checks), never by URL
        raise NotImplementedError("Files saved in the database have no public URL")

    def listdir(self, path):
        from .models import StoredFile

        prefix = path.rstrip("/") + "/" if path else ""
        files = set()
        dirs = set()
        for name in StoredFile.objects.filter(name__startswith=prefix).values_list("name", flat=True):
            rest = name[len(prefix):]
            if "/" in rest:
                dirs.add(rest.split("/", 1)[0])
            else:
                files.add(rest)
        return sorted(dirs), sorted(files)


database_storage = DatabaseStorage()


def get_database_storage():
    """Used by UploadedFile.file (a function, so migrations don't copy the storage object)."""
    return database_storage
