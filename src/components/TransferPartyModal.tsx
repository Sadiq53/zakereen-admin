"use client";

import { useState, useEffect } from "react";
import { X, ArrowRightLeft, Loader2, AlertCircle } from "lucide-react";
import api from "@/lib/api";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { User } from "@/types/models";
import { isAxiosError } from "axios";

interface TransferPartyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: {
    _id: string;
    fullname: string;
    belongsto: string; // current party
    role: string;
    tenantId: string | null;
  };
}

export function TransferPartyModal({ isOpen, onClose, onSuccess, user }: TransferPartyModalProps) {
  const [newPartyName, setNewPartyName] = useState("");
  const [newAdminId, setNewAdminId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [partyMembers, setPartyMembers] = useState<{_id: string, fullname: string, userid: string}[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // If the user is the groupadmin of their CURRENT party, we MUST fetch members of their current party so they can pick a successor
  const isGroupAdmin = user.role === 'groupadmin';

  useEffect(() => {
    if (isOpen && isGroupAdmin && user.belongsto) {
      setLoadingMembers(true);
      // Fetch users in the current group
      api.get(`/users/fetch/paginated?party=${user.belongsto}&limit=100`)
        .then(res => {
          // Filter out the current user themselves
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
      await api.post(`/users/${user._id}/transfer-party`, {
        newPartyName,
        newAdminId: isGroupAdmin ? newAdminId : undefined
      });
      onSuccess();
      onClose();
    } catch (err) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to transfer party");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to transfer party");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-md border border-border/60 rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/50 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Transfer Party</h2>
              <p className="text-sm text-muted-foreground">Move {user.fullname}</p>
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
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Current Party</label>
            <div className="w-full px-4 py-2.5 bg-muted/50 border border-border/30 rounded-xl text-sm font-medium text-muted-foreground">
              {user.belongsto || "No Party"}
            </div>
          </div>
          
          <div>
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">New Party Name *</label>
            <input 
              required 
              type="text" 
              value={newPartyName} 
              onChange={e => setNewPartyName(e.target.value)} 
              placeholder="e.g. Fakhri Mohalla"
              className="w-full px-4 py-2.5 bg-background border border-border/50 rounded-xl outline-none focus:border-primary text-sm font-medium" 
            />
          </div>

          {isGroupAdmin && (
            <div className="pt-4 border-t border-border/30">
              <div className="flex items-start gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-zk-yellow-500 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-zk-yellow-600 dark:text-zk-yellow-500">
                  This user is currently the Group Admin for '{user.belongsto}'. You must assign a new Admin to take over before transferring.
                </p>
              </div>
              
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Assign New Admin *</label>
              {loadingMembers ? (
                <div className="w-full px-4 py-2.5 bg-muted/30 border border-border/50 rounded-xl text-sm font-medium flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading members...
                </div>
              ) : partyMembers.length === 0 ? (
                <div className="w-full px-4 py-2.5 bg-destructive/10 border border-destructive/20 rounded-xl text-sm font-medium text-destructive">
                  No other members found in '{user.belongsto}'. Cannot reassign.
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
              disabled={loading || (isGroupAdmin && (!newAdminId || partyMembers.length === 0))} 
              type="submit" 
              className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Transfer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
