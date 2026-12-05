// ============================================================
// pages/EditReport.jsx -- Edit an Owned Item Report
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import ItemForm from "../components/ItemForm";
import { ItemDetailSkeleton } from "../components/LoadingSkeleton";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage, itemService } from "../services/api";
import "./FormPages.css";

function EditReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [item, setItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadItem = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await itemService.getItemById(id);
      setItem(data.item);
    } catch (error) {
      setLoadError(
        getApiErrorMessage(error, "Could not load item report for editing.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  async function handleUpdateReport(formData) {
    setServerError("");
    setIsSubmitting(true);

    try {
      const data = await itemService.updateItem(id, formData);
      const msg = data.message || "Item report updated successfully.";
      showToast(msg, "success");
      navigate(`/items/${data.item.id}`, {
        replace: true,
        state: { flashMessage: msg },
      });
    } catch (error) {
      const msg = getApiErrorMessage(error, "Could not update item report.");
      setServerError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="container page-section">
        <ItemDetailSkeleton />
      </div>
    );
  }

  if (loadError || !item) {
    return (
      <div className="container page-section">
        <ErrorMessage
          message={loadError || "Item report not found."}
          onRetry={loadItem}
        />
        <Link to="/my-reports" className="btn btn-secondary">
          Back to My Reports
        </Link>
      </div>
    );
  }

  const ownerId =
    item.createdBy && typeof item.createdBy === "object"
      ? item.createdBy.id
      : item.createdBy;

  if (!user || ownerId !== user.id) {
    return (
      <div className="container page-section">
        <ErrorMessage message="You do not have permission to edit another user's report." />
        <Link to={`/items/${item.id}`} className="btn btn-secondary">
          Back to Item Details
        </Link>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="report-page-shell">
        <div className="breadcrumb-row">
          <Link to={`/items/${item.id}`} className="back-link">
            &larr; Back to Item Details
          </Link>
        </div>

        <div className="report-page-header">
          <p className="page-eyebrow">Update Listing</p>
          <h1>Edit Item Report</h1>
          <p className="muted-text">
            Refine the details below or upload a replacement photo.
          </p>
        </div>

        <div className="card">
          <ItemForm
            initialValues={item}
            existingImageUrl={item.imageUrl}
            submitLabel="Save Changes"
            submittingLabel="Saving changes..."
            isSubmitting={isSubmitting}
            serverError={serverError}
            onSubmit={handleUpdateReport}
            onCancel={() => navigate(`/items/${item.id}`)}
          />
        </div>
      </div>
    </div>
  );
}

export default EditReport;
