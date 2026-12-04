import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Badge, Button, Card, Field, FluentProvider, Input, MessageBar, MessageBarBody,
  Select, Spinner, Tab, TabList, Text, Table, TableHeader, TableRow,
  TableHeaderCell, TableBody, TableCell, Textarea, webLightTheme,
} from "@fluentui/react-components";
import { Add24Regular, ClipboardTaskListLtr24Regular, DocumentCheckmark24Regular, PersonAccounts24Regular } from "@fluentui/react-icons";
import { httpApiClient } from "./api/httpClient";
import { getPublicUser } from "./api/ApiClient";
import type { ApplicationStatus, LoginBody, PublicUser, SignupBody, VerificationApplication } from "./types";

type Feedback = { text: string; tone: "success" | "error" } | null;
const statusLabel: Record<ApplicationStatus, string> = {
  pending: "Pending", under_review: "Under Review", needs_documents: "Needs documents",
  approved: "Approved", rejected: "Rejected",
};

function readUser(): PublicUser | null {
  try { return getPublicUser(JSON.parse(localStorage.getItem("vvUser") ?? "null")); }
  catch { return null; }
}
function saveSession(user: PublicUser, token?: string) {
  localStorage.setItem("vvUser", JSON.stringify(user));
  if (token) localStorage.setItem("vvToken", token);
}
function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function SignIn() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pending, setPending] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true); setFeedback(null);
    try {
      const body: LoginBody = { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") };
      const result = await httpApiClient.login(body);
      const user = getPublicUser(result.user);
      if (!user) throw new Error("The server returned an invalid user.");
      saveSession(user, result.token);
      navigate("/dashboard");
    } catch (error) { setFeedback({ text: error instanceof Error ? error.message : "Login failed.", tone: "error" }); }
    finally { setPending(false); }
  }

  async function signup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true); setFeedback(null);
    try {
      const body: SignupBody = {
        name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""),
        dept: String(form.get("dept") ?? ""), password: String(form.get("password") ?? ""),
      };
      const result = await httpApiClient.signup(body);
      setMode("login");
      setFeedback({ text: result.message || "Account created. Please log in.", tone: "success" });
    } catch (error) { setFeedback({ text: error instanceof Error ? error.message : "Sign up failed.", tone: "error" }); }
    finally { setPending(false); }
  }

  return (
    <main className="auth-layout">
      <section className="auth-hero"><div className="brand-mark"><DocumentCheckmark24Regular /> SV</div><h1>Student Verification</h1><p>Submit credentials, follow verification progress, and resolve document requests in one secure workspace.</p></section>
      <section className="auth-panel"><Card className="auth-card">
        <Text as="h2" size={700}>Welcome back</Text><Text>Sign in to continue to your verification workspace.</Text>
        <TabList selectedValue={mode} onTabSelect={(_, data) => { setMode(data.value as "login" | "signup"); setFeedback(null); }}>
          <Tab value="login">Login</Tab><Tab value="signup">Sign up</Tab>
        </TabList>
        {feedback && <MessageBar intent={feedback.tone === "success" ? "success" : "error"}><MessageBarBody>{feedback.text}</MessageBarBody></MessageBar>}
        {mode === "login" ? (
          <form onSubmit={login}><Field label="Email address"><Input name="email" type="email" defaultValue="maya.nair@university.edu" required /></Field><Field label="Password"><Input name="password" type="password" required /></Field><Button appearance="primary" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in securely"}</Button></form>
        ) : (
          <form onSubmit={signup}><Field label="Full name"><Input name="name" required /></Field><Field label="Email address"><Input name="email" type="email" required /></Field><Field label="Department"><Input name="dept" required /></Field><Field label="Password"><Input name="password" type="password" minLength={6} required /></Field><Button appearance="primary" type="submit" disabled={pending}>{pending ? "Creating…" : "Create account"}</Button></form>
        )}
      </Card></section>
    </main>
  );
}

