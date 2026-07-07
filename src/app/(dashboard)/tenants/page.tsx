"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { Tenant } from "@/types/models";
import { format } from "date-fns";
import Link from "next/link";
import { PlusCircle, Search, ArrowUpRight, Building2, Users, Calendar } from "lucide-react";
import { useState, useMemo } from "react";

const STATUS_CONFIG: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  active: { label: "Active", dot: "bg-zk-green-300", bg: "bg-zk-green-100", text: "text-zk-green-700" },
  pending_setup: { label: "Pending", dot: "bg-zk-yellow-500", bg: "bg-amber-50", text: "text-amber-700" },
  suspended: { label: "Suspended", dot: "bg-zk-red-400", bg: "bg-red-50", text: "text-red-700" },
};

export default function TenantsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: tenants, isLoading } = useQuery({
    queryKey: ["tenants"],
    queryFn: async () => {
      const res = await api.get("/admin/tenants");
      return res.data.data;
    },
  });

  const filtered = useMemo(() => {
    if (!tenants) return [];
    return tenants.filter((t: Tenant) => {
      const matchSearch = t.name?.toLowerCase().includes(search.toLowerCase()) || t.slug?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "all" || t.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [tenants, search, statusFilter]);

  const statusCounts = useMemo(() => {
    if (!tenants) return { all: 0, active: 0, pending_setup: 0, suspended: 0 };
    const counts: Record<string, number> = { all: tenants.length, active: 0, pending_setup: 0, suspended: 0 };
    tenants.forEach((t: Tenant) => { if (counts[t.status] !== undefined) counts[t.status]++; });
    return counts;
  }, [tenants]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jamaats</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage all registered Jamaats in the system.</p>
        </div>
        <Link
          href="/tenants/create"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          Provision Jamaat
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/50"
          />
        </div>
        <div className="flex gap-1.5 bg-secondary/60 p-1 rounded-xl overflow-x-auto w-full sm:w-auto">
          {(["all", "active", "pending_setup", "suspended"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                statusFilter === s
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="whitespace-nowrap">
                {s === "all" ? "All" : s === "pending_setup" ? "Pending" : s.charAt(0).toUpperCase() + s.slice(1)}
              </span>
              <span className="ml-1.5 text-[10px] opacity-60">{statusCounts[s]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border border-border/60 rounded-2xl p-6 animate-pulse">
              <div className="flex gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-secondary" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-secondary rounded w-3/4" />
                  <div className="h-3 bg-secondary rounded w-1/2" />
                </div>
              </div>
              <div className="h-3 bg-secondary rounded w-full mt-4" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border/60 rounded-2xl p-12 text-center">
          <Building2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-sm font-medium">No Jamaats found</h3>
          <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tenant: Tenant) => {
            const sc = STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active;
            return (
              <Link
                key={tenant._id}
                href={`/tenants/${tenant._id}`}
                className="bg-card border border-border/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 group block"
              >
                {/* Top row: avatar + name + status */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-sm font-bold text-primary">
                      {tenant.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors">{tenant.name}</p>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{tenant.slug}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity mt-1" />
                </div>

                {/* Coordinator */}
                <p className="text-xs text-muted-foreground mb-4 truncate">
                  {tenant.coordinator?.fullname ? `Coordinator: ${tenant.coordinator.fullname}` : "No coordinator assigned"}
                </p>

                {/* Footer: status + date */}
                <div className="flex items-center justify-between pt-4 border-t border-border/40">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sc.bg} ${sc.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                    {sc.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {format(new Date(tenant.createdAt), "MMM d, yyyy")}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

