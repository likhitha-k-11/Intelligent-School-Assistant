import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import { getTimetable } from '../../services/dbOperations';
import { DayTimetable } from '../../types';
import { Clock, Calendar, Sparkles } from 'lucide-react';

export const TimetableView: React.FC = () => {
  const { currentUser, openChatWithPrompt } = useAuth();
  const [selectedClass, setSelectedClass] = useState<string>('10-A');
  const [weeklyTimetable, setWeeklyTimetable] = useState<DayTimetable[]>([]);
  const [activeDay, setActiveDay] = useState<string>('Monday');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadData() {
      if (!currentUser) return;
      try {
        setLoading(true);
        const res = await getTimetable(currentUser, selectedClass);
        if (res.success && res.data) {
          const data = res.data;
          if (Array.isArray(data)) {
            setWeeklyTimetable(data);
          } else {
            setWeeklyTimetable([data]);
          }
        }
      } catch (err) {
        console.error('Failed to load timetable:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser, selectedClass]);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const currentDayData = weeklyTimetable.find(d => d.day.toLowerCase() === activeDay.toLowerCase()) || weeklyTimetable[0];

  return (
    <div className="space-y-6">
      {/* Timetable Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">Academic Timetable Matrix</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Standard 7-period daily scheduling with teacher room assignments
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {['10-A', '10-B'].map(cls => (
              <button
                key={cls}
                onClick={() => setSelectedClass(cls)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  selectedClass === cls
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                Class {cls}
              </button>
            ))}
          </div>

          <button
            onClick={() => openChatWithPrompt(`What is the timetable for Class ${selectedClass} on ${activeDay}?`)}
            className="flex items-center gap-2 px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-xl text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span>Ask AI Schedule</span>
          </button>
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto">
        {days.map(day => (
          <button
            key={day}
            onClick={() => setActiveDay(day)}
            className={`px-5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeDay === day
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      {/* Schedule Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Schedule for Class {selectedClass} • {activeDay}
          </span>
          <span className="text-[11px] font-mono text-slate-500">7 Academic Periods</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Timing</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-4">Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentDayData?.periods.map(p => (
                <tr key={p.periodNumber} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 inline-flex items-center justify-center font-bold text-[11px]">
                      {p.periodNumber}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-600">
                    {p.startTime} - {p.endTime}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{p.subject}</td>
                  <td className="py-3.5 px-4 text-slate-600 font-medium">{p.teacherName}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-700">
                      {p.roomNumber}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
