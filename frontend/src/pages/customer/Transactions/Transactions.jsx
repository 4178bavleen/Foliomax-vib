import React, { useEffect, useState } from "react";
import "./Transaction.css";
import { getToken } from "../../../utils/auth";
const API = import.meta.env.VITE_API_BASE || "http://localhost:3010";

const Transaction = () => {
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    totalSpent: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const token = getToken();

  useEffect(() => {
    fetchTransactions();
  }, [page]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API}/foliomax/user/transactions?page=${page}&limit=10`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const result = await res.json();

      if (result.ok) {
        setData(result.transactions);
        setSummary({
          totalCount: result.totalCount,
          totalSpent: result.totalSpent,
          totalPages: result.totalPages,
        });
      }
    } catch (err) {
      console.error("Transaction fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "-";

  const statusColor = (status) => {
    switch (status) {
      case "SUCCESS":
        return "status success";
      case "FAILED":
      case "REJECTED":
        return "status failed";
      case "CREATED":
      case "PENDING_VERIFICATION":
        return "status pending";
      default:
        return "status";
    }
  };

  return (
    <div className="tx-container">
      <h2 className="tx-title">Transaction History</h2>

      {/* Summary Cards */}
      <div className="tx-summary">
        <div className="tx-card">
          <p>Total Transactions</p>
          <h3>{summary.totalCount}</h3>
        </div>

        <div className="tx-card">
          <p>Total Spent</p>
          <h3>₹ {summary.totalSpent}</h3>
        </div>
      </div>

      {/* Table */}
      <div className="tx-table-wrapper">
        {loading ? (
          <div className="tx-loading">Loading transactions...</div>
        ) : (
          <table className="tx-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Plan / Product</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Method</th>
                <th>Date</th>
                <th>UTR / Reference</th>
              </tr>
            </thead>
            <tbody>
              {data.map((tx) => (
                <tr key={tx.id}>
                  <td>{tx.id}</td>
                  <td>{tx.planName || tx.pdfTitle || "Subscription"}</td>
                  <td className="amount">
                    ₹ {tx.amount} {tx.currency}
                  </td>
                  <td>
                    <span className={statusColor(tx.status)}>
                      {tx.status === "PENDING_VERIFICATION"
                        ? "PENDING VERIFICATION"
                        : tx.status}
                    </span>
                    {tx.status === "REJECTED" && tx.rejectionReason && (
                      <div style={{ fontSize: "11px", color: "#b91c1c", marginTop: "4px" }}>
                        {tx.rejectionReason}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="method">{tx.method}</span>
                  </td>
                  <td>{formatDate(tx.paidAt || tx.submittedAt || tx.createdAt)}</td>
                  <td className="order-id">
                    {tx.utrNumber ? `UTR: ${tx.utrNumber}` : tx.referenceId || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div className="tx-pagination">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Prev
        </button>
        <span>
          Page {page} of {summary.totalPages}
        </span>
        <button
          disabled={page === summary.totalPages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default Transaction;