// A reusable form to send EITHER a link OR a file.
// Used by the shooter (raw data) and the editor (edited video).
//
// The user picks "Paste Link" or "Upload File", fills it in, and clicks the button.
// The form checks it, saves the file in the browser's file storage (if it's a file),
// and then calls onSend() with one of these:
//   { type: "link", link: "https://..." }
//   { type: "file", fileId, fileName, fileSize }
//
// Props:
//   onSend      → async function that receives the object above
//   buttonLabel → text on the send button, e.g. "Send Raw Data"
//   linkLabel   → label above the link box
//   fileLabel   → label above the file box
//   countLabel  → (optional) label of a "number" box, e.g. "Number of videos you shot".
//                 When given, a number (1 or more) must be filled in, and it is sent
//                 as videoCount, e.g. { type: "link", link: "...", videoCount: 5 }
//   initial     → (optional) what was sent before, to EDIT it: the form starts filled in
//                 with it. For a file, the old file is kept unless a new one is chosen.
//   onCancel    → (optional) shows a "Cancel" button that calls it (used when editing)
//   sendRawFile → (optional) don't upload the file here: onSend gets the chosen file itself,
//                 { type: "file", file, fileName, fileSize } (file = null keeps the old one).
//                 Used by the client's shoot data, which goes to the Django backend.
//                 It also adds an "Upload Folder" choice: a whole folder (with its folders
//                 inside) → { type: "file", files: [File, ...], folderName, fileName, fileSize }.
//                 Django packs it into one .zip, so it downloads as one file.
//
// Example:
//   <FileOrLinkForm
//     onSend={handleSend}
//     buttonLabel="Send Raw Data"
//     linkLabel="Link to the raw shoot data"
//     fileLabel="Raw shoot file"
//   />
import { useState } from "react";
import { saveFile, formatFileSize } from "../services/fileStorageService";

// true if the text is a web link (starts with http:// or https:// and has no spaces)
function isValidLink(text) {
  return /^https?:\/\/\S+$/.test(text);
}

// The name of a chosen folder (the first part of each file's path inside it)
function folderNameOf(files) {
  const first = files[0];
  return (first && first.webkitRelativePath && first.webkitRelativePath.split("/")[0]) || "folder";
}

