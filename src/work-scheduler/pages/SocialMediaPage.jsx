// STEP 10 (admin only): Social Media.
//
// Every video the client APPROVED (Step 9) shows up here under "Ready to Post".
// The admin posts it on social media, then on this page:
//   1. ticks the platforms it was posted on (Instagram, Facebook, ...)
//   2. pastes the link to each post (optional)
//   3. clicks "Mark as Posted"
// Only then is the work COMPLETED, and it shows on the Dashboard.
//
// Later, the admin can post the same video on more platforms: "+ Add platform"
// in the "Posted" list adds them to the list (the work stays completed).
// A wrong link can be fixed with "Edit", and a platform ticked by mistake removed
// with "Remove" (the last platform can't be removed).
//
// The admin can give a video to a SOCIAL MEDIA team member ("Assigned to"). That
// person logs in and sees this tab with ONLY the videos given to them (the server only
// sends those), and marks them as posted.
//
// To change the list of platforms, edit SOCIAL_PLATFORMS in services/editorService.js.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import SentMaterial from "../components/SentMaterial";
import { getClients, updateClient } from "../services/clientService";
import {
  getJobs,
  getLatestVideoReview,
  isWorkCompleted,
  markPostedOnSocialMedia,
  addSocialPosts,
  updateSocialPostLink,
  removeSocialPost,
  assignSocialPerson,
  SOCIAL_PLATFORMS,
} from "../services/editorService";
import { addNotification } from "../services/notificationService";
import { getMyRole, getLoggedInAccount } from "../services/authService";
import { getMembersWithRole } from "../services/teamMemberService";

// true if the text is a web link (starts with http:// or https:// and has no spaces)
function isValidLink(text) {
  return /^https?:\/\/\S+$/.test(text);
}

