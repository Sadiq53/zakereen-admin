"use client";

import { useState, useEffect } from "react";
import { X, ArrowRightLeft, Loader2, AlertCircle, Search, MapPin } from "lucide-react";
import api from "@/lib/api";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { User } from "@/types/models";
import { isAxiosError } from "axios";

interface TransferJamaatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: {
    _id: string;
    fullname: string;
    belongsto: string; // current party
    role: string;
    tenantId: { _id: string; name?: string } | string | null; // old tenant
  };
}

export function TransferJamaatModal({ isOpen, onClose, onSuccess, user }: TransferJamaatModalProps) {
  // New Jamaat Search
  const [tenantSearch, setTenantSearch] = useState("");
  const debouncedTenantSearch = useDebounce(tenantSearch, 400);
  const [tenants, setTenants] = useState<{_id: string, name: string}[]>([]);
  const [isSearchingTenants, setIsSearchingTenants] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState("");

  const [newPartyName, setNewPartyName] = useState("");
  const [newAdminId, setNewAdminId] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [partyMembers, setPartyMembers] = useState<{_id: string, fullname: string, userid: string}[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const isGroupAdmin = user.role === 'groupadmin';

  // Search Tenants
  useEffect(() => {
    if (isOpen && debouncedTenantSearch.length > 1) {
      setIsSearchingTenants(true);
      api.get(`/tenants/search?q=${debouncedTenantSearch}`)
        .then(res => {
          setTenants(res.data.tenants || []);
        })
        .catch(err => console.error(err))
        .finally(() => setIsSearchingTenants(false));
    }
  }, [isOpen, debouncedTenantSearch]);

  // Fetch Old Party Members for Admin Reassignment
  useEffect(() => {
    if (isOpen && isGroupAdmin && user.belongsto) {
      setLoadingMembers(true);
      // Fetch users in the CURRENT group (requires the server to handle finding users in the current tenant's party)
      // Our API might require tenantId if logged in as rootadmin, but if user is rootadmin they can just pass the user's current tenantId?
      // For now, we assume the API handles it if we pass the party name. Actually, to be safe, we should pass the tenantId.
      api.get(`/users/fetch/paginated?party=${user.belongsto}&jamaat=${(typeof user.tenantId === 'object' && user.tenantId !== null ? user.tenantId.name : user.tenantId) || ''}&limit=100`)
        .then(res => {
          const members = res.data.users.filter((m: User) => m._id !== user._id);
          setPartyMembers(members);
        })
        .catch(err => console.error(err))
        .finally(() => setLoadingMembers(false));
    }
  }, [isOpen, isGroupAdmin, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      await api.post(`/users/${user._id}/transfer-jamaat`, {
        newTenantId: selectedTenantId,
        newPartyName,
        newAdminId: isGroupAdmin ? newAdminId : undefined
      });
      onSuccess();
      onClose();
    } catch (err) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to transfer Jamaat");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to transfer Jamaat");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-md border border-border/60 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/50 bg-destructive/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/20 flex items-center justify-center text-destructive">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-destructive">Transfer Jamaat</h2>
              <p className="text-sm text-muted-foreground">Move {user.fullname} across tenants</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-destructive/10 text-destructive text-sm font-medium rounded-lg border border-destructive/20 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Current Jamaat</label>
            <div className="w-full px-4 py-2.5 bg-muted/50 border border-border/30 rounded-xl text-sm font-medium text-muted-foreground">
              {(typeof user.tenantId === 'object' && user.tenantId !== null ? user.tenantId.name : typeof user.tenantId === 'string' ? user.tenantId : "Unknown")}
            </div>
          </div>
          
          <div className="pt-2">
            <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">Select New Jamaat *</label>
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
                {tenants.map(t => (
                  <div 
                    key={t._id} 
                    className={`px-3 py-2 text-sm cursor-pointer hover:bg-muted ${selectedTenantId === t._id ? 'bg-primary/10 text-primary font-bold' : ''}`}
                    onClick={() => {
                      setSelectedTenantId(t._id);
                      setTenantSearch(t.name);
                      setTenants([]);
                    }}
                  >
                    {t.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">New Party Name</label>
            <input 
              type="text" 
              value={newPartyName} 
              onChange={e => setNewPartyName(e.target.value)} 
              placeholder="Leave blank for no party"
              className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" 
            />
          </div>

          {isGroupAdmin && (
            <div className="pt-4 border-t border-border/30">
              <div className="flex items-start gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-zk-yellow-500 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-zk-yellow-600 dark:text-zk-yellow-500">
                  This user is the Admin for '{user.belongsto}' in their CURRENT Jamaat. You must assign a successor before transferring them away.
                </p>
              </div>
              
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Assign Successor *</label>
              {loadingMembers ? (
                <div className="w-full px-4 py-2.5 bg-muted/30 border border-border/50 rounded-xl text-sm font-medium flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading members...
                </div>
              ) : partyMembers.length === 0 ? (
                <div className="w-full px-4 py-2.5 bg-destructive/10 border border-destructive/20 rounded-xl text-sm font-medium text-destructive">
                  No other members found in '{user.belongsto}'. Transfer blocked.
                </div>
              ) : (
                <select 
                  required
                  value={newAdminId} 
                  onChange={e => setNewAdminId(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium"
                >
                  <option value="">Select successor...</option>
                  {partyMembers.map(m => (
                    <option key={m._id} value={m._id}>{m.fullname} (ITS: {m.userid})</option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-muted transition-colors">
              Cancel
            </button>
            <button 
              disabled={loading || !selectedTenantId || (isGroupAdmin && (!newAdminId || partyMembers.length === 0))} 
              type="submit" 
              className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Transfer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
