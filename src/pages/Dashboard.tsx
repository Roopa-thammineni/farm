import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboard as dashboardApi, projects as projectApi } from '../lib/api';
import { Users, Briefcase, ClipboardCheck, Wallet, AlertTriangle, TrendingUp, Brain } from 'lucide-react';
import AIInsights from '../components/AIInsights';
import { useNavigate } from 'react-router-dom';
import { Project } from '../types';

interface Stats {
  totalWorkers: number;
  activeProjects: number;
  todayAttendance: number;
  pendingApprovals: number;
  totalWages: number;
  fraudAlerts: number;
}

export function Dashboard() {
  const { officer } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalWorkers: 0,
    activeProjects: 0,
    todayAttendance: 0,
    pendingApprovals: 0,
    totalWages: 0,
    fraudAlerts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [showAIInsights, setShowAIInsights] = useState(false);

  useEffect(() => {
    if (officer) {
      loadData();
    }
  }, [officer]);

  const loadData = async () => {
    if (!officer) return;

    try {
      const jurisdiction = officer.jurisdiction;
      
      const filters: any = { role: officer.role };
      if (officer.role === 'village_officer') filters.village = jurisdiction.village;
      if (officer.role === 'block_officer') filters.block = jurisdiction.block;
      if (officer.role === 'district_officer') filters.district = jurisdiction.district;

      const [statsData, projectsData] = await Promise.all([
        dashboardApi.getStats(filters),
        projectApi.list(filters)
      ]);

      setStats(statsData);
      setProjects(projectsData || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Workers',
      value: stats.totalWorkers,
      icon: Users,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Active Projects',
      value: stats.activeProjects,
      icon: Briefcase,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Today\'s Attendance',
      value: stats.todayAttendance,
      icon: ClipboardCheck,
      color: 'bg-amber-500',
      bgColor: 'bg-amber-50',
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: TrendingUp,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Total Wages Paid',
      value: `₹${stats.totalWages.toLocaleString('en-IN')}`,
      icon: Wallet,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Fraud Alerts',
      value: stats.fraudAlerts,
      icon: AlertTriangle,
      color: 'bg-red-500',
      bgColor: 'bg-red-50',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-600 mt-1">
          Welcome back, {officer?.name} ({officer?.role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')})
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{card.title}</p>
                  <p className="text-2xl font-bold text-slate-800 mt-2">{card.value}</p>
                </div>
                <div className={`${card.bgColor} p-3 rounded-lg`}>
                  <Icon className={`w-6 h-6 ${card.color.replace('bg-', 'text-')}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {officer?.role === 'village_officer' && (
              <>
                <button 
                  onClick={() => navigate('/workers')}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-blue-700">Register New Worker</p>
                  <p className="text-sm text-blue-600">Add a new worker with face recognition</p>
                </button>
                <button 
                  onClick={() => navigate('/attendance')}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-blue-700">Mark Attendance</p>
                  <p className="text-sm text-blue-600">Record worker attendance for today</p>
                </button>
                <button 
                  onClick={() => navigate('/wages')}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-blue-700">Manage Wages</p>
                  <p className="text-sm text-blue-600">Calculate and provide wages to workers</p>
                </button>
              </>
            )}
            {officer?.role === 'block_officer' && (
              <>
                <button 
                  onClick={() => navigate('/approvals')}
                  className="w-full text-left px-4 py-3 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-amber-700">Review Project Requests</p>
                  <p className="text-sm text-amber-600">Verify details and site photos</p>
                </button>
                <button 
                  onClick={() => navigate('/approvals')}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-blue-700">Verify Work Progress</p>
                  <p className="text-sm text-blue-600">Check geo-tagged reports and site updates</p>
                </button>
              </>
            )}
            {officer?.role === 'district_officer' && (
              <>
                <button 
                  onClick={() => navigate('/wages')}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-blue-700">Set District Wage Rates</p>
                  <p className="text-sm text-blue-600">Configure daily wage amounts for jurisdiction</p>
                </button>
                <button 
                  onClick={() => navigate('/approvals')}
                  className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <p className="font-medium text-blue-700">System Approvals</p>
                  <p className="text-sm text-blue-600">Final verification of projects and reports</p>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Role-Based System Access</h2>
          <div className="space-y-3 text-sm text-slate-600">
            <p className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${officer?.role === 'village_officer' ? 'bg-blue-500' : 'bg-slate-300'}`}></span>
              Village ground work operations
            </p>
            <p className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${officer?.role === 'block_officer' ? 'bg-blue-500' : 'bg-slate-300'}`}></span>
              Block verification and auditing Layer
            </p>
            <p className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${officer?.role === 'district_officer' ? 'bg-amber-500' : 'bg-slate-300'}`}></span>
              District monitoring and control Center
            </p>
          </div>
        </div>
      </div>

      {showAIInsights && (
        <div className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-800">System Insights</h2>
            <button
              onClick={() => setShowAIInsights(false)}
              className="text-slate-600 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          <AIInsights projects={projects} onAnalyzeProject={() => {}} />
        </div>
      )}
    </div>
  );
}
