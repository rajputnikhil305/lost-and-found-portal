// ============================================================
// App.jsx -- Root Application Component & Route Configuration
// ============================================================

import { Link, Route, Routes } from "react-router-dom";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import Account from "./pages/Account";
import BrowseItems from "./pages/BrowseItems";
import EditReport from "./pages/EditReport";
import Home from "./pages/Home";
import ItemDetails from "./pages/ItemDetails";
import Login from "./pages/Login";
import MyReports from "./pages/MyReports";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Register from "./pages/Register";
import ReportItem from "./pages/ReportItem";
import Terms from "./pages/Terms";

function NotFoundPage() {
  return (
    <div className="container page-section">
      <div className="card empty-state">
        <h1>Page Not Found</h1>
        <p className="muted-text">The page you requested does not exist.</p>
        <Link to="/" className="btn btn-primary">
          Back to Discover
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <div className="app">
          <Navbar />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/browse" element={<BrowseItems />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/items/:id" element={<ItemDetails />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<Terms />} />
              <Route
                path="/report"
                element={
                  <ProtectedRoute>
                    <ReportItem />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/items/:id/edit"
                element={
                  <ProtectedRoute>
                    <EditReport />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-reports"
                element={
                  <ProtectedRoute>
                    <MyReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <Account />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
