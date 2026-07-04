"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import api from "@/lib/api";
import { TrendingUp, Users, Building2, Calendar, Award, Activity, Search, MapPin, Loader2, BookOpen, Trophy, Filter, ArrowUpDown, BarChart3, Clock } from "lucide-react";
import { Kalam, Tenant } from "@/types/models";
import Link from "next/link";

// ── Mini Stat Card ────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, subvalue }: { label: string; value: string | number; icon: React.ElementType; subvalue?: string }) {
  return (
    <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <Icon className="w-5 h-5 text-primary" />
        {subvalue && <span className="text-xs font-semibold text-zk-green-600 bg-zk-green-50 px-2 py-1 rounded-full">{subvalue}</span>}
      </div>
      <div>
        <p className="text-3xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-2">{label}</p>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: session } = useSession();
  const isRootAdmin = session?.user?.role === "rootadmin";

  const [activeTab, setActiveTab] = useState<"global" | "comparison">("global");
  const [searchQuery, setSearchQuery] = useState("");

  // Root Admin Queries
  const { data: globalStats, isLoading: isGlobalLoading } = useQuery({
    queryKey: ["globalStatsAdvanced"],
    queryFn: async () => {
      const res = await api.get("/admin/stats/global");
      return res.data.data;
    },
    enabled: isRootAdmin,
  });

  const { data: allTenants, isLoading: isTenantsLoading } = useQuery({
    queryKey: ["allTenantsAnalytics"],
    queryFn: async () => {
      const res = await api.get("/admin/stats/tenants-comparison");
      return res.data.data;
    },
    enabled: isRootAdmin,
  });

  // Coordinator Queries
  const { data: tenantAttendance, isLoading: isAttendanceLoading } = useQuery({
    queryKey: ["tenantAttendance"],
    queryFn: async () => {
      const res = await api.get("/analytics/attendance");
      return res.data?.data || res.data;
    },
    enabled: !isRootAdmin && !!session?.user,
  });

  const { data: tenantKalams, isLoading: isKalamsLoading } = useQuery({
    queryKey: ["tenantKalams"],
    queryFn: async () => {
      const res = await api.get("/analytics/kalams");
      return res.data?.data || res.data;
    },
    enabled: !isRootAdmin && !!session?.user,
  });

  const { data: tenantParties, isLoading: isPartiesLoading } = useQuery({
    queryKey: ["tenantParties"],
    queryFn: async () => {
      const res = await api.get("/analytics/parties");
      return res.data?.data || res.data;
    },
    enabled: !isRootAdmin && !!session?.user,
  });

  // If loading...
  if (isGlobalLoading || isTenantsLoading || (isAttendanceLoading && !isRootAdmin)) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-secondary rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-card border border-border/60 rounded-2xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  // Coordinator View
  if (!isRootAdmin) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jamaat Analytics Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">Detailed performance metrics for your Jamaat.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Top 5 Kalams */}
          <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Top 5 Kalams Recited</h2>
              <BookOpen className="w-4 h-4 text-primary" />
            </div>
            <div className="space-y-3">
              {tenantKalams?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No recital data available.</p>
              ) : (
                tenantKalams?.slice(0, 5).map((kalam: Kalam & { count?: number }, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}.</span>
                      <span className="text-sm font-medium truncate max-w-[150px]">{kalam.title}</span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md">{kalam.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Parties Leaderboard */}
          <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Top Performing Parties</p>
              <Users className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="space-y-3">
              {tenantParties?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No party data available.</p>
              ) : (
                tenantParties?.map((party: { _id?: string, name: string, eventCount?: number }, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}.</span>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center text-[10px] font-bold text-primary">
                          {party._id?.charAt(0)?.toUpperCase()}
                        </div>
                        <span className="text-sm font-medium">{party._id}</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md">{party.eventCount}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-0" />
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center mb-4">
                  <Activity className="w-5 h-5 text-primary" />
                </div>
                <p className="text-4xl font-bold tracking-tight">{tenantAttendance?.overallRatio || 0}%</p>
                <p className="text-sm font-medium mt-2">Overall Attendance Trend</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  The overall attendance ratio across all recorded Miqaats for this Jamaat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Root Admin View
  type EnrichedTenant = Tenant & { tenantId: string, avgAttendanceRatio: number, avgParticipationRatio: number, userCount: number, occasionCount: number };
  const filteredTenants = allTenants?.filter((t: EnrichedTenant) => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">Global performance metrics and Jamaat comparisons</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 bg-secondary/50 border border-border/40 rounded-xl w-full md:w-auto">
          <button
            onClick={() => setActiveTab("global")}
            className={`flex-1 md:flex-none px-6 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === "global" 
                ? "bg-card text-foreground shadow-sm ring-1 ring-border" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Global Overview
          </button>
          <button
            onClick={() => setActiveTab("comparison")}
            className={`flex-1 md:flex-none px-6 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === "comparison" 
                ? "bg-card text-foreground shadow-sm ring-1 ring-border" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Mass Comparison
          </button>
        </div>
      </div>

      {activeTab === "global" ? (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Top KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard 
              label="Platform Avg Attendance" 
              value={`${globalStats?.platformAvgAttendance || 0}%`} 
              icon={TrendingUp} 
            />
            <StatCard 
              label="Platform Avg Participation" 
              value={`${globalStats?.platformAvgParticipation || 0}%`} 
              icon={Clock} 
            />
            <StatCard 
              label="Total Miqaats" 
              value={globalStats?.totalOccasions || 0} 
              icon={Calendar} 
            />
            <StatCard 
              label="Active Jamaats" 
              value={globalStats?.totalTenants || 0} 
              icon={Users} 
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top 10 Consistent Jamaats (Attendance) */}
            <div className="col-span-1 lg:col-span-2 bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Most Consistent Jamaats (Attendance)</h2>
                <Trophy className="w-5 h-5 text-amber-500" />
              </div>
              <div className="space-y-4">
                {globalStats?.topConsistentJamaats?.map((t: { name: string, activeMembers: number, _id?: string, tenantId: string, userCount: number, occasionCount: number, avgAttendanceRatio: number }, i: number) => (
                  <Link href={`/tenants/${t.tenantId}`} key={t.tenantId} className="flex items-center justify-between p-4 rounded-xl border border-border/40 hover:bg-secondary/40 transition-colors group">
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${i < 3 ? 'bg-amber-100 text-amber-700' : 'bg-secondary text-muted-foreground'}`}>
                        {i + 1}
                      </div>
                      <div>
                        <p className="font-semibold group-hover:text-primary transition-colors">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.userCount} Members · {t.occasionCount} Miqaats</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-primary">{t.avgAttendanceRatio}%</p>
                      <p className="text-[10px] text-muted-foreground uppercase">Ratio</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              {/* Top 5 Participation Ratios */}
              <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Highest Participation</h2>
                  <TrendingUp className="w-4 h-4 text-zk-green-600" />
                </div>
                <div className="space-y-3">
                  {globalStats?.topParticipationJamaats?.map((t: { name: string, tenantId: string, occasionCount: number, avgParticipationRatio: number }, i: number) => (
                    <Link href={`/tenants/${t.tenantId}`} key={t.tenantId} className="flex items-center justify-between py-3 border-b border-border/40 last:border-0 hover:px-2 transition-all rounded-md">
                      <div>
                        <p className="text-sm font-medium">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.occasionCount} Miqaats</p>
                      </div>
                      <span className="font-bold text-sm text-zk-green-600">{t.avgParticipationRatio}%</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Top 5 Kalams */}
              <div className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Top 5 Kalams Recited</h2>
                  <BookOpen className="w-4 h-4 text-primary" />
                </div>
                <div className="space-y-3">
                  {globalStats?.topKalams?.map((kalam: { name: string, count: number, _id?: string }, i: number) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}.</span>
                        <span className="text-sm font-medium truncate max-w-[150px]">{kalam.name}</span>
                      </div>
                      <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md">{kalam.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex items-center justify-between bg-card border border-border/60 rounded-2xl p-4 shadow-sm">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search Jamaats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-secondary border border-border rounded-xl text-sm font-medium hover:bg-secondary/80 transition-colors">
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredTenants.length === 0 ? (
              <div className="col-span-full py-12 text-center text-muted-foreground">
                No Jamaats found matching "{searchQuery}"
              </div>
            ) : (
              filteredTenants.map((t: EnrichedTenant) => (
                <Link href={`/tenants/${t.tenantId}`} key={t.tenantId}>
                  <div className="bg-card border border-border/60 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-primary/30 transition-all group h-full flex flex-col">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-lg leading-tight group-hover:text-primary transition-colors line-clamp-1">{t.name}</h3>
                      </div>
                    </div>
                    
                    <div className="mt-auto pt-4 border-t border-border/40 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Attendance</p>
                        <p className="text-lg font-bold text-primary">{t.avgAttendanceRatio}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Participation</p>
                        <p className="text-lg font-bold text-zk-green-600">{t.avgParticipationRatio}%</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Members</p>
                        <p className="text-sm font-semibold">{t.userCount}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Miqaats</p>
                        <p className="text-sm font-semibold">{t.occasionCount}</p>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