function SocialMediaPage() {
  const [readyRows, setReadyRows] = useState([]); // approved, not posted yet
  const [postedRows, setPostedRows] = useState([]); // already posted
  const [addingId, setAddingId] = useState(null); // the posted job whose "Add platform" form is open
  const [socialPeople, setSocialPeople] = useState([]); // the team's social media people (admin only)
  const isAdmin = getMyRole() === "admin";
  const myName = (getLoggedInAccount()?.user || {}).name;

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const jobs = await getJobs(); // a social media person only gets the videos given to them
    const clients = await getClients();
    if (isAdmin) setSocialPeople(await getMembersWithRole("social"));

    const rows = jobs
      .map((job) => ({ job: job, client: clients.find((c) => c.id === job.clientId) }))
      .filter((row) => row.client); // skip rows whose client was deleted

    setReadyRows(
      rows
        .filter((row) => row.job.status === "Video Approved")
        .sort((a, b) => getLatestVideoReview(b.job).date.localeCompare(getLatestVideoReview(a.job).date))
    );
    setPostedRows(
      rows
        .filter((row) => isWorkCompleted(row.job))
        .sort((a, b) => b.job.postedAt.localeCompare(a.job.postedAt))
    );
  }

  // The admin picks who posts this video
  async function handleAssign(row, userId) {
    await assignSocialPerson(row.job.id, userId);
    const person = socialPeople.find((p) => p.id === Number(userId));
    if (person) {
      await addNotification(`The video for ${row.client.businessName} was given to ${person.name} to post.`, "/social-media");
    }
    loadData();
  }

  // Called by <PostForm> when the admin clicks "Mark as Posted"
  async function handlePosted(row, posts) {
    await markPostedOnSocialMedia(row.job.id, posts);
    await updateClient(row.client.id, { status: "Completed" });
    const platforms = posts.map((post) => post.platform).join(", ");
    const who = isAdmin ? "" : ` by ${myName}`;
    await addNotification(
      `The video for ${row.client.businessName} was posted on ${platforms}${who}. Work completed!`,
      "/dashboard"
    );
    loadData(); // refresh: the row moves to "Posted"
  }

  // Called by the "+ Add platform" form of a posted video
  async function handleAddPlatforms(row, posts) {
    await addSocialPosts(row.job.id, posts);
    const platforms = posts.map((post) => post.platform).join(", ");
    await addNotification(`The video for ${row.client.businessName} was also posted on ${platforms}.`, "/dashboard");
    setAddingId(null); // close the form
    loadData(); // refresh the list of platforms
  }

  // "Edit" on a posted platform: save its new link ("" = no link)
  async function handleEditLink(row, platform, link) {
    await updateSocialPostLink(row.job.id, platform, link);
    await addNotification(`The ${platform} link for ${row.client.businessName} was changed.`, "/dashboard");
    loadData();
  }

  // "Remove" on a posted platform (ticked by mistake)
  async function handleRemovePlatform(row, platform) {
    if (!window.confirm(`Remove ${platform} from ${row.client.businessName}'s posts?`)) return;
    await removeSocialPost(row.job.id, platform);
    loadData();
  }

  // The platforms a posted video is NOT on yet (the ones that can still be added)
  function remainingPlatforms(job) {
    const done = (job.socialPosts || []).map((post) => post.platform);
    return SOCIAL_PLATFORMS.filter((platform) => !done.includes(platform));
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Social Media</h2>
        <p className="text-gray-500">
          {isAdmin
            ? "Step 10: Post the videos the client approved (or give them to a social media person), then mark them as posted."
            : `Hello ${myName}! These are the approved videos given to you. Post them, then mark them as posted.`}
        </p>
      </div>

      {/* ===== Ready to post ===== */}
      <h3 className="font-semibold text-gray-700 mb-2">Ready to Post</h3>
      <div className="bg-white rounded-lg shadow overflow-x-auto mb-8">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Approved Video</th>
              {isAdmin && <th className="px-4 py-3">Assigned to</th>}
              <th className="px-4 py-3">Posted On (tick + paste the link)</th>
            </tr>
          </thead>
          <tbody>
            {readyRows.map((row) => (
              <tr key={row.job.id} className="border-t border-gray-100 align-top">
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-800">{row.client.businessName}</div>
                  <div className="text-xs text-gray-500">
                    Approved {new Date(getLatestVideoReview(row.job).date).toLocaleDateString("en-IN")}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm max-w-xs">
                  <SentMaterial material={row.job.editedVideo} />
                </td>
                {isAdmin && (
                  <td className="px-4 py-3 text-sm">
                    {socialPeople.length === 0 ? (
                      <Link to="/team" className="text-blue-600 hover:underline">
                        Add a social media person on the Team tab
                      </Link>
                    ) : (
                      <select
                        value={row.job.socialUserId || ""}
                        onChange={(e) => handleAssign(row, e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 bg-white"
                      >
                        <option value="">Me (admin)</option>
                        {socialPeople.map((person) => (
                          <option key={person.id} value={person.id}>
                            {person.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                )}
                <td className="px-4 py-3 text-sm">
                  <PostForm onPosted={(posts) => handlePosted(row, posts)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {readyRows.length === 0 && (
          <p className="text-center text-gray-500 py-10">
            {!isAdmin ? "No videos to post right now. When the admin gives you a video, it will show up here." : <>
            No videos to post. A video shows up here when the client approves it on the{" "}
            <Link to="/videos" className="text-blue-600 hover:underline">
              Edited Videos
            </Link>{" "}
            link.
            </>}
          </p>
        )}
      </div>

      {/* ===== Already posted ===== */}
      <h3 className="font-semibold text-gray-700 mb-2">Posted</h3>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Posted On</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {postedRows.map((row) => (
              <tr key={row.job.id} className="border-t border-gray-100 align-top">
                <td className="px-4 py-3 font-medium text-gray-800">✓ {row.client.businessName}</td>
                <td className="px-4 py-3 text-sm">
                  <EditablePosts
                    posts={row.job.socialPosts}
                    onSaveLink={(platform, link) => handleEditLink(row, platform, link)}
                    onRemove={(platform) => handleRemovePlatform(row, platform)}
                  />

                  {/* Post the same video on more platforms */}
                  {addingId === row.job.id ? (
                    <div className="mt-3 p-3 border border-gray-200 rounded bg-gray-50">
                      <div className="text-xs font-semibold text-gray-600 mb-2">Also posted on:</div>
                      <PostForm
                        platforms={remainingPlatforms(row.job)}
                        buttonLabel="Add Platforms"
                        confirmText="Add"
                        onPosted={(posts) => handleAddPlatforms(row, posts)}
                        onCancel={() => setAddingId(null)}
                      />
                    </div>
                  ) : (
                    remainingPlatforms(row.job).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAddingId(row.job.id)}
                        className="mt-2 text-xs text-blue-600 hover:underline"
                      >
                        + Add platform
                      </button>
                    )
                  )}
                </td>
                <td className="px-4 py-3 text-sm whitespace-nowrap">
                  {new Date(row.job.postedAt).toLocaleDateString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {postedRows.length === 0 && (
          <p className="text-center text-gray-500 py-6">Nothing posted yet.</p>
        )}
      </div>

      {postedRows.length > 0 && (
        <Link to="/dashboard" className="inline-block mt-3 text-sm text-blue-600 hover:underline">
          See completed work on the Dashboard →
        </Link>
      )}
    </div>
  );
}

// The form to tick platforms and paste links. Used in two places:
//   - each "Ready to Post" row: all platforms, button "Mark as Posted"
//   - "+ Add platform" of a posted video: only the platforms it isn't on yet
// Props:
//   onPosted    → async function that receives [{ platform, link }, ...]
//   platforms   → (optional) the platforms to show (default: all of SOCIAL_PLATFORMS)
//   buttonLabel → (optional) text on the button (default: "Mark as Posted")
//   confirmText → (optional) first word of the "are you sure" question (default: "Mark as posted")
//   onCancel    → (optional) shows a "Cancel" button that calls it
function PostForm({
  onPosted,
  platforms: shownPlatforms = SOCIAL_PLATFORMS,
  buttonLabel = "Mark as Posted",
  confirmText = "Mark as posted",
  onCancel,
}) {
  // The ticked platforms and their links, e.g. { Instagram: "https://...", Facebook: "" }
  const [links, setLinks] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function togglePlatform(platform) {
    const next = { ...links };
    if (platform in next) delete next[platform];
    else next[platform] = "";
    setLinks(next);
    setError("");
  }

  async function handleSubmit() {
    const platforms = shownPlatforms.filter((platform) => platform in links);
    if (platforms.length === 0) {
      setError("Tick at least one platform");
      return;
    }
    const posts = platforms.map((platform) => ({ platform: platform, link: links[platform].trim() }));
    const badLink = posts.find((post) => post.link !== "" && !isValidLink(post.link));
    if (badLink) {
      setError(`The ${badLink.platform} link must start with http:// or https://`);
      return;
    }
    if (!window.confirm(`${confirmText} on ${platforms.join(", ")}?`)) return;

    setSaving(true);
    try {
      await onPosted(posts);
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
    }
  }

  return (
    <div className="min-w-72">
      {shownPlatforms.map((platform) => (
        <div key={platform} className="mb-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={platform in links} onChange={() => togglePlatform(platform)} />
            {platform}
          </label>
          {platform in links && (
            <input
              type="text"
              value={links[platform]}
              onChange={(e) => {
                setLinks({ ...links, [platform]: e.target.value });
                setError("");
              }}
              placeholder={`Link to the ${platform} post (optional)`}
              className="block w-full mt-1 mb-2 border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}
        </div>
      ))}

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}

      <div className="flex gap-2 mt-2">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="px-3 py-1 rounded bg-pink-600 text-white hover:bg-pink-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : buttonLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1 rounded border border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

// The platforms of a posted video, each with "Edit" (change its link) and "Remove".
// "Remove" isn't shown when only one platform is left.
function EditablePosts({ posts, onSaveLink, onRemove }) {
  const [editingPlatform, setEditingPlatform] = useState(null); // the platform being edited
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  function startEdit(post) {
    setEditingPlatform(post.platform);
    setLink(post.link || "");
    setError("");
  }

  async function save() {
    const newLink = link.trim();
    if (newLink !== "" && !isValidLink(newLink)) {
      setError("The link must start with http:// or https://");
      return;
    }
    await onSaveLink(editingPlatform, newLink);
    setEditingPlatform(null);
  }

  return (
    <ul className="space-y-1">
      {(posts || []).map((post) => (
        <li key={post.platform}>
          {editingPlatform === post.platform ? (
            <div className="p-2 border border-gray-200 rounded bg-gray-50">
              <div className="text-xs font-semibold text-gray-600 mb-1">{post.platform} link:</div>
              <input
                type="text"
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  setError("");
                }}
                placeholder={`Link to the ${post.platform} post (optional)`}
                className="block w-full border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={save} className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPlatform(null)}
                  className="px-3 py-1 rounded border border-gray-300 text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              {post.link ? (
                <a href={post.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                  {post.platform} ↗
                </a>
              ) : (
                <span>{post.platform}</span>
              )}
              <button type="button" onClick={() => startEdit(post)} className="text-xs text-gray-500 hover:text-blue-600">
                ✏️ Edit
              </button>
              {posts.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(post.platform)}
                  className="text-xs text-gray-500 hover:text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default SocialMediaPage;