function FileOrLinkForm({ onSend, buttonLabel, linkLabel, fileLabel, countLabel, initial, onCancel, sendRawFile }) {
  // When editing, start with what was sent before
  const oldFile = initial && initial.type === "file" ? initial : null; // the file sent before (if any)
  const [mode, setMode] = useState(initial ? initial.type : "link"); // "link" or "file"
  const [count, setCount] = useState(initial && initial.videoCount ? String(initial.videoCount) : "");
  const [link, setLink] = useState(initial && initial.type === "link" ? initial.link : "");
  const [file, setFile] = useState(null);
  const [folderFiles, setFolderFiles] = useState([]); // "Upload Folder": every file in the folder
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Switch between "Paste Link" and "Upload File"
  function changeMode(newMode) {
    setMode(newMode);
    setError("");
  }

  async function handleSend() {
    // Check what was filled in
    if (mode === "link" && !isValidLink(link.trim())) {
      setError("Paste a full link starting with http:// or https://");
      return;
    }
    if (mode === "file" && !file && !oldFile) {
      setError("Choose a file to upload");
      return;
    }
    if (mode === "folder" && folderFiles.length === 0) {
      setError("Choose a folder to upload (it must have at least one file)");
      return;
    }
    // The number must be a whole number, 1 or more (e.g. 5)
    if (countLabel && !/^[1-9][0-9]*$/.test(count.trim())) {
      setError("Enter the number of videos (1 or more)");
      return;
    }

    setSaving(true);

    try {
      let data;
      if (mode === "link") {
        data = { type: "link", link: link.trim() };
      } else if (mode === "folder") {
        const folderName = folderNameOf(folderFiles);
        data = {
          type: "file",
          files: folderFiles,
          folderName: folderName,
          fileName: `${folderName}.zip`,
          fileSize: folderFiles.reduce((total, f) => total + f.size, 0),
        };
      } else if (sendRawFile) {
        // The page sends the file itself (null = keep the file sent before)
        data = file
          ? { type: "file", file: file, fileName: file.name, fileSize: file.size }
          : { type: "file", file: null, fileName: oldFile.fileName, fileSize: oldFile.fileSize };
      } else if (!file) {
        // Editing, and no new file chosen: keep the file that was sent before
        data = { type: "file", fileId: oldFile.fileId, fileName: oldFile.fileName, fileSize: oldFile.fileSize };
      } else {
        const fileId = await saveFile(file); // save the file itself in the browser's file storage
        data = { type: "file", fileId: fileId, fileName: file.name, fileSize: file.size };
      }

      if (countLabel) data.videoCount = Number(count.trim());

      await onSend(data);
    } catch {
      // The upload or the save failed (the message was already shown).
      // Stop "saving" so the user can try again.
    }
    setSaving(false);
  }

  // Style of the two choice buttons (blue when selected)
  function choiceStyle(choice) {
    return (
      "flex-1 px-4 py-2 rounded border " +
      (mode === choice ? "bg-blue-600 text-white border-blue-600" : "border-gray-300 text-gray-700")
    );
  }

  return (
    <div>
      {/* The two choices */}
      <div className="flex gap-2 mb-4">
        <button type="button" onClick={() => changeMode("link")} className={choiceStyle("link")}>
          Paste Link
        </button>
        <button type="button" onClick={() => changeMode("file")} className={choiceStyle("file")}>
          Upload File
        </button>
        {sendRawFile && (
          <button type="button" onClick={() => changeMode("folder")} className={choiceStyle("folder")}>
            Upload Folder
          </button>
        )}
      </div>

      {/* Paste Link */}
      {mode === "link" && (
        <div>
          <label htmlFor="sendLink" className="block text-sm font-medium text-gray-700 mb-1">
            {linkLabel}
          </label>
          <input
            id="sendLink"
            type="text"
            value={link}
            onChange={(e) => {
              setLink(e.target.value);
              setError("");
            }}
            placeholder="e.g. https://drive.google.com/..."
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}

      {/* Upload File */}
      {mode === "file" && (
        <div>
          <label htmlFor="sendFile" className="block text-sm font-medium text-gray-700 mb-1">
            {fileLabel}
          </label>
          {oldFile && !file && (
            <p className="text-sm text-gray-600 mb-2">
              Current file: <strong>{oldFile.fileName}</strong> ({formatFileSize(oldFile.fileSize)}).
              Choose a new file below only if you want to replace it.
            </p>
          )}
          <input
            id="sendFile"
            type="file"
            onChange={(e) => {
              setFile(e.target.files[0] || null);
              setError("");
            }}
            className="w-full border border-gray-300 rounded px-3 py-2"
          />
          {file && (
            <p className="text-sm text-gray-500 mt-1">
              {file.name} ({formatFileSize(file.size)})
            </p>
          )}
        </div>
      )}

      {/* Upload Folder (a whole folder, with the folders inside it) */}
      {mode === "folder" && (
        <div>
          <label htmlFor="sendFolder" className="block text-sm font-medium text-gray-700 mb-1">
            {fileLabel.replace(/file$/i, "folder")}
          </label>
          <input
            id="sendFolder"
            type="file"
            multiple
            webkitdirectory=""
            directory=""
            onChange={(e) => {
              setFolderFiles(Array.from(e.target.files || []));
              setError("");
            }}
            className="w-full border border-gray-300 rounded px-3 py-2"
          />
          {folderFiles.length > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              📁 {folderNameOf(folderFiles)}: {folderFiles.length} {folderFiles.length === 1 ? "file" : "files"} (
              {formatFileSize(folderFiles.reduce((total, f) => total + f.size, 0))})
            </p>
          )}
          <p className="text-xs text-gray-500 mt-1">It is sent as one .zip file that downloads in one click.</p>
        </div>
      )}

      {/* Number of videos (only when countLabel is given, e.g. for the shooter) */}
      {countLabel && (
        <div className="mt-4">
          <label htmlFor="sendCount" className="block text-sm font-medium text-gray-700 mb-1">
            {countLabel}
          </label>
          <input
            id="sendCount"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={count}
            onChange={(e) => {
              setCount(e.target.value);
              setError("");
            }}
            placeholder="e.g. 5"
            className="w-40 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-500 mt-1">The editor will see this number as the work to do.</p>
        </div>
      )}

      {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

      <button
        type="button"
        onClick={handleSend}
        disabled={saving}
        className="mt-6 w-full px-5 py-3 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
      >
        {saving ? "Sending..." : buttonLabel}
      </button>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="mt-2 w-full px-5 py-2 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
      )}
    </div>
  );
}

export default FileOrLinkForm;
