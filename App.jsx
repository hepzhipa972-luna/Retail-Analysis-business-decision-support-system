import { Routes, Route, Navigate, useParams } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import InvoiceUpload from "./pages/InvoiceUpload";
import Products from "./pages/Products";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import SeasonalAnalysis from "./pages/SeasonalAnalysis";
import Customer from "./pages/Customer";
import FinancialReports from "./pages/FinancialReports";
import DecisionSupport from "./pages/DecisionSupport";
import Sidebar from "./components/Sidebar";
import { canViewPage } from "./utils/role";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function DashboardLayout() {
  const { page } = useParams();
  const pageKey = page || "dashboard";
  if (!canViewPage(pageKey)) return <Navigate to="/dashboard" replace />;
  let Page = Dashboard;
  if (page === "invoice") Page = InvoiceUpload;
  else if (page === "products") Page = Products;
  else if (page === "inventory") Page = Inventory;
  else if (page === "sales") Page = Sales;
  else if (page === "customers") Page = Customer;
  else if (page === "financial") Page = FinancialReports;
  else if (page === "seasonal") Page = SeasonalAnalysis;
  else if (page === "decision") Page = DecisionSupport;

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="main-content"><Page /></main>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>} />
      <Route path="/dashboard/:page" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>} />
    </Routes>
  );
}

export default App;
