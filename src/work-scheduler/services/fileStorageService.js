// Uploaded FILES (raw shoot videos and edited videos).
//
//   saveFile(file)              → uploads the file to the server, returns its id
//   downloadFile(id, fileName)  → downloads the file again (from any device)
//   deleteFile(id)              → deletes a file that is no longer needed
//
// The files are saved on Hostinger (api/uploads/). Only people who may see the work
// a file belongs to can download it.
import { request, fileDownloadUrl } from "./api";

// Upload a file and return its id
export async function saveFile(file) {
  const form = new FormData();
  form.append("file", file);
  const saved = await request("POST", "/files", form);
  return saved.fileId;
}

// Download a saved file to the computer, with its original name
export function downloadFile(id, fileName) {
  const link = document.createElement("a");
  link.href = fileDownloadUrl(id);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// Delete a saved file (e.g. the old one after sending a new version)
export async function deleteFile(id) {
  try {
    await request("DELETE", `/files/${id}`, undefined, { quiet: true });
  } catch {
    // If it can't be deleted it just stays on the server: nothing else breaks
  }
}

// Turn a size in bytes into readable text, e.g. 15728640 → "15.0 MB"
export function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}
