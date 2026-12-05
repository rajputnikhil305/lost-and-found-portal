// ============================================================
// pages/ReportItem.jsx -- Welcoming Editorial Reporting Flow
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
      <div className="report-page-wide">
        <div className="breadcrumb-row">
          <Link to="/browse" className="back-link">
            &larr; Back to Browse Items
          </Link>
        </div>

        <div className="report-page-header">
          <p className="page-eyebrow">Community Reporting</p>
          <h1>{isFound ? "Report a Found Item" : "Report a Lost Item"}</h1>
          <p className="muted-text">
            {isFound
              ? "Thank you for helping a classmate out. Share clear details below so the owner can recognize and claim it."
              : "Tell your campus community what went missing and where you last had it so anyone nearby can reach out."}
          </p>
        </div>

        <div className="report-layout-grid">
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

          <aside
            className="card report-tips-card"
            aria-label="Helpful reporting tips"
          >
            <p className="page-eyebrow">Tips for faster reunions</p>
            <h2>
              {isFound
                ? "Help the right owner find you"
                : "Make your listing easy to spot"}
            </h2>
            <p className="muted-text" style={{ marginBottom: 0 }}>
              A few thoughtful details go a long way toward confirming ownership
              quickly and safely.
            </p>

            <ul className="report-tips-list">
              <li>
                <span
                  className={`report-tip-dot${isFound ? "" : " is-lost"}`}
                  aria-hidden="true"
                />
                <span>
                  Include specific colors, stickers, engravings, or case style
                  so classmates can verify a match.
                </span>
              </li>
              <li>
                <span
                  className={`report-tip-dot${isFound ? "" : " is-lost"}`}
                  aria-hidden="true"
                />
                <span>
                  Name the exact campus building, room, cafeteria table, or
                  walkway whenever you remember it.
                </span>
              </li>
              <li>
                <span
                  className={`report-tip-dot${isFound ? "" : " is-lost"}`}
                  aria-hidden="true"
                />
                <span>
                  {isFound
                    ? "For ID cards or wallets, keep sensitive numbers covered in photos and confirm details by message."
                    : "Attach a photo if you have an older snapshot of the bag, bottle, or device to help spotters."}
                </span>
              </li>
            </ul>

            <div className="report-privacy-note">
              Other signed-in community members can contact you through your
              report page without making your phone number public, and you can
              mark the listing resolved anytime.
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ReportItem;
