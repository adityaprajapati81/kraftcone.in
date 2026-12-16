from django.db import models

from .db_storage import get_database_storage


class UploadedFile(models.Model):
    """A file sent by a shooter (raw video) or an editor (edited video).

    The file itself is saved INSIDE PostgreSQL (tables uploads_storedfile and
    uploads_storedfilechunk, see db_storage.py), not on the disk.
    This table remembers its stored name, its original name and its size.
    """

    file = models.FileField(upload_to="uploads/%Y/%m/", storage=get_database_storage, max_length=255)
    original_name = models.CharField(max_length=255)  # the name on the sender's computer
    size = models.BigIntegerField()  # in bytes (BigInteger because videos can be > 2 GB)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.original_name

    def remove(self):
        """Delete the file (its content in PostgreSQL) AND this row."""
        self.file.delete(save=False)
        self.delete()

    def to_dict(self):
        return {"fileId": self.id, "fileName": self.original_name, "fileSize": self.size}


class StoredFile(models.Model):
    """The content of one uploaded file, kept in PostgreSQL. `name` is UploadedFile.file's name.
    The bytes are in StoredFileChunk rows (4 MB each), in order of `index`."""

    name = models.CharField(max_length=255, unique=True)
    size = models.BigIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class StoredFileChunk(models.Model):
    """One 4 MB piece of a stored file."""

    stored_file = models.ForeignKey(StoredFile, on_delete=models.CASCADE, related_name="chunks")
    index = models.PositiveIntegerField()
    data = models.BinaryField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["stored_file", "index"], name="unique_chunk_per_file")]
        ordering = ["stored_file", "index"]
