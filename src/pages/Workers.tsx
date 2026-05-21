import { useEffect, useState, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { workers as workerApi, storage } from '../lib/api';
import { Worker } from '../types';
import { UserPlus, Search, Camera, X, Upload, Check } from 'lucide-react';

export function Workers() {
  const { officer } = useAuth();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [verification, setVerification] = useState<{
    isVerifying: boolean;
    isEligible: boolean | null;
    message: string;
  }>({ isVerifying: false, isEligible: null, message: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    father_name: '',
    aadhaar_number: '',
    date_of_birth: '',
    gender: 'male' as const,
    phone: '',
    address_line1: '',
    address_line2: '',
    village: officer?.jurisdiction?.village || '',
    block: officer?.jurisdiction?.block || '',
    district: officer?.jurisdiction?.district || '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
  });

  useEffect(() => {
    if (officer) {
      loadWorkers();
    }
  }, [officer]);

  const loadWorkers = async () => {
    if (!officer) return;

    try {
      const jurisdiction = officer.jurisdiction;
      const filters: any = {};
      
      if (officer.role === 'village_officer' && jurisdiction.village) {
        filters.village = jurisdiction.village;
      } else if (officer.role === 'block_officer' && jurisdiction.block) {
        filters.block = jurisdiction.block;
      } else if (officer.role === 'district_officer' && jurisdiction.district) {
        filters.district = jurisdiction.district;
      }

      const data = await workerApi.list(filters);
      setWorkers(data || []);
    } catch (error) {
      console.error('Error loading workers:', error);
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });
      
      setStream(mediaStream);
      
      // Delay slightly to ensure ref is attached
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(e => console.error("Play failed:", e));
        }
      }, 100);
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Could not access camera. Please check permissions.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Ensure dimensions are ready
      if (video.videoWidth === 0 || video.videoHeight === 0) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Apply mirror transform to canvas so the file is mirrored too
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(imageData);
        stopCamera();
      }
    }
  };

  const handleAadhaarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setFormData({ ...formData, aadhaar_number: val });
    // Reset verification if Aadhaar changes
    if (verification.isEligible !== null) {
      setVerification({ isVerifying: false, isEligible: null, message: '' });
    }
  };

  const handleVerifyAadhaar = async () => {
    if (formData.aadhaar_number.length !== 12) return;
    
    setVerification(prev => ({ ...prev, isVerifying: true, message: '' }));
    try {
      const result = await workerApi.verifyAadhaar(formData.aadhaar_number);
      setVerification({
        isVerifying: false,
        isEligible: result.eligible,
        message: result.message
      });
    } catch (error) {
      setVerification({
        isVerifying: false,
        isEligible: false,
        message: 'Verification failed. Please check connection.'
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verification.isEligible) {
      alert('Aadhaar must be verified and eligible before registration.');
      return;
    }
    if (!officer || !capturedImage) {
      alert('Please capture a face photo before submitting');
      return;
    }

    try {
      setRegistering(true);

      // 1. Upload the face photo to local storage
      const blob = await fetch(capturedImage).then(r => r.blob());
      const fileName = `face_${Date.now()}.jpg`;
      const uploadRes = await storage.upload('worker-faces', fileName, blob);
      const face_image_url = storage.getPublicUrl('worker-faces', fileName);

      // 2. Create the worker record in SQLite
      const response = await workerApi.create({
        name: formData.name,
        father_name: formData.father_name,
        aadhaar_number: formData.aadhaar_number,
        date_of_birth: formData.date_of_birth,
        gender: formData.gender,
        phone: formData.phone,
        address_line1: formData.address_line1,
        address_line2: formData.address_line2,
        village: formData.village,
        block: formData.block,
        district: formData.district,
        bank_name: formData.bank_name,
        account_number: formData.account_number,
        ifsc_code: formData.ifsc_code,
        face_encoding: capturedImage, 
        face_image_url: face_image_url,
        registered_by: officer.id,
      });

      alert(`Worker registered successfully!\nWorker ID: ${response.worker_code}`);
      setShowRegistrationModal(false);
      resetForm();
      loadWorkers();
    } catch (error: any) {
      console.error('Error registering worker:', error);
      alert('Failed to register worker: ' + (error.response?.data?.detail || error.message));
    } finally {
      setRegistering(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      father_name: '',
      aadhaar_number: '',
      date_of_birth: '',
      gender: 'male',
      phone: '',
      address_line1: '',
      address_line2: '',
      village: officer?.jurisdiction?.village || '',
      block: officer?.jurisdiction?.block || '',
      district: officer?.jurisdiction?.district || '',
      bank_name: '',
      account_number: '',
      ifsc_code: '',
    });
    setCapturedImage(null);
    setVerification({ isVerifying: false, isEligible: null, message: '' });
    stopCamera();
  };

  const filteredWorkers = workers.filter(worker =>
    worker.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.worker_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    worker.phone?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (officer?.role === 'block_officer') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Workers Management</h1>
          <p className="text-slate-600 mt-1">Register and manage workers with face recognition</p>
        </div>
        <button
          onClick={() => setShowRegistrationModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
        >
          <UserPlus className="w-5 h-5" />
          Register Worker
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, worker code, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">Worker Code</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">Name</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">Father's Name</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">Village</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">Phone</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-700">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) : filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No workers found
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((worker) => (
                  <tr key={worker.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-slate-800">{worker.worker_code}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{worker.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{worker.father_name}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{worker.village}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{worker.phone || 'N/A'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        worker.is_active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {worker.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showRegistrationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-800">Register New Worker</h2>
              <button
                onClick={() => {
                  setShowRegistrationModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                  <Camera className="w-5 h-5" />
                  Face ID Capture
                </h3>
                <div className="flex flex-col items-center gap-4">
                  {!capturedImage ? (
                    <>
                      {!stream ? (
                        <button
                          type="button"
                          onClick={startCamera}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <Camera className="w-5 h-5" />
                          Start Camera
                        </button>
                      ) : (
                        <div className="space-y-4">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="rounded-lg border-2 border-blue-300 w-full max-w-md transform -scale-x-100"
                          />
                          <div className="flex gap-2 justify-center">
                            <button
                              type="button"
                              onClick={capturePhoto}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
                            >
                              <Check className="w-5 h-5" />
                              Capture Photo
                            </button>
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="bg-slate-600 hover:bg-slate-700 text-white px-6 py-3 rounded-lg transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center py-4">
                      <div className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full flex items-center gap-2 mb-4">
                        <Check className="w-5 h-5" />
                        Photo Captured Successfully
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCapturedImage(null);
                          startCamera();
                        }}
                        className="text-slate-500 hover:text-blue-600 text-sm font-medium underline"
                      >
                        Retake Photo
                      </button>
                    </div>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Father's Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.father_name}
                    onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Aadhaar Number *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      pattern="[0-9]{12}"
                      maxLength={12}
                      placeholder="Enter 12-digit Aadhaar number"
                      value={formData.aadhaar_number}
                      onChange={handleAadhaarChange}
                      className={`flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        verification.isEligible === true ? 'border-blue-500 bg-blue-50' :
                        verification.isEligible === false ? 'border-red-300 bg-red-50' : 'border-slate-300'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={formData.aadhaar_number.length !== 12 || verification.isVerifying}
                      onClick={handleVerifyAadhaar}
                      className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${
                        verification.isEligible === true ? 'bg-blue-100 text-blue-700' :
                        'bg-slate-800 text-white hover:bg-slate-700'
                      } disabled:opacity-50`}
                    >
                      {verification.isVerifying ? 'Verifying...' : verification.isEligible === true ? 'Verified' : 'Verify'}
                    </button>
                  </div>
                  {verification.message && (
                    <p className={`mt-1.5 text-xs font-medium flex items-center gap-1.5 ${
                      verification.isEligible ? 'text-blue-600' : 'text-red-600'
                    }`}>
                      {verification.isEligible ? '✅' : '❌'} {verification.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Gender *</label>
                  <select
                    required
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Village *</label>
                  <input
                    type="text"
                    required
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Block *</label>
                  <input
                    type="text"
                    required
                    value={formData.block}
                    onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">District *</label>
                  <input
                    type="text"
                    required
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Address Line 1 *</label>
                  <input
                    type="text"
                    required
                    value={formData.address_line1}
                    onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Address Line 2</label>
                  <input
                    type="text"
                    value={formData.address_line2}
                    onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Account Number</label>
                  <input
                    type="text"
                    value={formData.account_number}
                    onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">IFSC Code</label>
                  <input
                    type="text"
                    value={formData.ifsc_code}
                    onChange={(e) => setFormData({ ...formData, ifsc_code: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-6 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowRegistrationModal(false);
                    resetForm();
                  }}
                  className="px-6 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!capturedImage || registering || !verification.isEligible}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
                >
                  {registering ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Registering...
                    </>
                  ) : (
                    'Register Worker'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
