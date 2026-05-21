import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { wages as wageApi, workers as workerApi, projects as projectApi } from '../lib/api';
import { WageRecord, Worker, Project } from '../types';
import { Calculator, DollarSign, Settings, Check, CreditCard, Clock, AlertCircle } from 'lucide-react';
import { CalculateWagesModal } from '../components/CalculateWagesModal';
import { WageConfigModal } from '../components/WageConfigModal';

export function Wages() {
  const { officer } = useAuth();
  const [wages, setWages] = useState<WageRecord[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCalculateModal, setShowCalculateModal] = useState(false);
  const [showWageConfigModal, setShowWageConfigModal] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    if (officer) {
      loadData();
    }
  }, [officer]);

  const loadData = async () => {
    if (!officer) return;

    try {
      setLoading(true);
      const [wagesRes, workersRes, projectsRes] = await Promise.all([
        wageApi.list(),
        workerApi.list(),
        projectApi.list(),
      ]);

      setWages(wagesRes || []);
      setWorkers(workersRes || []);
      // Only include projects that were approved and active
      setProjects((projectsRes || []).filter((p: Project) => p.status === 'active' || p.status === 'completed'));
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!officer) return;
    setProcessingId(id);
    try {
      await wageApi.approve(id, officer.id);
      await loadData();
    } catch (error: any) {
      alert('Approval failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setProcessingId(null);
    }
  };

  const handlePay = async (id: number) => {
    const ref = prompt('Enter Payment Reference / Transaction ID:');
    if (!ref) return;

    setProcessingId(id);
    try {
      await wageApi.pay(id, ref);
      await loadData();
    } catch (error: any) {
      alert('Payment marking failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setProcessingId(null);
    }
  };

  const getWorkerName = (workerId: number) => {
    const worker = workers.find(w => w.id === workerId);
    return worker?.name || 'Unknown';
  };

  const getProjectName = (projectId: number) => {
    const project = projects.find(p => p.id === projectId);
    return project?.name || 'Unknown';
  };

  const stats = {
    pending: wages.filter(w => w.status === 'pending').reduce((sum, w) => sum + w.amount, 0),
    approved: wages.filter(w => w.status === 'approved').reduce((sum, w) => sum + w.amount, 0),
    paid: wages.filter(w => w.status === 'paid').reduce((sum, w) => sum + w.amount, 0),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Wage Management</h1>
          <p className="text-slate-600">Step 1-7: From rate setting to final payment disbursement</p>
        </div>
        
        <div className="flex gap-3">
          {officer?.role === 'district_officer' && (
            <button
              onClick={() => setShowWageConfigModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl transition-all shadow-lg shadow-blue-100 font-bold"
            >
              <Settings className="w-5 h-5" />
              Set District Rate
            </button>
          )}
          {officer?.role === 'village_officer' && (
            <button
              onClick={() => setShowCalculateModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl transition-all shadow-lg shadow-blue-100 font-bold"
            >
              <Calculator className="w-5 h-5" />
              Calculate Wages
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
          <div className="bg-amber-50 p-4 rounded-xl">
            <Clock className="w-8 h-8 text-amber-500" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Pending Approval</p>
            <p className="text-2xl font-black text-slate-800 mt-1">₹{stats.pending.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-4">
          <div className="bg-blue-50 p-4 rounded-xl">
            <Check className="w-8 h-8 text-blue-500" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Approved (Unpaid)</p>
            <p className="text-2xl font-black text-slate-800 mt-1">₹{stats.approved.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <div className="bg-blue-600 rounded-2xl shadow-lg shadow-blue-100 p-6 flex items-center gap-4 text-white">
          <div className="bg-white/20 p-4 rounded-xl">
            <CreditCard className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-white/80 uppercase tracking-wider">Total Disbursed</p>
            <p className="text-2xl font-black text-white mt-1">₹{stats.paid.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-xl font-bold text-slate-800">Wage Records & Lifecycle</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Worker / Project</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Period</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Days × Rate</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="text-left px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Lifecycle Status</th>
                <th className="text-right px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-20 text-center"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div></td></tr>
              ) : wages.length === 0 ? (
                <tr><td colSpan={6} className="py-20 text-center text-slate-400 italic font-medium">No wage records available.</td></tr>
              ) : (
                wages.map((wage) => (
                  <tr key={wage.id} className="hover:bg-slate-50/80 transition-all">
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-800">{getWorkerName(wage.worker_id)}</p>
                      <p className="text-xs text-slate-500">{getProjectName(wage.project_id)}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-medium">
                      {new Date(wage.period_start).toLocaleDateString()} - {new Date(wage.period_end).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {wage.working_days} Days × ₹{wage.daily_wage}
                    </td>
                    <td className="px-6 py-4 text-lg font-black text-slate-800">₹{wage.amount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex flex-col gap-1">
                        <span className={`inline-flex px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-tighter w-fit ${
                          wage.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                          wage.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {wage.status === 'pending' ? 'Step 3-5: PENDING' : 
                           wage.status === 'approved' ? 'Step 6: APPROVED' : 'Step 7: PAID'}
                        </span>
                        {wage.payment_ref && <span className="text-[10px] text-slate-400 font-mono">Ref: {wage.payment_ref}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {officer?.role === 'district_officer' && wage.status === 'pending' && (
                        <button
                          onClick={() => handleApprove(wage.id)}
                          disabled={processingId === wage.id}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ml-auto"
                        >
                          <Check className="w-3.5 h-3.5" />
                          APPROVE (Step 6)
                        </button>
                      )}
                      {officer?.role === 'district_officer' && wage.status === 'approved' && (
                        <button
                          onClick={() => handlePay(wage.id)}
                          disabled={processingId === wage.id}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ml-auto"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          MARK PAID (Step 7)
                        </button>
                      )}
                      {wage.status === 'paid' && (
                        <span className="text-blue-600 font-bold text-xs flex items-center justify-end gap-1">
                          <Check className="w-4 h-4" /> COMPLETED
                        </span>
                      )}
                      {officer?.role === 'village_officer' && wage.status === 'pending' && (
                        <span className="text-slate-400 italic text-xs">Waiting for District Review</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-4">
        <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0" />
        <div>
          <h3 className="font-bold text-amber-900">Fraud Prevention Note</h3>
          <p className="text-sm text-amber-700 mt-1 italic">
            "Attendance proves workers came (Who). Work progress proves work was done (What). Both are verified here for fair payment (Rule Step 5)."
          </p>
        </div>
      </div>

      {showCalculateModal && (
        <CalculateWagesModal
          onClose={() => setShowCalculateModal(false)}
          onSuccess={() => {
            setShowCalculateModal(false);
            loadData();
          }}
          projects={projects}
        />
      )}

      {showWageConfigModal && (
        <WageConfigModal onClose={() => setShowWageConfigModal(false)} />
      )}
    </div>
  );
}
