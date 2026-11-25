import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts
import ViewerLayout from './layouts/ViewerLayout';
import AdminLayout from './layouts/AdminLayout';

// Viewer Pages
import HomePage from './pages/viewer/HomePage';
import ExplorePage from './pages/viewer/ExplorePage';
import CategoriesPage from './pages/viewer/CategoriesPage';
import VideoDetailsPage from './pages/viewer/VideoDetailsPage';
import WatchPage from './pages/viewer/WatchPage';
import WatchlistPage from './pages/viewer/WatchlistPage';
import WatchHistoryPage from './pages/viewer/WatchHistoryPage';
import VideoComparisonPage from './pages/viewer/VideoComparisonPage';
import LoginPage from './pages/viewer/LoginPage';
import RegisterPage from './pages/viewer/RegisterPage';

// Admin Pages
import AdminOverview from './pages/admin/AdminOverview';
import ContentManagement from './pages/admin/ContentManagement';
import VideoUpload from './pages/admin/VideoUpload';
import CategoriesManagement from './pages/admin/CategoriesManagement';
import UserManagement from './pages/admin/UserManagement';
import ReviewModeration from './pages/admin/ReviewModeration';
import ViewershipAnalytics from './pages/admin/ViewershipAnalytics';
import BandwidthAnalytics from './pages/admin/BandwidthAnalytics';
import StreamingPerformance from './pages/admin/StreamingPerformance';
import Reports from './pages/admin/Reports';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminSettings from './pages/admin/AdminSettings';
import AdminProfile from './pages/admin/AdminProfile';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          
          {/* Viewer OTT Routes */}
          <Route element={<ViewerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/video/:id" element={<VideoDetailsPage />} />
            <Route path="/compare" element={<VideoComparisonPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/history" element={<WatchHistoryPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Dedicated Full Watch View */}
          <Route path="/watch/:id" element={<WatchPage />} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminOverview />} />
            <Route path="content" element={<ContentManagement />} />
            <Route path="upload" element={<VideoUpload />} />
            <Route path="categories" element={<CategoriesManagement />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="reviews" element={<ReviewModeration />} />
            <Route path="analytics/viewership" element={<ViewershipAnalytics />} />
            <Route path="analytics/bandwidth" element={<BandwidthAnalytics />} />
            <Route path="analytics/performance" element={<StreamingPerformance />} />
            <Route path="reports" element={<Reports />} />
            <Route path="notifications" element={<AdminNotifications />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
