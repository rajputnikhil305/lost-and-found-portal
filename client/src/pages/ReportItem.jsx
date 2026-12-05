// ============================================================
// pages/ReportItem.jsx -- Create a Lost or Found Item Report
// ============================================================

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ItemForm from "../components/ItemForm";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage, itemService } from "../services/api";
import "./FormPages.css";

function ReportItem() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramType = searchParams.get("type");
  const initialType = paramType === "found" ? "found" : "lost";

  const [selectedType, setSelectedType] = useState(initialType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  function handleTypeChange(nextType) {
    setSelectedType(nextType);
    setSearchParams({ type: nextType }, { replace: true });
  }

  async function handleCreateReport(formData) {
    setServerError("");
    setIsSubmitting(true);

    try {
      const data = await itemService.createItem(formData);
      const msg = data.message || "Item report created successfully.";
      showToast(msg, "success");
      navigate(`/items/${data.item.id}`, {
        replace: true,
        state: { flashMessage: msg },
      });
    } catch (error) {
      const msg = getApiErrorMessage(error, "Could not create item report.");
      setServerError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isFound = selectedType === "found";

  return (
    <div className="container page-section">
      <div className="report-page-shell">
        <div className="breadcrumb-row">
          <Link to="/browse" className="back-link">
            &larr; Back to Browse Items
          </Link>
        </div>

        <div className="report-page-header">
          <p className="page-eyebrow">New Community Report</p>
          <h1>{isFound ? "Report a Found Item" : "Report a Lost Item"}</h1>
          <p className="muted-text">
            {isFound
              ? "Share details of what you found so the owner can verify and reach out."
              : "Share clear details and a photo if available so anyone who spots it can contact you."}
          </p>
        </div>

        <div className="card">
          <ItemForm
            key={initialType}
            initialValues={{ type: initialType }}
            submitLabel={isFound ? "Post Found Report" : "Post Lost Report"}
            submittingLabel="Submitting report..."
            isSubmitting={isSubmitting}
            serverError={serverError}
            onTypeChange={handleTypeChange}
            onSubmit={handleCreateReport}
            onCancel={() => navigate("/browse")}
          />
        </div>
      </div>
    </div>
  );
}

export default ReportItem;
