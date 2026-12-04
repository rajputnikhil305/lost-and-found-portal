// ============================================================
// pages/ReportItem.jsx -- Create a Lost or Found Item Report
// ============================================================

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ItemForm from "../components/ItemForm";
import { getApiErrorMessage, itemService } from "../services/api";

function ReportItem() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramType = searchParams.get("type");
  const initialType = paramType === "found" ? "found" : "lost";

  const [selectedType, setSelectedType] = useState(initialType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  function handleTypeChange(nextType) {
    setSelectedType(nextType);
    setSearchParams({ type: nextType }, { replace: true });
  }

  async function handleCreateReport(formData) {
    setServerError("");
    setSuccessMessage("");
    setIsSubmitting(true);

    try {
      const data = await itemService.createItem(formData);
      setSuccessMessage(data.message || "Item report created successfully.");
      navigate(`/items/${data.item.id}`, {
        replace: true,
        state: {
          flashMessage: data.message || "Item report created successfully.",
        },
      });
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Could not create item report.")
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isFound = selectedType === "found";

  return (
    <div className="container page-section">
      <div className="card form-card">
        <h1>{isFound ? "Report a Found Item" : "Report a Lost Item"}</h1>
        <p className="muted-text">
          {isFound
            ? "Describe the item you found and where it was located so its owner can contact you."
            : "Provide accurate details and an optional photo so anyone who finds your item can reach out."}
        </p>

        {successMessage && (
          <div className="success-message" role="status">
            {successMessage}
          </div>
        )}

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
  );
}

export default ReportItem;
