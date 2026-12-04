// ============================================================
// pages/Terms.jsx -- Terms and Conditions Page
// ============================================================

function Terms() {
  return (
    <div className="container page-section">
      <article className="card form-card">
        <h1>Terms &amp; Conditions</h1>
        <p className="muted-text">
          Guidelines for using the campus Lost and Found Portal responsibly.
        </p>

        <h2>Accurate Reporting</h2>
        <p className="muted-text">
          Post only genuine lost or found item reports. Do not upload misleading
          descriptions, unrelated files, or sensitive personal identification
          numbers in public photos.
        </p>

        <h2>Respectful Coordination</h2>
        <p className="muted-text">
          Use reporter contact information solely for verifying ownership and
          returning misplaced belongings. Meet in public campus spaces when
          handing over items.
        </p>

        <h2>Managing Your Listings</h2>
        <p className="muted-text">
          Please mark your report as resolved or delete it once the item has
          been returned so active listings stay up to date.
        </p>
      </article>
    </div>
  );
}

export default Terms;

