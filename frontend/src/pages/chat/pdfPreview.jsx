const PdfPreview = ({ pdfPreview, setPdfPreview }) => {
  const closePdfPreview = () => {
    setPdfPreview(null);
  };
  return (
    <div className="pdf-fullscreen-overlay">
      <div className="pdf-fullscreen-header">
        <button className="pdf-close-btn" onClick={closePdfPreview}>
          ✕
        </button>

        <a href={pdfPreview} download className="pdf-download-btn">
          ⬇ Download
        </a>
      </div>

      <iframe
        src={pdfPreview}
        title="PDF Viewer"
        className="pdf-fullscreen-frame"
      />
    </div>
  );
};

export default PdfPreview;
