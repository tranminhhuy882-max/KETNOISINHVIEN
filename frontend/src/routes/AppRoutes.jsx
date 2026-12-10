import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from '../components/Ui.jsx';
import { CustomerLayout } from '../layouts/CustomerLayout.jsx';
import { AdminLayout } from '../layouts/AdminLayout.jsx';
import { HomePage } from '../pages/customer/HomePage.jsx';
import { PostDetailPage } from '../pages/customer/PostDetailPage.jsx';
import { PostFormPage } from '../pages/customer/PostFormPage.jsx';
import { MyPostsPage } from '../pages/customer/MyPostsPage.jsx';
import { RequestsPage } from '../pages/customer/RequestsPage.jsx';
import { TripsPage } from '../pages/customer/TripsPage.jsx';
import { MessagesPage } from '../pages/customer/MessagesPage.jsx';
import { ProfilePage } from '../pages/customer/ProfilePage.jsx';
import { PublicProfilePage } from '../pages/customer/PublicProfilePage.jsx';
import { LoginPage } from '../pages/customer/LoginPage.jsx';
import { RegisterPage } from '../pages/customer/RegisterPage.jsx';
import { DashboardPage } from '../pages/admin/DashboardPage.jsx';
import { AdminPostsPage } from '../pages/admin/AdminPostsPage.jsx';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage.jsx';
import { AdminReportsPage } from '../pages/admin/AdminReportsPage.jsx';

function RequireAuth({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading text="Đang kiểm tra phiên đăng nhập..." />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/"
          element={
            <RequireAuth>
              <HomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/posts/:id"
          element={
            <RequireAuth>
              <PostDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/users/:id"
          element={
            <RequireAuth>
              <PublicProfilePage />
            </RequireAuth>
          }
        />

        <Route
          path="/posts/new"
          element={
            <RequireAuth>
              <PostFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="/posts/:id/edit"
          element={
            <RequireAuth>
              <PostFormPage />
            </RequireAuth>
          }
        />
        <Route
          path="/my-posts"
          element={
            <RequireAuth>
              <MyPostsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/requests"
          element={
            <RequireAuth>
              <RequestsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/trips"
          element={
            <RequireAuth>
              <TripsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/messages"
          element={
            <RequireAuth>
              <MessagesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/messages/:id"
          element={
            <RequireAuth>
              <MessagesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireAuth adminOnly>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="posts" element={<AdminPostsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
