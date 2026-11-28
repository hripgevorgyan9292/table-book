import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import PayPage from "./pages/PayPage.jsx";

// Հին հղումները (admin.html, pay.html?id=...) տանում են նոր հասցեներին
function Redirect({ to }) {
  const { search } = useLocation();
  return <Navigate to={to + search} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/pay" element={<PayPage />} />
      <Route path="/index.html" element={<Redirect to="/" />} />
      <Route path="/admin.html" element={<Redirect to="/admin" />} />
      <Route path="/pay.html" element={<Redirect to="/pay" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
