// A small badge with the number of videos the shooter sent, e.g. "🎬 5 videos to edit".
// Shows nothing if the shooter didn't send a number (raw data sent before this was added).
//
// Example:  <VideoCount rawData={team.rawData} />
import { formatVideoCount } from "../services/teamService";

function VideoCount({ rawData }) {
  const text = formatVideoCount(rawData);
  if (!text) return null;

  return (
    <div className="my-1">
      <span className="inline-block px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-sm font-semibold">
        🎬 {text} to edit
      </span>
    </div>
  );
}

export default VideoCount;
