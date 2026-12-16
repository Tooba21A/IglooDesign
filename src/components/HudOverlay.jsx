import { useState } from 'react';
import { slides } from '../data/slides';

function BrandLogoMark() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <polygon
        points="12,2 21,8.5 17.5,21 6.5,21 3,8.5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <polygon
        points="12,7 16.5,11 12,17 7.5,11"
        fill="currentColor"
        fillOpacity="0.35"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}

function LinkedIn2DLogo() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
    </svg>
  );
}

function Email2DLogo() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M3.5 6.5L12 13L20.5 6.5" />
    </svg>
  );
}

const CONTACT_EMAIL = 'toobaarshad394@gmail.com';

export default function HudOverlay({
  activeSlideIndex,
  selectedProject,
  onCloseProject,
  scrollPercent,
}) {
  const activeSlide = slides[activeSlideIndex] || slides[0];

  // 0 = LinkedIn logo, 1 = Email logo (shows 1 icon at a time)
  const [activeSocialIndex, setActiveSocialIndex] = useState(0);
  const [emailPopupOpen, setEmailPopupOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handlePrevSocial = () => {
    setEmailPopupOpen(false);
    setActiveSocialIndex((prev) => (prev === 0 ? 1 : 0));
  };

  const handleNextSocial = () => {
    setEmailPopupOpen(false);
    setActiveSocialIndex((prev) => (prev === 0 ? 1 : 0));
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="hud-layer">
      <header className="hud-top">
        <div className="hud-left">
          <div className="glass-brand-pill">
            <BrandLogoMark />
            <span>PORTFOLIO -01</span>
          </div>
        </div>

        <div className="hud-center">
          <div className="progress-rail" aria-hidden="true">
            <div
              className="progress-fill"
              style={{ width: `${scrollPercent}%` }}
            />
          </div>
        </div>

        <div className="hud-right">
          <span>{activeSlide.number}</span>
        </div>
      </header>

      <main className="hud-slide" key={activeSlide.id}>
        <p className="hud-index">{activeSlide.tag}</p>
        <h1 className="hud-title">{activeSlide.title}</h1>
        <p className="hud-copy">{activeSlide.copy}</p>
      </main>

      <footer className="hud-bottom">
        <div className="hud-left">
          <span>SCROLL TO TRAVERSE</span>
        </div>

        <div className="hud-center footer-social-wrapper">
          {emailPopupOpen && (
            <div className="email-popover" role="dialog" aria-label="Contact Email">
              <span className="email-address">{CONTACT_EMAIL}</span>
              <div className="email-actions">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="email-action-btn"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="email-action-btn"
                >
                  Mail
                </a>
                <button
                  type="button"
                  onClick={() => setEmailPopupOpen(false)}
                  className="email-action-btn"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          <div className="glass-social-carousel" aria-label="Social Links">
            <button
              type="button"
              onClick={handlePrevSocial}
              className="social-arrow-btn"
              aria-label="Previous social icon"
            >
              &lsaquo;
            </button>

            {activeSocialIndex === 0 ? (
              <a
                href="https://www.linkedin.com/in/tooba-arshad-47b15938b/"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-slot"
                aria-label="LinkedIn"
              >
                <LinkedIn2DLogo />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setEmailPopupOpen((prev) => !prev)}
                className="social-icon-slot"
                aria-label="Email"
              >
                <Email2DLogo />
              </button>
            )}

            <button
              type="button"
              onClick={handleNextSocial}
              className="social-arrow-btn"
              aria-label="Next social icon"
            >
              &rsaquo;
            </button>
          </div>
        </div>

        <div className="hud-right">
          <span>DEPTH {String(scrollPercent).padStart(3, '0')}%</span>
        </div>
      </footer>

      {selectedProject && (
        <aside className="project-drawer">
          <div className="project-drawer-top">
            <div>
              <p className="project-meta">
                {selectedProject.year} · {selectedProject.role}
              </p>
              <h2 className="project-title">{selectedProject.title}</h2>
            </div>
            <button
              type="button"
              onClick={onCloseProject}
              className="project-close"
            >
              Close
            </button>
          </div>
          <p className="project-summary">{selectedProject.summary}</p>
        </aside>
      )}
    </div>
  );
}