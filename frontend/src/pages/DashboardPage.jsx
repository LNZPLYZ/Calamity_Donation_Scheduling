import PageContainer from "../components/common/PageContainer.jsx";
import { useAuth } from "../context/AuthContext.jsx";

import AdminDashboard from "../components/dashboard/AdminDashboard.jsx";
import DonorDashboard from "../components/dashboard/donor/DonorDashboard.jsx";
import VolunteerDashboard from "../components/dashboard/VolunteerDashboard.jsx";
import ReceiverDashboard from "../components/dashboard/RecieverDashboard.jsx";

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
