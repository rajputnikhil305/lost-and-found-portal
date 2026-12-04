// ============================================================
// pages/EditReport.jsx -- Edit an Owned Item Report
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import ItemForm from "../components/ItemForm";
import { ItemDetailSkeleton } from "../components/LoadingSkeleton";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage, itemService } from "../services/api";

function EditReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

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
      navigate(`/items/${data.item.id}`, {
        replace: true,
        state: {
          flashMessage: data.message || "Item report updated successfully.",
        },
      });
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Could not update item report.")
      );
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
      <div className="card form-card">
        <h1>Edit Item Report</h1>
        <p className="muted-text">
          Update the details below or upload a replacement photo.
        </p>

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
  );
}

export default EditReport;

