import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projects as projectApi, workProgress as progressApi } from '../lib/api';
import { WorkProgress as WorkProgressType, Project } from '../types';
import { Plus, LayoutGrid, List, Filter } from 'lucide-react';
import { WorkProgressUpload } from '../components/WorkProgressUpload';
import { ProjectProgressTimeline } from '../components/ProjectProgressTimeline';

export function WorkProgress() {
  const { officer } = useAuth();
  const [searchParams] = useSearchParams();
  const targetProjectId = searchParams.get('project_id');
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [progressByProject, setProgressByProject] = useState<Record<number, WorkProgressType[]>>({});
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadProjectId, setUploadProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (officer) {
      loadData();
    }
  }, [officer]);

  const loadData = async () => {
    if (!officer) return;

    try {
      setLoading(true);
      const [projectsRes, progressRes] = await Promise.all([
        projectApi.list(),
        progressApi.list(),
      ]);

      setProjects(projectsRes || []);
      
      // Group progress by project ID
      const grouped: Record<number, WorkProgressType[]> = {};
      (progressRes || []).forEach((record: WorkProgressType) => {
        if (!grouped[record.project_id]) {
          grouped[record.project_id] = [];
        }
        grouped[record.project_id].push(record);
      });
      setProgressByProject(grouped);
      
      // If we have a target project_id in URL, handle any auto-actions if needed
      // (e.g., scroll to it)
    } catch (error) {
      console.error('Error loading work progress data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadClick = (projectId: number) => {
    setUploadProjectId(String(projectId));
    setShowUploadModal(true);
  };

  // Filter projects if needed (e.g., only show active/completed ones for progress tracking)
  const trackableProjects = projects.filter(p => p.status === 'active' || p.status === 'completed');

  return (
    <div className="pb-12">
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Ground Work Progress</h1>
          <p className="text-slate-600 mt-1">Real-time tracking of rural development through geo-tagged site evidence</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
             <button className="p-1.5 text-blue-600 bg-blue-50 rounded-md"><LayoutGrid className="w-4 h-4" /></button>
             <button className="p-1.5 text-slate-400 hover:text-slate-600"><List className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
        </div>
      ) : trackableProjects.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
          <div className="max-w-xs mx-auto">
            <Filter className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-800">No active projects</h3>
            <p className="text-slate-500 mt-2">Projects must be approved and active to track ground progress.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {trackableProjects.map((project) => (
            <section 
              key={project.id} 
              id={`project-${project.id}`}
              className={`bg-white rounded-2xl shadow-sm border ${targetProjectId === String(project.id) ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'} overflow-hidden scroll-mt-24 transition-all`}
            >
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold uppercase rounded">
                      {project.project_code}
                    </span>
                    <h2 className="text-xl font-bold text-slate-800">{project.name}</h2>
                  </div>
                  <p className="text-sm text-slate-500 flex items-center gap-1">
                    {project.village}, {project.block} • Budget: ₹{project.budget.toLocaleString('en-IN')}
                  </p>
                </div>
                
                {officer?.role === 'village_officer' && (
                  <button
                    onClick={() => handleUploadClick(project.id)}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg transition-all shadow-sm hover:shadow-md font-medium text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Upload Progress
                  </button>
                )}
              </div>
              
              <div className="p-6 md:p-8">
                <ProjectProgressTimeline records={progressByProject[project.id] || []} />
              </div>
            </section>
          ))}
        </div>
      )}

      {showUploadModal && officer?.role === 'village_officer' && (
        <WorkProgressUpload
          projects={projects.filter(p => String(p.id) === uploadProjectId)}
          onClose={() => {
            setShowUploadModal(false);
            setUploadProjectId(null);
          }}
          onSuccess={() => {
            setShowUploadModal(false);
            setUploadProjectId(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}
