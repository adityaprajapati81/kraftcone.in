"""Sends an uploaded file (saved in PostgreSQL) to the browser.

- Download (default): "Save as" with the original file name.
- Play (?inline=1): shown in the page, e.g. in a <video> player. Only for videos, audio and
  pictures: any other file is always downloaded (a web page or script is never opened).
- Supports "Range" requests (206 Partial Content): the browser asks for one part of the video
  at a time, so it starts playing at once and the editor can jump to any minute. Only the asked
  part is read from the database (4 MB pieces, see db_storage.py).
- A FOLDER is saved as one .zip (not compressed, see shootdata/views.py _incoming_upload), so
  each video inside it is one unbroken part of the .zip: zip_entries() lists them and
  zip_entry_window() finds where one video starts, so it can be played on its own.
"""
import mimetypes
import posixpath
import re
import zipfile
from urllib.parse import quote

from django.http import HttpResponse, StreamingHttpResponse

BLOCK = 1024 * 1024  # sent to the browser 1 MB at a time

# Videos a browser can usually play (others are downloaded)
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("video/mp4", ".m4v")
mimetypes.add_type("video/quicktime", ".mov")
mimetypes.add_type("video/webm", ".webm")
mimetypes.add_type("video/x-matroska", ".mkv")
mimetypes.add_type("video/ogg", ".ogv")

VIDEO_EXTENSIONS = (".mp4", ".m4v", ".mov", ".webm", ".mkv", ".ogv", ".avi", ".mts", ".m2ts", ".3gp")
# Files that are never listed as content of a folder (made by Mac or Windows)
HIDDEN_NAMES = ("__MACOSX/", ".DS_Store", "Thumbs.db", "desktop.ini")


def content_type(filename):
    kind, _ = mimetypes.guess_type(filename or "")
    return kind or "application/octet-stream"


def may_show_inline(kind):
    return kind.startswith(("video/", "audio/", "image/"))


def is_video(filename):
    return (filename or "").lower().endswith(VIDEO_EXTENSIONS)


def _disposition(filename, inline):
    safe = (filename or "file").replace('"', "").replace("\r", "").replace("\n", "")
    ascii_name = safe.encode("ascii", "ignore").decode() or "file"
    mode = "inline" if inline else "attachment"
    return f"{mode}; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(safe)}"


def _parse_range(header, size):
    """'bytes=START-END' → (start, end), "bad", or None if there is no (usable) range."""
    match = re.fullmatch(r"\s*bytes=(\d*)-(\d*)\s*", header or "")
    if not match or (match.group(1) == "" and match.group(2) == ""):
        return None  # no range, or several ranges: send the whole file
    if match.group(1) == "":  # the last N bytes
        length = int(match.group(2))
        if length == 0:
            return "bad"
        return max(size - length, 0), size - 1
    start = int(match.group(1))
    end = int(match.group(2)) if match.group(2) else size - 1
    if start >= size or end < start:
        return "bad"
    return start, min(end, size - 1)


def _read_part(handle, start, length):
    try:
        handle.seek(start)
        left = length
        while left > 0:
            data = handle.read(min(BLOCK, left))
            if not data:
                break
            left -= len(data)
            yield data
    finally:
        handle.close()


def send_stored_file(request, field_file, filename, size, offset=0):
    """The response for one stored file (field_file = UploadedFile.file), or for one part of it:
    `size` bytes starting at `offset` (one video inside a folder's .zip)."""
    kind = content_type(filename)
    inline = request.GET.get("inline") in ("1", "true", "yes") and may_show_inline(kind)
    wanted = _parse_range(request.headers.get("Range"), size) if size else None

    if wanted == "bad":
        response = HttpResponse(status=416)
        response["Content-Range"] = f"bytes */{size}"
        return response

    if wanted is None:
        start, end, status = 0, size - 1, 200
    else:
        (start, end), status = wanted, 206
    length = max(end - start + 1, 0)

    response = StreamingHttpResponse(
        _read_part(field_file.open("rb"), offset + start, length), status=status, content_type=kind
    )
    response["Content-Length"] = str(length)
    if status == 206:
        response["Content-Range"] = f"bytes {start}-{end}/{size}"
    response["Accept-Ranges"] = "bytes"
    response["Content-Disposition"] = _disposition(filename, inline)
    response["X-Content-Type-Options"] = "nosniff"
    response["Cache-Control"] = "private, max-age=3600"
    return response


# ---------- The videos inside a folder (.zip) ----------


def _visible(name):
    return not name.endswith("/") and not any(h in name for h in HIDDEN_NAMES)


def zip_entries(field_file):
    """The files inside a folder's .zip: [{ name, size, video, playable }], in folder order.
    Returns None if the file is not a readable .zip."""
    handle = field_file.open("rb")
    try:
        with zipfile.ZipFile(handle) as zf:
            entries = []
            for info in zf.infolist():
                if not _visible(info.filename):
                    continue
                entries.append({
                    "name": info.filename,
                    "size": info.file_size,
                    "video": is_video(info.filename),
                    # stored without compression → can be streamed (played) on its own
                    "playable": info.compress_type == zipfile.ZIP_STORED,
                })
            return entries
    except (zipfile.BadZipFile, OSError, ValueError):
        return None
    finally:
        handle.close()


def zip_entry_window(field_file, name):
    """(offset, size) of one file inside the .zip, where its bytes are, or None.
    Only for files stored without compression (every folder this software packs)."""
    handle = field_file.open("rb")
    try:
        with zipfile.ZipFile(handle) as zf:
            try:
                info = zf.getinfo(name)
            except KeyError:
                return None
            if info.compress_type != zipfile.ZIP_STORED or not _visible(info.filename):
                return None
            # The file's local header: 30 bytes + its name + its "extra" field, then the data
            handle.seek(info.header_offset)
            header = handle.read(30)
            if len(header) != 30 or header[:4] != b"PK\x03\x04":
                return None
            name_length = int.from_bytes(header[26:28], "little")
            extra_length = int.from_bytes(header[28:30], "little")
            return info.header_offset + 30 + name_length + extra_length, info.file_size
    except (zipfile.BadZipFile, OSError, ValueError):
        return None
    finally:
        handle.close()


def entry_display_name(name):
    """'Sharma/day 1/clip.mp4' → 'clip.mp4' (for the download's file name)."""
    return posixpath.basename(name) or "file"