function Shell({ user, title, children }: { user: PublicUser; title: string; children: ReactNode }) {
  const path = window.location.pathname;
  function logout() { localStorage.removeItem("vvUser"); localStorage.removeItem("vvToken"); navigate("/"); }
  return (
    <div className="app-shell"><header className="topbar"><button className="brand" type="button" onClick={() => navigate("/dashboard")}><DocumentCheckmark24Regular /> Student Verification</button><div className="user-chip"><span>{user.name}</span><b>{user.name.split(" ").map((part) => part[0]).join("")}</b></div></header>
      <div className="workspace"><aside className="sidebar"><nav>
        <button className={path === "/dashboard" ? "active" : ""} onClick={() => navigate("/dashboard")}><ClipboardTaskListLtr24Regular /> Dashboard</button>
        {user.role === "student" && <button className={path === "/applications/new" ? "active" : ""} onClick={() => navigate("/applications/new")}><Add24Regular /> New application</button>}
        {user.role === "reviewer" && <button className={path === "/review" ? "active" : ""} onClick={() => navigate("/review")}><PersonAccounts24Regular /> Review Queue</button>}
        <button onClick={logout}>Log out</button>
      </nav></aside><main className="main-content"><div className="page-heading"><h1>{title}</h1></div>{children}</main></div>
    </div>
  );
}

function badgeFor(status: ApplicationStatus) {
  if (status === "approved") return "filled";
  if (status === "needs_documents" || status === "under_review") return "tint";
  return "outline";
}

function Dashboard({ user }: { user: PublicUser }) {
  const [applications, setApplications] = useState<VerificationApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { httpApiClient.listApplications().then(setApplications).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load applications")).finally(() => setLoading(false)); }, []);
  return <Shell user={user} title="Verification Dashboard">
    {loading && <Spinner label="Loading applications" />}{error && <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar>}
    {!loading && !error && <>
      <section className="kpi-grid"><Card className="kpi"><Text>Applications</Text><strong>{applications.length}</strong></Card><Card className="kpi"><Text>Under review</Text><strong>{applications.filter((item) => item.status === "under_review").length}</strong></Card><Card className="kpi"><Text>Approved</Text><strong>{applications.filter((item) => item.status === "approved").length}</strong></Card></section>
      <Card className="table-card"><div className="card-header"><h2>Recent applications</h2>{user.role === "student" && <Button appearance="primary" onClick={() => navigate("/applications/new")}>New application</Button>}</div>
        {applications.length === 0 ? <Text>No applications submitted yet.</Text> : <Table><TableHeader><TableRow><TableHeaderCell>Application</TableHeaderCell><TableHeaderCell>Submitted</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell><TableHeaderCell>Next action</TableHeaderCell></TableRow></TableHeader><TableBody>{applications.map((item) => <TableRow key={item.id} onClick={() => navigate(`/applications/${item.id}`)}><TableCell>{item.type}</TableCell><TableCell>{item.submitted}</TableCell><TableCell><Badge appearance={badgeFor(item.status)}>{statusLabel[item.status]}</Badge></TableCell><TableCell>{item.nextAction}</TableCell></TableRow>)}</TableBody></Table>}
      </Card>
    </>}
  </Shell>;
}

function NewApplication({ user }: { user: PublicUser }) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget); setPending(true); setFeedback(null);
    try {
      const application = await httpApiClient.submitApplication({
        type: String(form.get("type") ?? ""), studentId: String(form.get("studentId") ?? ""),
        fullName: String(form.get("fullName") ?? ""), universityEmail: String(form.get("universityEmail") ?? ""),
        department: String(form.get("department") ?? ""),
      });
      setFeedback({ text: "Application submitted successfully.", tone: "success" });
      navigate(`/applications/${application.id}`);
    } catch (error) { setFeedback({ text: error instanceof Error ? error.message : "Could not submit application.", tone: "error" }); }
    finally { setPending(false); }
  }
  return <Shell user={user} title="New Verification Application"><Card className="form-card">
    {feedback && <MessageBar intent={feedback.tone === "success" ? "success" : "error"}><MessageBarBody>{feedback.text}</MessageBarBody></MessageBar>}
    <form onSubmit={submitApplication}><div className="form-grid"><Field label="Full name"><Input name="fullName" defaultValue={user.name} required /></Field><Field label="University email"><Input name="universityEmail" type="email" defaultValue={user.email} required /></Field><Field label="Department"><Input name="department" defaultValue={user.dept} required /></Field><Field label="Student ID"><Input name="studentId" defaultValue="STU-2026-1042" required /></Field></div><Field label="Verification type"><Select name="type" defaultValue="Identity and enrollment"><option>Identity and enrollment</option><option>Identity</option><option>Enrollment</option><option>Address</option></Select></Field><div className="action-row"><Button onClick={() => navigate("/dashboard")}>Cancel</Button><Button appearance="primary" type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit application"}</Button></div></form>
  </Card></Shell>;
}

