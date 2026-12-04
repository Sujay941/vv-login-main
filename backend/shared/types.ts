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
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  dept: string;
  password: string;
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
  message: string;
  user?: PublicUser; // "?" means this field is optional
}
