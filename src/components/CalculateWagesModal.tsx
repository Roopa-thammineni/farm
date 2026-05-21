import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { wages as wageApi } from '../lib/api';
import { Project } from '../types';
import { X, Calculator, Calendar, Info } from 'lucide-react';

interface CalculateWagesModalProps {
  onClose: () => void;
  onSuccess: () => void;
  projects: Project[];
}

export function CalculateWagesModal({ onClose, onSuccess, projects }: CalculateWagesModalProps) {
  const { officer } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    project_id: '',
    period_start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    period_end: new Date().toISOString().split('T')[0],
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.project_id || !officer) {
      alert('Please select a project');
      return;
    }

    setLoading(true);
    try {
      await wageApi.calculate({
        project_id: parseInt(formData.project_id),
        district: officer.jurisdiction.district,
        officer_id: officer.id,
        period_start: formData.period_start,
        period_end: formData.period_end
      });

      alert('Wages calculated successfully based on verified attendance and district rates');
      onSuccess();
    } catch (error: any) {
      console.error('Error calculating wages:', error);
      alert('Failed to calculate wages: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            Calculate Wages
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Project
            </label>
            <select
              name="project_id"
              value={formData.project_id}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select project</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Period Start
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  name="period_start"
                  value={formData.period_start}
                  onChange={handleChange}
                  required
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Period End
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  name="period_end"
                  value={formData.period_end}
                  onChange={handleChange}
                  required
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mb-4">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-blue-800 mb-1 uppercase">
              <Info className="w-3.5 h-3.5" />
              Verification Check (Step 5)
            </h4>
            <p className="text-[10px] text-blue-700 leading-relaxed">
              Wages can only be calculated if <strong>Block Officer has approved work progress</strong> for this project. 
              Only <strong>verified face-recognition attendance</strong> is counted.
            </p>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
            >
              {loading ? 'Calculating...' : 'Calculate Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}