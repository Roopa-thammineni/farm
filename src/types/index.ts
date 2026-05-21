export type OfficerRole = 'village_officer' | 'block_officer' | 'district_officer';
export type Gender = 'male' | 'female' | 'other';
export type ProjectStatus = 'pending_block_approval' | 'pending_district_approval' | 'active' | 'completed' | 'suspended';
export type AttendanceType = 'present' | 'half_day' | 'absent';
export type ApprovalStatus = 'pending_verification' | 'verified' | 'rejected';
export type WageStatus = 'pending' | 'calculated' | 'paid';

export interface Officer {
  id: number;
  user_id: string;
  officer_code: string;
  name: string;
  role: OfficerRole;
  email: string;
  jurisdiction: {
    village?: string;
    block?: string;
    district?: string;
  };
  is_active: boolean;
}

export interface Worker {
  id: number;
  worker_code: string;
  name: string;
  father_name: string;
  date_of_birth: string;
  gender: Gender;
  phone?: string;
  address_line1: string;
  address_line2: string;
  village: string;
  block: string;
  district: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  face_image_url: string;
  is_active: boolean;
  created_at: string;
}

export interface Project {
  id: number;
  project_code: string;
  name: string;
  description: string;
  project_type: string;
  work_type: string;
  work_quantity: string;
  village: string;
  block: string;
  district: string;
  latitude: number;
  longitude: number;
  estimated_workers: number;
  budget: number;
  start_date: string;
  end_date: string;
  status: ProjectStatus;
  materials_required: string[];
  site_photos: string[];
  created_by: number;
  created_at: string;
}

export interface Attendance {
  id: number;
  worker_id: number;
  project_id: number;
  attendance_date: string;
  check_in_time: string;
  latitude: number;
  longitude: number;
  face_match_score: number;
  attendance_type: AttendanceType;
  is_verified: boolean;
  recorded_by: number;
  face_image_url: string;
  wage_status: WageStatus;
}

export interface FraudAlert {
  id: number;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  status: 'new' | 'resolved';
  created_at: string;
}

export interface WorkProgress {
  id: number;
  project_id: number;
  submission_date: string;
  work_description: string;
  workers_count: number;
  images: Array<{
    url: string;
    timestamp: string;
    location: { latitude: number; longitude: number };
  }>;
  photo_url?: string; // Legacy
  location: { latitude: number; longitude: number };
  measurement: {
    quantity: string | number;
    unit: string;
  };
  latitude?: number; // Legacy
  longitude?: number; // Legacy
  timestamp: string;
  submitted_by: number;
  status: 'pending' | 'verified' | 'rejected' | 'pending_verification';
  verified_by?: number;
  created_at?: string;
}

export interface WageConfig {
  id: number;
  district: string;
  daily_rate: number;
  effective_date: string;
  set_by: number;
  updated_at: string;
}

export interface WageRecord {
  id: number;
  worker_id: number;
  project_id: number;
  period_start: string;
  period_end: string;
  working_days: number;
  daily_wage: number;
  amount: number;
  status: 'pending' | 'approved' | 'paid';
  calculated_by: number;
  approved_by?: number;
  payment_ref?: string;
  created_at: string;
}

export interface ProjectAssignment {
  id: number;
  project_id: number;
  worker_id: number;
  assigned_at: string;
  is_active: boolean;
  assigned_by: number;
}
