// The details of ONE editing job, the same on the Editor's tab (/editors) and on the
// job page (/edit/<code>): who it's for, the shoot date, the plan, the client's feedback
// for a re-edit, and the RAW DATA (video player, folder of videos, or link: RawDataView).
//
// The buttons below it (Work Completed, Send Edited File or Link) are added by each page.
//
// Example:
//   <EditorJobDetails editorName="Dharani" client={client} booking={booking} plan={plan}
//                     job={job} rawData={team.rawData} />
import RawDataView from "./RawDataView";
import VideoCount from "./VideoCount";
import { formatDate, getSlotLabel } from "../services/scheduleService";
import { getReEditNote } from "../services/editorService";

function EditorJobDetails({ editorName, client, booking, plan, job, rawData }) {
  return (
    <>
      <p className="text-sm text-gray-500">
        {editorName ? `Hello ${editorName}, please edit the video for` : "Edit the video for"}
      </p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client ? client.businessName : "Client"}</h2>

      <div className="space-y-4 mb-6">
        {booking && (
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase">Shoot Date</h3>
            <p className="text-gray-800">
              {formatDate(booking.date)}, {getSlotLabel(booking.slotId)}
            </p>
          </div>
        )}

        {plan && plan.link && (
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase">Plan</h3>
            <a href={plan.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline break-all">
              {plan.link}
            </a>
          </div>
        )}

        {/* Re-edit: what the client said about the last version */}
        {job.status === "Sent to Editor" && getReEditNote(job) && (
          <div className="bg-orange-50 rounded p-4">
            <h3 className="text-sm font-semibold text-orange-800 uppercase mb-1">Re-edit: client feedback</h3>
            <p className="text-orange-900 whitespace-pre-line">{getReEditNote(job)}</p>
          </div>
        )}

        {/* The raw data to edit */}
        <div className="bg-blue-50 rounded p-4" data-testid="raw-data-box">
          <h3 className="text-sm font-semibold text-blue-800 uppercase mb-1">Raw Data</h3>
          <VideoCount rawData={rawData} />
          {rawData ? (
            <div className="bg-white rounded p-3 mt-2">
              <RawDataView material={rawData} />
            </div>
          ) : (
            <p className="text-gray-500 text-sm">
              The raw data isn't available yet. Ask the admin to check that it was sent with this job.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default EditorJobDetails;
