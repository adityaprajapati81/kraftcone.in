// Shows the RAW DATA so the editor can SEE it, not only download it:
//   - an uploaded video (saved in PostgreSQL by Django) → a video player + Download
//   - a folder (sent as one .zip)                         → every video inside it, each with its
//                                                           own player and Download, + Download folder
//   - another uploaded file                               → Download
//   - a Google Drive file link or a YouTube link          → a preview player + Open
//   - any other link (e.g. a Drive folder)                → Open raw data
//
// "material" is the raw data, as saved by the shooter or the client:
//   { type: "link", link, videoCount }
//   { type: "file", source: "django", shootDataId, fileName, fileSize, downloadKey?, videoCount }
//   (very old raw data: { type: "file", fileId, fileName, fileSize } saved in PHP)
//
// Videos are streamed from Django ("Range" requests): they start at once, and the editor can
// jump to any minute without downloading the whole file first.
//
// Example:  <RawDataView material={team.rawData} />
import { useEffect, useState } from "react";

import { downloadFile, formatFileSize } from "../services/fileStorageService";
import {
  shootDataFileUrl,
  shootDataPlayUrl,
  getFolderEntries,
  folderEntryUrl,
} from "../services/shootDataService";

const VIDEO_FILE = /\.(mp4|m4v|mov|webm|mkv|ogv)$/i;

const buttonStyle =
  "inline-flex items-center gap-1 px-3 py-1.5 rounded border border-blue-600 text-blue-700 text-sm hover:bg-blue-50 whitespace-nowrap";

// A link that can be shown in the page: Google Drive FILE links and YouTube links
function embedUrl(link) {
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "drive.google.com") {
      const fromPath = url.pathname.match(/\/file\/d\/([^/]+)/);
      const id = fromPath ? fromPath[1] : url.searchParams.get("id");
      // Drive FOLDERS can't be shown in a player: only files
      if (id && !url.pathname.includes("/folders/")) return `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`;
    }
    if (host === "youtu.be") return `https://www.youtube.com/embed/${encodeURIComponent(url.pathname.slice(1))}`;
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      const shorts = url.pathname.match(/^\/(shorts|embed)\/([^/]+)/);
      if (shorts) return `https://www.youtube.com/embed/${encodeURIComponent(shorts[2])}`;
    }
  } catch {
    // not a valid address: just show the link
  }
  return "";
}

function FileLine({ name, size, icon = "📁" }) {
  return (
    <div className="text-sm text-gray-700 break-all">
      {icon} {name} {size ? <span className="text-gray-500">({formatFileSize(size)})</span> : null}
    </div>
  );
}

function DownloadButton({ material, label = "⬇ Download" }) {
  if (material.source === "django") {
    return (
      <a href={shootDataFileUrl(material)} download={material.fileName} className={buttonStyle}>
        {label}
      </a>
    );
  }
  return (
    <button type="button" onClick={() => downloadFile(material.fileId, material.fileName)} className={buttonStyle}>
      {label}
    </button>
  );
}

// A video player for one address. If the browser can't play the format (e.g. some .mov or
// .mkv files), it says so: the file can still be downloaded.
function Player({ src, testId = "raw-video" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (failed) {
    return (
      <div className="rounded bg-gray-100 text-gray-600 text-sm p-4">
        This video can't be played in the browser (its format isn't supported here). Download it to
        watch and edit it.
      </div>
    );
  }
  return (
    <video
      key={src}
      controls
      playsInline
      preload="metadata"
      src={src}
      onError={() => setFailed(true)}
      className="w-full max-h-[480px] rounded bg-black"
      data-testid={testId}
    >
      Your browser can't play this video. Please download it.
    </video>
  );
}

function VideoPlayer({ material }) {
  return (
    <div>
      <Player src={shootDataPlayUrl(material)} />
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
        <FileLine name={material.fileName} size={material.fileSize} icon="🎬" />
        <DownloadButton material={material} />
      </div>
    </div>
  );
}

// "Sharma day 1/cam A/clip.mp4" → "cam A/clip.mp4" (the folder's own name is shown above)
function shortName(name, folderPrefix) {
  return folderPrefix && name.startsWith(folderPrefix) ? name.slice(folderPrefix.length) : name;
}

// The folder name every file starts with ("Sharma day 1/"), or ""
function commonFolder(entries) {
  if (entries.length === 0) return "";
  const first = entries[0].name.split("/")[0] + "/";
  return entries.every((e) => e.name.startsWith(first)) && entries.some((e) => e.name.includes("/")) ? first : "";
}

