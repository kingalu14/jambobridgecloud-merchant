import React from "react";

interface SEOVisibilitySectionProps {
  metaTitle: string;
  setMetaTitle: (v: string) => void;
  metaDescription: string;
  setMetaDescription: (v: string) => void;
  keywords: string;
  setKeywords: (v: string) => void;
  visible: boolean;
  setVisible: (v: boolean) => void;
}

export function SEOVisibilitySection({
  metaTitle,
  setMetaTitle,
  metaDescription,
  setMetaDescription,
  keywords,
  setKeywords,
  visible,
  setVisible,
}: SEOVisibilitySectionProps) {
  return (
    <section className="card">
      <h2 className="section-title">SEO & Visibility</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="metaTitle" className="form-label">
            Meta Title
          </label>
          <input
            id="metaTitle"
            name="metaTitle"
            type="text"
            className="form-input"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="metaDescription" className="form-label">
            Meta Description
          </label>
          <input
            id="metaDescription"
            name="metaDescription"
            type="text"
            className="form-input"
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="keywords" className="form-label">
            Keywords
          </label>
          <input
            id="keywords"
            name="keywords"
            type="text"
            className="form-input"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
          />
        </div>
        <div className="flex items-center space-x-2">
          <label htmlFor="visible" className="form-label">
            Visible
          </label>
          <input
            id="visible"
            name="visible"
            type="checkbox"
            aria-label="Visible on storefront"
            checked={visible}
            onChange={(e) => setVisible(e.target.checked)}
          />
        </div>
      </div>
    </section>
  );
}
