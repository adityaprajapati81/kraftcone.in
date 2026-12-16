// A simple month calendar. The user clicks a day to pick it.
//
// Props:
//   selectedDate   → the picked day as "YYYY-MM-DD" (or "" if none)
//   onSelectDate   → function called with "YYYY-MM-DD" when a day is clicked
//   isDateDisabled → function that gets "YYYY-MM-DD" and returns true
//                    if that day must be greyed out (not clickable)
//
// Example:
//   <Calendar
//     selectedDate={date}
//     onSelectDate={setDate}
//     isDateDisabled={(dateKey) => dateKey < todayKey}
//   />
import { useState } from "react";
import { toDateKey } from "../services/scheduleService";

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Calendar({ selectedDate, onSelectDate, isDateDisabled }) {
  const today = new Date();

  // The month being shown (starts with the current month)
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0 = January

  const monthName = new Date(year, month, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  // Can't go back before the current month
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

  function goToPreviousMonth() {
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  }

  function goToNextMonth() {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  }

  // Build the list of boxes for the grid:
  // empty boxes before day 1 (so day 1 is under the right weekday), then the days
  const firstWeekDay = new Date(year, month, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const boxes = [];
  for (let i = 0; i < firstWeekDay; i++) {
    boxes.push(null); // empty box
  }
  for (let day = 1; day <= daysInMonth; day++) {
    boxes.push(day);
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      {/* Month name and arrows */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={goToPreviousMonth}
          disabled={isCurrentMonth}
          className="px-3 py-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
        >
          ←
        </button>
        <span className="font-semibold text-gray-800">{monthName}</span>
        <button
          type="button"
          onClick={goToNextMonth}
          className="px-3 py-1 rounded hover:bg-gray-100"
        >
          →
        </button>
      </div>

      {/* Weekday names */}
      <div className="grid grid-cols-7 text-center text-xs text-gray-500 mb-1">
        {WEEK_DAYS.map((name) => (
          <div key={name}>{name}</div>
        ))}
      </div>

      {/* The days */}
      <div className="grid grid-cols-7 gap-1">
        {boxes.map((day, index) => {
          if (day === null) return <div key={index}></div>;

          const dateKey = toDateKey(new Date(year, month, day));
          const disabled = isDateDisabled(dateKey);
          const selected = dateKey === selectedDate;

          let style = "hover:bg-blue-50 text-gray-800";
          if (disabled) style = "bg-gray-100 text-gray-300 cursor-not-allowed";
          if (selected) style = "bg-blue-600 text-white";

          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(dateKey)}
              className={`h-10 rounded text-sm ${style}`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Calendar;
