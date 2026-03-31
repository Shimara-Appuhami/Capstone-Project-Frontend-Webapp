import React from "react";
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from "react-router-dom";

declare global {
  interface Window {
    RUNTIME_CONFIG?: {
      gatewayBaseUrl?: string;
      studentServiceBaseUrl?: string;
      subjectServiceBaseUrl?: string;
      documentServiceBaseUrl?: string;
    };
  }
}

type StudentRecord = {
  id: number;
  studentNumber: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  academicYear: string;
  status: string;
  profileImageUrl?: string | null;
};

type SubjectRecord = {
  id: string;
  subjectCode: string;
  title: string;
  department: string;
  semester: string;
  credits: number;
  description: string;
};

type DocumentRecord = {
  id: string;
  studentId: number;
  title: string;
  documentType: string;
  notes?: string | null;
  fileName: string;
  contentType: string;
  accessUrl: string;
  uploadedAt?: string;
};

type StudentFormState = {
  studentNumber: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  department: string;
  academicYear: string;
  status: string;
  profileImageUrl: string;
};

type SubjectFormState = {
  subjectCode: string;
  title: string;
  department: string;
  semester: string;
  credits: string;
  description: string;
};

type DocumentFormState = {
  studentId: string;
  title: string;
  documentType: string;
  notes: string;
};

type DashboardShellProps = {
  gatewayBaseUrl: string;
  students: StudentRecord[];
  subjects: SubjectRecord[];
  documents: DocumentRecord[];
  activityLog: string[];
  refreshing: boolean;
  studentForm: StudentFormState;
  subjectForm: SubjectFormState;
  documentForm: DocumentFormState;
  editingStudentId: number | null;
  editingSubjectId: string | null;
  documentFilterStudentId: string;
  documentFilterType: string;
  onStudentFormChange: React.Dispatch<React.SetStateAction<StudentFormState>>;
  onSubjectFormChange: React.Dispatch<React.SetStateAction<SubjectFormState>>;
  onDocumentFormChange: React.Dispatch<React.SetStateAction<DocumentFormState>>;
  onDocumentFilterStudentIdChange: React.Dispatch<React.SetStateAction<string>>;
  onDocumentFilterTypeChange: React.Dispatch<React.SetStateAction<string>>;
  onDocumentChange: (file: File | null) => void;
  onStudentProfileImageChange: (file: File | null) => void;
  onRefreshAll: () => Promise<void>;
  onStudentSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onSubjectSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onDocumentSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onEditStudent: (student: StudentRecord) => void;
  onDeleteStudent: (student: StudentRecord) => Promise<void>;
  onCancelStudentEdit: () => void;
  onEditSubject: (subject: SubjectRecord) => void;
  onDeleteSubject: (subject: SubjectRecord) => Promise<void>;
  onCancelSubjectEdit: () => void;
  onDeleteDocument: (document: DocumentRecord) => Promise<void>;
};

const gatewayBaseUrl = (window.RUNTIME_CONFIG?.gatewayBaseUrl ?? "http://localhost:8080").replace(/\/$/, "");
const directServiceBaseUrls = {
  students: (window.RUNTIME_CONFIG?.studentServiceBaseUrl ?? "http://localhost:8081").replace(/\/$/, ""),
  subjects: (window.RUNTIME_CONFIG?.subjectServiceBaseUrl ?? "http://localhost:8082").replace(/\/$/, ""),
  documents: (window.RUNTIME_CONFIG?.documentServiceBaseUrl ?? "http://localhost:8083").replace(/\/$/, "")
};

const emptyStudentForm: StudentFormState = {
  studentNumber: "",
  fullName: "",
  email: "",
  phoneNumber: "",
  department: "",
  academicYear: "",
  status: "Active",
  profileImageUrl: ""
};

const emptySubjectForm: SubjectFormState = {
  subjectCode: "",
  title: "",
  department: "",
  semester: "",
  credits: "3",
  description: ""
};

const emptyDocumentForm: DocumentFormState = {
  studentId: "",
  title: "",
  documentType: "PROFILE_IMAGE",
  notes: ""
};

const studentStatuses = ["Active", "Pending", "Suspended", "Graduated"];
const subjectDepartments = ["Cloud Engineering", "Software Engineering", "Information Systems", "Business Analytics", "Engineering", "Computing"];
const subjectSemesters = ["Semester 1", "Semester 2", "Semester 3", "Semester 4"];

const documentTypeOptions = [
  { value: "PROFILE_IMAGE", label: "Profile Image" },
  { value: "TRANSCRIPT", label: "Transcript" },
  { value: "ID_CARD", label: "ID Card" },
  { value: "CERTIFICATE", label: "Certificate" },
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "OTHER", label: "Other" }
];

const navigationItems = [
  { to: "/", label: "Dashboard" },
  { to: "/students", label: "Students" },
  { to: "/subjects", label: "Subjects" },
  { to: "/documents", label: "Documents" },
  { to: "/activity", label: "Activity" }
];

function App() {
  return (
    <BrowserRouter>
      <StudentManagementApp />
    </BrowserRouter>
  );
}

