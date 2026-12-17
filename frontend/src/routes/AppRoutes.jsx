import { Route, Routes } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout.jsx";
import ProtectedRoute from "../components/common/ProtectedRoute.jsx";
import RoleProtectedRoute from "../components/common/RoleProtectedRoute.jsx";

import DashboardPage from "../pages/DashboardPage.jsx";
import HomePage from "../pages/HomePage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import SignupPage from "../pages/SignupPage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";

import MyDonations from "../pages/dashboard/donor/MyDonations.jsx";
import DonationForm from "../pages/dashboard/donor/DonationForm.jsx";

import ReceiverDashboard from "../pages/dashboard/receiver/ReceiverDashboard.jsx";
import CalamityManagement from "../pages/dashboard/CalamityManagement.jsx";
import PickupScheduling from "../pages/dashboard/PickupScheduling.jsx";
import VolunteerPickups from "../pages/dashboard/VolunteerPickups.jsx";
import ReportPage from "../pages/dashboard/ReportPage.jsx";
import AdminDonationReview from "../pages/dashboard/AdminDonationReview.jsx";
import CalamitySelection from "../pages/dashboard/donor/CalamitySelection.jsx";
import DonationReview from "../pages/dashboard/donor/DonationReview.jsx";
import VerifyReceipts from "../pages/dashboard/receiver/VerifyReceipts.jsx";
import ReceiptHistory from "../pages/dashboard/receiver/ReceiptHistory.jsx";
import AdminUserManagement from "../pages/dashboard/AdminUserManagement.jsx";


export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route path="login" element={<LoginPage />} />

        {/* Authentication is shared here; nested route groups add role-specific access. */}
        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />

          <Route element={<RoleProtectedRoute allowedRoles={["Donor", "Administrator"]} />}>
            <Route path="donations/create" element={<CalamitySelection />} />
            <Route path="donations/create/details" element={<DonationForm />} />
            <Route path="donations/review" element={<DonationReview />} />
            <Route path="donations/mine" element={<MyDonations />} />
            <Route path="donations/:id/edit" element={<DonationForm />} />
          </Route>

          <Route element={<RoleProtectedRoute allowedRoles={["Receiver", "Administrator"]} />}>
            <Route path="receiver/dashboard" element={<ReceiverDashboard />} />
            <Route path="receiver/verify" element={<VerifyReceipts />} />
            <Route path="receiver/receipts" element={<ReceiptHistory />} />
            <Route path="receiver/receipts/:id" element={<ReceiptHistory />} />
          </Route>

          <Route element={<RoleProtectedRoute allowedRoles={["Administrator"]} />}>
            <Route path="admin/calamities" element={<CalamityManagement />} />
            <Route path="admin/donations" element={<MyDonations adminAll />} />
            <Route path="admin/donations/mine" element={<MyDonations />} />
            <Route path="admin/donations/:id/edit" element={<DonationForm />} />
            <Route path="admin/pickups" element={<PickupScheduling />} />
            <Route path="admin/reports" element={<ReportPage />} />
            <Route path="admin/users" element={<AdminUserManagement />} />
            <Route path="admin/donations/:id/review" element={<AdminDonationReview />} />
          </Route>

          <Route element={<RoleProtectedRoute allowedRoles={["Volunteer", "Administrator"]} />}>
            <Route path="volunteer/pickups" element={<VolunteerPickups />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
