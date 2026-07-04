"use client";

import { useState, useEffect } from "react";
import { X, UserPlus, Search, Loader2 } from "lucide-react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { useSession } from "next-auth/react";
import { useDebounce } from "@/lib/hooks/useDebounce";

interface CreateMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateMemberModal({ isOpen, onClose, onSuccess }: CreateMemberModalProps) {
  const { data: session } = useSession();
  const isRootAdmin = session?.user?.role === "rootadmin" || session?.user?.role === "superadmin";

  const [formData, setFormData] = useState({
    fullname: "",
    userid: "",
    phone: "",
    email: "",
    address: "",
    role: "member",
    title: "Mulla", // Default title
    belongsto: "",
    tenantId: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Tenant (Jamaat) Search State
  const [tenantSearch, setTenantSearch] = useState("");
  const debouncedTenantSearch = useDebounce(tenantSearch, 400);
  const [tenants, setTenants] = useState<{_id: string, name: string}[]>([]);
  const [isSearchingTenants, setIsSearchingTenants] = useState(false);

  useEffect(() => {
    if (isRootAdmin && debouncedTenantSearch.length > 1) {
      setIsSearchingTenants(true);
      api.get(`/tenants/search?q=${debouncedTenantSearch}`)
        .then(res => {
          setTenants(res.data.tenants || []);
        })
        .catch(err => console.error(err))
        .finally(() => setIsSearchingTenants(false));
    }
  }, [debouncedTenantSearch, isRootAdmin]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      await api.post("/users/create", formData);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create member");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to create member");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-2xl border border-border/60 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/50 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Create Member</h2>
              <p className="text-sm text-muted-foreground">Add a new user to the platform.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-destructive/10 text-destructive text-sm font-medium rounded-lg border border-destructive/20">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Full Name *</label>
              <input required type="text" value={formData.fullname} onChange={e => setFormData({...formData, fullname: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">ITS ID *</label>
              <input required type="text" value={formData.userid} onChange={e => setFormData({...formData, userid: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Phone Number *</label>
              <input required type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Email</label>
              <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" />
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Role *</label>
              <select required value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium">
                <option value="member">Member</option>
                <option value="groupadmin">Group Admin</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Title *</label>
              <select required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium">
                <option value="Mulla">Mulla</option>
                <option value="Sheikh">Sheikh</option>
                <option value="Bhai">Bhai</option>
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Party (Group) Name</label>
              <input type="text" value={formData.belongsto} onChange={e => setFormData({...formData, belongsto: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" placeholder="Optional" />
            </div>
          </div>

          <div className="pt-2 border-t border-border/30">
             <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Address</label>
             <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" />
          </div>

          {isRootAdmin && (
            <div className="pt-2 border-t border-border/30 bg-muted/20 p-4 rounded-xl">
               <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">Select Jamaat (Root Admin Only) *</label>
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
                       className={`px-3 py-2 text-sm cursor-pointer hover:bg-muted ${formData.tenantId === t._id ? 'bg-primary/10 text-primary font-bold' : ''}`}
                       onClick={() => {
                         setFormData({...formData, tenantId: t._id});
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
          )}

          <div className="flex justify-end gap-3 pt-6">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-muted transition-colors">
              Cancel
            </button>
            <button disabled={loading || (isRootAdmin && !formData.tenantId)} type="submit" className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