function StudentManagementApp() {
  const location = useLocation();
  const [students, setStudents] = React.useState<StudentRecord[]>([]);
  const [subjects, setSubjects] = React.useState<SubjectRecord[]>([]);
  const [documents, setDocuments] = React.useState<DocumentRecord[]>([]);
  const [activityLog, setActivityLog] = React.useState<string[]>([]);
  const [studentForm, setStudentForm] = React.useState<StudentFormState>(emptyStudentForm);
  const [subjectForm, setSubjectForm] = React.useState<SubjectFormState>(emptySubjectForm);
  const [documentForm, setDocumentForm] = React.useState<DocumentFormState>(emptyDocumentForm);
  const [documentFile, setDocumentFile] = React.useState<File | null>(null);
  const [studentProfileImageFile, setStudentProfileImageFile] = React.useState<File | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [editingStudentId, setEditingStudentId] = React.useState<number | null>(null);
  const [editingSubjectId, setEditingSubjectId] = React.useState<string | null>(null);
  const [documentFilterStudentId, setDocumentFilterStudentId] = React.useState("");
  const [documentFilterType, setDocumentFilterType] = React.useState("");

  // small helper to append an entry to the activity log
  const log = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setActivityLog((current) => [`[${timestamp}] ${message}`, ...current].slice(0, 24));
  };

  function resolveFallbackBaseUrl(path: string) {
    if (path.startsWith("/api/students")) return directServiceBaseUrls.students;
    if (path.startsWith("/api/subjects")) return directServiceBaseUrls.subjects;
    if (path.startsWith("/api/documents")) return directServiceBaseUrls.documents;
    return null;
  }

  async function parseJsonResponse<T>(response: Response): Promise<T | null> {
    if (response.status === 204) return null;
    return (await response.json()) as T;
  }

  // Performs a JSON HTTP request against the API gateway and throws on non-OK.
  // If the gateway is unavailable locally, retry against the target service.
  async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T | null> {
    const primaryUrl = `${gatewayBaseUrl}${path}`;
    const fallbackBaseUrl = resolveFallbackBaseUrl(path);

    try {
      const response = await fetch(primaryUrl, options);
      if (!response.ok) {
        const text = await response.text();
        const message = text || `${response.status} ${response.statusText}`;
        throw new Error(message);
      }

      return await parseJsonResponse<T>(response);
    } catch (err) {
      if (!fallbackBaseUrl || fallbackBaseUrl === gatewayBaseUrl) {
        const message = err instanceof Error ? err.message : String(err);
        log(`HTTP ${path} failed: ${message}`);
        throw err;
      }

      log(`Gateway request failed for ${path}; retrying via ${fallbackBaseUrl}.`);

      try {
        const fallbackResponse = await fetch(`${fallbackBaseUrl}${path}`, options);
        if (!fallbackResponse.ok) {
          const text = await fallbackResponse.text();
          const message = text || `${fallbackResponse.status} ${fallbackResponse.statusText}`;
          throw new Error(message);
        }

        return await parseJsonResponse<T>(fallbackResponse);
      } catch (fallbackError) {
        const message = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
        log(`HTTP ${path} failed via gateway and direct service: ${message}`);
        throw fallbackError;
      }
    }
  }

  const normalizeAssetUrl = (value?: string | null) => {
    if (!value) return "";
    if (/^https?:\/\//i.test(value)) return value;
    return `${gatewayBaseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
  };

  async function loadStudents() {
    try {
      const nextStudents = (await requestJson<StudentRecord[]>('/api/students')) || [];
      setStudents(nextStudents);
      setDocumentForm((current) => {
        const hasSelection = nextStudents.some((student) => String(student.id) === current.studentId);
        return { ...current, studentId: hasSelection ? current.studentId : nextStudents[0] ? String(nextStudents[0].id) : "" };
      });
      setDocumentFilterStudentId((current) => (current && !nextStudents.some((student) => String(student.id) === current) ? "" : current));
      log(`Loaded ${nextStudents.length} student records.`);
    } catch (err) {
      setStudents([]);
      log(`Failed to load students: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function loadSubjects() {
    try {
      const nextSubjects = (await requestJson<SubjectRecord[]>('/api/subjects')) || [];
      setSubjects(nextSubjects);
      log(`Loaded ${nextSubjects.length} subject records.`);
    } catch (err) {
      setSubjects([]);
      log(`Failed to load subjects: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function loadDocuments() {
    try {
      const nextDocuments = (await requestJson<DocumentRecord[]>('/api/documents')) || [];
      setDocuments(nextDocuments);
      log(`Loaded ${nextDocuments.length} student documents.`);
    } catch (err) {
      setDocuments([]);
      log(`Failed to load documents: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function refreshAll() {
    setRefreshing(true);
    const results = await Promise.allSettled([loadStudents(), loadSubjects(), loadDocuments()]);
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') return;
      const area = ['students','subjects','documents'][index];
      log(`Refresh failed for ${area}: ${result.reason?.message ?? result.reason}`);
    });
    setRefreshing(false);
  }

  async function refreshCurrentPage(pathname: string) {
    setRefreshing(true);
    const tasks: Array<Promise<void>> = [];
    const taskNames: string[] = [];

    if (pathname === '/students') {
      tasks.push(loadStudents()); taskNames.push('students');
    } else if (pathname === '/subjects') {
      tasks.push(loadSubjects()); taskNames.push('subjects');
    } else if (pathname === '/documents') {
      tasks.push(loadStudents(), loadDocuments()); taskNames.push('students','documents');
    } else if (pathname === '/activity') {
      taskNames.push('activity');
    } else {
      tasks.push(loadStudents(), loadSubjects(), loadDocuments()); taskNames.push('students','subjects','documents');
    }

    const results = await Promise.allSettled(tasks);
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') return;
      log(`Refresh failed for ${taskNames[index]}: ${result.reason?.message ?? result.reason}`);
    });
    setRefreshing(false);
  }

  React.useEffect(() => {
    void refreshCurrentPage(location.pathname);
  }, [location.pathname]);

  async function uploadStudentProfileImage(studentId: number, file: File) {
    const formData = new FormData();
    formData.append("studentId", String(studentId));
    formData.append("title", `${studentForm.fullName || studentForm.studentNumber || `Student ${studentId}`} Profile Image`);
    formData.append("documentType", "PROFILE_IMAGE");
    formData.append("notes", "Uploaded from the student registry form.");
    formData.append("file", file);

    const uploadedDocument = await requestJson<DocumentRecord>("/api/documents", {
      method: "POST",
      body: formData
    });

    if (!uploadedDocument) {
      throw new Error("Document upload returned empty response");
    }
    await requestJson(`/api/students/${studentId}/profile-image`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileImageUrl: uploadedDocument.accessUrl })
    });
  }

  async function handleStudentSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      ...studentForm,
      profileImageUrl: studentForm.profileImageUrl.trim() || null
    };

    try {
      const isEditing = editingStudentId !== null;
      const savedStudent = await requestJson<StudentRecord>(isEditing ? `/api/students/${editingStudentId}` : "/api/students", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!savedStudent) {
        throw new Error('Student save returned empty response');
      }

      if (studentProfileImageFile) {
        await uploadStudentProfileImage(savedStudent.id, studentProfileImageFile);
      }
      setStudentForm(emptyStudentForm);
      setStudentProfileImageFile(null);
      setEditingStudentId(null);
      log(`${isEditing ? "Updated" : "Registered"} student ${studentForm.fullName}.`);
      await loadStudents();
      if (studentProfileImageFile) {
        await loadDocuments();
      }
    } catch (error) {
      log(`Student save failed: ${(error as Error).message}`);
    }
  }

  async function handleSubjectSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const isEditing = editingSubjectId !== null;
      await requestJson(isEditing ? `/api/subjects/${editingSubjectId}` : "/api/subjects", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...subjectForm,
          credits: Number(subjectForm.credits)
        })
      });
      setSubjectForm(emptySubjectForm);
      setEditingSubjectId(null);
      log(`${isEditing ? "Updated" : "Added"} subject ${subjectForm.subjectCode}.`);
      await loadSubjects();
    } catch (error) {
      log(`Subject save failed: ${(error as Error).message}`);
    }
  }
  async function handleDocumentSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!documentFile || !documentForm.studentId) {
      log("Select a student and a file before uploading a document.");
      return;
    }

    const formData = new FormData();
    formData.append("studentId", documentForm.studentId);
    formData.append("title", documentForm.title);
    formData.append("documentType", documentForm.documentType);
    if (documentForm.notes.trim()) {
      formData.append("notes", documentForm.notes.trim());
    }
    formData.append("file", documentFile);

    try {
      const uploadedDocument = await requestJson<DocumentRecord>("/api/documents", {
        method: "POST",
        body: formData
      });

      if (!uploadedDocument) {
        throw new Error("Document upload returned empty response");
      }
      if (documentForm.documentType === "PROFILE_IMAGE") {
        await requestJson(`/api/students/${documentForm.studentId}/profile-image`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileImageUrl: uploadedDocument.accessUrl })
        });
        await loadStudents();
        log(`Updated student profile image for student ${documentForm.studentId}.`);
      }

      const uploadedFileName = documentFile.name;
      setDocumentFile(null);
      setDocumentForm((current) => ({ ...emptyDocumentForm, studentId: current.studentId }));
      event.currentTarget.reset();
      log(`Uploaded student document ${uploadedFileName}.`);
      await loadDocuments();
    } catch (error) {
      log(`Document upload failed: ${(error as Error).message}`);
    }
  }

  function handleEditStudent(student: StudentRecord) {
    setEditingStudentId(student.id);
    setStudentForm(toStudentForm(student));
    log(`Editing student ${student.fullName}.`);
  }

  async function handleDeleteStudent(student: StudentRecord) {
    try {
      await requestJson(`/api/students/${student.id}`, { method: "DELETE" });
      if (editingStudentId === student.id) {
        setEditingStudentId(null);
        setStudentForm(emptyStudentForm);
      }
      log(`Deleted student ${student.fullName}.`);
      await loadStudents();
      await loadDocuments();
    } catch (error) {
      log(`Student delete failed: ${(error as Error).message}`);
    }
  }

  function handleCancelStudentEdit() {
    setEditingStudentId(null);
    setStudentForm(emptyStudentForm);
    setStudentProfileImageFile(null);
  }

  function handleEditSubject(subject: SubjectRecord) {
    setEditingSubjectId(subject.id);
    setSubjectForm(toSubjectForm(subject));
    log(`Editing subject ${subject.subjectCode}.`);
  }

  async function handleDeleteSubject(subject: SubjectRecord) {
    try {
      await requestJson(`/api/subjects/${subject.id}`, { method: "DELETE" });
      if (editingSubjectId === subject.id) {
        setEditingSubjectId(null);
        setSubjectForm(emptySubjectForm);
      }
      log(`Deleted subject ${subject.subjectCode}.`);
      await loadSubjects();
    } catch (error) {
      log(`Subject delete failed: ${(error as Error).message}`);
    }
  }

  function handleCancelSubjectEdit() {
    setEditingSubjectId(null);
    setSubjectForm(emptySubjectForm);
  }

  async function handleDeleteDocument(document: DocumentRecord) {
    try {
      const student = students.find((item) => item.id === document.studentId);
      const currentProfileUrl = normalizeAssetUrl(student?.profileImageUrl);
      const documentUrl = normalizeAssetUrl(document.accessUrl);

      await requestJson(`/api/documents/${document.id}`, { method: "DELETE" });

      if (document.documentType === "PROFILE_IMAGE" && student && currentProfileUrl === documentUrl) {
        await requestJson(`/api/students/${student.id}/profile-image`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileImageUrl: "" })
        });
        await loadStudents();
      }

      log(`Deleted document ${document.title}.`);
      await loadDocuments();
    } catch (error) {
      log(`Document delete failed: ${(error as Error).message}`);
    }
  }

  return (
    <DashboardShell
      gatewayBaseUrl={gatewayBaseUrl}
      students={students}
      subjects={subjects}
      documents={documents}
      activityLog={activityLog}
      refreshing={refreshing}
      studentForm={studentForm}
      subjectForm={subjectForm}
      documentForm={documentForm}
      editingStudentId={editingStudentId}
      editingSubjectId={editingSubjectId}
      documentFilterStudentId={documentFilterStudentId}
      documentFilterType={documentFilterType}
      onStudentFormChange={setStudentForm}
      onSubjectFormChange={setSubjectForm}
      onDocumentFormChange={setDocumentForm}
      onDocumentFilterStudentIdChange={setDocumentFilterStudentId}
      onDocumentFilterTypeChange={setDocumentFilterType}
      onDocumentChange={setDocumentFile}
      onStudentProfileImageChange={setStudentProfileImageFile}
      onRefreshAll={refreshAll}
      onStudentSubmit={handleStudentSubmit}
      onSubjectSubmit={handleSubjectSubmit}
      onDocumentSubmit={handleDocumentSubmit}
      onEditStudent={handleEditStudent}
      onDeleteStudent={handleDeleteStudent}
      onCancelStudentEdit={handleCancelStudentEdit}
      onEditSubject={handleEditSubject}
      onDeleteSubject={handleDeleteSubject}
      onCancelSubjectEdit={handleCancelSubjectEdit}
      onDeleteDocument={handleDeleteDocument}
    />
  );
}

