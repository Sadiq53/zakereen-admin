"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { format } from "date-fns";
import { ArrowLeft, CheckCircle, Ban, Users, Calendar, BarChart3, User, Mail, Hash, Shield, Clock, X, Image as ImageIcon, Star, TrendingUp, TrendingDown, MapPin, Megaphone } from "lucide-react";
import { useState } from "react";
import Image from "next/image";

type MiqaatType = {
  _id: string;
  name?: string;
  start_at?: string;
  locationName?: string;
  created_by?: { name?: string } | string;
  images?: { url: string }[];
  attendanceStats?: { expected?: number; present?: number; ratio?: number };
  events?: { type: string; name?: string; partyName?: string; rating?: { score: number }[] }[];
};

// ── Mini Stat Card ────────────────────────────────────────────
function StatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon: React.ElementType }) {
  return (
    <div className="bg-secondary/40 rounded-xl p-4 text-center">
      <Icon className="w-4 h-4 text-muted-foreground mx-auto mb-2" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mt-1">{label}</p>
    </div>
  );
}

export default function TenantDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const tenantId = params.id as string;
  const [suspendReason, setSuspendReason] = useState("");
  const [selectedMiqaat, setSelectedMiqaat] = useState<MiqaatType | null>(null);

  const { data: tenant, isLoading } = useQuery({
    queryKey: ["tenant", tenantId],
    queryFn: async () => {
      const res = await api.get(`/admin/tenants/${tenantId}`);
      return res.data.data;
    },
    enabled: !!tenantId && tenantId !== "undefined",
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["tenantStats", tenantId],
    queryFn: async () => {
      const res = await api.get(`/admin/tenants/${tenantId}/stats`);
      return res.data.data;
    },
    enabled: !!tenantId && tenantId !== "undefined",
  });

  const { data: miqaats, isLoading: miqaatsLoading } = useQuery({
    queryKey: ["tenantMiqaats", tenantId],
    queryFn: async () => {
      const res = await api.get(`/admin/tenants/${tenantId}/miqaats`);
      return res.data.data;
    },
    enabled: !!tenantId && tenantId !== "undefined",
  });

  const suspendMutation = useMutation({
    mutationFn: async (reason: string) => {
      return await api.post(`/admin/tenants/${tenantId}/suspend`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant", tenantId] });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
      setSuspendReason("");
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: async () => {
      return await api.post(`/admin/tenants/${tenantId}/reactivate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant", tenantId] });
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
    },
  });

  const announcementToggleMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      return await api.post(`/admin/tenants/${tenantId}/announcement-toggle`, { enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant", tenantId] });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-secondary rounded-lg animate-pulse" />
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12 md:col-span-8 h-64 bg-card border border-border/60 rounded-2xl animate-pulse" />
          <div className="col-span-12 md:col-span-4 h-64 bg-card border border-border/60 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="max-w-5xl mx-auto bg-card border border-border/60 rounded-2xl p-12 text-center">
        <Shield className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-sm font-medium">Jamaat not found</h3>
        <p className="text-sm text-muted-foreground mt-1">The requested Jamaat does not exist or has been deleted.</p>
      </div>
    );
  }

  const isActive = tenant.status === "active";

  const statusConfig: Record<string, { label: string; dot: string; bg: string; text: string }> = {
    active: { label: "Active", dot: "bg-zk-green-300", bg: "bg-zk-green-100", text: "text-zk-green-700" },
    pending_setup: { label: "Pending Setup", dot: "bg-zk-yellow-500", bg: "bg-amber-50", text: "text-amber-700" },
    suspended: { label: "Suspended", dot: "bg-zk-red-400", bg: "bg-red-50", text: "text-red-700" },
  };
  const sc = statusConfig[tenant.status] || statusConfig.active;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Back + Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push("/tenants")}
          className="w-9 h-9 rounded-xl border border-border bg-card flex items-center justify-center hover:bg-secondary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-sm font-bold text-primary">
            {tenant.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight">{tenant.name}</h1>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${sc.bg} ${sc.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                {sc.label}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">{tenant.slug}</p>
          </div>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-12 gap-5">

        {/* Coordinator Card */}
        <div className="col-span-12 md:col-span-8 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-5">Coordinator</p>
          {tenant.coordinator ? (
            <div className="flex items-start gap-5">
              <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center text-xl font-bold text-primary shrink-0">
                {tenant.coordinator.fullname?.charAt(0)?.toUpperCase() || "?"}
              </div>
              <div className="space-y-3 flex-1 min-w-0">
                <div>
                  <p className="text-lg font-semibold">{tenant.coordinator.fullname || "Unnamed"}</p>
                  <p className="text-xs text-muted-foreground">Jamaat Coordinator · Super Admin</p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Hash className="w-3.5 h-3.5" />
                    <span>ITS: {tenant.coordinator.userid}</span>
                  </div>
                  {tenant.coordinator.email && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="w-3.5 h-3.5" />
                      <span>{tenant.coordinator.email}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-muted-foreground">
              <User className="w-5 h-5" />
              <p className="text-sm italic">No coordinator assigned yet.</p>
            </div>
          )}
        </div>

        {/* Timeline Card */}
        <div className="col-span-12 md:col-span-4 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-5">Timeline</p>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium">Created</p>
                <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(tenant.createdAt), "PPpp")}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-medium">Last Updated</p>
                <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(tenant.updatedAt), "PPpp")}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-border/40">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Max Users</span>
                <span className="font-semibold">{tenant.maxUsers || 500}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Usage Statistics & Average Attendance */}
        <div className="col-span-12 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-5">Usage Statistics</p>
          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-secondary/40 rounded-xl p-4 animate-pulse h-24" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <StatCard label="Members" value={stats?.userCount || 0} icon={Users} />
              <StatCard label="Miqaats" value={stats?.occasionCount || 0} icon={Calendar} />
              <StatCard label="Attendances" value={stats?.attendanceCount || 0} icon={BarChart3} />
              <StatCard label="Avg Attendance" value={`${stats?.avgAttendanceRatio || 0}%`} icon={Users} />
              <StatCard label="Avg Participation" value={`${stats?.avgParticipationRatio || 0}%`} icon={Clock} />
            </div>
          )}
        </div>

        {/* Top Parties (Jamaat specific) */}
        <div className="col-span-12 md:col-span-4 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Top Parties</p>
            <Users className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="space-y-3">
            {statsLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : stats?.topParties?.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No party data available.</p>
            ) : (
              stats?.topParties?.map((party: { party: string, count: number }, idx: number) => (
                <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}.</span>
                    <span className="text-sm font-medium">{party.party}</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md">{party.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Miqaats */}
        <div className="col-span-12 md:col-span-8 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent Miqaats</p>
            <Calendar className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="space-y-4">
            {miqaatsLoading ? (
              <p className="text-sm text-muted-foreground">Loading miqaats...</p>
            ) : miqaats?.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recent miqaats found.</p>
            ) : (
              miqaats?.map((miqaat: MiqaatType) => (
                <div 
                  key={miqaat._id} 
                  onClick={() => setSelectedMiqaat(miqaat)}
                  className="flex items-center justify-between p-4 rounded-xl border border-border/40 hover:bg-secondary/40 transition-colors cursor-pointer group"
                >
                  <div>
                    <p className="text-sm font-semibold group-hover:text-primary transition-colors">{miqaat.name || "Unnamed Miqaat"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{miqaat.start_at ? format(new Date(miqaat.start_at), "PPP") : "No Date"}</p>
                  </div>
                  <div className="flex items-center gap-6">
                    {miqaat.images && miqaat.images.length > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>{miqaat.images.length}</span>
                      </div>
                    )}
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Attendance</p>
                      <p className="text-sm font-bold text-primary">{miqaat.attendanceStats?.ratio || 0}%</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Attendee Leaderboards */}
        <div className="col-span-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Top Attendees */}
          <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Top 10 Attendees</p>
              <TrendingUp className="w-4 h-4 text-zk-green-600" />
            </div>
            <div className="space-y-3">
              {statsLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : stats?.topAttendees?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No attendance data.</p>
              ) : (
                stats?.topAttendees?.map((user: { name: string, its: string, ratio: number, presentCount: number, totalRecords: number }, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-zk-green-600 w-4">{idx + 1}.</span>
                      <div>
                        <p className="text-sm font-medium leading-none">{user.name}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">ITS: {user.its}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-zk-green-600">{user.ratio}%</p>
                      <p className="text-[10px] text-muted-foreground">({user.presentCount}/{user.totalRecords})</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Lowest Attendees */}
          <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Lowest 10 Attendees</p>
              <TrendingDown className="w-4 h-4 text-red-500" />
            </div>
            <div className="space-y-3">
              {statsLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : stats?.lowestAttendees?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No attendance data.</p>
              ) : (
                stats?.lowestAttendees?.map((user: { name: string, its: string, ratio: number, presentCount: number, totalRecords: number }, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-red-500 w-4">{idx + 1}.</span>
                      <div>
                        <p className="text-sm font-medium leading-none">{user.name}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">ITS: {user.its}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-red-500">{user.ratio}%</p>
                      <p className="text-[10px] text-muted-foreground">({user.presentCount}/{user.totalRecords})</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="col-span-12 md:col-span-4 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-5">Lifecycle</p>

          {isActive ? (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Suspending this Jamaat will immediately block all its users from logging in or accessing the application.
              </p>
              <input
                type="text"
                placeholder="Reason for suspension..."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-secondary/40 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-zk-red-400/30 placeholder:text-muted-foreground"
              />
              <button
                disabled={suspendMutation.isPending || !suspendReason.trim()}
                onClick={() => suspendMutation.mutate(suspendReason)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Ban className="w-4 h-4" />
                {suspendMutation.isPending ? "Suspending..." : "Suspend Jamaat"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                This Jamaat is currently suspended. Reactivating will restore full access to all its users.
              </p>
              {tenant.suspendReason && (
                <div className="bg-red-50 p-3 rounded-xl text-xs border border-red-100">
                  <span className="font-semibold text-red-700">Reason:</span>
                  <p className="text-red-600 mt-1">{tenant.suspendReason}</p>
                </div>
              )}
              <button
                disabled={reactivateMutation.isPending}
                onClick={() => reactivateMutation.mutate()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zk-green-100 text-zk-green-700 text-sm font-medium hover:bg-zk-green-200 transition-colors disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                {reactivateMutation.isPending ? "Reactivating..." : "Reactivate Jamaat"}
              </button>
            </div>
          )}
        </div>

        {/* Announcement Service */}
        {(() => {
          const announcementEnabled = tenant.settings?.announcementEnabled !== false;
          return (
            <div className="col-span-12 md:col-span-8 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-5">Services</p>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${announcementEnabled ? "bg-zk-green-100" : "bg-secondary"}`}>
                    <Megaphone className={`w-4 h-4 ${announcementEnabled ? "text-zk-green-600" : "text-muted-foreground"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Announcement Service</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed max-w-md">
                      When off, this Jamaat&apos;s users cannot open announcement groups and the server stops streaming
                      real-time announcement events for them, reducing cost. Existing groups are preserved.
                    </p>
                  </div>
                </div>
                <button
                  role="switch"
                  aria-checked={announcementEnabled}
                  disabled={announcementToggleMutation.isPending}
                  onClick={() => announcementToggleMutation.mutate(!announcementEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${announcementEnabled ? "bg-zk-green-500" : "bg-secondary border border-border"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${announcementEnabled ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            </div>
          );
        })()}

      </div>

      {/* Miqaat Details Modal */}
      {selectedMiqaat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-2xl rounded-2xl border border-border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between p-6 border-b border-border/40">
              <div>
                <h2 className="text-xl font-bold">{selectedMiqaat.name || "Unnamed Miqaat"}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-muted-foreground">
                  {selectedMiqaat.start_at && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {format(new Date(selectedMiqaat.start_at), "PPp")}
                    </div>
                  )}
                  {selectedMiqaat.locationName && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {selectedMiqaat.locationName}
                    </div>
                  )}
                  {selectedMiqaat.created_by && (
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      {typeof selectedMiqaat.created_by === 'object' && selectedMiqaat.created_by !== null ? (selectedMiqaat.created_by as any).name : selectedMiqaat.created_by}
                    </div>
                  )}
                </div>
              </div>
              <button 
                onClick={() => setSelectedMiqaat(null)}
                className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-8 flex-1">
              {/* Stats Grid */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-secondary/40 rounded-xl p-4 text-center">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Expected</p>
                  <p className="text-2xl font-bold">{selectedMiqaat.attendanceStats?.expected || 0}</p>
                </div>
                <div className="bg-secondary/40 rounded-xl p-4 text-center">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Present</p>
                  <p className="text-2xl font-bold">{selectedMiqaat.attendanceStats?.present || 0}</p>
                </div>
                <div className="bg-primary/10 rounded-xl p-4 text-center border border-primary/20">
                  <p className="text-xs text-primary uppercase tracking-wider font-semibold mb-1">Ratio</p>
                  <p className="text-2xl font-bold text-primary">{selectedMiqaat.attendanceStats?.ratio || 0}%</p>
                </div>
              </div>

              {/* Photos Gallery */}
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Event Photos</h3>
                {selectedMiqaat.images && selectedMiqaat.images.length > 0 ? (
                  <div className="grid grid-cols-3 gap-3">
                    {selectedMiqaat.images.map((img: { url: string }, i: number) => (
                      <div key={i} className="aspect-square relative rounded-xl overflow-hidden bg-secondary border border-border group">
                        {/* Note: since we don't have remotePatterns configured, use regular img for external urls safely */}
                        <img 
                          src={img.url} 
                          alt="Miqaat Photo" 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="w-full bg-secondary/30 border border-dashed border-border/60 rounded-xl p-8 flex flex-col items-center justify-center text-center">
                    <ImageIcon className="w-8 h-8 text-muted-foreground mb-3 opacity-50" />
                    <p className="text-sm font-medium text-muted-foreground">No photos uploaded</p>
                    <p className="text-xs text-muted-foreground mt-1 opacity-70">Images from this event will appear here</p>
                  </div>
                )}
              </div>

              {/* Events/Performances */}
              {selectedMiqaat.events && selectedMiqaat.events.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Performances</h3>
                  <div className="space-y-2">
                    {selectedMiqaat.events.map((ev: { type: string, name?: string, partyName?: string, rating?: { score: number }[] }, i: number) => {
                      let avgRating = 0;
                      if (ev.rating && ev.rating.length > 0) {
                        const totalScore = ev.rating?.reduce((acc: number, curr: { score: number }) => acc + curr.score, 0) || 0;
                        avgRating = totalScore / ev.rating.length;
                      }

                      return (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-border/40 bg-card">
                          <div>
                            <p className="text-sm font-medium capitalize">{ev.type}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {ev.name && `"${ev.name}" `}
                              {ev.partyName && `· Recited by ${ev.partyName}`}
                            </p>
                          </div>
                          {avgRating > 0 && ev.rating && (
                            <div className="flex items-center gap-1.5 bg-amber-50 px-2 py-1 rounded-md border border-amber-100">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              <span className="text-xs font-bold text-amber-700">{avgRating.toFixed(1)}</span>
                              <span className="text-[10px] text-amber-600/70">({ev.rating.length})</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

