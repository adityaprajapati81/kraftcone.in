"""Copies the video files that were uploaded BEFORE this change (saved on the disk in
media/uploads/...) into PostgreSQL, so they can still be downloaded.

Runs once by itself with "migrate" (npm run local runs it every time it starts).
The files on the disk are NOT deleted: once you have checked that downloads work,
you can delete the media/ folder yourself. A file that is missing on the disk is skipped.
"""
import os

from django.conf import settings
from django.db import migrations

CHUNK_SIZE = 4 * 1024 * 1024  # the same as uploads/db_storage.py


def copy_files_into_postgresql(apps, schema_editor):
    UploadedFile = apps.get_model("uploads", "UploadedFile")
    StoredFile = apps.get_model("uploads", "StoredFile")
    StoredFileChunk = apps.get_model("uploads", "StoredFileChunk")
    media = str(getattr(settings, "MEDIA_ROOT", "") or "")

    for uploaded in UploadedFile.objects.all().iterator():
        name = str(uploaded.file)
        if not name or StoredFile.objects.filter(name=name).exists():
            continue  # nothing saved, or already copied
        path = os.path.join(media, name)
        if not media or not os.path.isfile(path):
            print(f"\n  ! File not found on the disk, skipped: {name}")
            continue
        stored = StoredFile.objects.create(name=name, size=0)
        size = 0
        with open(path, "rb") as source:
            index = 0
            while True:
                piece = source.read(CHUNK_SIZE)
                if not piece:
                    break
                StoredFileChunk.objects.create(stored_file=stored, index=index, data=piece)
                size += len(piece)
                index += 1
        stored.size = size
        stored.save(update_fields=["size"])
        print(f"\n  Copied into PostgreSQL: {uploaded.original_name} ({size} bytes)")


class Migration(migrations.Migration):

    dependencies = [
        ("uploads", "0002_files_in_postgresql"),
    ]

    operations = [
        migrations.RunPython(copy_files_into_postgresql, migrations.RunPython.noop),
    ]
