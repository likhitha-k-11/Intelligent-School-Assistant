import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import { getAnnouncements } from '../../services/dbOperations';
import { Announcement } from '../../types';
import {
  Megaphone,
  Plus,
  Calendar,
  Tag,
  AlertCircle,
  Sparkles,
  CheckCircle,
  FileText,
} from 'lucide-react';

export const AnnouncementsView: React.FC = () => {
  const { currentUser, refreshDataTrigger } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await getAnnouncements(currentUser || undefined);
        if (res.success && res.data) {
          setAnnouncements(res.data);
        }
      } catch (err) {
        console.error('Failed to load announcements:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser, refreshDataTrigger]);

  const categories = ['all', 'Exam', 'Notice', 'Event', 'Holiday'];

  const filtered = announcements.filter(a => {
    if (selectedCategory === 'all') return true;
    return a.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">Official Notices & Circulars</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Institutional broadcasts, exam schedules and school administrative advisories
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">Category:</span>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Announcements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(item => (
          <div
            key={item.id}
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                    item.category === 'Exam'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : item.category === 'Event'
                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  }`}
                >
                  {item.category}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {new Date(item.publishedAt).toLocaleDateString()}
                </span>
              </div>

              <h3 className="text-sm font-bold text-slate-900 leading-snug">
                {item.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {item.content}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Authorized: <strong className="text-slate-700">{item.publishedBy}</strong></span>
              <span className="text-[10px] px-2 py-0.5 bg-slate-100 rounded-md font-semibold text-slate-600">
                {item.priority.toUpperCase()} PRIORITY
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
