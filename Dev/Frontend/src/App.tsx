import { Navigate, Route, Routes } from "react-router-dom";
import { useApp } from "./store/AppContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { DashboardLayout, NotFoundPage } from "./components/layout/DashboardLayout";
import { Toaster } from "./components/Toaster";
import { homePath } from "./lib/routes";
import LoginPage from "./pages/Login";
import HelpPage from "./pages/Help";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminStudents from "./pages/admin/AdminStudents";
import AdminStaff from "./pages/admin/AdminStaff";
import StaffOverview from "./pages/staff/StaffOverview";
import StaffExaminations from "./pages/staff/StaffExaminations";
import StaffUpload from "./pages/staff/StaffUpload";
import StaffReviews from "./pages/staff/StaffReviews";
import PaperReview from "./pages/staff/PaperReview";
import StudentOverview from "./pages/student/StudentOverview";
import StudentResults from "./pages/student/StudentResults";

function RootRedirect() {
  const { currentUser } = useApp();
  return <Navigate to={currentUser ? homePath(currentUser.role) : "/login"} replace />;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="staff" element={<AdminStaff />} />
            <Route path="help" element={<HelpPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["staff"]} />}>
          <Route path="/staff" element={<DashboardLayout />}>
            <Route index element={<StaffOverview />} />
            <Route path="examinations" element={<StaffExaminations />} />
            <Route path="upload" element={<StaffUpload />} />
            <Route path="reviews" element={<StaffReviews />} />
            <Route path="reviews/:id" element={<PaperReview />} />
            <Route path="help" element={<HelpPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["student"]} />}>
          <Route path="/student" element={<DashboardLayout />}>
            <Route index element={<StudentOverview />} />
            <Route path="results" element={<StudentResults />} />
            <Route path="help" element={<HelpPage />} />
          </Route>
        </Route>

        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster />
    </>
  );
}
