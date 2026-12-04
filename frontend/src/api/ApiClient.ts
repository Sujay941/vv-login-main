import type {
  ApiResponse,
  ApplicationStatusBody,
  DeleteAccountBody,
  LoginBody,
  NewApplicationBody,
  PublicUser,
  SignupBody,
  UpdateProfileBody,
  VerificationApplication,
} from "../types";

export interface ApiClient {
  login(body: LoginBody): Promise<ApiResponse>;
  signup(body: SignupBody): Promise<ApiResponse>;
  updateProfile(body: UpdateProfileBody): Promise<ApiResponse>;
  deleteAccount(body: DeleteAccountBody): Promise<ApiResponse>;
  listApplications(): Promise<VerificationApplication[]>;
  getApplication(id: string): Promise<VerificationApplication>;
  submitApplication(body: NewApplicationBody): Promise<VerificationApplication>;
  updateApplicationStatus(id: string, body: ApplicationStatusBody): Promise<VerificationApplication>;
}

export function getPublicUser(value: unknown): PublicUser | null {
  if (!value || typeof value !== "object") return null;
  const user = value as Record<string, unknown>;
  if (
    typeof user.id !== "string" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    typeof user.dept !== "string"
  ) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    dept: user.dept,
    role: user.role === "reviewer" ? "reviewer" : "student",
  };
}
