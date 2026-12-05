// ============================================================
// pages/PrivacyPolicy.jsx -- Privacy Policy Page
// ============================================================

function PrivacyPolicy() {
  return (
    <div className="container page-section">
      <article className="card form-card editorial-legal-card">
        <p className="page-eyebrow">Community Trust</p>
        <h1>Privacy Policy</h1>
        <p className="muted-text">
          Information collected by Findly and how it helps campus members
          reconnect with lost belongings.
        </p>

        <h2>Account Information</h2>
        <p className="muted-text">
          When you register, we store your name, email address, and a one-way
          hashed password. Plaintext passwords are never saved.
        </p>

        <h2>Item Reports and Contact Details</h2>
        <p className="muted-text">
          Lost and found item reports you publish, along with your name and
          contact email, are visible on report detail pages so campus members
          can coordinate returning items. Uploaded photos are stored on
          Cloudinary and removed when you delete your report.
        </p>

        <h2>Session Storage</h2>
        <p className="muted-text">
          Authentication uses a JSON Web Token stored in your browser so your
          session stays active across page reloads. Logging out removes the
          token immediately.
        </p>
      </article>
    </div>
  );
}

export default PrivacyPolicy;

