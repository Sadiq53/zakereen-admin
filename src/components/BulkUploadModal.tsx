"use client";

import { useState, useEffect } from "react";
import { X, Upload, Search, Loader2, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import api from "@/lib/api";
import { isAxiosError } from "axios";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/lib/hooks/useDebounce";

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function BulkUploadModal({ isOpen, onClose, onSuccess }: BulkUploadModalProps) {
  const { data: session } = useSession();
  const isRootAdmin = session?.user?.role === "rootadmin";

  const [inputMode, setInputMode] = useState<"csv" | "json">("csv");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState("");
  
  const [tenantId, setTenantId] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  
  const [tenantSearch, setTenantSearch] = useState("");
  const debouncedTenantSearch = useDebounce(tenantSearch, 400);
  const [tenants, setTenants] = useState<{_id: string, name: string}[]>([]);
  const [isSearchingTenants, setIsSearchingTenants] = useState(false);

  useEffect(() => {
    if (isRootAdmin && debouncedTenantSearch.length > 1) {
      setIsSearchingTenants(true);
      api.get(`/tenants/search?q=${debouncedTenantSearch}`)
        .then(res => setTenants(res.data.tenants || []))
        .catch(err => console.error(err))
        .finally(() => setIsSearchingTenants(false));
    }
  }, [debouncedTenantSearch, isRootAdmin]);

  if (!isOpen) return null;

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim() !== '');
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const users = [];
    
    for (let i = 1; i < lines.length; i++) {
      const currentline = lines[i].split(',');
      const obj: Record<string, string> = {};
      
      for (let j = 0; j < headers.length; j++) {
        obj[headers[j]] = currentline[j] ? currentline[j].trim() : '';
      }
      
      // Ensure default values for required fields
      if (obj.userid && obj.fullname) {
        if (!obj.role) obj.role = 'member';
        if (!obj.title) obj.title = 'Mulla';
        users.push(obj);
      }
    }
    return users;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    
    try {
      let usersToSubmit = [];

      if (inputMode === "json") {
        try {
          usersToSubmit = JSON.parse(jsonText);
          if (!Array.isArray(usersToSubmit)) {
            throw new Error("JSON must be an array of objects");
          }
        } catch (err) {
          throw new Error("Invalid JSON format");
        }
      } else {
        if (!csvFile) {
          throw new Error("Please select a CSV file");
        }
        const text = await csvFile.text();
        usersToSubmit = parseCSV(text);
        if (usersToSubmit.length === 0) {
          throw new Error("No valid users found in CSV. Ensure 'userid' and 'fullname' columns exist.");
        }
      }

      // Append tenantId if root admin
      if (isRootAdmin && tenantId) {
        usersToSubmit = usersToSubmit.map(u => ({ ...u, tenantId }));
      }

      const res = await api.post("/users/bulk-insert", { users: usersToSubmit });
      setResult(res.data.result);
      
      if (res.data.result.successCount > 0 || res.data.result.updatedCount > 0) {
        onSuccess();
      }
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to process bulk upload");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to process bulk upload");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setCsvFile(null);
    setJsonText("");
    setResult(null);
    setError("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-2xl border border-border/60 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/50 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Bulk Upload Members</h2>
              <p className="text-sm text-muted-foreground">Import multiple members via CSV or JSON.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {result ? (
            <div className="space-y-6">
              <div className="p-6 bg-primary/5 border border-primary/20 rounded-2xl text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-primary mx-auto mb-2" />
                <h3 className="text-xl font-bold text-foreground">Import Complete</h3>
                <div className="flex justify-center gap-6 text-sm">
                  <div className="text-center">
                    <p className="font-bold text-2xl text-primary">{result.successCount}</p>
                    <p className="text-muted-foreground">Created</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-2xl text-primary">{result.updatedCount}</p>
                    <p className="text-muted-foreground">Updated</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-2xl text-destructive">{result.skippedCount}</p>
                    <p className="text-muted-foreground">Skipped</p>
                  </div>
                </div>
              </div>

              {result.skippedDetails && result.skippedDetails.length > 0 && (
                <div className="bg-muted/30 border border-border/50 rounded-xl p-4 max-h-40 overflow-auto">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-destructive" />
                    Skipped Details
                  </h4>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {result.skippedDetails.map((detail: string, idx: number) => (
                      <li key={idx}>• {detail}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button onClick={handleReset} className="px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-muted border border-border/50 transition-colors">
                  Upload Another
                </button>
                <button onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 bg-destructive/10 text-destructive text-sm font-medium rounded-lg border border-destructive/20">
                  {error}
                </div>
              )}

              <div className="flex gap-2 p-1 bg-muted rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setInputMode("csv")}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${inputMode === "csv" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  CSV Upload
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("json")}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${inputMode === "json" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  JSON Payload
                </button>
              </div>

              {inputMode === "csv" ? (
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Upload CSV File</label>
                  <div className="border-2 border-dashed border-border/60 hover:border-primary/50 transition-colors rounded-2xl p-8 text-center bg-muted/10">
                    <input
                      type="file"
                      accept=".csv"
                      id="csvUpload"
                      className="hidden"
                      onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                    />
                    <label htmlFor="csvUpload" className="cursor-pointer flex flex-col items-center">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-3">
                        <FileText className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-medium text-foreground">
                        {csvFile ? csvFile.name : "Click to select or drag and drop"}
                      </span>
                      <span className="text-xs text-muted-foreground mt-1">Required columns: userid, fullname</span>
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">JSON Array payload</label>
                  <textarea
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    placeholder={'[\n  { "userid": "123", "fullname": "John Doe", "role": "member", "groupname": "Alpha" }\n]'}
                    className="w-full h-40 p-4 bg-muted/30 border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-mono"
                  />
                </div>
              )}

              {isRootAdmin && (
                <div className="pt-2 border-t border-border/30 bg-muted/20 p-4 rounded-xl">
                  <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">Target Jamaat (Root Admin) *</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
                    <input 
                      required
                      type="text" 
                      value={tenantSearch} 
                      onChange={e => setTenantSearch(e.target.value)} 
                      className="w-full pl-9 pr-4 py-2 bg-background border border-border/50 rounded-lg outline-none focus:border-primary text-sm" 
                      placeholder="Type to search Jamaats..." 
                    />
                    {isSearchingTenants && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground animate-spin" />}
                  </div>
                  
                  {tenants.length > 0 && tenantSearch.length > 1 && (
                    <div className="mt-2 border border-border/50 rounded-lg bg-background max-h-32 overflow-auto">
                      {tenants.map((t: { _id: string, name: string }) => (
                        <div 
                          key={t._id} 
                          className={`px-3 py-2 text-sm cursor-pointer hover:bg-muted ${tenantId === t._id ? 'bg-primary/10 text-primary font-bold' : ''}`}
                          onClick={() => {
                            setTenantId(t._id);
                            setTenantSearch(t.name);
                          }}
                        >
                          {t.name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-6">
                <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-muted transition-colors">
                  Cancel
                </button>
                <button disabled={loading || (isRootAdmin && !tenantId) || (inputMode === 'csv' && !csvFile) || (inputMode === 'json' && !jsonText)} type="submit" className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[140px]">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Start Import"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