function ApplicationDetail({ user }: { user: PublicUser }) {
  const id = window.location.pathname.split("/").pop() ?? "";
  const [application, setApplication] = useState<VerificationApplication | null>(null);
  const [status, setStatus] = useState<ApplicationStatus>("under_review");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  useEffect(() => { httpApiClient.getApplication(id).then((item) => { setApplication(item); setStatus(item.status); }).catch((caught) => setFeedback({ text: caught instanceof Error ? caught.message : "Could not load application.", tone: "error" })).finally(() => setLoading(false)); }, [id]);
  async function updateStatus() {
    setFeedback(null);
    try { const updated = await httpApiClient.updateApplicationStatus(id, { status, note }); setApplication(updated); setFeedback({ text: "Review status updated.", tone: "success" }); }
    catch (error) { setFeedback({ text: error instanceof Error ? error.message : "Could not update status.", tone: "error" }); }
  }
  return <Shell user={user} title={application ? `Application ${application.id}` : "Application Detail"}>{loading && <Spinner label="Loading application" />}{feedback && <MessageBar intent={feedback.tone === "success" ? "success" : "error"}><MessageBarBody>{feedback.text}</MessageBarBody></MessageBar>}
    {application && <><div className="detail-columns"><Card><h2>Applicant details</h2><dl><dt>Applicant</dt><dd>{application.applicant}</dd><dt>Student ID</dt><dd>{application.studentId}</dd><dt>Email</dt><dd>{application.email}</dd><dt>Department</dt><dd>{application.department}</dd></dl></Card><Card><h2>Status update</h2><dl><dt>Submitted</dt><dd>{application.submitted}</dd><dt>Reviewer</dt><dd>{application.reviewer || "Unassigned"}</dd><dt>Required update</dt><dd>{application.nextAction}</dd></dl></Card></div>
      {user.role === "reviewer" && <Card className="review-card"><Field label="Status"><Select value={status} onChange={(_, data) => setStatus(data.value as ApplicationStatus)}><option value="pending">Pending</option><option value="under_review">Under Review</option><option value="needs_documents">Needs documents</option><option value="approved">Approved</option><option value="rejected">Rejected</option></Select></Field><Field label="Review note"><Textarea value={note} onChange={(_, data) => setNote(data.value)} /></Field><Button appearance="primary" onClick={updateStatus}>Save review</Button></Card>}
    </>}
  </Shell>;
}

function ReviewQueue({ user }: { user: PublicUser }) {
  const [applications, setApplications] = useState<VerificationApplication[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  useEffect(() => { httpApiClient.listApplications().then(setApplications).catch((caught) => setFeedback({ text: caught instanceof Error ? caught.message : "Could not load queue.", tone: "error" })); }, []);
  return <Shell user={user} title="Review Queue">{feedback && <MessageBar intent="error"><MessageBarBody>{feedback.text}</MessageBarBody></MessageBar>}<Card className="table-card">{applications.length === 0 ? <Text>No applications in the queue.</Text> : <Table><TableHeader><TableRow><TableHeaderCell>Applicant</TableHeaderCell><TableHeaderCell>Student ID</TableHeaderCell><TableHeaderCell>Type</TableHeaderCell><TableHeaderCell>Submitted</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell><TableHeaderCell>Action</TableHeaderCell></TableRow></TableHeader><TableBody>{applications.map((item) => <TableRow key={item.id}><TableCell>{item.applicant}</TableCell><TableCell>{item.studentId}</TableCell><TableCell>{item.type}</TableCell><TableCell>{item.submitted}</TableCell><TableCell><Badge appearance={badgeFor(item.status)}>{statusLabel[item.status]}</Badge></TableCell><TableCell><Button size="small" onClick={() => navigate(`/applications/${item.id}`)}>Open</Button></TableCell></TableRow>)}</TableBody></Table>}</Card></Shell>;
}

export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => { const update = () => setPath(window.location.pathname); window.addEventListener("popstate", update); return () => window.removeEventListener("popstate", update); }, []);
  const user = readUser();
  return <FluentProvider theme={webLightTheme}>
    {!user ? <SignIn /> : <>
      {path === "/dashboard" && <Dashboard user={user} />}
      {path === "/applications/new" && user.role === "student" && <NewApplication user={user} />}
      {path.startsWith("/applications/") && <ApplicationDetail user={user} />}
      {path === "/review" && user.role === "reviewer" && <ReviewQueue user={user} />}
      {path === "/" && <Dashboard user={user} />}
    </>}
  </FluentProvider>;
}
