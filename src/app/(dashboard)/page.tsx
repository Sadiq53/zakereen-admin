"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { Building2, Users, Calendar, TrendingUp, ArrowUpRight, Clock, BookOpen, Activity } from "lucide-react";
import Link from "next/link";
import { Tenant } from "@/types/models";
import { format } from "date-fns";
import { CreatePastOccasionModal } from "@/components/CreatePastOccasionModal";

// ── KPI Card ──────────────────────────────────────────────────
function KpiCard({ title, value, subtitle, icon: Icon, accent }: { title: string; value: string | number; subtitle: string; icon: React.ElementType; accent?: string }) {
  return (
    <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accent || "bg-accent"}`}>
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <ArrowUpRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
      <p className="text-3xl font-bold tracking-tight">{value}</p>
      <p className="text-sm font-medium mt-1">{title}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────
export default function DashboardPage() {
  const { data: session } = useSession();
  const isRootAdmin = session?.user?.role === "rootadmin";
  const [isOccasionModalOpen, setIsOccasionModalOpen] = useState(false);
  const queryClient = useQueryClient();

  // Root Admin Queries
  const {
    data: globalStats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchGlobalStats,
  } = useQuery({
    queryKey: ["global-stats"],
    queryFn: async () => {
      const res = await api.get("/admin/stats/global");
      return res.data.data;
    },
    enabled: isRootAdmin,
  });

  const {
    data: tenants,
    isLoading: tenantsLoading,
    isError: tenantsError,
    refetch: refetchTenants,
  } = useQuery({
    queryKey: ["tenants"],
    queryFn: async () => {
      const res = await api.get("/admin/tenants");
      return res.data.data;
    },
    enabled: isRootAdmin,
  });

  // Coordinator Queries
  const {
    data: tenantStats,
    isLoading: tenantStatsLoading,
    isError: tenantStatsError,
    refetch: refetchTenantStats,
  } = useQuery({
    queryKey: ["tenant-stats-overview"],
    queryFn: async () => {
      const res = await api.get("/analytics/overview");
      // The backend returns the results object directly without a `data` wrapper
      return res.data?.data || res.data || {};
    },
    enabled: !isRootAdmin && !!session?.user,
  });

  if (!isRootAdmin) {
    const totalUsers = tenantStats?.totalUsers || 0;
    const totalMiqaats = tenantStats?.totalOccasions || 0;
    const avgAttendance = tenantStats?.avgAttendanceRatio || 0;
    const nextMiqaat = tenantStats?.nextOccasion;

    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Coordinator Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-2">Overview of your Jamaat's activities and members.</p>
          </div>
          <button 
            onClick={() => setIsOccasionModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-sm rounded-xl transition-all shadow-sm shadow-primary/20"
          >
            <Calendar className="w-4 h-4" />
            Create Past Occasion
          </button>
        </div>

        <CreatePastOccasionModal 
          isOpen={isOccasionModalOpen} 
          onClose={() => setIsOccasionModalOpen(false)} 
          onSuccess={() => queryClient.invalidateQueries()} 
        />

        {tenantStatsError && (
          <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm">
            <span>Unable to load dashboard data from the API server.</span>
            <button onClick={() => refetchTenantStats()} className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-medium">
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12 md:col-span-4">
            <KpiCard
              title="Total Members"
              value={tenantStatsLoading ? "—" : totalUsers.toLocaleString()}
              subtitle="Registered in your Jamaat"
              icon={Users}
              accent="bg-zk-green-100"
            />
          </div>
          <div className="col-span-12 md:col-span-4">
            <KpiCard
              title="Total Miqaats"
              value={tenantStatsLoading ? "—" : totalMiqaats.toLocaleString()}
              subtitle="Occasions recorded"
              icon={Calendar}
            />
          </div>
          <div className="col-span-12 md:col-span-4">
            <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-300 group h-full flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-accent">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                </div>
                <p className="text-lg font-bold tracking-tight leading-tight line-clamp-1">
                  {tenantStatsLoading ? "—" : (nextMiqaat ? nextMiqaat.title : "No upcoming miqaat")}
                </p>
                <p className="text-sm font-medium mt-1">Next Miqaat</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {nextMiqaat ? format(new Date(nextMiqaat.date), "PPP") : "Schedule one to see it here"}
                </p>
              </div>
            </div>
          </div>

          <div className="col-span-12 md:col-span-6 bg-card border border-border/60 rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-0" />
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center mb-4">
                  <Activity className="w-5 h-5 text-primary" />
                </div>
                <p className="text-4xl font-bold tracking-tight">{tenantStatsLoading ? "—" : `${avgAttendance}%`}</p>
                <p className="text-sm font-medium mt-2">Jamaat Avg. Attendance</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Your average attendance ratio across all recorded Miqaats.
                </p>
              </div>
              <div className="mt-6">
                <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-1000 ease-out" 
                    style={{ width: `${avgAttendance}%` }} 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Root Admin Layout
  const activeTenants = globalStats?.tenants?.active || 0;
  const totalTenants = globalStats?.totalTenants || 0;
  const avgAttendance = globalStats?.platformAvgAttendance || 0;
  const topKalams = globalStats?.topKalams || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Global Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-2">Platform overview and advanced analytics insights.</p>
        </div>
        <button 
          onClick={() => setIsOccasionModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-sm rounded-xl transition-all shadow-sm shadow-primary/20"
        >
          <Calendar className="w-4 h-4" />
          Create Past Occasion
        </button>
      </div>

      <CreatePastOccasionModal 
        isOpen={isOccasionModalOpen} 
        onClose={() => setIsOccasionModalOpen(false)} 
        onSuccess={() => queryClient.invalidateQueries()} 
      />

      {(statsError || tenantsError) && (
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm">
          <span>Unable to reach or authenticate with the API server. Check connection or sign in again.</span>
          <button
            onClick={() => {
              refetchGlobalStats();
              refetchTenants();
            }}
            className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-medium shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Bento Grid */}
      <div className="grid grid-cols-12 gap-5">

        {/* KPI Row — spans full width */}
        <div className="col-span-12 md:col-span-3">
          <KpiCard
            title="Total Jamaats"
            value={statsLoading ? "—" : totalTenants}
            subtitle="Registered on platform"
            icon={Building2}
          />
        </div>

        <div className="col-span-12 md:col-span-3">
          <KpiCard
            title="Active Jamaats"
            value={statsLoading ? "—" : activeTenants}
            subtitle="Currently operational"
            icon={TrendingUp}
            accent="bg-zk-green-100"
          />
        </div>

        <div className="col-span-12 md:col-span-3">
          <KpiCard
            title="Total Users"
            value={statsLoading ? "—" : (globalStats?.totalUsers || 0).toLocaleString()}
            subtitle="Across all Jamaats"
            icon={Users}
          />
        </div>

        <div className="col-span-12 md:col-span-3">
          <KpiCard
            title="Total Miqaats"
            value={statsLoading ? "—" : (globalStats?.totalOccasions || 0).toLocaleString()}
            subtitle="Occasions recorded"
            icon={Calendar}
          />
        </div>

        {/* Second Row: Advanced Analytics */}
        
        {/* Avg Attendance Widget */}
        <div className="col-span-12 md:col-span-4 bg-card border border-border/60 rounded-2xl p-6 shadow-sm relative overflow-hidden">
          <div className="absolute right-0 top-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-0" />
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center mb-4">
                <Activity className="w-5 h-5 text-primary" />
              </div>
              <p className="text-4xl font-bold tracking-tight">{statsLoading ? "—" : `${avgAttendance}%`}</p>
              <p className="text-sm font-medium mt-2">Platform Avg. Attendance</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                The global average attendance ratio across all recorded Miqaats and active users.
              </p>
            </div>
            <div className="mt-6">
              <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-1000 ease-out" 
                  style={{ width: `${avgAttendance}%` }} 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Top Kalams Leaderboard */}
        <div className="col-span-12 md:col-span-4 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Most Recited Kalams</p>
            <BookOpen className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="space-y-3">
            {statsLoading ? (
              <p className="text-sm text-muted-foreground">Loading analytics...</p>
            ) : topKalams.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recital data available.</p>
            ) : topKalams.map((kalam: { _id?: string, name: string, count: number }, idx: number) => (
                <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}.</span>
                    <span className="text-sm font-medium">{kalam.name}</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md">{kalam.count}x</span>
                </div>
              ))}
          </div>
        </div>

        {/* Top Parties Leaderboard */}
        <div className="col-span-12 md:col-span-4 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Top Performing Parties</p>
            <Users className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="space-y-3">
            {statsLoading ? (
              <p className="text-sm text-muted-foreground">Loading analytics...</p>
            ) : globalStats?.topParties?.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No party data available.</p>
            ) : globalStats?.topParties?.map((party: { _id: string, party: string, count: number }, idx: number) => (
                <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}.</span>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center text-[10px] font-bold text-primary">
                        {party.party?.charAt(0)?.toUpperCase()}
                      </div>
                      <span className="text-sm font-medium">{party.party}</span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md">{party.count}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Recent Jamaats (Expanded to full width) */}
        <div className="col-span-12 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent Jamaats</p>
            <Link href="/tenants" className="text-xs text-primary font-medium hover:underline">View all</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {tenantsLoading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : (
              tenants?.slice(0, 5).map((t: Tenant) => (
                <Link
                  key={t._id}
                  href={`/tenants/${t._id}`}
                  className="flex flex-col gap-3 p-4 rounded-xl border border-border/40 hover:bg-secondary/40 transition-colors group"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-sm font-bold text-primary">
                      {t.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className={`w-2.5 h-2.5 rounded-full ${t.status === "active" ? "bg-zk-green-400" : "bg-zk-red-400"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-1">{t.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{t.slug}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* System Vitals Footer */}
        <div className="col-span-12 bg-card border border-border/60 rounded-2xl p-5 shadow-sm flex flex-wrap gap-8 items-center">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span>Last refreshed: {format(new Date(), "PPp")}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-zk-green-400 animate-pulse" />
            <span>All systems operational</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Building2 className="w-3.5 h-3.5" />
            <span>{totalTenants} tenants · {(globalStats?.totalUsers || 0).toLocaleString()} users · {(globalStats?.totalOccasions || 0).toLocaleString()} occasions</span>
          </div>
        </div>

      </div>
    </div>
  );
}