function DashboardShell(props: DashboardShellProps) {
  return (
    <div className="min-h-screen px-3 py-3 text-slate-900 sm:px-4 lg:px-5">
      <div className="grid w-full gap-3 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="sticky top-3 h-[calc(100vh-1.5rem)] overflow-hidden rounded-[1rem] border border-slate-200 bg-white text-slate-900 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="flex h-full flex-col">
            <div className="border-b border-slate-200 px-4 py-4">
              <Link to="/" className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-sky-600 text-xs font-black uppercase tracking-[0.18em] text-white">
                  SMS
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-700">Student Management</p>
                  <h1 className="mt-1 font-display text-xl text-slate-950">Operations Hub</h1>
                </div>
              </Link>
            </div>

            <div className="px-3 py-4">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-400">Pages</p>
              <nav className="mt-3 flex flex-col gap-1.5">
                {navigationItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? "bg-sky-600 text-white shadow-sm shadow-sky-200"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                      }`
                    }
                  >
                    <div className="text-[11px] uppercase tracking-[0.22em] opacity-70">
                      {item.to === "/" ? "Overview" : "Module"}
                    </div>
                    <div className="mt-1">{item.label}</div>
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="mt-auto border-t border-slate-200 px-4 py-4">
              <div className="rounded-lg bg-slate-50 px-3 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-700">Gateway</div>
                <div className="mt-3 break-all text-sm leading-6 text-slate-700">{props.gatewayBaseUrl}</div>
              </div>
              <button
                type="button"
                onClick={() => void props.onRefreshAll()}
                disabled={props.refreshing}
                className="mt-3 w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {props.refreshing ? "Refreshing..." : "Refresh Data"}
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0">
         

          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage
                  gatewayBaseUrl={props.gatewayBaseUrl}
                  students={props.students}
                  subjects={props.subjects}
                  documents={props.documents}
                  refreshing={props.refreshing}
                  onRefreshAll={props.onRefreshAll}
                />
              }
            />
            <Route
              path="/students"
              element={
                <StudentsPage
                  students={props.students}
                  studentForm={props.studentForm}
                  editingStudentId={props.editingStudentId}
                  onStudentFormChange={props.onStudentFormChange}
                  onStudentProfileImageChange={props.onStudentProfileImageChange}
                  onStudentSubmit={props.onStudentSubmit}
                  onEditStudent={props.onEditStudent}
                  onDeleteStudent={props.onDeleteStudent}
                  onCancelStudentEdit={props.onCancelStudentEdit}
                />
              }
            />
            <Route
              path="/subjects"
              element={
                <SubjectsPage
                  subjects={props.subjects}
                  subjectForm={props.subjectForm}
                  editingSubjectId={props.editingSubjectId}
                  onSubjectFormChange={props.onSubjectFormChange}
                  onSubjectSubmit={props.onSubjectSubmit}
                  onEditSubject={props.onEditSubject}
                  onDeleteSubject={props.onDeleteSubject}
                  onCancelSubjectEdit={props.onCancelSubjectEdit}
                />
              }
            />
            <Route
              path="/documents"
              element={
                <DocumentsPage
                  students={props.students}
                  documents={props.documents}
                  documentForm={props.documentForm}
                  documentFilterStudentId={props.documentFilterStudentId}
                  documentFilterType={props.documentFilterType}
                  gatewayBaseUrl={props.gatewayBaseUrl}
                  onDocumentFormChange={props.onDocumentFormChange}
                  onDocumentFilterStudentIdChange={props.onDocumentFilterStudentIdChange}
                  onDocumentFilterTypeChange={props.onDocumentFilterTypeChange}
                  onDocumentChange={props.onDocumentChange}
                  onDocumentSubmit={props.onDocumentSubmit}
                  onDeleteDocument={props.onDeleteDocument}
                />
              }
            />
            <Route path="/activity" element={<ActivityPage activityLog={props.activityLog} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function DashboardPage({
  gatewayBaseUrl,
  students,
  subjects,
  documents,
  refreshing,
  onRefreshAll
}: {
  gatewayBaseUrl: string;
  students: StudentRecord[];
  subjects: SubjectRecord[];
  documents: DocumentRecord[];
  refreshing: boolean;
  onRefreshAll: () => Promise<void>;
}) {
  const activeStudents = students.filter((student) => student.status === "Active").length;
  const profileImages = documents.filter((document) => document.documentType === "PROFILE_IMAGE").length;

  return (
    <div className="grid gap-3 lg:grid-cols-[1.75fr_1fr]">
      <section className="overflow-hidden rounded-[1rem] border border-slate-200 bg-white p-5 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
          Centralized administration
        </div>
        <h2 className="mt-4 max-w-4xl font-display text-3xl leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
          Run admissions, curriculum, and document handling from one React workspace.
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-700 sm:text-base">
          Student records hold identity and academic fields, subjects map curriculum data, and document uploads support profile images, transcripts, IDs, certificates, and other student files.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <StatCard label="Students" value={String(students.length)} tone="sky" />
          <StatCard label="Active" value={String(activeStudents)} tone="emerald" />
          <StatCard label="Subjects" value={String(subjects.length)} tone="slate" />
          <StatCard label="Images" value={String(profileImages)} tone="sky" />
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <QuickLinkCard to="/students" title="Student Registry" description="Create, update, and remove student profiles with image support." />
          <QuickLinkCard to="/subjects" title="Subject Planner" description="Maintain codes, semesters, credits, and descriptions." />
          <QuickLinkCard to="/documents" title="Document Vault" description="Upload files per student and filter by student or document type." />
        </div>
      </section>

      {/* <aside className="relative overflow-hidden rounded-[1rem] border border-slate-200 bg-white px-3 py-4 text-slate-900 shadow-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(96,165,250,0.10),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(52,211,153,0.12),transparent_32%)]" />
        <div className="relative flex h-full flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Gateway status</p>
            <h3 className="mt-3 font-display text-2xl text-slate-950">Student images and supporting files use the same service gateway.</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              The frontend normalizes local and GCS asset URLs so uploaded profile images render correctly in both environments.
            </p>
          </div>
          <div className="space-y-4">
            <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-4">
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-200/70">Gateway URL</div>
              <div className="mt-3 break-all text-sm font-semibold leading-6 text-slate-700">{gatewayBaseUrl}</div>
            </div>
            <button
              type="button"
              onClick={() => void onRefreshAll()}
              disabled={refreshing}
              className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold uppercase tracking-[0.18em] text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {refreshing ? "Refreshing..." : "Refresh All Services"}
            </button>
          </div>
        </div>
      </aside> */}
    </div>
  );
}
function StudentsPage({
  students,
  studentForm,
  editingStudentId,
  onStudentFormChange,
  onStudentProfileImageChange,
  onStudentSubmit,
  onEditStudent,
  onDeleteStudent,
  onCancelStudentEdit
}: {
  students: StudentRecord[];
  studentForm: StudentFormState;
  editingStudentId: number | null;
  onStudentFormChange: React.Dispatch<React.SetStateAction<StudentFormState>>;
  onStudentProfileImageChange: (file: File | null) => void;
  onStudentSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onEditStudent: (student: StudentRecord) => void;
  onDeleteStudent: (student: StudentRecord) => Promise<void>;
  onCancelStudentEdit: () => void;
}) {
  const [showForm, setShowForm] = React.useState(false);

  React.useEffect(() => {
    if (editingStudentId !== null) {
      setShowForm(true);
    }
  }, [editingStudentId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    await onStudentSubmit(event);
    setShowForm(false);
  }

  function handleAddNew() {
    onCancelStudentEdit();
    setShowForm(true);
  }

  function handleEdit(student: StudentRecord) {
    onEditStudent(student);
    setShowForm(true);
  }

  function handleCancel() {
    onCancelStudentEdit();
    setShowForm(false);
  }

  return (
    <Panel title="Student Registry" subtitle="Admissions / Enrollment">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
         
          <button
            type="button"
            onClick={handleAddNew}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            + Add New Student
          </button>
        </div>

        <DataTableContainer>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Student Number</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Academic Year</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-slate-500">
                    No students registered yet. Seed data will appear when the backend starts with an empty database.
                  </td>
                </tr>
              ) : (
                students.map((student, index) => (
                  <tr key={student.id} className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"} transition hover:bg-sky-50`}>
                    <td className="px-4 py-4 text-slate-700">{student.id}</td>
                    <td className="px-4 py-4 font-medium text-slate-950">{student.studentNumber}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <StudentAvatar student={student} />
                        <span className="font-medium text-slate-950">{student.fullName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-700">{student.email}</td>
                    <td className="px-4 py-4 text-slate-700">{student.phoneNumber}</td>
                    <td className="px-4 py-4 text-slate-700">{student.department}</td>
                    <td className="px-4 py-4 text-slate-700">{student.academicYear}</td>
                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">
                        {student.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <ActionButton tone="sky" onClick={() => handleEdit(student)}>Edit</ActionButton>
                        <ActionButton tone="rose" onClick={() => void onDeleteStudent(student)}>Delete</ActionButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </DataTableContainer>

        {showForm ? (
          <FormCard title={editingStudentId === null ? "Add New Student" : "Edit Student"}>
            <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)}>
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Student number" value={studentForm.studentNumber} onChange={(value) => onStudentFormChange((current) => ({ ...current, studentNumber: value }))} />
                <Input label="Full name" value={studentForm.fullName} onChange={(value) => onStudentFormChange((current) => ({ ...current, fullName: value }))} />
                <Input label="Email" type="email" value={studentForm.email} onChange={(value) => onStudentFormChange((current) => ({ ...current, email: value }))} />
                <Input label="Phone number" value={studentForm.phoneNumber} onChange={(value) => onStudentFormChange((current) => ({ ...current, phoneNumber: value }))} />
                <Input label="Department" value={studentForm.department} onChange={(value) => onStudentFormChange((current) => ({ ...current, department: value }))} />
                <Input label="Academic year" value={studentForm.academicYear} onChange={(value) => onStudentFormChange((current) => ({ ...current, academicYear: value }))} />
                <SelectInput
                  label="Status"
                  value={studentForm.status}
                  options={studentStatuses}
                  onChange={(value) => onStudentFormChange((current) => ({ ...current, status: value }))}
                />
                {/* <Input
                  label="Profile image URL"
                  value={studentForm.profileImageUrl}
                  onChange={(value) => onStudentFormChange((current) => ({ ...current, profileImageUrl: value }))}
                  required={false}
                /> */}
                <div className="md:col-span-2">
                  <label className="block rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Profile image file</span>
                    <input type="file" accept="image/*" className="block w-full text-sm" onChange={(event) => onStudentProfileImageChange(event.target.files?.[0] ?? null)} />
                  </label>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <PrimaryButton>{editingStudentId === null ? "Save Student" : "Update Student"}</PrimaryButton>
                <SecondaryButton onClick={handleCancel}>Cancel</SecondaryButton>
              </div>
            </form>
          </FormCard>
        ) : null}
      </div>
    </Panel>
  );
}

