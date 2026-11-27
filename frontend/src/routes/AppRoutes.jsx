import { Route, Routes } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout.jsx";
import ProtectedRoute from "../components/common/ProtectedRoute.jsx";

import DashboardPage from "../pages/DashboardPage.jsx";
import HomePage from "../pages/HomePage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import SignupPage from "../pages/SignupPage.jsx";

import MyDonations from "../pages/dashboard/donor/MyDonations.jsx";
import DonationForm from "../pages/dashboard/donor/DonationForm.jsx";

import ReceiverDashboard from "../pages/dashboard/receiver/ReceiverDashboard.jsx";
import MyRequests from "../pages/dashboard/receiver/MyRequests.jsx";
import AssistanceRequestPage from "../pages/dashboard/receiver/AssistanceRequestPage.jsx";


export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route path="login" element={<LoginPage />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="donations/create" element={<DonationForm />} />
          <Route path="donations/mine" element={<MyDonations />} />
          <Route path="donations/:id/edit" element={<DonationForm />} />

          <Route path="receiver/dashboard" element={<ReceiverDashboard />} />
          <Route path="receiver/my-requests" element={<MyRequests />} />
          <Route path="receiver/request" element={<AssistanceRequestPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
