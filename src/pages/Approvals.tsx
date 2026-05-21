import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { projects as projectApi, workProgress as progressApi } from '../lib/api';
import { ProjectApprovalCard } from '../components/ProjectApprovalCard';

export function Approvals() {
  const { officer } = useAuth();
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'projects' | 'progress'>('projects');

  useEffect(() => {
    if (officer) {
      loadPendingItems();
    }
  }, [officer, activeTab]);

  const loadPendingItems = async () => {
    if (!officer) return;

    try {
      setLoading(true);
      if (activeTab === 'projects') {
        let status = '';
        if (officer.role === 'block_officer') {
          status = 'pending_block_approval';
        } else if (officer.role === 'district_officer') {
          status = 'pending_district_approval';
        }
        const data = await projectApi.list({ status });
        setPendingItems(data || []);
      } else {
        const data = await progressApi.list();
        setPendingItems((data || []).filter((p: any) => p.status === 'pending'));
      }
    } catch (error) {
      console.error('Error loading pending items:', error);
    } finally {
      setLoading(false);
    }
  };

  if (officer?.role === 'village_officer') {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-slate-600">Village Officers do not have approval permissions.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800">Approvals & Verification</h1>
        <p className="text-slate-600 mt-1">
          {officer?.role === 'block_officer' ? 'Perform secondary check on ground updates' : 'Final monitoring and control verification'}
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('projects')}
            className={`px-6 py-4 text-sm font-medium transition-colors relative ${
              activeTab === 'projects' ? 'text-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Project Requests
            {activeTab === 'projects' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
            )}
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`px-6 py-4 text-sm font-medium transition-colors relative ${
              activeTab === 'progress' ? 'text-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Work Progress
            {activeTab === 'progress' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
            )}
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : pendingItems.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              No pending {activeTab} for verification in your jurisdiction
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {pendingItems.map((item) => (
                <ProjectApprovalCard
                  key={item.id}
                  item={item}
                  type={activeTab}
                  onAction={loadPendingItems}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