function SubjectsPage({
  subjects,
  subjectForm,
  editingSubjectId,
  onSubjectFormChange,
  onSubjectSubmit,
  onEditSubject,
  onDeleteSubject,
  onCancelSubjectEdit
}: {
  subjects: SubjectRecord[];
  subjectForm: SubjectFormState;
  editingSubjectId: string | null;
  onSubjectFormChange: React.Dispatch<React.SetStateAction<SubjectFormState>>;
  onSubjectSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onEditSubject: (subject: SubjectRecord) => void;
  onDeleteSubject: (subject: SubjectRecord) => Promise<void>;
  onCancelSubjectEdit: () => void;
}) {
  const [showForm, setShowForm] = React.useState(false);

  React.useEffect(() => {
    if (editingSubjectId !== null) {
      setShowForm(true);
    }
  }, [editingSubjectId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    await onSubjectSubmit(event);
    setShowForm(false);
  }

  function handleAddNew() {
    onCancelSubjectEdit();
    setShowForm(true);
  }

  function handleEdit(subject: SubjectRecord) {
    onEditSubject(subject);
    setShowForm(true);
  }

  function handleCancel() {
    onCancelSubjectEdit();
    setShowForm(false);
  }

  return (
    <Panel title="Subject Planner" subtitle="Curriculum / Academic Structure">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          
          <button
            type="button"
            onClick={handleAddNew}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            + Add New Subject
          </button>
        </div>

        <DataTableContainer>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Semester</th>
                <th className="px-4 py-3">Credits</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="">
              {subjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No subjects added yet. Seed subjects load automatically into an empty Mongo collection.
                  </td>
                </tr>
              ) : (
                subjects.map((subject, index) => (
                  <tr key={subject.id} className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"} transition hover:bg-sky-50`}>
                    <td className="px-4 py-4 font-medium text-slate-950">{subject.subjectCode}</td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-slate-950">{subject.title}</div>
                      <div className="mt-1 text-xs text-slate-500">{subject.description}</div>
                    </td>
                    <td className="px-4 py-4 text-slate-700">{subject.department}</td>
                    <td className="px-4 py-4 text-slate-700">{subject.semester}</td>
                    <td className="px-4 py-4 text-slate-700">{subject.credits}</td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <ActionButton tone="sky" onClick={() => handleEdit(subject)}>Edit</ActionButton>
                        <ActionButton tone="rose" onClick={() => void onDeleteSubject(subject)}>Delete</ActionButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </DataTableContainer>

        {showForm ? (
          <FormCard title={editingSubjectId === null ? "Add New Subject" : "Edit Subject"}>
            <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)}>
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Subject code" value={subjectForm.subjectCode} onChange={(value) => onSubjectFormChange((current) => ({ ...current, subjectCode: value }))} />
                <Input label="Title" value={subjectForm.title} onChange={(value) => onSubjectFormChange((current) => ({ ...current, title: value }))} />
                <SelectInput
                  label="Department"
                  value={subjectForm.department}
                  options={subjectDepartments}
                  onChange={(value) => onSubjectFormChange((current) => ({ ...current, department: value }))}
                />
                <SelectInput
                  label="Semester"
                  value={subjectForm.semester}
                  options={subjectSemesters}
                  onChange={(value) => onSubjectFormChange((current) => ({ ...current, semester: value }))}
                />
                <Input label="Credits" type="number" min="1" step="1" value={subjectForm.credits} onChange={(value) => onSubjectFormChange((current) => ({ ...current, credits: value }))} />
                <div className="md:col-span-2">
                  <TextArea label="Description" value={subjectForm.description} onChange={(value) => onSubjectFormChange((current) => ({ ...current, description: value }))} />
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <PrimaryButton>{editingSubjectId === null ? "Save Subject" : "Update Subject"}</PrimaryButton>
                <SecondaryButton onClick={handleCancel}>Cancel</SecondaryButton>
              </div>
            </form>
          </FormCard>
        ) : null}
      </div>
    </Panel>
  );
}

function DocumentsPage({
  students,
  documents,
  documentForm,
  documentFilterStudentId,
  documentFilterType,
  gatewayBaseUrl,
  onDocumentFormChange,
  onDocumentFilterStudentIdChange,
  onDocumentFilterTypeChange,
  onDocumentChange,
  onDocumentSubmit,
  onDeleteDocument
}: {
  students: StudentRecord[];
  documents: DocumentRecord[];
  documentForm: DocumentFormState;
  documentFilterStudentId: string;
  documentFilterType: string;
  gatewayBaseUrl: string;
  onDocumentFormChange: React.Dispatch<React.SetStateAction<DocumentFormState>>;
  onDocumentFilterStudentIdChange: React.Dispatch<React.SetStateAction<string>>;
  onDocumentFilterTypeChange: React.Dispatch<React.SetStateAction<string>>;
  onDocumentChange: (file: File | null) => void;
  onDocumentSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  onDeleteDocument: (document: DocumentRecord) => Promise<void>;
}) {
  const [showForm, setShowForm] = React.useState(false);

  const filteredDocuments = documents.filter((document) => {
    if (documentFilterStudentId && String(document.studentId) !== documentFilterStudentId) {
      return false;
    }

    if (documentFilterType && document.documentType !== documentFilterType) {
      return false;
    }

    return true;
  });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    await onDocumentSubmit(event);
    setShowForm(false);
  }

  function handleCancel() {
    onDocumentFormChange((current) => ({ ...emptyDocumentForm, studentId: current.studentId }));
    onDocumentChange(null);
    setShowForm(false);
  }

  return (
    <Panel title="Student Documents" subtitle="Images / Files / Records">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="grid gap-3 md:grid-cols-2 xl:max-w-3xl xl:flex-1">
            <SelectInput
              label="Student filter"
              value={documentFilterStudentId}
              options={[{ value: "", label: "All students" }, ...students.map((student) => ({ value: String(student.id), label: `${student.studentNumber} | ${student.fullName}` }))]}
              onChange={onDocumentFilterStudentIdChange}
              required={false}
            />
            <SelectInput
              label="Type filter"
              value={documentFilterType}
              options={[{ value: "", label: "All document types" }, ...documentTypeOptions]}
              onChange={onDocumentFilterTypeChange}
              required={false}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            + Upload Document
          </button>
        </div>

        <DataTableContainer>
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">File Name</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="">
              {filteredDocuments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No student documents match the current filters.
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((document, index) => {
                  const student = students.find((item) => item.id === document.studentId);
                  const accessUrl = /^https?:\/\//i.test(document.accessUrl)
                    ? document.accessUrl
                    : `${gatewayBaseUrl}${document.accessUrl.startsWith("/") ? "" : "/"}${document.accessUrl}`;

                  return (
                    <tr key={document.id} className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"} transition hover:bg-sky-50`}>
                      <td className="px-4 py-4 text-slate-700">{student ? `${student.studentNumber} | ${student.fullName}` : `Student ${document.studentId}`}</td>
                      <td className="px-4 py-4 font-medium text-slate-950">{document.title}</td>
                      <td className="px-4 py-4 text-slate-700">{document.documentType.split("_").join(" ")}</td>
                      <td className="px-4 py-4 text-slate-700">{document.fileName}</td>
                      <td className="px-4 py-4 text-slate-700">{document.uploadedAt ? new Date(document.uploadedAt).toLocaleDateString() : "-"}</td>
                      <td className="px-4 py-4">
                        <div className="flex justify-end gap-2">
                          <a
                            className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-700 transition hover:bg-slate-200"
                            href={`${gatewayBaseUrl}/api/documents/${document.id}/download`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Download
                          </a>
                          <button
                            type="button"
                            className="inline-flex items-center justify-center rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-rose-600"
                            onClick={() => void onDeleteDocument(document)}
                          >
                            Delete
                          </button>
                          <a
                            className="inline-flex items-center justify-center rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 transition hover:bg-emerald-100"
                            href={accessUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Open
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </DataTableContainer>

        {showForm ? (
          <FormCard title="Upload Document">
            <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)}>
              <div className="grid gap-4 md:grid-cols-2">
                <SelectInput
                  label="Student"
                  value={documentForm.studentId}
                  options={
                    students.length === 0
                      ? [{ value: "", label: "No students available" }]
                      : students.map((student) => ({ value: String(student.id), label: `${student.studentNumber} | ${student.fullName}` }))
                  }
                  onChange={(value) => onDocumentFormChange((current) => ({ ...current, studentId: value }))}
                  disabled={students.length === 0}
                />
                <Input label="Document title" value={documentForm.title} onChange={(value) => onDocumentFormChange((current) => ({ ...current, title: value }))} />
                <SelectInput
                  label="Document type"
                  value={documentForm.documentType}
                  options={documentTypeOptions}
                  onChange={(value) => onDocumentFormChange((current) => ({ ...current, documentType: value }))}
                />
                <div className="md:col-span-2">
                  <TextArea label="Notes" value={documentForm.notes} onChange={(value) => onDocumentFormChange((current) => ({ ...current, notes: value }))} required={false} />
                </div>
                <div className="md:col-span-2">
                  <label className="block rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Upload file</span>
                    <input type="file" name="file" className="block w-full text-sm" onChange={(event) => onDocumentChange(event.target.files?.[0] ?? null)} required disabled={students.length === 0} />
                  </label>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <PrimaryButton>Upload Document</PrimaryButton>
                <SecondaryButton onClick={handleCancel}>Cancel</SecondaryButton>
              </div>
            </form>
          </FormCard>
        ) : null}
      </div>
    </Panel>
  );
}

function ActivityPage({ activityLog }: { activityLog: string[] }) {
  return (
    <Panel title="Activity Console" subtitle="Frontend / Operations">
      <div className="rounded-[1.35rem] border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-4 pb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          <span>Recent activity</span>
          <span>{activityLog.length} entries</span>
        </div>
        <div className="max-h-[24rem] space-y-3 overflow-auto pr-2">
          {activityLog.length === 0 ? (
            <p className="text-slate-400">No activity yet.</p>
          ) : (
            activityLog.map((entry) => (
              <div key={entry} className="rounded-xl bg-slate-50 px-4 py-3 leading-6">
                {entry}
              </div>
            ))
          )}
        </div>
      </div>
    </Panel>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[1rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-700">{subtitle}</p>
          <h2 className="mt-1.5 font-display text-2xl text-slate-950">{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function DataTableContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[0.9rem] border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

function FormCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[0.9rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-5">
        <h3 className="text-lg font-semibold text-slate-950">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function QuickLinkCard({ to, title, description }: { to: string; title: string; description: string }) {
  return (
    <Link to={to} className="rounded-[0.9rem] border border-slate-200 bg-white px-4 py-4 shadow-sm transition hover:-translate-y-0.5">
      <div className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">Navigate</div>
      <div className="mt-2 font-display text-2xl text-slate-950">{title}</div>
      <div className="mt-3 text-sm leading-6 text-slate-700">{description}</div>
    </Link>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string; tone: "sky" | "emerald" | "slate" }) {
  const toneClass = {
    sky: "border border-sky-100 bg-sky-50 text-sky-900",
    emerald: "border border-emerald-100 bg-emerald-50 text-emerald-900",
    slate: "border border-slate-200 bg-slate-50 text-slate-900"
  }[tone];

  return (
    <div className={`rounded-[0.9rem] px-3 py-3 ${toneClass}`}>
      <div className="text-xs font-semibold uppercase tracking-[0.22em] opacity-75">{label}</div>
      <div className="mt-3 text-3xl font-black tracking-tight">{value}</div>
    </div>
  );
}
function StudentAvatar({ student }: { student: StudentRecord }) {
  const imageUrl = resolveImageUrl(student.profileImageUrl);
  if (imageUrl) {
    return <img src={imageUrl} alt={student.fullName} className="h-12 w-12 rounded-lg object-cover ring-2 ring-sky-100" />;
  }

  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-[1rem] bg-sky-100 text-lg font-black text-sky-800">
      {student.fullName.slice(0, 1).toUpperCase()}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  min,
  step,
  required = true
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  min?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">{label}</span>
      <input
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-950 outline-none transition focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
        type={type}
        value={value}
        min={min}
        step={step}
        onChange={(event) => onChange(event.target.value)}
        required={required}
      />
    </label>
  );
}

function SelectInput({
  label,
  value,
  options,
  onChange,
  required = true,
  disabled = false
}: {
  label: string;
  value: string;
  options: Array<string | { value: string; label: string }>;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">{label}</span>
      <select
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-950 outline-none transition focus:border-sky-300 focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:bg-slate-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        disabled={disabled}
      >
        {options.map((option) => {
          const normalized = typeof option === "string" ? { value: option, label: option } : option;
          return (
            <option key={normalized.value} value={normalized.value}>
              {normalized.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  required = true
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">{label}</span>
      <textarea
        className="min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-950 outline-none transition focus:border-sky-300 focus:ring-2 focus:ring-sky-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
      />
    </label>
  );
}

function RecordList<T>({
  items,
  emptyLabel,
  getKey,
  renderItem
}: {
  items: T[];
  emptyLabel: string;
  getKey: (item: T) => string;
  renderItem: (item: T) => React.ReactNode;
}) {
  return (
    <div className="grid gap-3">
      {items.length === 0 ? (
        <div className="rounded-[0.9rem] border border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-600">
          {emptyLabel}
        </div>
      ) : (
        items.map((item) => (
          <article key={getKey(item)} className="rounded-[0.9rem] border border-slate-200 bg-white px-3 py-3 shadow-sm">
            {renderItem(item)}
          </article>
        ))
      )}
    </div>
  );
}

function PrimaryButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-slate-800"
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-slate-700 transition hover:bg-slate-50"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ActionButton({ children, onClick, tone }: { children: React.ReactNode; onClick: () => void; tone: "sky" | "rose" }) {
  const className = tone === "sky"
    ? "bg-slate-900 text-white hover:bg-slate-800"
    : "bg-rose-50 text-rose-700 hover:bg-rose-100";

  return (
    <button
      type="button"
      className={`rounded-md px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function toStudentForm(student: StudentRecord): StudentFormState {
  return {
    studentNumber: student.studentNumber,
    fullName: student.fullName,
    email: student.email,
    phoneNumber: student.phoneNumber,
    department: student.department,
    academicYear: student.academicYear,
    status: student.status,
    profileImageUrl: student.profileImageUrl ?? ""
  };
}

function toSubjectForm(subject: SubjectRecord): SubjectFormState {
  return {
    subjectCode: subject.subjectCode,
    title: subject.title,
    department: subject.department,
    semester: subject.semester,
    credits: String(subject.credits),
    description: subject.description
  };
}

function resolveImageUrl(value?: string | null) {
  if (!value) {
    return "";
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${gatewayBaseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
}

export default App;









