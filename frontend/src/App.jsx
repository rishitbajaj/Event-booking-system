import { Navigate, Route, Routes } from 'react-router-dom';
import Backdrop from './components/Backdrop';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import EventsPage from './pages/EventsPage';
import MyBookingsPage from './pages/MyBookingsPage';
import AdminPage from './pages/AdminPage';

function Page({ children }) {
  return <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>;
}

export default function App() {
  return (
    <div className="relative min-h-screen">
      <Backdrop />
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Page><EventsPage /></Page>} />
          <Route path="/bookings" element={<Page><MyBookingsPage /></Page>} />
        </Route>
        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin" element={<Page><AdminPage /></Page>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
