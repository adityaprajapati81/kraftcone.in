// STEP 4 (client side): The client books the shoot date and time.
//
// The client opens a private link like  /book/abc123xyz
// This page has NO admin sidebar, because the client sees it.
//
// How it works:
//   1. The client picks a day on the calendar.
//      Greyed out (not clickable): past days, and days with no free slot left.
//   2. The client picks a time slot.
//      Greyed out: slots that already started today, and slots ANOTHER client booked.
//   3. "Confirm Booking" saves it, blocks the slot for everyone else,
//      and sends a notification to the admin.
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import Calendar from "../components/Calendar";
import ClientPageFrame from "../components/ClientPageFrame";
import { getClientById, updateClient } from "../services/clientService";
import {
  TIME_SLOTS,
  getBookingByToken,
  getBookings,
  bookSlot,
  isSlotInPast,
  formatDate,
  getSlotLabel,
} from "../services/scheduleService";
import { addNotification } from "../services/notificationService";

function ClientSchedulePage() {
  const { token } = useParams(); // the code from the link

  const [booking, setBooking] = useState(null);
  const [client, setClient] = useState(null);
  const [allBookings, setAllBookings] = useState([]); // used to grey out taken slots
  const [loading, setLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [token]);

  async function loadData() {
    const found = await getBookingByToken(token);
    setBooking(found || null);
    if (found) {
      setClient(await getClientById(found.clientId));
    }
    setAllBookings(await getBookings());
    setLoading(false);
  }

  // true if another client already booked this date + slot
  function isTaken(dateKey, slotId) {
    return allBookings.some(
      (b) => b.status === "Booked" && b.date === dateKey && b.slotId === slotId
    );
  }

  // true if this slot can't be picked (past, or taken by someone else)
  function isSlotUnavailable(dateKey, slot) {
    return isSlotInPast(dateKey, slot) || isTaken(dateKey, slot.id);
  }

  // A day is greyed out if NONE of its slots can be picked
  function isDateDisabled(dateKey) {
    return TIME_SLOTS.every((slot) => isSlotUnavailable(dateKey, slot));
  }

  function handleSelectDate(dateKey) {
    setSelectedDate(dateKey);
    setSelectedSlot(""); // a new day means the slot must be picked again
    setError("");
  }

  async function handleConfirm() {
    if (selectedDate === "" || selectedSlot === "") {
      setError("Please pick a date and a time slot");
      return;
    }

    setSaving(true);
    try {
      const success = await bookSlot(token, selectedDate, selectedSlot);

      if (!success) {
        // Someone else booked it a moment ago
        setSaving(false);
        setError("Sorry, this slot was just booked by someone else. Please pick another one.");
        setSelectedSlot("");
        loadData(); // refresh so the slot shows as booked
        return;
      }

      const when = `${formatDate(selectedDate)}, ${getSlotLabel(selectedSlot)}`;
      await updateClient(booking.clientId, { status: "Shoot Scheduled" });
      await addNotification(`${client.businessName} booked the shoot for ${when}.`, "/schedule");
    } catch {
      // It didn't work (the message was already shown): let the user try again
      setSaving(false);
      return;
    }
    setSaving(false);

    loadData(); // reload so the page shows the confirmation
  }

  // ----- What is shown on screen -----

  if (loading) {
    return <ClientPageFrame>Loading...</ClientPageFrame>;
  }

  if (!booking || !client) {
    return (
      <ClientPageFrame>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Link not valid</h2>
        <p className="text-gray-600">
          This booking link is not valid or has expired. Please contact us for a new link.
        </p>
      </ClientPageFrame>
    );
  }

  // Already booked: show the confirmation
  if (booking.status === "Booked") {
    return (
      <ClientPageFrame>
        <p className="text-sm text-gray-500">Shoot booking for</p>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>
        <div className="bg-green-50 text-green-800 rounded p-4">
          <div className="font-medium mb-1">✓ Your shoot is booked</div>
          <div>{formatDate(booking.date)}</div>
          <div>{getSlotLabel(booking.slotId)}</div>
        </div>
        <p className="text-sm text-gray-500 mt-4">
          To change the date, please contact us.
        </p>
      </ClientPageFrame>
    );
  }

  return (
    <ClientPageFrame>
      <p className="text-sm text-gray-500">Book your shoot</p>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{client.businessName}</h2>

      {/* 1. Pick a date */}
      <h3 className="font-semibold text-gray-700 mb-2">1. Pick a date</h3>
      <Calendar
        selectedDate={selectedDate}
        onSelectDate={handleSelectDate}
        isDateDisabled={isDateDisabled}
      />

      {/* 2. Pick a time slot (only after a date is picked) */}
      {selectedDate !== "" && (
        <div className="mt-6">
          <h3 className="font-semibold text-gray-700 mb-2">
            2. Pick a time on {formatDate(selectedDate)}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TIME_SLOTS.map((slot) => {
              const taken = isTaken(selectedDate, slot.id);
              const past = isSlotInPast(selectedDate, slot);
              const disabled = taken || past;
              const selected = selectedSlot === slot.id;

              let style = "border-gray-300 hover:border-blue-500 hover:bg-blue-50";
              if (disabled) style = "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed";
              if (selected) style = "border-blue-600 bg-blue-600 text-white";

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setSelectedSlot(slot.id);
                    setError("");
                  }}
                  className={`border rounded px-4 py-3 text-left ${style}`}
                >
                  <div>{slot.label}</div>
                  {taken && <div className="text-xs">Already booked</div>}
                  {!taken && past && <div className="text-xs">Time has passed</div>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && <p className="text-red-500 text-sm mt-4">{error}</p>}

      {/* 3. Confirm */}
      <button
        onClick={handleConfirm}
        disabled={saving}
        className="mt-6 w-full px-5 py-3 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
      >
        {saving ? "Booking..." : "Confirm Booking"}
      </button>
    </ClientPageFrame>
  );
}

export default ClientSchedulePage;
