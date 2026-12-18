import { useEffect, useState } from "react";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import SearchableSelect from "../../components/common/SearchableSelect.jsx";
import api from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const roles = ["Administrator", "Donor", "Volunteer", "Receiver"];

export default function AdminUserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState("");
  const [updatingStatusUserId, setUpdatingStatusUserId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/auth/users");
      setUsers(data.data || []);
      setSelectedRoles(
        Object.fromEntries((data.data || []).map((account) => [account._id, account.role])),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function saveRole(account) {
    const role = selectedRoles[account._id];
    if (!role || role === account.role || account._id === currentUser?.id) return;

    try {
      setSavingUserId(account._id);
      setError("");
      setMessage("");
      const { data } = await api.patch(`/auth/users/${account._id}/role`, { role });
      setUsers((current) =>
        current.map((item) =>
          item._id === account._id
            ? { ...item, role: data.data.role }
            : item,
        ),
      );
      setMessage(`Role updated for ${account.first_name} ${account.last_name}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to update user role.");
    } finally {
      setSavingUserId("");
    }
  }

  async function changeAccountStatus(account) {
    const activating = account.account_status === "Inactive";
    const action = activating ? "activate" : "deactivate";
    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${account.first_name} ${account.last_name}'s account?`,
    );
    if (!confirmed) return;

    try {
      setUpdatingStatusUserId(account._id);
      setError("");
      setMessage("");
      const { data } = await api.patch(
        `/auth/users/${account._id}/${action}`,
      );
      setUsers((current) =>
        current.map((item) =>
          item._id === account._id
            ? { ...item, account_status: data.data.account_status }
            : item,
        ),
      );
      setMessage(
        `${account.first_name} ${account.last_name}'s account was ${action === "activate" ? "activated" : "deactivated"}.`,
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          `Failed to ${action} account.`,
      );
    } finally {
      setUpdatingStatusUserId("");
    }
  }

  const filteredUsers = users.filter((account) => {
    const searchText =
      `${account.first_name} ${account.last_name} ${account.email}`.toLowerCase();
    const matchesSearch = searchText.includes(search.trim().toLowerCase());
    const matchesRole =
      roleFilter === "All" || account.role === roleFilter;
    const matchesStatus =
      statusFilter === "All" || account.account_status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>User and Role Management</h1>
          <p>Review registered accounts and update their system role.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {message && <p className="success-message" role="status">{message}</p>}

      <section className="dashboard-section">
        <h2>Registered users</h2>
        <div className="account-management-toolbar">
          <input
            type="search"
            placeholder="Search name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search accounts"
          />
          <SearchableSelect
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filter accounts by role"
            options={[
              { value: "All", label: "All roles" },
              ...roles.map((role) => ({ value: role, label: role })),
            ]}
            clearValue="All"
            placeholder="All roles"
          />
          <SearchableSelect
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter accounts by status"
            options={[
              { value: "All", label: "All statuses" },
              { value: "Active", label: "Active" },
              { value: "Inactive", label: "Inactive" },
            ]}
            clearValue="All"
            placeholder="All statuses"
          />
        </div>
        {loading ? <p>Loading users...</p> : (
          <div className="table-container">
            <table className="donations-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Account status</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr><td colSpan="5" className="empty-state">No accounts match the selected filters.</td></tr>
                ) : filteredUsers.map((account) => {
                  const isCurrentUser = account._id === currentUser?.id;
                  const roleChanged = selectedRoles[account._id] !== account.role;
                  return (
                    <tr key={account._id}>
                      <td>{account.first_name} {account.last_name}</td>
                      <td>{account.email}</td>
                      <td>
                        <span
                          className={`account-status-badge ${
                            account.account_status === "Active" ? "active" : "inactive"
                          }`}
                        >
                          {account.account_status}
                        </span>
                      </td>
                      <td>
                        <div className="role-select-wrap">
                          <SearchableSelect
                            className="role-select"
                            aria-label={`Role for ${account.first_name} ${account.last_name}`}
                            value={selectedRoles[account._id] || account.role}
                            disabled={isCurrentUser || savingUserId === account._id}
                            clearable={false}
                            options={roles.map((role) => ({ value: role, label: role }))}
                            onChange={(event) => setSelectedRoles((current) => ({
                              ...current,
                              [account._id]: event.target.value,
                            }))}
                          />
                        </div>
                      </td>
                      <td>
                        <div className="account-actions">
                          {isCurrentUser ? (
                            <span className="current-account-label">Current account</span>
                          ) : (
                            <>
                              <button
                                className="action-button edit-button"
                                type="button"
                                disabled={!roleChanged || savingUserId === account._id}
                                onClick={() => saveRole(account)}
                              >
                                {savingUserId === account._id ? "Saving..." : "Save role"}
                              </button>
                              <button
                                className={`action-button account-status-button ${
                                  account.account_status === "Active" ? "deactivate" : "activate"
                                }`}
                                type="button"
                                disabled={updatingStatusUserId === account._id}
                                onClick={() => changeAccountStatus(account)}
                              >
                                {updatingStatusUserId === account._id
                                  ? "Updating..."
                                  : account.account_status === "Active"
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
