import PageContainer from "../components/common/PageContainer.jsx";
import { useAuth } from "../context/AuthContext.jsx";

import AdminDashboard from "./dashboard/AdminDashboard.jsx";
import DonorDashboard from "./dashboard/donor/DonorDashboard.jsx";
import VolunteerDashboard from "./dashboard/VolunteerDashboard.jsx";
import ReceiverDashboard from "./dashboard/receiver/ReceiverDashboard.jsx";

export default function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase();
  return (
    <PageContainer>
      {role === "administrator" && <AdminDashboard user={user} />}
      {role === "donor" && <DonorDashboard user={user} />}
      {role === "volunteer" && <VolunteerDashboard user={user} />}
      {role === "receiver" && <ReceiverDashboard user={user} />}
    </PageContainer>
  );
}
