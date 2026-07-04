"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { X, Calendar, Search, Loader2, CheckSquare, Square, CheckCircle2, Plus, Trash2, Upload } from "lucide-react";
import api from "@/lib/api";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { Kalam, Location, Group } from "@/types/models";
import { isAxiosError } from "axios";

interface CreatePastOccasionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const KALAM_TYPES = [
    { label: "Dua", value: "dua" },
    { label: "Ilteja", value: "ilteja" },
    { label: "Madeh", value: "madeh" },
    { label: "Manqabat", value: "manqabat" },
    { label: "Manzumaat", value: "manzumaat" },
    { label: "Munajaat", value: "munajaat" },
    { label: "Naat", value: "naat" },
    { label: "Nasheed", value: "nasheed" },
    { label: "Nasihat", value: "nasihat" },
    { label: "Noha", value: "noha" },
    { label: "Qasida", value: "qasida" },
    { label: "Risa", value: "risa" },
    { label: "Salam", value: "salam" },
];

export function CreatePastOccasionModal({ isOpen, onClose, onSuccess }: CreatePastOccasionModalProps) {
  const { data: session } = useSession();
  const isRootAdmin = session?.user?.role === "rootadmin";

  const [formData, setFormData] = useState({
    name: "",
    start_at: "",
    time: "",
    location: "",
    locationId: "",
    description: "",
    tenantId: "",
  });

  const [events, setEvents] = useState<{ type: string, name: string, party: string }[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  
  // Tenant Search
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

  // Locations, Groups
  const { data: locations = [] } = useQuery({
    queryKey: ["locations", formData.tenantId],
    queryFn: async () => {
      // getLocations returns raw array in res.data, not res.data.data
      const res = await api.get(`/saved-locations${isRootAdmin && formData.tenantId ? `?tenantId=${formData.tenantId}` : ''}`);
      return res.data || [];
    },
    enabled: isOpen && (!isRootAdmin || !!formData.tenantId),
  });

  const { data: groups = [] } = useQuery({
    queryKey: ["groups", formData.tenantId],
    queryFn: async () => {
      // getAllGroups returns raw array in res.data
      const res = await api.get(`/group${isRootAdmin && formData.tenantId ? `?tenantId=${formData.tenantId}` : ''}`);
      return res.data || [];
    },
    enabled: isOpen && (!isRootAdmin || !!formData.tenantId),
  });

  // Members
  const [members, setMembers] = useState<{_id: string, fullname: string, userid: string}[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isOpen) return;
    if (isRootAdmin && !formData.tenantId) {
      setMembers([]);
      return;
    }
    
    setMembersLoading(true);
    // Use /users/ with X-Tenant-Id for root admins
    const config = isRootAdmin ? { headers: { 'X-Tenant-Id': formData.tenantId } } : {};
      
    api.get('/users/', config)
      .then(res => setMembers(res.data.data || res.data || []))
      .catch(err => console.error(err))
      .finally(() => setMembersLoading(false));
  }, [isOpen, formData.tenantId, isRootAdmin]);

  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return members;
    const lower = memberSearch.toLowerCase();
    return members.filter(m => m.fullname.toLowerCase().includes(lower) || m.userid.includes(lower));
  }, [members, memberSearch]);

  const toggleMember = (id: string) => {
    const next = new Set(selectedMembers);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedMembers(next);
  };

  const toggleAll = () => {
    if (selectedMembers.size === filteredMembers.length && filteredMembers.length > 0) {
      setSelectedMembers(new Set());
    } else {
      setSelectedMembers(new Set(filteredMembers.map(m => m._id)));
    }
  };

  // Kalam Search state
  const [kalamSuggestions, setKalamSuggestions] = useState<{ [key: number]: Kalam[] }>({});
  const searchTimersRef = useRef<{ [key: number]: NodeJS.Timeout }>({});

  const handleKalamSearch = (index: number, term: string) => {
    // Clear previous timer
    if (searchTimersRef.current[index]) {
      clearTimeout(searchTimersRef.current[index]);
    }

    if (!term || term.length < 2) {
      setKalamSuggestions(prev => ({ ...prev, [index]: [] }));
      return;
    }

    // Set new timer
    searchTimersRef.current[index] = setTimeout(() => {
      api.get(`/kalam/fetch?q=${term}`)
        .then(res => {
          // Both raw array and data.data fallback
          const data = res.data.data || res.data || [];
          setKalamSuggestions(prev => ({ ...prev, [index]: data }));
        })
        .catch(console.error);
    }, 300);
  };

  const handleAddEvent = () => {
    setEvents([...events, { type: KALAM_TYPES[0].value, name: "", party: "" }]);
  };

  const handleRemoveEvent = (index: number) => {
    setEvents(events.filter((_, i) => i !== index));
    if (searchTimersRef.current[index]) clearTimeout(searchTimersRef.current[index]);
  };

  const handleEventChange = (index: number, field: string, value: string) => {
    const newEvents = [...events];
    newEvents[index] = { ...newEvents[index], [field]: value };
    setEvents(newEvents);

    if (field === "name") {
      handleKalamSearch(index, value);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    // Validation
    const invalidEvent = events.find(ev => !ev.party);
    if (invalidEvent) {
      setError("Please select 'Recited By' for all Kalams.");
      setLoading(false);
      return;
    }
    
    try {
      const payload = {
        ...formData,
        created_by: session?.user?.id || session?.user?.userid,
        events,
        attendance: Array.from(selectedMembers).map(userId => ({ userId, status: 'present' }))
      };

      const res = await api.post("/occasion/create-past", payload);
      // createPastOccasion returns full occasion
      const occasionId = res.data?._id;

      // Upload Photo if exists
      if (photo && occasionId) {
        const formDataUpload = new FormData();
        formDataUpload.append("photo", photo);
        await api.post(`/occasion/image/${occasionId}`, formDataUpload, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleReset();
        onClose();
      }, 2000);
    } catch (err) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to create past occasion");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      name: "",
      start_at: "",
      time: "",
      location: "",
      locationId: "",
      description: "",
      tenantId: "",
    });
    setEvents([]);
    setPhoto(null);
    setSelectedMembers(new Set());
    setSuccess(false);
    setError("");
    setTenantSearch("");
    setKalamSuggestions({});
    searchTimersRef.current = {};
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-4xl border border-border/60 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/50 bg-muted/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Create Past Occasion</h2>
              <p className="text-sm text-muted-foreground">Log historical events and bulk-assign attendance.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {success ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-4">
            <CheckCircle2 className="w-16 h-16 text-primary" />
            <h3 className="text-2xl font-bold text-foreground">Successfully Created</h3>
            <p className="text-muted-foreground text-center max-w-sm">
              The historical occasion has been logged and attendance records updated.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6">
            <form id="past-occasion-form" onSubmit={handleSubmit} className="space-y-8">
              {error && (
                <div className="p-3 bg-destructive/10 text-destructive text-sm font-medium rounded-lg border border-destructive/20">
                  {error}
                </div>
              )}

              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {isRootAdmin && (
                  <div className="col-span-full pt-2 bg-muted/10 p-5 rounded-xl border border-border/50 shadow-sm">
                    <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">Target Jamaat (Root Admin) *</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
                      <input 
                        required={!formData.tenantId}
                        type="text" 
                        value={tenantSearch} 
                        onChange={e => setTenantSearch(e.target.value)} 
                        className="w-full pl-9 pr-4 py-2.5 bg-background border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm shadow-sm" 
                        placeholder="Type to search Jamaats..." 
                      />
                      {isSearchingTenants && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground animate-spin" />}
                      
                      {tenants.length > 0 && tenantSearch.length > 1 && (
                        <div className="absolute top-full left-0 right-0 mt-1 border border-border/50 rounded-lg bg-background max-h-40 overflow-auto shadow-lg z-50">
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
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Miqaat Name *</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Ashara Mubaraka Day 1" className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm shadow-sm" />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Description</label>
                  <input type="text" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Optional description..." className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm shadow-sm" />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Location</label>
                  <select 
                    value={formData.locationId || ""} 
                    onChange={e => {
                      const loc = locations.find((l: Location) => l._id === e.target.value);
                      setFormData({
                        ...formData, 
                        locationId: e.target.value,
                        location: loc ? loc.name : ""
                      });
                    }}
                    className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm shadow-sm"
                  >
                    <option value="">Select a location...</option>
                    {locations.map((loc: Location) => (
                      <option key={loc._id} value={loc._id}>{loc.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Date *</label>
                  <input required type="date" value={formData.start_at} onChange={e => setFormData({...formData, start_at: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm shadow-sm" />
                  <p className="text-[10px] text-muted-foreground mt-1 ml-1">Hijri date is calculated automatically.</p>
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Start Time *</label>
                  <input required type="time" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm shadow-sm" />
                  <p className="text-[10px] text-muted-foreground mt-1 ml-1">End time is set to 3 hours later automatically.</p>
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Historical Photo</label>
                  <div className="flex items-center gap-4">
                    <label className="flex flex-col items-center justify-center w-full px-6 py-8 bg-muted/10 border-2 border-dashed border-border/60 hover:border-primary/50 hover:bg-muted/30 rounded-xl cursor-pointer transition-all group shadow-sm">
                      <Upload className="w-6 h-6 text-muted-foreground mb-3 group-hover:text-primary transition-colors" />
                      <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground text-center">
                        {photo ? photo.name : "Click to upload an image or drag and drop"}
                      </span>
                      {!photo && <span className="text-xs text-muted-foreground/60 mt-1">JPEG, PNG up to 5MB</span>}
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={e => {
                          if (e.target.files && e.target.files.length > 0) {
                            setPhoto(e.target.files[0]);
                          }
                        }}
                      />
                    </label>
                    {photo && (
                      <button type="button" onClick={() => setPhoto(null)} className="p-4 bg-destructive/10 text-destructive rounded-xl hover:bg-destructive/20 transition-colors shrink-0 shadow-sm self-stretch flex items-center justify-center">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Events & Kalams */}
              <div className="border border-border/50 rounded-xl p-6 bg-muted/5 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Kalams & Events</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Add kalams recited during this occasion.</p>
                  </div>
                  <button 
                    type="button" 
                    onClick={handleAddEvent}
                    className="flex items-center gap-1.5 text-xs font-bold bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Kalam
                  </button>
                </div>

                {events.length === 0 ? (
                  <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed border-border/60 rounded-xl bg-background">
                    No kalams added yet.
                  </div>
                ) : (
                  <div className="space-y-4 overflow-visible">
                    {events.map((ev, idx) => (
                      <div key={idx} className="flex flex-col md:flex-row gap-4 items-start md:items-center bg-background p-4 rounded-xl border border-border/50 shadow-sm relative group">
                        <div className="flex-1 w-full">
                          <select
                            value={ev.type}
                            onChange={(e) => handleEventChange(idx, "type", e.target.value)}
                            className="w-full px-3 py-2 bg-transparent border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                          >
                            {KALAM_TYPES.map(kt => <option key={kt.value} value={kt.value}>{kt.label}</option>)}
                          </select>
                        </div>
                        
                        <div className="flex-1 w-full relative">
                          <input
                            type="text"
                            placeholder="Kalam Name"
                            value={ev.name}
                            onChange={(e) => handleEventChange(idx, "name", e.target.value)}
                            onFocus={() => {
                              if (ev.name.length > 1 && (!kalamSuggestions[idx] || kalamSuggestions[idx].length === 0)) {
                                handleKalamSearch(idx, ev.name);
                              }
                            }}
                            className="w-full px-3 py-2 bg-transparent border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                          />
                          {kalamSuggestions[idx] && kalamSuggestions[idx].length > 0 && ev.name && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border/50 rounded-lg shadow-lg z-50 max-h-40 overflow-auto">
                              {kalamSuggestions[idx].map((k: Kalam) => (
                                <div 
                                  key={k._id}
                                  onClick={() => {
                                    handleEventChange(idx, "name", k.title);
                                    setKalamSuggestions(prev => ({ ...prev, [idx]: [] }));
                                  }}
                                  className="px-3 py-2 text-sm hover:bg-muted cursor-pointer"
                                >
                                  {k.title}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex-1 w-full">
                          <select
                            required
                            value={ev.party}
                            onChange={(e) => handleEventChange(idx, "party", e.target.value)}
                            className={`w-full px-3 py-2 bg-transparent border rounded-lg outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm ${!ev.party ? 'border-destructive/50' : 'border-border/50'}`}
                          >
                            <option value="">Recited By (Required) *</option>
                            {groups.map((g: Group) => (
                              <option key={g._id} value={g._id}>{g.name}</option>
                            ))}
                          </select>
                        </div>
                        
                        <button type="button" onClick={() => handleRemoveEvent(idx)} className="p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-lg transition-colors">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Attendance Section */}
              <div className="border-t border-border/30 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Bulk Attendance</h3>
                    <p className="text-xs text-muted-foreground mt-1">Select members who attended this historical occasion.</p>
                  </div>
                  <div className="text-xs font-bold bg-primary/10 text-primary px-3 py-1.5 rounded-full">
                    {selectedMembers.size} Selected
                  </div>
                </div>

                <div className="bg-muted/10 border border-border/50 rounded-xl overflow-hidden flex flex-col h-[300px]">
                  <div className="p-3 border-b border-border/50 flex gap-3 items-center bg-muted/30">
                    <button type="button" onClick={toggleAll} className="p-1 hover:text-primary transition-colors">
                      {selectedMembers.size === filteredMembers.length && filteredMembers.length > 0 ? (
                        <CheckSquare className="w-5 h-5 text-primary" />
                      ) : (
                        <Square className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input 
                        type="text" 
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Search members to assign attendance..." 
                        className="w-full pl-9 pr-4 py-2 bg-background border border-border/50 rounded-lg text-sm outline-none focus:border-primary" 
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2">
                    {membersLoading ? (
                      <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : filteredMembers.length === 0 ? (
                      <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                        {isRootAdmin && !formData.tenantId ? "Select a Jamaat to view members" : "No members found"}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {filteredMembers.map(m => {
                          const isSelected = selectedMembers.has(m._id);
                          return (
                            <div 
                              key={m._id} 
                              onClick={() => toggleMember(m._id)}
                              className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${isSelected ? 'bg-primary/5 border-primary/30' : 'bg-background border-border/40 hover:border-border'}`}
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-muted-foreground shrink-0" />
                              )}
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{m.fullname}</p>
                                <p className="text-xs text-muted-foreground font-mono">{m.userid}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Footer */}
        {!success && (
          <div className="p-6 border-t border-border/50 bg-muted/20 shrink-0 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-muted transition-colors">
              Cancel
            </button>
            <button form="past-occasion-form" disabled={loading || (isRootAdmin && !formData.tenantId)} type="submit" className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[140px]">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Occasion"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
