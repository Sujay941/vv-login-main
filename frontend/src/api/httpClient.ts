import type {
  ApiResponse,
  ApplicationStatusBody,
  DeleteAccountBody,
  LoginBody,
  NewApplicationBody,
  SignupBody,
  UpdateProfileBody,
  VerificationApplication,
} from "../types";
import type { ApiClient } from "./ApiClient";

class HttpApiClient implements ApiClient {
  private token(): string | null {
    return localStorage.getItem("vvToken");
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetch(path, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(this.token() ? { Authorization: `Bearer ${this.token()}` } : {}),
          ...init?.headers,
        },
      });
    } catch {
      throw new Error("Cannot reach the server. Is it running?");
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      throw new Error(response.ok
        ? "The server returned an invalid response."
        : "Backend unavailable. Start the backend and check its database connection.");
    }
    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new Error("The server returned an invalid response.");
    }
    if (!response.ok) {
      const message = result && typeof result === "object" &&
        typeof (result as Record<string, unknown>).message === "string"
        ? String((result as Record<string, unknown>).message)
        : "The request could not be completed.";
      throw new Error(message);
    }
    return result as T;
  }

  login(body: LoginBody): Promise<ApiResponse> {
    return this.request("/api/login", { method: "POST", body: JSON.stringify(body) });
  }

  signup(body: SignupBody): Promise<ApiResponse> {
    return this.request("/api/signup", { method: "POST", body: JSON.stringify(body) });
  }

  updateProfile(body: UpdateProfileBody): Promise<ApiResponse> {
    return this.request("/api/account", { method: "PATCH", body: JSON.stringify(body) });
  }

  deleteAccount(body: DeleteAccountBody): Promise<ApiResponse> {
    return this.request("/api/account", { method: "DELETE", body: JSON.stringify(body) });
  }

  async listApplications(): Promise<VerificationApplication[]> {
    const result = await this.request<{ applications: VerificationApplication[] }>("/api/applications");
    return result.applications.map((item) => this.mapApplication(item));
  }

  async getApplication(id: string): Promise<VerificationApplication> {
    const result = await this.request<{ application: VerificationApplication }>(
      `/api/applications/${encodeURIComponent(id)}`,
    );
    return this.mapApplication(result.application);
  }

  async submitApplication(body: NewApplicationBody): Promise<VerificationApplication> {
    const result = await this.request<{ application: VerificationApplication }>(
      "/api/applications",
      { method: "POST", body: JSON.stringify(body) },
    );
    return this.mapApplication(result.application);
  }

  async updateApplicationStatus(id: string, body: ApplicationStatusBody): Promise<VerificationApplication> {
    const result = await this.request<{ application: VerificationApplication }>(
      `/api/applications/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: JSON.stringify(body) },
    );
    return this.mapApplication(result.application);
  }

  private mapApplication(value: VerificationApplication): VerificationApplication {
    const raw = value as unknown as Record<string, unknown>;
    const status = raw.status as VerificationApplication["status"];
    return {
      id: typeof raw.id === "string" ? raw.id : typeof raw._id === "string" ? raw._id : String(raw._id ?? ""),
      applicant: typeof raw.fullName === "string" ? raw.fullName : String(raw.applicant ?? ""),
      studentId: typeof raw.studentId === "string" ? raw.studentId : "",
      email: typeof raw.universityEmail === "string" ? raw.universityEmail : "",
      department: typeof raw.department === "string" ? raw.department : "",
      type: typeof raw.type === "string" ? raw.type : "",
      submitted: typeof raw.createdAt === "string"
        ? new Date(raw.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        : "",
      status,
      nextAction: status === "needs_documents" ? "Upload required documents" : status === "approved" ? "No action needed" : "Awaiting review",
      reviewer: typeof raw.reviewer === "string" ? raw.reviewer : "",
      note: "",
      history: [],
    };
  }
}

export const httpApiClient: ApiClient = new HttpApiClient();
