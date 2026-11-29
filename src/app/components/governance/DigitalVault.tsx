import { useState, useEffect, useCallback } from "react";
import {
  FolderLock, Download, ShieldCheck, Search, Hash, RefreshCw, Plus
} from "lucide-react";
import { toast } from "react-toastify";
import { governanceService, type VaultDocument } from "../../../services/governance/governanceService";

export function DigitalVault() {
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const [showUpload, setShowUpload] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("BYE_LAW");
  const [newUrl, setNewUrl] = useState("");

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await governanceService.getVaultDocuments(selectedCategory);
      setDocs(list);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const filtered = docs.filter((d) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      d.title.toLowerCase().includes(q) ||
      (d.sha256Hash ?? "").toLowerCase().includes(q)
    );
  });

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    try {
      await governanceService.uploadVaultDocument({
        title: newTitle.trim(),
        category: newCategory,
        documentUrl: newUrl.trim(),
        fileType: "PDF",
      });
      toast.success("Document sealed with SHA-256 hash and stored in Vault.");
      setNewTitle("");
      setNewUrl("");
      setShowUpload(false);
      loadDocs();
    } catch {
      toast.error("Failed to upload vault document.");
    }
  };

  const handleVerify = async (doc: VaultDocument) => {
    try {
      const res = await governanceService.verifyVaultDocument(doc.id);
      if (res.digitalSealVerified) {
        toast.success(`SHA-256 Seal Verified (${res.sha256Hash.slice(0, 16)}...)`);
      } else {
        toast.error("SHA-256 integrity mismatch!");
      }
    } catch {
      toast.error("Unable to verify vault document seal.");
    }
  };

  const handleDownload = (doc: VaultDocument) => {
    if (doc.documentUrl) {
      window.open(doc.documentUrl, "_blank", "noopener,noreferrer");
    }
    toast.success(`Opening verified record: ${doc.title}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <FolderLock className="w-5 h-5 text-indigo-600" /> Digital Records & Institutional Vault
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            SHA-256 sealed repository of verified community minutes, bye-laws, financial audits, and resolutions.
          </p>
        </div>
        <button
          onClick={() => setShowUpload((v) => !v)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" /> Seal New Record
        </button>
      </div>

      {showUpload && (
        <form onSubmit={handleUpload} className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Document Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs md:col-span-2"
            required
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
          >
            <option value="MINUTES">MINUTES</option>
            <option value="BUDGET_REPORT">BUDGET_REPORT</option>
            <option value="BYE_LAW">BYE_LAW</option>
            <option value="RESOLUTION">RESOLUTION</option>
          </select>
          <input
            type="url"
            placeholder="https://... Document URL"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs md:col-span-3"
            required
          />
          <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-black cursor-pointer">
            Upload & Seal
          </button>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search documents by title or SHA-256 hash..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-2xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {["ALL", "MINUTES", "BUDGET_REPORT", "BYE_LAW", "RESOLUTION"].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === c
                  ? "bg-indigo-600 text-white"
                  : "bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {c.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center">
          <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-xs text-slate-500">
          No governance records found in the vault for this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((doc) => (
            <div
              key={doc.id}
              className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-black rounded-lg">
                    {doc.category.replace(/_/g, " ")}
                  </span>
                  <span className="text-[10px] text-slate-400">{doc.lastUpdated || "Sealed"}</span>
                </div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white leading-snug">{doc.title}</h3>
                {doc.fileSize && <p className="text-[11px] text-slate-500">Size: {doc.fileSize}</p>}
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="p-2.5 bg-slate-50 dark:bg-[#262644] rounded-xl text-[10px] flex items-center justify-between font-mono text-slate-500">
                  <span className="flex items-center gap-1">
                    <Hash className="w-3 h-3 text-indigo-500" />
                    {doc.sha256Hash ? `${doc.sha256Hash.substring(0, 20)}...` : "Unsealed"}
                  </span>
                  <button
                    onClick={() => handleVerify(doc)}
                    className={`font-bold flex items-center gap-0.5 cursor-pointer ${
                      doc.digitalSealVerified ? "text-emerald-600" : "text-amber-600"
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" /> {doc.digitalSealVerified ? "Verify Seal" : "Unverified"}
                  </button>
                </div>

                <button
                  onClick={() => handleDownload(doc)}
                  className="w-full py-2 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Open Verified Record
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
