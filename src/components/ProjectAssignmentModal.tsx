import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { workers as workerApi, projects as projectApi } from '../lib/api';
import { Project, Worker } from '../types';
import { X, Users, Check, AlertCircle, Search } from 'lucide-react';

interface ProjectAssignmentModalProps {
  project: Project;
  onClose: () => void;
  onSuccess: () => void;
}

export function ProjectAssignmentModal({ project, onClose, onSuccess }: ProjectAssignmentModalProps) {
  const { officer } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadWorkers();
  }, [project.id]);

  const loadWorkers = async () => {
    try {
      setLoading(true);
      // Fetch all workers in the village
      const workerList = await workerApi.list({ village: project.village });
      setWorkers(workerList || []);

      // Fetch currently assigned workers
      const assignedWorkers = await projectApi.getAssignedWorkers(project.id);
      if (assignedWorkers) {
        setSelectedWorkerIds(assignedWorkers.map((w: Worker) => w.id));
      }
    } catch (error) {
      console.error('Error loading workers for assignment:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleWorker = (id: number) => {
    setSelectedWorkerIds(prev =>
      prev.includes(id) ? prev.filter(wid => wid !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!officer) return;

    try {
      setSaving(true);
      await projectApi.assignWorkers(project.id, selectedWorkerIds, officer.id);
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error saving assignments:', error);
      alert('Failed to save assignments: ' + (error.response?.data?.detail || error.message));
    } finally {
      setSaving(false);
    }
  };

  const filteredWorkers = workers.filter(worker =>
    worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.worker_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-white sticky top-0 z-10 rounded-t-xl">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Assign Workers</h2>
            <p className="text-sm text-slate-500 mt-1">{project.name} ({project.project_code})</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg">
              <span className="text-xs text-blue-600 font-semibold uppercase tracking-wider">Estimated Needed</span>
              <p className="text-2xl font-bold text-blue-700">{project.estimated_workers}</p>
            </div>
            <div className={`p-4 rounded-lg border ${
              selectedWorkerIds.length > project.estimated_workers 
                ? 'bg-amber-50 border-amber-100' 
                : 'bg-blue-50 border-blue-100'
            }`}>
              <span className={`text-xs font-semibold uppercase tracking-wider ${
                selectedWorkerIds.length > project.estimated_workers ? 'text-amber-600' : 'text-blue-600'
              }`}>Currently Selected</span>
              <p className={`text-2xl font-bold ${
                selectedWorkerIds.length > project.estimated_workers ? 'text-amber-700' : 'text-blue-700'
              }`}>{selectedWorkerIds.length}</p>
            </div>
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by worker name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredWorkers.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-lg border border-dashed border-slate-300">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">No workers found in {project.village}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredWorkers.map(worker => (
                <div
                  key={worker.id}
                  onClick={() => toggleWorker(worker.id)}
                  className={`flex items-center justify-between p-4 rounded-lg border transition-all cursor-pointer ${
                    selectedWorkerIds.includes(worker.id)
                      ? 'border-blue-500 bg-blue-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                      {worker.face_image_url ? (
                        <img src={worker.face_image_url} alt={worker.name} className="w-full h-full object-cover" />
                      ) : (
                        <Users className="w-6 h-6 text-slate-400 m-3" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{worker.name}</p>
                      <p className="text-xs text-slate-500">{worker.worker_code}</p>
                    </div>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                    selectedWorkerIds.includes(worker.id)
                      ? 'bg-blue-500 border-blue-500 text-white'
                      : 'border-slate-300 bg-white'
                  }`}>
                    {selectedWorkerIds.includes(worker.id) && <Check className="w-4 h-4" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-200 bg-slate-50 rounded-b-xl flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 text-sm text-slate-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600" />
            Selection will be effective immediately for attendance marking.
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              disabled={saving}
              className="flex-1 sm:flex-none px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="flex-1 sm:flex-none px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                'Save Assignments'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
