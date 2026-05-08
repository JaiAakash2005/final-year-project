import { useRef, useState } from "react";
import "./EmailComposer.css";
import TopBar from "../../components/TopBar";
const EmailComposer = () => {
  const editorRef = useRef(null);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);

  const exec = (cmd, value = null) => {
    editorRef.current.focus();
    document.execCommand(cmd, false, value);
  };

  return (
    <div>
      <TopBar style={{ display: "flex" }} />
      <div className="email-page">
        <div className="email-card">
          {/* FROM */}
          <div className="email-row from-row">
            <span className="label">From</span>
            <span className="from-text">
              Jai Aakash &lt;jaiakash@zohomail.in&gt;
            </span>
          </div>

          {/* TO */}
          <div className="email-row">
            <span className="label">To</span>
            <input className="email-input" placeholder="Recipients" />
            <div className="cc-bcc">
              {!showCc && <button onClick={() => setShowCc(true)}>Cc</button>}
              {!showBcc && (
                <button onClick={() => setShowBcc(true)}>Bcc</button>
              )}
            </div>
          </div>

          {showCc && (
            <div className="email-row">
              <span className="label">Cc</span>
              <input className="email-input" placeholder="Cc recipients" />
            </div>
          )}

          {showBcc && (
            <div className="email-row">
              <span className="label">Bcc</span>
              <input className="email-input" placeholder="Bcc recipients" />
            </div>
          )}

          {/* SUBJECT */}
          <div className="email-row">
            <span className="label">Subject</span>
            <input className="email-input" placeholder="Subject" />
          </div>

          {/* TOOLBAR */}
          <div className="toolbar">
            <button onClick={() => exec("bold")}>
              <b>B</b>
            </button>
            <button onClick={() => exec("italic")}>
              <i>I</i>
            </button>
            <button onClick={() => exec("underline")}>
              <u>U</u>
            </button>
            <button onClick={() => exec("strikeThrough")}>
              <s>S</s>
            </button>

            <span className="divider" />

            <button onClick={() => exec("insertUnorderedList")}>• List</button>
            <button onClick={() => exec("insertOrderedList")}>1. List</button>

            <span className="divider" />

            <button onClick={() => exec("justifyLeft")}>⬅</button>
            <button onClick={() => exec("justifyCenter")}>⬍</button>
            <button onClick={() => exec("justifyRight")}>➡</button>

            <span className="divider" />

            <button onClick={() => exec("outdent")}>⇤</button>
            <button onClick={() => exec("indent")}>⇥</button>

            <span className="divider" />

            <select onChange={(e) => exec("fontName", e.target.value)}>
              <option value="Verdana">Verdana</option>
              <option value="Arial">Arial</option>
              <option value="Inter">Inter</option>
              <option value="Times New Roman">Times</option>
            </select>

            <select onChange={(e) => exec("fontSize", e.target.value)}>
              <option value="2">Small</option>
              <option value="3">Normal</option>
              <option value="4">Large</option>
              <option value="5">XL</option>
            </select>

            <span className="divider" />

            <button onClick={() => alert("Attach logic here")}>📎</button>
          </div>

          {/* EDITOR */}
          <div
            ref={editorRef}
            className="editor"
            contentEditable
            suppressContentEditableWarning
            placeholder="Write your email..."
          />

          {/* FOOTER */}
          <div className="email-footer">
            <button className="send-btn">Send</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailComposer;
