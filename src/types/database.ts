export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type BoardTheme = 'minimal' | 'playful' | 'editorial';
export type BoardStatus = 'draft' | 'published' | 'suspended';

export type RoleType =
  | 'Engineering'
  | 'Design'
  | 'Marketing'
  | 'Sales'
  | 'Operations'
  | 'Product'
  | 'Other';

export type CommitmentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
export type LocationType = 'Remote' | 'Hybrid' | 'Onsite';
export type PostingStatus = 'draft' | 'published' | 'closed';

export type ApplicantStage = 'new' | 'reviewing' | 'interview' | 'decided';
export type ApplicantDecision = 'hired' | 'rejected' | null;

export interface CustomQuestion {
  id: string;
  question: string;
  required: boolean;
}

export interface CulturePerk {
  id: string;
  text: string;
}

export interface SocialLinks {
  twitter?: string;
  linkedin?: string;
  website?: string;
  email?: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name?: string | null;
  created_at: string;
}

export interface Board {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  about?: string | null;
  logo_url?: string | null;
  theme: BoardTheme;
  primary_color: string;
  culture_perks: CulturePerk[];
  social_links: SocialLinks;
  status: BoardStatus;
  stripe_customer_id?: string | null;
  stripe_sub_id?: string | null;
  trial_ends_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Posting {
  id: string;
  board_id: string;
  title: string;
  role_type: RoleType;
  commitment: CommitmentType;
  location_type: LocationType;
  location_text?: string | null;
  salary_range?: string | null;
  description_html: string;
  custom_questions: CustomQuestion[];
  status: PostingStatus;
  created_at: string;
  updated_at: string;
  applicant_count?: number;
}

export interface Applicant {
  id: string;
  posting_id: string;
  board_id: string;
  full_name: string;
  email: string;
  portfolio_url?: string | null;
  answers: Record<string, string>;
  stage: ApplicantStage;
  decision: ApplicantDecision;
  owner_notes?: string | null;
  created_at: string;
  updated_at: string;
  posting?: Posting;
}
