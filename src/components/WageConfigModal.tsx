import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { wages as wageApi } from '../lib/api';
import { X, Settings, Calendar, IndianRupee } from 'lucide-react';

interface WageConfigModalProps {
  onClose: () => void;
}

export function WageConfigModal({ onClose }: WageConfigModalProps) {
  const { officer } = useAuth();
  const [loading, setLoading] = useState(false);
  const [dailyRate, setDailyRate] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (officer?.jurisdiction.district) {
      loadCurrentConfig();
    }
  }, [officer]);

  const loadCurrentConfig = async () => {
    try {
      const config = await wageApi.getConfig(officer?.jurisdiction.district);
      if (config) {
        setDailyRate(config.daily_rate.toString());
        setEffectiveDate(config.effective_date);
      }
    } catch (error) {
      console.error('Error loading wage config:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officer) return;

    setLoading(true);
    try {
      await wageApi.setConfig({
        district: officer.jurisdiction.district,
        daily_rate: parseFloat(dailyRate),
        effective_date: effectiveDate,
        set_by: officer.id,
      });

      alert('Wage configuration updated successfully for ' + officer.jurisdiction.district);
      onClose();
    } catch (error) {
      console.error('Error updating wage config:', error);
      alert('Failed to update wage configuration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            Set Daily Wage Rate
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg mb-4">
            <p className="text-sm text-blue-800">
              District: <strong>{officer?.jurisdiction.district}</strong>
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Changes will affect all new wage calculations in this district.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Daily Wage Amount (₹)
            </label>
            <div className="relative">
              <IndianRupee className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="number"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                required
                placeholder="e.g. 250"
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Effective From
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg"
              />
            </div>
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
              {loading ? 'Updating...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}