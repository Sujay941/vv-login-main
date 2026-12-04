export type UserRole = "student" | "reviewer";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
  role: UserRole;
}

export interface SignupBody {
  name: string;
  email: string;
  dept: string;
  password: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface DeleteAccountBody {
  email: string;
  password: string;
}

export interface UpdateProfileBody {
  currentEmail: string;
  name: string;
  email: string;
  dept: string;
  currentPassword: string;
  newPassword?: string;
  confirmPassword?: string;
}

export interface ApiResponse {
  message: string;
  user?: PublicUser;
  token?: string;
}

export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "needs_documents"
  | "approved"
  | "rejected";

export interface VerificationApplication {
  id: string;
  applicant: string;
  studentId: string;
  email: string;
  department: string;
  type: string;
  submitted: string;
  status: ApplicationStatus;
  nextAction: string;
  reviewer: string;
  note: string;
  history: { label: string; date: string; detail: string }[];
}

export interface NewApplicationBody {
  type: string;
  studentId: string;
  fullName: string;
  universityEmail: string;
  department: string;
}

export interface ApplicationStatusBody {
  status: ApplicationStatus;
  note: string;
}
