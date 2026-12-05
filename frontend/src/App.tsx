import { Navigate, Route, Routes } from "react-router-dom";
import Home from "@/pages/Home";
import AdminLogin from "@/pages/AdminLogin";
import AdminDashboard from "@/pages/AdminDashboard";
import SchoolDetail from "@/pages/SchoolDetail";
import FillPage from "@/pages/FillPage";
import { Toaster } from "@/components/ui/sonner";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/schools/:id" element={<SchoolDetail />} />
        <Route path="/fill/:code" element={<FillPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster mobileOffset={{ bottom: 96 }} />
    </>
  );
}
