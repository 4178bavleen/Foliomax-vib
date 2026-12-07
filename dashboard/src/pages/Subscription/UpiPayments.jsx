import React, { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:3010";

const authHeaders = () => ({
  Authorization: `Bearer ${
    sessionStorage.getItem("accessToken") || localStorage.getItem("accessToken")
  }`,
  "Content-Type": "application/json",
});

const STATUS_TABS = [
  { key: "PENDING_VERIFICATION", label: "Pending Verification" },
  { key: "ALL", label: "All Payments" },
  { key: "SUCCESS", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

const statusBadgeStyle = (status) => {
  switch (status) {
    case "SUCCESS":
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
    case "PENDING_VERIFICATION":
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";
    case "REJECTED":
    case "FAILED":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
};

const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";

export default function UpiPayments() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalRevenueInr: 0,
  });
  const [statusFilter, setStatusFilter] = useState("PENDING_VERIFICATION");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  const [upiId, setUpiId] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [savingUpi, setSavingUpi] = useState(false);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await fetch(`${API_BASE}/foliomax/admin/payments?${qs}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Failed to load payments");
      }
      setPayments(data.payments || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      toast.error(err.message || "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  const fetchUpiConfig = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/foliomax/admin/payments/upi-config`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setUpiId(data.upiId || "");
        setPayeeName(data.payeeName || "");
      }
    } catch {
      // ignore config load error
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    fetchUpiConfig();
  }, [fetchUpiConfig]);

  const handleSaveUpi = async (e) => {
    e.preventDefault();
    setSavingUpi(true);
    try {
      const res = await fetch(`${API_BASE}/foliomax/admin/payments/upi-config`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ upiId, payeeName }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Failed to update UPI settings");
      }
      toast.success("UPI payment settings updated");
    } catch (err) {
      toast.error(err.message || "Update failed");
    } finally {
      setSavingUpi(false);
    }
  };

  const handleApprove = async (payment) => {
    const confirm = await Swal.fire({
      title: "Approve & Activate Subscription?",
      html: `
        <div style="text-align:left;font-size:14px;">
          <p><strong>Customer:</strong> ${payment.user?.name || payment.user?.email}</p>
          <p><strong>Plan:</strong> ${payment.plan?.name || "-"} (₹${payment.amountInr})</p>
          <p><strong>UTR:</strong> <code>${payment.utrNumber || "-"}</code></p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#15803d",
      confirmButtonText: "Approve & Activate",
    });

    if (!confirm.isConfirmed) return;

    setActionId(payment.id);
    try {
      const res = await fetch(
        `${API_BASE}/foliomax/admin/payments/${payment.id}/approve`,
        {
          method: "POST",
          headers: authHeaders(),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Approval failed");
      }
      toast.success("Payment approved and subscription activated!");
      fetchPayments();
    } catch (err) {
      toast.error(err.message || "Approval failed");
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (payment) => {
    const { value: reason, isConfirmed } = await Swal.fire({
      title: "Reject Payment?",
      input: "text",
      inputLabel: "Reason for rejection (shown to customer)",
      inputPlaceholder: "e.g. UTR not found in bank statement / amount mismatch",
      inputValue: "UTR could not be verified in our bank statement",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Reject Payment",
    });

    if (!isConfirmed) return;

    setActionId(payment.id);
    try {
      const res = await fetch(
        `${API_BASE}/foliomax/admin/payments/${payment.id}/reject`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ reason }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data?.error || "Rejection failed");
      }
      toast.success("Payment rejected");
      fetchPayments();
    } catch (err) {
      toast.error(err.message || "Rejection failed");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            UPI Payment Verification
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Verify customer UTR references before activating subscriptions.
          </p>
        </div>
      </div>

      {/* Personal UPI Config */}
      <form
        onSubmit={handleSaveUpi}
        className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 shadow-sm"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
          Receiving UPI Details
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Personal UPI ID
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@okaxis"
              required
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Payee Display Name
            </label>
            <input
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              placeholder="FolioMax"
              required
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={savingUpi}
              className="rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-semibold px-4 py-2 text-sm disabled:opacity-60"
            >
              {savingUpi ? "Saving..." : "Save UPI Settings"}
            </button>
          </div>
        </div>
      </form>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-4">
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            Pending Verification
          </div>
          <div className="text-2xl font-bold text-amber-900 dark:text-white mt-1">
            {summary.pendingCount}
          </div>
        </div>
        <div className="rounded-xl border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800 p-4">
          <div className="text-xs font-semibold text-green-700 dark:text-green-300">
            Approved Payments
          </div>
          <div className="text-2xl font-bold text-green-900 dark:text-white mt-1">
            {summary.approvedCount}
          </div>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-4">
          <div className="text-xs font-semibold text-red-700 dark:text-red-300">
            Rejected Payments
          </div>
          <div className="text-2xl font-bold text-red-900 dark:text-white mt-1">
            {summary.rejectedCount}
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white dark:bg-gray-900 dark:border-gray-700 p-4">
          <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            Verified Revenue
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
            ₹ {summary.totalRevenueInr}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium border transition ${
                statusFilter === tab.key
                  ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                  : "bg-white text-gray-700 border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search UTR, Ref ID, email, name..."
          className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-sm w-64 text-gray-900 dark:text-white"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-x-auto shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800 text-left text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Plan & Amount</th>
              <th className="px-4 py-3">UTR / Reference</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Loading payments...
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No payments found for this filter.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {p.user?.name || "Customer"}
                    </div>
                    <div className="text-xs text-gray-500">{p.user?.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900 dark:text-white">
                      {p.plan?.name || "Subscription"}
                    </div>
                    <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      ₹{p.amountInr} ({p.plan?.duration || "-"} mo)
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-gray-900 dark:text-white">
                      {p.utrNumber || "-"}
                    </div>
                    <div className="text-xs text-gray-500">{p.referenceId}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                    {formatDateTime(p.submittedAt || p.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${statusBadgeStyle(
                        p.status
                      )}`}
                    >
                      {p.status === "PENDING_VERIFICATION"
                        ? "Pending Verification"
                        : p.status}
                    </span>
                    {p.rejectionReason && (
                      <div className="text-xs text-red-600 mt-1">
                        {p.rejectionReason}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === "PENDING_VERIFICATION" ? (
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          disabled={actionId === p.id}
                          onClick={() => handleApprove(p)}
                          className="rounded-lg bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={actionId === p.id}
                          onClick={() => handleReject(p)}
                          className="rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">
                        {p.verifiedAt ? `Verified ${formatDateTime(p.verifiedAt)}` : "-"}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
