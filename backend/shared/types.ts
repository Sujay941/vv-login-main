// ------------------------------------------------------------
// backend/shared/types.ts
// Types used by the backend API request and response handlers.
// ------------------------------------------------------------

// The user info we send to the browser (never includes the password!)
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
  role: UserRole;
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  dept: string;
  password: string;
  role?: "student" | "reviewer";
}

// What the browser sends to POST /api/login
export interface LoginBody {
  email: string;
  password: string;
}

// What the browser sends to DELETE /api/account
export interface DeleteAccountBody {
  email: string;
  password: string;
}

// What the browser sends to PATCH /api/account
export interface UpdateProfileBody {
  currentEmail: string;
  name: string;
  email: string;
  dept: string;
  currentPassword: string;
  newPassword?: string;
  confirmPassword?: string;
}

// Every reply from our API has a message, and sometimes a user
export interface ApiResponse {
  message?: string;
  user?: PublicUser;
  token?: string;
  applications?: unknown[];
  application?: unknown;
  history?: unknown;
  error?: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export type UserRole = "student" | "reviewer";

export type ApplicationStatus =
  | "pending"
  | "under_review"
  | "needs_documents"
  | "approved"
  | "rejected";

export interface ApplicationBody {
  type: string;
  studentId: string;
  fullName: string;
  universityEmail: string;
  department: string;
}

export interface ApplicationStatusBody {
  status: ApplicationStatus;
  note?: string;
}
