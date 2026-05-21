import { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { workers as workerApi, storage } from '../lib/api';
import { X, Camera, Upload, Check } from 'lucide-react';

interface WorkerRegistrationFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function WorkerRegistrationForm({ onClose, onSuccess }: WorkerRegistrationFormProps) {
  const { officer } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facePhoto, setFacePhoto] = useState<string>('');
  const [captureMethod, setCaptureMethod] = useState<'camera' | 'upload'>('camera');

  const [formData, setFormData] = useState({
    name: '',
    father_name: '',
    aadhaar_number: '',
    phone: '',
    date_of_birth: '',
    gender: 'male' as const,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' }
      });
      setStream(mediaStream);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(e => console.error("Camera play failed:", e));
        }
      }, 100);
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Unable to access camera. Please upload a photo instead.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const captureFace = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.videoWidth === 0 || video.videoHeight === 0) return;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        setFacePhoto(imageData);
        stopCamera();
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFacePhoto(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadFaceImage = async (dataUrl: string): Promise<string> => {
    const blob = await (await fetch(dataUrl)).blob();
    const fileName = `worker-face-${Date.now()}.jpg`;
    await storage.upload('worker-photos', fileName, blob);
    return storage.getPublicUrl('worker-photos', fileName);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officer) return;
    if (!facePhoto) {
      alert('Please capture or upload worker face photo');
      return;
    }

    setLoading(true);
    try {
      const faceImageUrl = await uploadFaceImage(facePhoto);
      const workerCode = `WRK-${officer.jurisdiction.village?.substring(0, 3).toUpperCase()}-${Date.now()}`;

      await workerApi.create({
        worker_code: workerCode,
        ...formData,
        address_line1: '',
        address_line2: '',
        bank_name: '',
        account_number: '',
        ifsc_code: '',
        village: officer.jurisdiction.village,
        block: officer.jurisdiction.block,
        district: officer.jurisdiction.district,
        face_image_url: faceImageUrl,
        registered_by: officer.id,
        is_active: true
      });

      alert('Worker registered successfully');
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error registering worker:', error);
      alert('Failed to register worker: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
      stopCamera();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold text-slate-800">Register New Worker</h2>
          <button onClick={() => { stopCamera(); onClose(); }} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-2">Worker Name *</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-2">Father's Name *</label>
              <input type="text" name="father_name" value={formData.father_name} onChange={handleChange} required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Aadhaar (12 digits) *</label>
              <input type="text" name="aadhaar_number" value={formData.aadhaar_number} onChange={handleChange} required maxLength={12} pattern="[0-9]{12}" className="w-full px-4 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Phone (10 digits) *</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required pattern="[0-9]{10}" maxLength={10} className="w-full px-4 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Date of Birth *</label>
              <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} required max={new Date().toISOString().split('T')[0]} className="w-full px-4 py-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Gender *</label>
              <select name="gender" value={formData.gender} onChange={handleChange} required className="w-full px-4 py-2 border border-slate-300 rounded-lg">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-3">Worker Face Photo *</label>
              <div className="flex gap-2 mb-4">
                <button type="button" onClick={() => setCaptureMethod('camera')} className={`flex-1 px-4 py-2 rounded-lg transition-colors ${captureMethod === 'camera' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  Capture
                </button>
                <button type="button" onClick={() => { setCaptureMethod('upload'); stopCamera(); }} className={`flex-1 px-4 py-2 rounded-lg transition-colors ${captureMethod === 'upload' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  Upload
                </button>
              </div>
              {captureMethod === 'camera' && !facePhoto && (
                <div className="space-y-3">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-lg bg-slate-100 transform -scale-x-100" />
                  <canvas ref={canvasRef} className="hidden" />
                  <div className="flex gap-2">
                    <button type="button" onClick={startCamera} disabled={!!stream} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg">Start</button>
                    <button type="button" onClick={captureFace} disabled={!stream} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg">Capture</button>
                  </div>
                </div>
              )}
              {captureMethod === 'upload' && !facePhoto && (
                <div>
                  <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  <button type="button" onClick={() => photoInputRef.current?.click()} className="w-full px-4 py-8 border-2 border-dashed border-slate-300 rounded-lg text-slate-600">
                    Upload Photo
                  </button>
                </div>
              )}
              {facePhoto && (
                <div className="flex flex-col items-center py-6 bg-slate-50 border-2 border-dashed border-blue-200 rounded-lg">
                  <div className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full mb-4">Photo Ready</div>
                  <button type="button" onClick={() => setFacePhoto('')} className="text-slate-500 underline text-sm">Retake</button>
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-4 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => { stopCamera(); onClose(); }} disabled={loading} className="flex-1 px-6 py-3 border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" disabled={loading || !facePhoto} className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg disabled:opacity-50">
              {loading ? 'Registering...' : 'Register Worker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
