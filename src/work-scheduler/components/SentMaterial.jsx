// Shows a link or a file that was sent (raw data or edited video):
//   - a link → shown as a clickable link
//   - a file → file name, size and a Download button
//
// "material" is one of:
//   { type: "link", link: "https://..." }
//   { type: "file", fileId, fileName, fileSize }
//
// Example:  <SentMaterial material={job.editedVideo} />
import { downloadFile, formatFileSize } from "../services/fileStorageService";
import { shootDataFileUrl } from "../services/shootDataService";

function SentMaterial({ material }) {
  if (material.type === "link") {
    return (
      <a
        href={material.link}
        target="_blank"
        rel="noreferrer"
        className="text-blue-600 hover:underline break-all"
      >
        {material.link}
      </a>
    );
  }

  return (
    <div>
      <div className="break-all">
        📁 {material.fileName}{" "}
        <span className="text-gray-500">({formatFileSize(material.fileSize)})</span>
      </div>
      {material.source === "django" ? (
        // Saved in the Django backend (raw data or edited video). A folder was packed into one .zip.
        <a
          href={shootDataFileUrl(material)}
          download={material.fileName}
          className="inline-flex items-center gap-1 mt-1 px-3 py-1 rounded border border-blue-600 text-blue-600 text-sm hover:bg-blue-50"
        >
          ⬇ {/\.zip$/i.test(material.fileName || "") ? "Download folder (.zip)" : "Download"}
        </a>
      ) : (
        <button
          onClick={() => downloadFile(material.fileId, material.fileName)}
          className="text-blue-600 hover:underline"
        >
          Download
        </button>
      )}
    </div>
  );
}

export default SentMaterial;
