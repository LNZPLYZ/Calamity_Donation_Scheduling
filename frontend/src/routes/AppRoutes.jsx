import { Route, Routes } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout.jsx";
import ProtectedRoute from "../components/common/ProtectedRoute.jsx";
import RoleProtectedRoute from "../components/common/RoleProtectedRoute.jsx";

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
import CalamityManagement from "../pages/dashboard/CalamityManagement.jsx";
import AssistanceRequestManagement from "../pages/dashboard/AssistanceRequestManagement.jsx";
import VolunteerAssignments from "../pages/dashboard/VolunteerAssignments.jsx";
import PickupScheduling from "../pages/dashboard/PickupScheduling.jsx";
import VolunteerPickups from "../pages/dashboard/VolunteerPickups.jsx";
import DistributionManagement from "../pages/dashboard/DistributionManagement.jsx";
import VolunteerDistributions from "../pages/dashboard/VolunteerDistributions.jsx";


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

          <Route element={<RoleProtectedRoute allowedRoles={["Donor"]} />}>
            <Route path="donations/create" element={<DonationForm />} />
            <Route path="donations/mine" element={<MyDonations />} />
            <Route path="donations/:id/edit" element={<DonationForm />} />
          </Route>

          <Route element={<RoleProtectedRoute allowedRoles={["Receiver"]} />}>
            <Route path="receiver/dashboard" element={<ReceiverDashboard />} />
            <Route path="receiver/my-requests" element={<MyRequests />} />
            <Route path="receiver/request" element={<AssistanceRequestPage />} />
          </Route>

          <Route element={<RoleProtectedRoute allowedRoles={["Administrator"]} />}>
            <Route path="admin/calamities" element={<CalamityManagement />} />
            <Route path="admin/assistance-requests" element={<AssistanceRequestManagement />} />
            <Route path="admin/pickups" element={<PickupScheduling />} />
            <Route path="admin/distributions" element={<DistributionManagement />} />
          </Route>

          <Route element={<RoleProtectedRoute allowedRoles={["Volunteer"]} />}>
            <Route path="volunteer/assignments" element={<VolunteerAssignments />} />
            <Route path="volunteer/pickups" element={<VolunteerPickups />} />
            <Route path="volunteer/distributions" element={<VolunteerDistributions />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
