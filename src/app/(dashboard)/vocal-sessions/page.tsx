"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Plus, Trash2, Save, Music, ChevronRight, Check, Edit2 } from "lucide-react";

interface VocalSession {
  _id: string;
  title: string;
  description: string;
  instructions: string[];
  sequence: string[];
  isActive: boolean;
}

const AVAILABLE_NOTES = [
  "C3", "C#3", "D3", "D#3", "E3", "F3", "F#3", "G3", "G#3", "A3", "A#3", "B3",
  "C4", "C#4", "D4", "D#4", "E4", "F4", "F#4", "G4", "G#4", "A4", "A#4", "B4",
  "Tick"
];

export default function VocalSessionsPage() {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  
  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState<string[]>([""]);
  const [sequence, setSequence] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["vocal-sessions"],
    queryFn: async () => {
      const res = await api.get("/vocal-sessions/fetch/all");
      return res.data.data as VocalSession[];
    },
  });

  const clearForm = () => {
    setTitle("");
    setDescription("");
    setInstructions([""]);
    setSequence([]);
    setIsActive(true);
    setEditingSessionId(null);
    setIsFormOpen(false);
  };

  const handleEditClick = (session: VocalSession) => {
    setTitle(session.title);
    setDescription(session.description);
    setInstructions(session.instructions.length > 0 ? [...session.instructions] : [""]);
    setSequence([...session.sequence]);
    setIsActive(session.isActive !== undefined ? session.isActive : true);
    setEditingSessionId(session._id);
    setIsFormOpen(true);
  };

  const createMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      return await api.post("/vocal-sessions/create", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vocal-sessions"] });
      clearForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string, payload: Record<string, unknown> }) => {
      return await api.patch(`/vocal-sessions/update/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vocal-sessions"] });
      clearForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/vocal-sessions/remove/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vocal-sessions"] });
    },
  });

  const handleSave = () => {
    if (!title || !description || instructions.length === 0 || sequence.length === 0) {
      alert("Please fill all required fields and add at least one note to the sequence.");
      return;
    }

    const payload = {
      title,
      description,
      instructions: instructions.filter((i) => i.trim() !== ""),
      sequence,
      isActive,
    };

    if (editingSessionId) {
      updateMutation.mutate({ id: editingSessionId, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleAddInstruction = () => setInstructions([...instructions, ""]);
  const handleUpdateInstruction = (index: number, val: string) => {
    const newInst = [...instructions];
    newInst[index] = val;
    setInstructions(newInst);
  };
  const handleRemoveInstruction = (index: number) => {
    const newInst = instructions.filter((_, i) => i !== index);
    setInstructions(newInst);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vocal Training Sessions</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage the real-time audio sequence configurations for the mobile app.
          </p>
        </div>
        {!isFormOpen && (
          <button
            onClick={() => {
              clearForm();
              setIsFormOpen(true);
            }}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Create Session
          </button>
        )}
      </div>

      {isFormOpen ? (
        <div className="bg-card border border-border rounded-xl p-6 space-y-8 shadow-sm">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <div className="p-2 bg-zk-green-500/10 rounded-lg"><Music className="w-5 h-5 text-zk-green-500" /></div>
              {editingSessionId ? "Edit Session" : "Session Builder"}
            </h2>
            <div className="flex gap-3">
              <button
                onClick={clearForm}
                className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isPending}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                <Save className="w-4 h-4" />
                {isPending ? "Saving..." : "Save Session"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
            {/* Left Column: Basic Details */}
            <div className="space-y-6">
              <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">Session Details</h3>
                  <label className="flex items-center gap-2 text-sm font-medium cursor-pointer bg-muted/30 px-3 py-1.5 rounded-full border border-border/50 hover:bg-muted transition-colors select-none">
                    <div className={`w-8 h-4 rounded-full p-0.5 transition-colors duration-200 ${isActive ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
                      <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform duration-200 ${isActive ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                    <input 
                        type="checkbox" 
                        checked={isActive} 
                        onChange={(e) => setIsActive(e.target.checked)} 
                        className="hidden"
                    />
                    <span className={isActive ? 'text-primary font-bold' : 'text-muted-foreground'}>Active</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Session Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Session 1: Sustained Triad"
                    className="w-full px-4 py-3 border border-transparent hover:border-border/50 focus:border-primary rounded-xl bg-muted/30 focus:bg-background outline-none transition-all font-medium text-foreground placeholder:text-muted-foreground/50 shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Short Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Basic pitch matching with the major triad."
                    className="w-full px-4 py-3 border border-transparent hover:border-border/50 focus:border-primary rounded-xl bg-muted/30 focus:bg-background outline-none transition-all font-medium text-foreground placeholder:text-muted-foreground/50 shadow-sm resize-none"
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Instructions */}
            <div className="space-y-6">
              <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="font-semibold text-lg">Instructions <span className="text-xs font-normal text-muted-foreground ml-2">(Appears before starting)</span></h3>
                
                <div className="space-y-3">
                  {instructions.map((inst, i) => (
                    <div key={i} className="flex gap-3 items-center group">
                      <div className="w-7 h-7 rounded-full bg-muted border border-border/50 flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0 group-focus-within:bg-primary/10 group-focus-within:border-primary/30 group-focus-within:text-primary transition-colors shadow-sm">
                        {i + 1}
                      </div>
                      <input
                        type="text"
                        value={inst}
                        onChange={(e) => handleUpdateInstruction(i, e.target.value)}
                        placeholder="e.g. We will sing the 1st, 3rd, 5th notes..."
                        className="flex-1 px-4 py-2.5 border border-transparent hover:border-border/50 focus:border-primary rounded-xl bg-muted/30 focus:bg-background text-sm outline-none transition-all font-medium text-foreground placeholder:text-muted-foreground/50 shadow-sm"
                      />
                      <button
                        onClick={() => handleRemoveInstruction(i)}
                        className="p-2 text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title="Remove step"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  <button
                    onClick={handleAddInstruction}
                    className="w-full mt-2 py-3 border-2 border-dashed border-border/60 rounded-xl text-sm font-bold text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Next Step
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Audio Sequence Timeline</h3>
            
            <div className="bg-card shadow-inner p-5 rounded-2xl border border-border/50 mb-6 min-h-[120px] flex flex-wrap gap-2 items-center">
              {sequence.length === 0 ? (
                <div className="w-full flex items-center justify-center text-muted-foreground/50 text-sm font-medium">
                  Tap notes below to build the sequence...
                </div>
              ) : (
                sequence.map((n, idx) => (
                  <div key={idx} className="flex items-center">
                    <button 
                      onClick={() => {
                        const newSeq = [...sequence];
                        newSeq.splice(idx, 1);
                        setSequence(newSeq);
                      }}
                      className={`px-3.5 py-2 border-2 rounded-xl shadow-sm font-bold text-sm cursor-pointer group relative transition-all duration-200 active:scale-95
                        ${n.includes('#') ? 'bg-zinc-800 border-zinc-700 text-white' : 'bg-background border-border/60 text-foreground'}
                        ${n === 'Tick' ? 'bg-zk-yellow-500/10 border-zk-yellow-500/30 text-zk-yellow-600' : ''}
                        hover:border-destructive hover:bg-destructive/5 hover:text-destructive
                      `}
                    >
                      {n}
                      <div className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 opacity-0 group-hover:opacity-100 scale-50 group-hover:scale-100 transition-all duration-200 shadow-sm z-10">
                        <Trash2 className="w-3 h-3" />
                      </div>
                    </button>
                    {idx < sequence.length - 1 && <ChevronRight className="w-4 h-4 text-muted-foreground/30 mx-1.5" />}
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2 md:gap-3 p-5 bg-muted/30 rounded-2xl border border-border/50">
              {AVAILABLE_NOTES.map(note => (
                <button
                  key={note}
                  onClick={() => setSequence([...sequence, note])}
                  className={`relative overflow-hidden px-4 py-3 rounded-xl border-2 text-sm font-bold transition-all duration-200 select-none
                    ${note.includes('#') ? 'bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 hover:border-zinc-500' : 'bg-card border-border/60 text-foreground hover:border-primary/40 hover:bg-primary/5'}
                    ${note === 'Tick' ? 'w-full md:w-auto px-10 bg-zk-yellow-500/10 border-zk-yellow-500/30 text-zk-yellow-600 hover:bg-zk-yellow-500/20 hover:border-zk-yellow-500/50' : 'min-w-[4rem] flex-1 md:flex-none'}
                    hover:-translate-y-0.5 active:translate-y-0.5 shadow-sm hover:shadow-md
                  `}
                >
                  {note}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-4 font-medium flex items-center justify-center">
              * Tap notes to append them to the timeline. Tap a note in the timeline to remove it.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            <p className="text-sm text-zinc-500">Loading sessions...</p>
          ) : sessions?.length === 0 ? (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-border rounded-xl bg-card/50">
              <Music className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
              <h3 className="text-sm font-medium">No Sessions Found</h3>
              <p className="text-sm text-muted-foreground mt-1">Create the first vocal training session to get started.</p>
            </div>
          ) : (
            sessions?.map((session) => (
              <div 
                key={session._id} 
                className={`bg-card border ${session.isActive ? 'border-border' : 'border-dashed border-border/50 opacity-70'} rounded-2xl p-6 shadow-sm flex flex-col relative overflow-hidden group hover:border-primary/30 hover:shadow-md transition-all duration-300`}
              >
                {/* Watermark Icon */}
                <div className="absolute -bottom-6 -right-6 opacity-[0.03] group-hover:opacity-[0.06] group-hover:scale-110 transition-all duration-500 pointer-events-none">
                  <Music className="w-40 h-40" />
                </div>

                {/* Soft gradient overlay for action buttons */}
                <div className="absolute top-0 right-0 w-32 h-24 bg-gradient-to-bl from-card via-card/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-tr-2xl z-10" />

                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all duration-300 z-20">
                   <button 
                     onClick={() => handleEditClick(session)}
                     className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-primary-foreground shadow-sm transition-colors"
                   >
                     <Edit2 className="w-4 h-4" />
                   </button>
                   <button 
                     onClick={() => {
                        if (confirm('Are you sure you want to delete this session?')) {
                          deleteMutation.mutate(session._id);
                        }
                     }}
                     className="p-2 bg-destructive/10 text-destructive rounded-xl hover:bg-destructive hover:text-destructive-foreground shadow-sm transition-colors"
                   >
                     <Trash2 className="w-4 h-4" />
                   </button>
                </div>
                
                <div className="flex items-center gap-2 mb-2 relative z-10">
                  {!session.isActive && (
                    <span className="px-2 py-0.5 bg-muted text-muted-foreground text-[10px] uppercase font-bold tracking-wider rounded-md border border-border">Draft</span>
                  )}
                  <h3 className="font-semibold text-lg pr-16 truncate">{session.title}</h3>
                </div>
                
                <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px] relative z-10">{session.description}</p>
                
                <div className="mt-5 pt-5 border-t border-border flex-1 relative z-10">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-3">
                    <div className="p-1 bg-muted rounded-full">
                      <Check className="w-3 h-3 text-primary" />
                    </div>
                    {session.instructions.length} Steps
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {session.sequence.slice(0, 5).map((n, i) => (
                      <span key={i} className={`px-2.5 py-1 text-xs font-bold rounded-lg border shadow-sm ${n.includes('#') ? 'bg-foreground text-background border-foreground' : 'bg-card text-foreground border-border'} ${n === 'Tick' ? 'bg-zk-yellow-500/10 text-zk-yellow-600 border-zk-yellow-500/20' : ''}`}>
                        {n}
                      </span>
                    ))}
                    {session.sequence.length > 5 && (
                      <span className="px-2.5 py-1 bg-muted/50 text-muted-foreground border border-border rounded-lg text-xs font-bold shadow-sm">
                        +{session.sequence.length - 5}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
