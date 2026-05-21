import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendance as attendanceApi, projects as projectApi } from '../lib/api';
import { Attendance as AttendanceType, Worker, Project } from '../types';
import { Calendar, Users, Camera, Check, MapPin, AlertCircle, Search, ChevronRight } from 'lucide-react';
import { FaceAttendance } from '../components/FaceAttendance';

export function Attendance() {
  const { officer } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [assignedWorkers, setAssignedWorkers] = useState<Worker[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [activeWorkerForScan, setActiveWorkerForScan] = useState<Worker | null>(null);

  useEffect(() => {
    if (officer) {
      loadProjects();
    }
  }, [officer]);

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectData();
    } else {
      setAssignedWorkers([]);
      setAttendanceRecords([]);
    }
  }, [selectedProjectId, selectedDate]);

  const loadProjects = async () => {
    try {
      const data = await projectApi.list({ status: 'active' });
      setProjects(data || []);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProjectData = async () => {
    try {
      setLoading(true);
      const [workers, records] = await Promise.all([
        projectApi.getAssignedWorkers(selectedProjectId),
        attendanceApi.list({ project_id: selectedProjectId, attendance_date: selectedDate })
      ]);
      setAssignedWorkers(workers || []);
      setAttendanceRecords(records || []);
    } catch (error) {
      console.error('Error loading project data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getWorkerStatus = (workerId: number) => {
    const record = attendanceRecords.find(r => r.worker_id === workerId);
    return record ? record.attendance_type : 'absent';
  };

  const getWorkerRecord = (workerId: number) => {
    return attendanceRecords.find(r => r.worker_id === workerId);
  };

  const selectedProject = projects.find(p => String(p.id) === selectedProjectId);

  const filteredWorkers = assignedWorkers.filter(worker =>
    worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.worker_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: assignedWorkers.length,
    present: attendanceRecords.filter(r => r.attendance_type === 'present').length,
    halfDay: attendanceRecords.filter(r => r.attendance_type === 'half_day').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Attendance Marking</h1>
          <p className="text-slate-600">Daily presence tracking via face recognition</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
          <Calendar className="w-5 h-5 text-blue-600 ml-2" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border-none focus:ring-0 text-slate-700 font-medium"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <label className="block text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Select Active Project</label>
        <div className="relative">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full pl-4 pr-10 py-4 bg-slate-50 border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg font-medium text-slate-800 transition-all appearance-none cursor-pointer"
          >
            <option value="">Choose a project to start...</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>
                {project.project_code} - {project.name}
              </option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
            <ChevronRight className="w-6 h-6 text-slate-400 rotate-90" />
          </div>
        </div>
      </div>

      {!selectedProjectId ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
          <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-10 h-10 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-800">No project selected</h3>
          <p className="text-slate-500 max-w-xs mx-auto mt-2">
            Please pick a project above to see assigned workers and record their attendance.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-sm font-medium text-slate-500 uppercase">Assigned Workers</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">{stats.total}</p>
            </div>
            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 shadow-sm">
              <p className="text-sm font-medium text-blue-600 uppercase">Present Today</p>
              <p className="text-3xl font-bold text-blue-700 mt-1">{stats.present}</p>
            </div>
            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 shadow-sm">
              <p className="text-sm font-medium text-amber-600 uppercase">Pending</p>
              <p className="text-3xl font-bold text-amber-700 mt-1">{stats.total - stats.present - stats.halfDay}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-bold text-slate-800">Worker Roster</h2>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search workers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 p-6 gap-4">
              {loading ? (
                <div className="col-span-full py-12 flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : filteredWorkers.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <AlertCircle className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                  <p>No workers assigned to this project.</p>
                </div>
              ) : (
                filteredWorkers.map(worker => {
                  const status = getWorkerStatus(worker.id);
                  const record = getWorkerRecord(worker.id);
                  return (
                    <div key={worker.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-all flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm flex-shrink-0 bg-slate-200">
                          {worker.face_image_url ? (
                            <img src={worker.face_image_url} alt={worker.name} className="w-full h-full object-cover" />
                          ) : (
                            <Users className="w-6 h-6 text-slate-400 m-3" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">{worker.name}</p>
                          <p className="text-xs text-slate-500 font-mono">{worker.worker_code}</p>
                        </div>
                      </div>
                      
                      {status === 'present' ? (
                        <div className="flex flex-col items-end">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            PRESENT
                          </span>
                          <span className="text-[10px] text-slate-400 mt-1">
                            {record?.check_in_time ? new Date(record.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={() => setActiveWorkerForScan(worker)}
                          className="px-4 py-2 bg-white hover:bg-blue-600 text-blue-600 hover:text-white border border-blue-200 hover:border-blue-600 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                        >
                          <Camera className="w-4 h-4" />
                          MARK
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Latest Verified Locations
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Worker</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Time</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Coordinates</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceRecords.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-400 italic">No verification data for today</td>
                    </tr>
                  ) : (
                    attendanceRecords.map(record => (
                      <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-slate-700">{assignedWorkers.find(w => w.id === record.worker_id)?.name || 'Unknown'}</td>
                        <td className="px-6 py-4 text-sm text-slate-500 font-mono">
                          {new Date(record.check_in_time).toLocaleTimeString()}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-300" />
                            {record.latitude.toFixed(6)}, {record.longitude.toFixed(6)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-xs font-bold ${record.face_match_score >= 0.8 || record.face_match_score >= 80 ? 'text-blue-600' : 'text-amber-600'}`}>
                            {((record.face_match_score < 1 ? record.face_match_score * 100 : record.face_match_score)).toFixed(1)}% Match
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeWorkerForScan && selectedProject && (
        <FaceAttendance
          selectedProject={selectedProject}
          selectedWorker={activeWorkerForScan}
          onClose={() => setActiveWorkerForScan(null)}
          onCapture={() => {
            loadProjectData();
            setActiveWorkerForScan(null);
          }}
        />
      )}
    </div>
  );
}