// A FOLDER (one .zip): every video inside it, each playable on its own
function FolderView({ material }) {
  const [state, setState] = useState({ loading: true, error: "", entries: [] });
  const [open, setOpen] = useState(""); // the video playing now (its name in the folder)

  useEffect(() => {
    let stop = false;
    setState({ loading: true, error: "", entries: [] });
    getFolderEntries(material)
      .then((data) => {
        if (stop) return;
        setState({ loading: false, error: "", entries: data.entries || [] });
        const firstVideo = (data.entries || []).find((e) => e.video && e.playable);
        setOpen(firstVideo ? firstVideo.name : "");
      })
      .catch((err) => !stop && setState({ loading: false, error: err.message, entries: [] }));
    return () => {
      stop = true;
    };
  }, [material.shootDataId, material.fileName, material.downloadKey]);

  const { loading, error, entries } = state;
  const prefix = commonFolder(entries);
  const videos = entries.filter((e) => e.video);
  const others = entries.filter((e) => !e.video);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <FileLine name={material.fileName.replace(/\.zip$/i, "")} size={material.fileSize} />
          <p className="text-xs text-gray-500 mt-0.5">
            {loading
              ? "Opening the folder…"
              : `A folder with ${videos.length} ${videos.length === 1 ? "video" : "videos"}` +
                (others.length ? ` and ${others.length} other ${others.length === 1 ? "file" : "files"}` : "")}
          </p>
        </div>
        <DownloadButton material={material} label="⬇ Download whole folder (.zip)" />
      </div>

      {error && (
        <p className="text-sm text-gray-600 bg-gray-100 rounded p-3">
          The videos of this folder can't be shown here ({error}). Download the folder to see them.
        </p>
      )}

      {videos.length > 0 && (
        <ul className="space-y-2" data-testid="folder-videos">
          {videos.map((entry) => {
            const isOpen = open === entry.name;
            return (
              <li key={entry.name} className={`rounded border ${isOpen ? "border-blue-300" : "border-gray-200"} p-2`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <FileLine name={shortName(entry.name, prefix)} size={entry.size} icon="🎬" />
                  <div className="flex gap-2">
                    {entry.playable && (
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? "" : entry.name)}
                        className={`${buttonStyle} ${isOpen ? "bg-blue-600 text-white hover:bg-blue-700" : ""}`}
                      >
                        {isOpen ? "Hide" : "▶ Play"}
                      </button>
                    )}
                    <a href={folderEntryUrl(material, entry.name)} className={buttonStyle} download>
                      ⬇ Download
                    </a>
                  </div>
                </div>
                {isOpen && (
                  <div className="mt-2">
                    <Player src={folderEntryUrl(material, entry.name, true)} testId="folder-video" />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {others.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-gray-600">Other files in the folder ({others.length})</summary>
          <ul className="mt-2 space-y-1">
            {others.map((entry) => (
              <li key={entry.name} className="flex flex-wrap items-center justify-between gap-2">
                <FileLine name={shortName(entry.name, prefix)} size={entry.size} icon="📄" />
                {entry.playable && (
                  <a href={folderEntryUrl(material, entry.name)} className={buttonStyle} download>
                    ⬇ Download
                  </a>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// What kind of link it is, in plain words (shown above the link)
function linkKind(link) {
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "drive.google.com" && url.pathname.includes("/folders/")) return "folder";
    if (host === "drive.google.com" || host === "docs.google.com") return "drive";
    if (host === "youtu.be" || host.endsWith("youtube.com")) return "youtube";
    if (host.endsWith("dropbox.com")) return "dropbox";
    if (host === "we.tl" || host.endsWith("wetransfer.com")) return "wetransfer";
  } catch {
    // not a valid address
  }
  return "other";
}

const LINK_LABEL = {
  folder: "📂 Google Drive folder: open it to see and download all the videos.",
  drive: "🎬 Google Drive video",
  youtube: "▶ YouTube video",
  dropbox: "📦 Dropbox link: open it to see and download the videos.",
  wetransfer: "📦 WeTransfer link: open it to download the videos (these links expire after a few days).",
  other: "🔗 Link to the raw data: open it to see the videos.",
};

// The raw data is a LINK the shooter pasted (e.g. Google Drive): show it, open it, copy it,
// and play it here when the site allows it (Google Drive file links, YouTube).
function LinkView({ link }) {
  const [copied, setCopied] = useState(false);
  const embed = embedUrl(link);
  const kind = linkKind(link);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt("Copy the link:", link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div data-testid="raw-link">
      {embed && (
        <>
          <iframe
            src={embed}
            title="Raw data preview"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="w-full aspect-video rounded bg-black"
          />
          <p className="text-xs text-gray-500 mt-1 mb-3">
            If the preview asks you to sign in or says you need access, use "Open raw data". The
            shooter can also share the link as "Anyone with the link".
          </p>
        </>
      )}
      <p className="text-sm text-gray-700 mb-1">{LINK_LABEL[kind]}</p>
      <a href={link} target="_blank" rel="noreferrer" className="block text-blue-600 hover:underline break-all text-sm">
        {link}
      </a>
      <div className="flex flex-wrap gap-2 mt-2">
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="inline-block px-3 py-1.5 rounded bg-blue-600 text-white text-sm hover:bg-blue-700"
        >
          Open raw data ↗
        </a>
        <button type="button" onClick={copy} className={buttonStyle}>
          {copied ? "✓ Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}

function RawDataView({ material }) {
  if (!material) return null;

  if (material.type === "link") {
    return <LinkView link={material.link} />;
  }

  const name = material.fileName || "";

  // An uploaded video saved in Django (PostgreSQL): play it here
  if (material.source === "django" && VIDEO_FILE.test(name)) {
    return <VideoPlayer material={material} />;
  }

  // A folder saved in Django: show every video inside it
  if (material.source === "django" && /\.zip$/i.test(name)) {
    return <FolderView material={material} />;
  }

  // Another file: download it
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <FileLine name={name} size={material.fileSize} />
      <DownloadButton material={material} />
    </div>
  );
}

export default RawDataView;
