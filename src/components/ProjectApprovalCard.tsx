import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { projects as projectApi, approvals as approvalApi } from '../lib/api';
import { Project, Worker } from '../types';
import { Check, X, AlertTriangle, MapPin, Calendar, DollarSign, Image as ImageIcon, Users, UserCheck, Sparkles, ShieldAlert, Gauge } from 'lucide-react';

interface ProjectApprovalCardProps {
  item: any;
  type: 'projects' | 'progress' | 'wages';
  onAction: () => void;
}

export function ProjectApprovalCard({ item, type, onAction }: ProjectApprovalCardProps) {
  const { officer } = useAuth();
  const [showDetails, setShowDetails] = useState(false);
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [assignedWorkers, setAssignedWorkers] = useState<Worker[]>([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);

  useEffect(() => {
    if (showDetails && type === 'projects' && item.id) {
      loadWorkers();
    }
  }, [showDetails, type, item.id]);

  const loadWorkers = async () => {
    try {
      setLoadingWorkers(true);
      const data = await projectApi.getAssignedWorkers(item.id);
      setAssignedWorkers(data || []);
    } catch (error) {
      console.error('Error loading assigned workers:', error);
    } finally {
      setLoadingWorkers(false);
    }
  };

  // Normalize item based on type
  const project = type === 'projects' ? item as Project : null;
  const progress = type === 'progress' ? item : null;
  const wage = type === 'wages' ? item : null;

  const handleApprove = async () => {
    if (!officer) return;

    setLoading(true);
    try {
      let newStatus = '';
      if (type === 'projects') {
        if (officer.role === 'block_officer') {
          newStatus = 'pending_district_approval';
        } else if (officer.role === 'district_officer') {
          newStatus = 'active';
        }
      } else {
        newStatus = 'verified';
      }

      await approvalApi.update(item.id, {
        status: newStatus,
        comments,
        action: 'approve',
        officer_id: officer.id,
        role: officer.role
      }, type);

      alert(`${type.charAt(0).toUpperCase() + type.slice(1, -1)} approved successfully`);
      onAction();
    } catch (error: any) {
      console.error('Error approving:', error);
      alert('Failed to approve: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!officer || !comments.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    setLoading(true);
    try {
      await approvalApi.update(item.id, {
        status: 'rejected',
        comments,
        action: 'reject',
        officer_id: officer.id
      }, type);

      alert(`${type.charAt(0).toUpperCase() + type.slice(1, -1)} rejected`);
      onAction();
    } catch (error: any) {
      console.error('Error rejecting:', error);
      alert('Failed to reject: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">
            {type === 'projects' ? project?.name : 
             type === 'progress' ? 'Work Progress Update' :
             'Wage Payment Request'}
          </h3>
          <p className="text-sm text-slate-500">
            {type === 'projects' ? project?.project_code : 
             `ID: ${item.id}`}
          </p>
        </div>
        <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">
          Pending Approval
        </span>
      </div>

      <div className="space-y-3 mb-4">
        {type === 'projects' && project && (
          <>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
              <span className="text-slate-600">
                {project.village}, {project.block}, {project.district}
              </span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5" />
              <span className="text-slate-600">
                {new Date(project.start_date).toLocaleDateString()} - {new Date(project.end_date).toLocaleDateString()}
              </span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <DollarSign className="w-4 h-4 text-slate-400 mt-0.5" />
              <span className="text-slate-600">
                Budget: ₹{project.budget.toLocaleString('en-IN')}
              </span>
            </div>
          </>
        )}

        {type === 'progress' && progress && (
          <div className="flex items-start gap-2 text-sm">
            <ImageIcon className="w-4 h-4 text-slate-400 mt-0.5" />
            <span className="text-slate-600 italic">"{progress.work_description || progress.description}"</span>
          </div>
        )}
      </div>

      {/* AI Insights Section */}
      {item.ai_insights && (
        <div className="mb-6 p-4 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Sparkles className="w-12 h-12 text-indigo-600" />
          </div>
          
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-indigo-900 tracking-tight uppercase">Gemini AI Insights</h4>
            {item.ai_insights.fraud_alert && (
              <span className="ml-auto px-2 py-0.5 bg-red-100 text-red-700 text-[10px] font-bold rounded-full flex items-center gap-1 animate-pulse">
                <ShieldAlert className="w-3 h-3" />
                FRAUD ALERT
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
            <div className="bg-white/50 backdrop-blur-sm p-3 rounded-lg border border-white/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">AI Summary</span>
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                {item.ai_insights.summary}
              </p>
            </div>
            
            <div className="bg-white/50 backdrop-blur-sm p-3 rounded-lg border border-white/80 flex flex-col justify-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Truth Score</span>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${item.ai_insights.truth_score > 70 ? 'bg-blue-500' : 'bg-amber-500'}`} 
                    style={{ width: `${item.ai_insights.truth_score}%` }}
                  ></div>
                </div>
                <span className={`text-xs font-bold ${item.ai_insights.truth_score > 70 ? 'text-blue-600' : 'text-amber-600'}`}>
                  {item.ai_insights.truth_score}%
                </span>
              </div>
            </div>

            <div className="bg-white/50 backdrop-blur-sm p-3 rounded-lg border border-white/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1 text-center">AI Confidence</span>
              <div className="flex justify-center">
                 <Gauge className="w-6 h-6 text-indigo-500 opacity-60" />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-indigo-700/70 italic border-t border-indigo-100/50 pt-2">
            "{item.ai_insights.insights}"
          </p>
        </div>
      )}

      {showDetails && (
        <div className="bg-slate-50 rounded-lg p-4 mb-4 space-y-3">
          {type === 'projects' && project && (
            <>
              <div>
                <span className="text-sm font-medium text-slate-700">Description:</span>
                <p className="text-sm text-slate-600 mt-1">{project.description}</p>
              </div>
              {project.site_photos && project.site_photos.length > 0 && (
                <div>
                  <span className="text-sm font-medium text-slate-700 block mb-2">Site Photos:</span>
                  <div className="grid grid-cols-2 gap-2">
                    {project.site_photos.map((photo, index) => (
                      <img key={index} src={photo} alt={`Site ${index + 1}`} className="w-full h-32 object-cover rounded" />
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Intended Labor Force
                </span>
                {loadingWorkers ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600"></div>
                    Loading assigned workers...
                  </div>
                ) : assignedWorkers.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-400 italic">
                    No workers assigned yet.
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                    {assignedWorkers.map((worker) => (
                      <div key={worker.id} className="p-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-1 bg-blue-50 rounded">
                            <UserCheck className="w-3 h-3 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-slate-700">{worker.name}</p>
                            <p className="text-[9px] text-slate-400">{worker.worker_code}</p>
                          </div>
                        </div>
                        <span className="text-[9px] font-medium text-slate-400">{worker.village}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {type === 'progress' && progress && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Labor Presence</span>
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600" />
                    <span className="font-bold text-slate-700">{progress.workers_count} Workers</span>
                  </div>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Measured Work</span>
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-blue-600" />
                    <span className="font-bold text-slate-700">{progress.measurement?.quantity} {progress.measurement?.unit}</span>
                  </div>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Submission Time</span>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-slate-400" />
                    <span className="text-sm font-semibold text-slate-700">{new Date(progress.submission_date).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Physical Evidence (Photo Proof)</label>
                <div className="grid grid-cols-2 gap-3">
                  {(progress.images || []).length > 0 ? (
                    progress.images.map((img: any, idx: number) => (
                      <div key={idx} className="relative group">
                        <img src={img.url} alt={`Proof ${idx + 1}`} className="w-full h-40 object-cover rounded-xl shadow-md" />
                        <div className="absolute bottom-2 left-2 right-2 bg-black/50 backdrop-blur-sm p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-[10px] text-white flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {img.location?.latitude.toFixed(6)}, {img.location?.longitude.toFixed(6)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    progress.photo_url && <img src={progress.photo_url} alt="Progress" className="w-full h-48 object-cover rounded-xl" />
                  )}
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-xs font-bold text-blue-800">GPS Verification</p>
                    <p className="text-[10px] text-blue-600">Location verified at the moment of capture</p>
                  </div>
                </div>
                <a 
                  href={`https://www.google.com/maps?q=${progress.location?.latitude},${progress.location?.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-1.5 bg-blue-600 text-white text-[10px] font-bold rounded-lg shadow-sm hover:bg-blue-700 transition-all"
                >
                  VIEW ON MAP
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => setShowDetails(!showDetails)}
        className="text-sm text-blue-600 hover:text-blue-700 mb-4"
      >
        {showDetails ? 'Hide Details' : 'View Details'}
      </button>

      <div className="space-y-3">
        <textarea
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Add comments or review notes..."
          rows={2}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex gap-2">
          <button
            onClick={handleApprove}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            Approve
          </button>

          <button
            onClick={handleReject}
            disabled={loading || !comments.trim()}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}
