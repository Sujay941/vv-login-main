import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  ApiResponse,
  DeleteAccountBody,
  LoginBody,
  PublicUser,
  SignupBody,
  UpdateProfileBody,
} from "./types";

type Feedback = { message: string; kind: "success" | "error" };

async function request(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body: SignupBody | LoginBody | DeleteAccountBody | UpdateProfileBody
): Promise<ApiResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Is it running?");
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    if (!response.ok) {
      throw new Error("Backend unavailable. Start the backend and check its MongoDB connection.");
    }
    throw new Error("The server returned an invalid response.");
  }

  let result: ApiResponse;
  try {
    result = (await response.json()) as ApiResponse;
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(result.message || "The request could not be completed.");
  }
  return result;
}

function isPublicUser(value: unknown): value is PublicUser {
  if (!value || typeof value !== "object") return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === "string" &&
    typeof user.name === "string" &&
    typeof user.email === "string" &&
    typeof user.dept === "string"
  );
}

function saveUser(user: PublicUser): void {
  localStorage.setItem("vvUser", JSON.stringify(user));
}

function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data: LoginBody = {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    };

    setPending(true);
    setFeedback(null);
    try {
      const result = await request("/api/login", "POST", data);
      if (!result.user || !isPublicUser(result.user)) {
        throw new Error("The server returned an invalid user.");
      }
      saveUser(result.user);
      window.location.assign("/dashboard");
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Login failed.",
        kind: "error",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const data: SignupBody = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      dept: String(form.get("dept") ?? ""),
      password: String(form.get("password") ?? ""),
    };

    setPending(true);
    setFeedback(null);
    try {
      const result = await request("/api/signup", "POST", data);
      formElement.reset();
      setMode("login");
      setFeedback({
        message: result.message || "Account created. Please log in.",
        kind: "success",
      });
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Sign up failed.",
        kind: "error",
      });
    } finally {
      setPending(false);
    }
  }

  function changeMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setFeedback(null);
  }

  return (
    <>
      <img className="brand-logo" src="/rcb-logo.png?v=2" alt="Royal Challengers Bengaluru logo" />
      <main className="auth-layout">
        <section className="auth-hero" aria-label="RCB inspired welcome">
          <div className="hero-content">
            <span className="hero-kicker">THE RCB SPIRIT</span>
            <h2>PLAY BOLD.<br />STAND TOGETHER.</h2>
            <p>Bring your passion. Your next innings starts here.</p>
            <span className="hero-tag">#PLAYBOLD</span>
          </div>
        </section>

        <section className="card auth-card">
          <header className="auth-heading">
            <span className="eyebrow">WELCOME BACK</span>
            <h1>VV Login</h1>
            <p>Sign in to continue to your account.</p>
          </header>

          <div className="tabs" role="tablist" aria-label="Account access">
            <button
              id="loginTab"
              className={`tab${mode === "login" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => changeMode("login")}
            >
              Login
            </button>
            <button
              id="signupTab"
              className={`tab${mode === "signup" ? " active" : ""}`}
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => changeMode("signup")}
            >
              Sign Up
            </button>
          </div>

          {mode === "login" ? (
            <form key="login" onSubmit={handleLogin}>
              <label htmlFor="loginEmail">Email address</label>
              <input id="loginEmail" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
              <label htmlFor="loginPassword">Password</label>
              <input id="loginPassword" name="password" type="password" placeholder="Your password" autoComplete="current-password" required />
              <button type="submit" className="btn" disabled={pending}>
                {pending ? "Signing in..." : "Login"}
              </button>
            </form>
          ) : (
            <form key="signup" onSubmit={handleSignup}>
              <label htmlFor="signupName">Full name</label>
              <input id="signupName" name="name" type="text" placeholder="Your name" autoComplete="name" required />
              <label htmlFor="signupEmail">Email address</label>
              <input id="signupEmail" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
              <label htmlFor="signupDept">Department</label>
              <input id="signupDept" name="dept" type="text" placeholder="e.g. CSE" required />
              <label htmlFor="signupPassword">Password</label>
              <input id="signupPassword" name="password" type="password" placeholder="At least 6 characters" autoComplete="new-password" minLength={6} required />
              <button type="submit" className="btn" disabled={pending}>
                {pending ? "Creating account..." : "Create Account"}
              </button>
            </form>
          )}

          <p id="message" aria-live="polite" className={feedback ? feedback.kind : ""}>
            {feedback?.message ?? ""}
          </p>
          <p className="auth-note">Secure sign in · Your details stay private</p>
        </section>
      </main>
    </>
  );
}

function DashboardPage() {
  const [user, setUser] = useState<PublicUser | null>(() => {
    const saved = localStorage.getItem("vvUser");
    if (!saved) return null;
    try {
      const parsed: unknown = JSON.parse(saved);
      return isPublicUser(parsed) ? parsed : null;
    } catch {
      localStorage.removeItem("vvUser");
      return null;
    }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) window.location.replace("/");
  }, [user]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setDialog(null);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const currentUser = user;
  if (!currentUser) return null;

  async function handleProfileUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const activeUser = user;
    if (!activeUser) return;
    const form = new FormData(event.currentTarget);
    const body: UpdateProfileBody = {
      currentEmail: activeUser.email,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      dept: String(form.get("dept") ?? ""),
      currentPassword: String(form.get("currentPassword") ?? ""),
      newPassword: String(form.get("newPassword") ?? ""),
      confirmPassword: String(form.get("confirmPassword") ?? ""),
    };

    setPending(true);
    setFeedback(null);
    try {
      const result = await request("/api/account", "PATCH", body);
      if (!result.user || !isPublicUser(result.user)) {
        throw new Error("The server returned an invalid user.");
      }
      setUser(result.user);
      saveUser(result.user);
      setDialog(null);
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Profile update failed.",
        kind: "error",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleAccountDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const activeUser = user;
    if (!activeUser) return;
    const form = new FormData(event.currentTarget);
    const body: DeleteAccountBody = {
      email: activeUser.email,
      password: String(form.get("password") ?? ""),
    };

    setPending(true);
    setFeedback(null);
    try {
      await request("/api/account", "DELETE", body);
      localStorage.removeItem("vvUser");
      window.location.replace("/");
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Account deletion failed.",
        kind: "error",
      });
    } finally {
      setPending(false);
    }
  }

  function logout() {
    localStorage.removeItem("vvUser");
    window.location.replace("/");
  }

  return (
    <>
      <img className="brand-logo" src="/rcb-logo.png?v=2" alt="Royal Challengers Bengaluru logo" />
      <div className="profile-menu-container" ref={menuRef}>
        <button
          className="profile-button"
          type="button"
          aria-label="Open profile menu"
          aria-expanded={menuOpen}
          aria-controls="profileMenu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {currentUser.name.charAt(0).toUpperCase()}
        </button>
        {menuOpen && (
          <div id="profileMenu" className="profile-menu">
            <div className="profile-summary">
              <div className="profile-avatar">{currentUser.name.charAt(0).toUpperCase()}</div>
              <strong>{currentUser.name}</strong>
              <span>{currentUser.email}</span>
            </div>
            <button className="profile-menu-item" type="button" onClick={() => { setMenuOpen(false); setDialog("edit"); setFeedback(null); }}>
              Edit profile
            </button>
            <button className="profile-menu-item" type="button" onClick={logout}>Log out</button>
          </div>
        )}
      </div>

      <main className="dashboard-page">
        <section className="card dashboard-card">
          <span className="eyebrow">THE RCB SPIRIT</span>
          <h1>RCB Dashboard</h1>
          <p className="welcome">Hello, <strong>{currentUser.name}</strong> 👋</p>
          <p>You are logged in as <span>{currentUser.email}</span></p>
          <p>Department: <strong>{currentUser.dept || "Not set"}</strong></p>
          <button className="btn btn-danger" type="button" onClick={() => { setDialog("delete"); setFeedback(null); }}>
            Delete Account
          </button>
        </section>
      </main>

      {dialog === "edit" && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section className="account-dialog" role="dialog" aria-modal="true" aria-labelledby="editTitle">
            <form onSubmit={handleProfileUpdate}>
              <h2 id="editTitle">Edit profile</h2>
              <label htmlFor="editName">Name</label>
              <input id="editName" name="name" type="text" autoComplete="name" defaultValue={currentUser.name} required />
              <label htmlFor="editEmail">Email</label>
              <input id="editEmail" name="email" type="email" autoComplete="email" defaultValue={currentUser.email} required />
              <label htmlFor="editDept">Department</label>
              <input id="editDept" name="dept" type="text" defaultValue={currentUser.dept} required />
              <label htmlFor="editCurrentPassword">Current password</label>
              <input id="editCurrentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
              <label htmlFor="editNewPassword">New password (optional)</label>
              <input id="editNewPassword" name="newPassword" type="password" autoComplete="new-password" minLength={6} />
              <label htmlFor="editConfirmPassword">Confirm new password</label>
              <input id="editConfirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={6} />
              {feedback && <p className={feedback.kind} aria-live="polite">{feedback.message}</p>}
              <div className="dialog-actions">
                <button className="btn btn-secondary" type="button" onClick={() => setDialog(null)}>Cancel</button>
                <button className="btn" type="submit" disabled={pending}>{pending ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {dialog === "delete" && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section className="account-dialog" role="dialog" aria-modal="true" aria-labelledby="deleteTitle">
            <form onSubmit={handleAccountDelete}>
              <h2 id="deleteTitle">Delete your account?</h2>
              <p>This permanently deletes your account from the database. This cannot be undone.</p>
              <label htmlFor="deletePassword">Confirm your password</label>
              <input id="deletePassword" name="password" type="password" autoComplete="current-password" required />
              {feedback && <p className={feedback.kind} aria-live="polite">{feedback.message}</p>}
              <div className="dialog-actions">
                <button className="btn btn-secondary" type="button" onClick={() => setDialog(null)}>Cancel</button>
                <button className="btn btn-danger" type="submit" disabled={pending}>
                  {pending ? "Deleting..." : "Permanently Delete"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export default function App() {
  return window.location.pathname === "/dashboard" ? <DashboardPage /> : <LoginPage />;
}
