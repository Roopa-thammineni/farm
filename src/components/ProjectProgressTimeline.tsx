import { WorkProgress } from '../types';
import { Calendar, MapPin, Users, Ruler, CheckCircle2, XCircle, Clock, ChevronRight, ChevronLeft } from 'lucide-react';
import { useState } from 'react';

interface ProjectProgressTimelineProps {
  records: WorkProgress[];
}

export function ProjectProgressTimeline({ records }: ProjectProgressTimelineProps) {
  if (records.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
        No work progress records found for this project.
      </div>
    );
  }

  // Sort records by timestamp descending
  const sortedRecords = [...records].sort((a, b) => 
    new Date(b.timestamp || b.submission_date).getTime() - new Date(a.timestamp || a.submission_date).getTime()
  );

  return (
    <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
      {sortedRecords.map((record, index) => (
        <TimelineItem key={record.id} record={record} isLast={index === sortedRecords.length - 1} />
      ))}
    </div>
  );
}

function TimelineItem({ record }: { record: WorkProgress; isLast: boolean }) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'verified':
        return { color: 'text-blue-600', bg: 'bg-blue-100', icon: CheckCircle2, label: 'Verified' };
      case 'rejected':
        return { color: 'text-red-600', bg: 'bg-red-100', icon: XCircle, label: 'Rejected' };
      default:
        return { color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock, label: 'Pending Verification' };
    }
  };

  const statusInfo = getStatusInfo(record.status);
  const StatusIcon = statusInfo.icon;

  const photos = record.images || (record.photo_url ? [{ url: record.photo_url, timestamp: record.timestamp, location: record.location }] : []);

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  return (
    <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
      {/* Icon */}
      <div className={`flex items-center justify-center w-10 h-10 rounded-full border border-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 ${statusInfo.bg} ${statusInfo.color} z-10`}>
        <StatusIcon className="w-5 h-5" />
      </div>

      {/* Content */}
      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-2">
          <time className="font-bold text-slate-800 text-sm">
            {new Date(record.submission_date || record.timestamp).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })}
          </time>
          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${statusInfo.bg} ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>

        <div className="space-y-3">
          <p className="text-slate-600 text-sm italic">"{record.work_description}"</p>

          <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-500" />
              <span>{record.workers_count} Workers</span>
            </div>
            {record.measurement && (
              <div className="flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-purple-500" />
                <span>{record.measurement.quantity} {record.measurement.unit}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 col-span-2">
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              <span className="truncate">
                {record.location.latitude.toFixed(4)}, {record.location.longitude.toFixed(4)} (Geo-tagged)
              </span>
            </div>
          </div>

          {photos.length > 0 && (
            <div className="relative group/photos overflow-hidden rounded-lg bg-slate-100 aspect-video">
              <img
                src={photos[currentPhotoIndex].url}
                alt={`Step ${currentPhotoIndex + 1}`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover/photos:scale-105"
              />
              
              {photos.length > 1 && (
                <>
                  <button 
                    type="button"
                    onClick={prevPhoto}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover/photos:opacity-100 transition-opacity"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button 
                    type="button"
                    onClick={nextPhoto}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover/photos:opacity-100 transition-opacity"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/50 text-white text-[10px] rounded-full text-center min-w-[3rem]">
                   {currentPhotoIndex + 1} / {photos.length}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
