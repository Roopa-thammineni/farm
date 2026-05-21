import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { workProgress as progressApi, attendance as attendanceApi, storage } from '../lib/api';
import { X, MapPin, Camera, Check, ChevronRight, ChevronLeft, Users, Info } from 'lucide-react';
import { Project } from '../types';

interface WorkProgressUploadProps {
  projects: Project[];
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 1 | 2 | 3 | 4;

export function WorkProgressUpload({ projects, onClose, onSuccess }: WorkProgressUploadProps) {
  const { officer } = useAuth();
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [photos, setPhotos] = useState<Array<{file: File; preview: string; timestamp: string; location: any}>>([]);
  const [location, setLocation] = useState<{latitude: number; longitude: number} | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [todayAttendanceCount, setTodayAttendanceCount] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    work_description: '',
    quantity_completed: '',
    unit: '',
  });

  useEffect(() => {
    if (selectedProjectId) {
      fetchTodayAttendance();
    }
  }, [selectedProjectId]);

  const fetchTodayAttendance = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const records = await attendanceApi.list({ project_id: selectedProjectId, attendance_date: today });
      setTodayAttendanceCount(records?.length || 0);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const getCurrentLocation = async (): Promise<{latitude: number; longitude: number} | null> => {
    setGettingLocation(true);
    return new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const loc = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            setLocation(loc);
            setGettingLocation(false);
            resolve(loc);
          },
          (error) => {
            console.error('Error getting location:', error);
            setGettingLocation(false);
            resolve(null);
          }
        );
      } else {
        setGettingLocation(false);
        resolve(null);
      }
    });
  };

  const handlePhotoAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (photos.length + files.length > 5) {
      alert('Maximum 5 photos allowed');
      return;
    }

    const loc = location || await getCurrentLocation();
    const timestamp = new Date().toISOString();

    const newPhotos = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      timestamp,
      location: loc
    }));

    setPhotos([...photos, ...newPhotos]);
  };

  const removePhoto = (index: number) => {
    const newPhotos = [...photos];
    URL.revokeObjectURL(newPhotos[index].preview);
    newPhotos.splice(index, 1);
    setPhotos(newPhotos);
  };

  const handleSubmit = async () => {
    if (!officer || !selectedProjectId) return;

    setLoading(true);
    try {
      const uploadedPhotos = [];
      for (const photo of photos) {
        const fileName = `progress-${selectedProjectId}-${Date.now()}-${photo.file.name}`;
        await storage.upload('work-progress-photos', fileName, photo.file);
        const publicUrl = storage.getPublicUrl('work-progress-photos', fileName);
        uploadedPhotos.push({
          url: publicUrl,
          timestamp: photo.timestamp,
          location: photo.location,
        });
      }

      await progressApi.create({
        project_id: selectedProjectId,
        submitted_by: officer.id,
        submission_date: new Date().toISOString().split('T')[0],
        work_description: formData.work_description,
        workers_count: todayAttendanceCount || 0,
        images: uploadedPhotos,
        location: location,
        measurement: {
          quantity: formData.quantity_completed,
          unit: formData.unit,
        },
        status: 'pending',
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Submission error:', error);
      alert('Failed to submit: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex justify-between mb-8 px-4">
      {[1, 2, 3, 4].map((s) => (
        <div key={s} className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
            currentStep === s ? 'bg-blue-600 text-white shadow-lg ring-4 ring-blue-100' :
            currentStep > s ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'
          }`}>
            {currentStep > s ? <Check className="w-5 h-5" /> : s}
          </div>
          <span className={`text-[10px] mt-1 font-semibold uppercase tracking-wider ${
            currentStep === s ? 'text-blue-600' : 'text-slate-400'
          }`}>
            {s === 1 ? 'Project' : s === 2 ? 'Proof' : s === 3 ? 'Details' : 'Review'}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800">Submit Work Progress</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          {renderStepIndicator()}

          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3 tracking-wide uppercase">Step 1: Select Active Project</label>
                <div className="space-y-3">
                  {projects.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProjectId(String(p.id))}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                        selectedProjectId === String(p.id)
                          ? 'border-blue-500 bg-blue-50 shadow-md ring-4 ring-blue-50'
                          : 'border-slate-100 hover:border-slate-200 bg-slate-50'
                      }`}
                    >
                      <p className="font-bold text-slate-800">{p.name}</p>
                      <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">{p.project_code} • {p.village}</p>
                    </button>
                  ))}
                </div>
              </div>

              {selectedProjectId && todayAttendanceCount !== null && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-blue-800">Attendance Context</p>
                    <p className="text-xs text-blue-600 mt-0.5">
                      {todayAttendanceCount} workers were marked present today. This will be linked to this work report.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3 tracking-wide uppercase">Step 2: Upload Work Photo Proof</label>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  {photos.map((p, i) => (
                    <div key={i} className="relative group rounded-xl overflow-hidden shadow-sm aspect-video">
                      <img src={p.preview} alt="Proof" className="w-full h-full object-cover" />
                      <button
                        onClick={() => removePhoto(i)}
                        className="absolute top-2 right-2 bg-red-600 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                        <p className="text-[10px] text-white font-medium flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5" />
                          GPS Verified
                        </p>
                      </div>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <button
                      onClick={() => photoInputRef.current?.click()}
                      className="aspect-video border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-blue-500 hover:bg-blue-50 transition-all text-slate-500 hover:text-blue-600"
                    >
                      <Camera className="w-8 h-8" />
                      <span className="text-xs font-bold uppercase">Add Photo</span>
                    </button>
                  )}
                </div>
                <input ref={photoInputRef} type="file" multiple accept="image/*" onChange={handlePhotoAdd} className="hidden" />
              </div>
              <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-3">
                <MapPin className={`w-5 h-5 ${location ? 'text-blue-500' : 'text-slate-400'}`} />
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-700">Proof Metadata (Step 4)</p>
                  <p className="text-xs text-slate-500">
                    {location ? `📍 Captured: ${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` : 'Location not yet captured'}
                  </p>
                </div>
                {!location && (
                  <button onClick={getCurrentLocation} disabled={gettingLocation} className="text-xs font-bold text-blue-600 hover:underline">
                    {gettingLocation ? 'Capturing...' : 'Capture Fix'}
                  </button>
                )}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3 tracking-wide uppercase">Step 3: Work Description & Quantity</label>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Description of Work Done</label>
                    <textarea
                      name="work_description"
                      value={formData.work_description}
                      onChange={handleChange}
                      placeholder="e.g., Completed digging of 200m section for irrigation canal."
                      rows={3}
                      className="w-full px-4 py-3 bg-slate-50 border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Quantity</label>
                      <input
                        type="text"
                        name="quantity_completed"
                        value={formData.quantity_completed}
                        onChange={handleChange}
                        placeholder="e.g., 50"
                        className="w-full px-4 py-3 bg-slate-50 border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Unit</label>
                      <input
                        type="text"
                        name="unit"
                        value={formData.unit}
                        onChange={handleChange}
                        placeholder="e.g., meters"
                        className="w-full px-4 py-3 bg-slate-50 border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in zoom-in-95">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center">
                <Check className="w-12 h-12 text-blue-600 mx-auto mb-2" />
                <h3 className="font-bold text-blue-900">Final Verification (Step 5)</h3>
                <p className="text-xs text-blue-700 mt-1">Review all captured data before sending to Block Officer</p>
              </div>

              <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Summary</span>
                  <span className="text-[10px] px-2 py-0.5 bg-blue-100 text-blue-700 font-bold rounded">GEO-TAGGED</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Project:</span>
                    <span className="font-bold text-slate-800">{projects.find(p => String(p.id) === selectedProjectId)?.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Attendance:</span>
                    <span className="font-bold text-slate-800">{todayAttendanceCount} Workers Present</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Measurement:</span>
                    <span className="font-bold text-slate-800">{formData.quantity_completed} {formData.unit}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Photos Captured:</span>
                    <span className="font-bold text-slate-800">{photos.length}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex gap-3">
          {currentStep > 1 ? (
            <button
              onClick={() => setCurrentStep((s) => (s - 1) as Step)}
              className="flex-1 px-6 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-white transition-all flex items-center justify-center gap-2"
            >
              <ChevronLeft className="w-5 h-5" />
              Back
            </button>
          ) : (
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-white transition-all"
            >
              Cancel
            </button>
          )}

          {currentStep < 4 ? (
            <button
              onClick={() => setCurrentStep((s) => (s + 1) as Step)}
              disabled={
                (currentStep === 1 && !selectedProjectId) ||
                (currentStep === 2 && (photos.length === 0 || !location)) ||
                (currentStep === 3 && (!formData.work_description || !formData.quantity_completed || !formData.unit))
              }
              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              Continue
              <ChevronRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Submitting Report...
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  Final Submit
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
