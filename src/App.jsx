import { useEffect, useState } from "react";
import "./App.css";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { FileOpener } from "@capacitor-community/file-opener";

export default function App() {
  const [name, setName] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState([]);
  const [lastPdfPath, setLastPdfPath] = useState(null);

  /* FETCH ALL DATA */
  const fetchData = async () => {
    try {
      const res = await fetch(
        "https://thisismkfromgj.work.gd/mk/api/hello"
      );
      const data = await res.json();
      setList(data);
    } catch (err) {
      console.error("Fetch error", err);
    }
  };

  /* DOWNLOAD PDF */
  const downloadPDF = async () => {
    try {
      const res = await fetch(
        "https://thisismkfromgj.work.gd/mk/api/hello/pdf"
      );

      if (!res.ok) throw new Error("Download failed");

      const blob = await res.blob();

      // ===== WEB =====
      if (!Capacitor.isNativePlatform()) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hello-data-${Date.now()}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        return;
      }

      // ===== MOBILE =====
      const base64 = await blobToBase64(blob);
      const fileName = `hello-data-${Date.now()}.pdf`;
      const filePath = `Download/${fileName}`;

      const saved = await Filesystem.writeFile({
        path: filePath,
        data: base64,
        directory: Directory.ExternalStorage,
        recursive: true,
      });

      setLastPdfPath(saved.uri);
      alert("PDF saved in Downloads");
    } catch (err) {
      console.error(err);
      alert("PDF download failed");
    }
  };

  /* VIEW PDF */
  const viewPDF = async () => {
    // ===== WEB: PREVIEW =====
    if (!Capacitor.isNativePlatform()) {
      window.open(
        "https://thisismkfromgj.work.gd/mk/api/hello/pdf?view=1",
        "_blank"
      );
      return;
    }

    // ===== MOBILE: DOWNLOAD → OPEN =====
    try {
      if (lastPdfPath) {
        await FileOpener.open({
          filePath: lastPdfPath,
          contentType: "application/pdf",
        });
        return;
      }

      const res = await fetch(
        "https://thisismkfromgj.work.gd/mk/api/hello/pdf"
      );

      if (!res.ok) throw new Error("Download failed");

      const blob = await res.blob();
      const base64 = await blobToBase64(blob);

      const fileName = `hello-data-${Date.now()}.pdf`;
      const filePath = `Download/${fileName}`;

      const saved = await Filesystem.writeFile({
        path: filePath,
        data: base64,
        directory: Directory.ExternalStorage,
        recursive: true,
      });

      setLastPdfPath(saved.uri);

      await FileOpener.open({
        filePath: saved.uri,
        contentType: "application/pdf",
      });
    } catch (err) {
      console.error(err);
      alert("Unable to view PDF");
    }
  };

  const printPDF = () => {
    if (Capacitor.isNativePlatform()) {
      alert("Direct printing is not supported on mobile");
      return;
    }

    // Remove old iframe if exists
    const oldIframe = document.getElementById("print-iframe");
    if (oldIframe) oldIframe.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";

    iframe.src = "https://thisismkfromgj.work.gd/mk/api/hello/pdf?view=1";

    document.body.appendChild(iframe);

    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      }, 300); // small delay = more reliable
    };
  };


  /* HELPER */
  const blobToBase64 = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        resolve(reader.result.split(",")[1]);
      };
      reader.readAsDataURL(blob);
    });

  /* LOAD DATA */
  useEffect(() => {
    fetchData();
  }, []);

  /* SUBMIT NAME */
  const handleSubmit = async () => {
    if (!name) return;

    try {
      setLoading(true);

      await fetch("https://thisismkfromgj.work.gd/mk/api/hello", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      setShow(true);
      setName("");
      fetchData();
    } catch {
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <div className="download-actions">
          <button onClick={printPDF}>Print</button>
          <button onClick={downloadPDF}>Download PDF</button>
          <button onClick={viewPDF}>View PDF</button>
        </div>

        {!show ? (
          <>
            <h1>Welcome 👋</h1>
            <p>Enter your name to continue</p>

            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <button onClick={handleSubmit} disabled={loading}>
              {loading ? "Saving..." : "Enter"}
            </button>
          </>
        ) : (
          <>
            <h1>
              Hello, <span>{list[0]?.name}</span> 🌟
            </h1>
            <p>You’re awesome ji. Have a great day!</p>

            <button onClick={() => setShow(false)}>Start Again</button>
          </>
        )}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {list.map((item) => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td>{new Date(item.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
