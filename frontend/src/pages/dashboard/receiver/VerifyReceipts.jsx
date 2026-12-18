import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import LoadingIndicator from "../../../components/common/LoadingIndicator.jsx";
import ErrorMessage from "../../../components/common/ErrorMessage.jsx";
import SearchableSelect from "../../../components/common/SearchableSelect.jsx";
import api from "../../../services/api.js";

export default function VerifyReceipts() {
  const location = useLocation();
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [selectedId, setSelectedId] = useState(location.state?.donationId || "");
  const [received, setReceived] = useState({});
  const [remarks, setRemarks] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/transactions/receiving-queue");
        setDonations(data.data || []);
      } catch (error) {
        setErrorMessage(error.response?.data?.message || "Failed to load the verification queue.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selected = donations.find((donation) => donation._id === selectedId);

  useEffect(() => {
    if (!selected) return;
    setReceived((current) => {
      const next = { ...current };
      for (const item of selected.items || []) {
        if (next[item._id] === undefined) next[item._id] = "";
      }
      return next;
    });
  }, [selected]);

  const complete = Boolean(
    selected &&
    confirmed &&
    (selected.items || []).length > 0 &&
    // Require a non-negative actual count for every pledged item before confirmation.
    (selected.items || []).every((item) => {
      const value = received[item._id];
      return value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;
    }),
  );

  async function submitReceipt(event) {
    event.preventDefault();
    if (!complete || submitting) return;

    setSubmitting(true);
    setErrorMessage("");
    try {
      await api.post(`/transactions/donations/${selectedId}/receive`, {
        remarks,
        items: (selected.items || []).map((item) => ({
          donation_item_id: item._id,
          received_quantity: Number(received[item._id]),
        })),
      });
      navigate("/receiver/receipts");
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Failed to confirm the receipt.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="receiver-dashboard">
      <div className="receiver-dashboard-header">
        <div>
          <p className="eyebrow">Receiving &amp; Accountability</p>
          <h1>Count it. Check it. Confirm it.</h1>
          <p>Verify the goods in front of you, not just what was pledged.</p>
        </div>
        <button type="button" className="receiver-action-button" onClick={() => navigate("/receiver/dashboard")}>
          ← Verification queue
        </button>
      </div>

      <ErrorMessage message={errorMessage} />
      {loading ? <LoadingIndicator /> : (
        <form className="receiver-verification-layout" onSubmit={submitReceipt}>
          <div className="receiver-verification-main">
            <section className="receiver-panel">
              <h2>Donation identification</h2>
              <SearchableSelect
                aria-label="Donation"
                value={selectedId}
                onChange={(event) => setSelectedId(event.target.value)}
                options={donations.map((donation) => ({
                  value: donation._id,
                  label: donation._id,
                }))}
                placeholder="Select a collected donation"
              />
              {selected ? (
                <p>{selected.items?.length || 0} item types · Awaiting actual quantities</p>
              ) : (
                <p>Select a collected donation to begin verification.</p>
              )}
            </section>

            {selected && (
              <section className="receiver-panel">
                <h2>Verify each item</h2>
                <p>Keep units consistent. Enter 0 for items not received.</p>
                <div className="receiver-verification-table">
                  <div className="receiver-verification-head">
                    <span>Item</span>
                    <span>Donated</span>
                    <span>Actual received *</span>
                    <span>Difference</span>
                  </div>
                  {(selected.items || []).map((item) => {
                    const actual = received[item._id];
                    const difference = actual === "" ? null : Number(item.quantity) - Number(actual);
                    return (
                      <div className="receiver-verification-row" key={item._id}>
                        <strong>{item.item_name}</strong>
                        <span>{item.quantity} {item.unit}</span>
                        <label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={actual || ""}
                            onChange={(event) => setReceived((current) => ({
                              ...current,
                              [item._id]: event.target.value,
                            }))}
                          />
                          <span>{item.unit}</span>
                        </label>
                        <span>{difference === null ? "—" : difference}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {selected && (
              <section className="receiver-panel">
                <h2>Receipt remarks</h2>
                <p>Explain missing, damaged, or different goods.</p>
                <textarea
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  placeholder="Add your verification notes..."
                  rows="3"
                />
              </section>
            )}
          </div>

          <aside className="receiver-verification-aside">
            <section className="receiver-panel">
              <h2>Receipt summary</h2>
              {selected ? (
                <>
                  <p>Donation: {selected._id}</p>
                  <p>Items to verify: {selected.items?.length || 0} item types</p>
                </>
              ) : <p>No receipt saved yet</p>}
              <p>Verification date: Set on confirmation</p>
            </section>
            {selected && (
              <label className="receiver-confirm-check">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                I have physically checked the goods and confirmed the actual quantities.
              </label>
            )}
            <button type="submit" className="receiver-action-button" disabled={!complete || submitting}>
              {submitting ? "Confirming..." : "Confirm receipt"}
            </button>
          </aside>
        </form>
      )}
    </div>
  );
}
