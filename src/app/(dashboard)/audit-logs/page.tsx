"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { format } from "date-fns";
import { useState, useMemo } from "react";
import { Search, ShieldAlert, History } from "lucide-react";

export default function AuditLogsPage() {
  const [search, setSearch] = useState("");

  const { data: logs, isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      try {
        const res = await api.get("/admin/audit-logs");
        return res.data.data;
      } catch (e) {
        return [];
      }
    },
  });

  const filteredLogs = useMemo(() => {
    if (!logs) return [];
    if (!search) return logs;
    const lower = search.toLowerCase();
    return logs.filter((log: { action?: string, actorId?: { userid?: string }, targetId?: string, _id: string, timestamp: string, actorModel?: string, targetModel?: string }) => 
      log.action?.toLowerCase().includes(lower) ||
      log.actorId?.userid?.toLowerCase().includes(lower) ||
      log.targetId?.toLowerCase().includes(lower)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Audit Logs</h1>
          <p className="text-sm text-muted-foreground mt-1">Immutable trail of critical platform actions.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search action or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>

      <div className="bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-3">
            <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            <p className="text-sm">Loading security logs...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
              <History className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No Audit Logs Found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              We couldn't find any audit logs matching your search criteria, or the system log is currently empty.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-[11px] uppercase tracking-wider bg-secondary/30 text-muted-foreground border-b border-border/60">
                <tr>
                  <th className="px-6 py-4 font-semibold">Timestamp</th>
                  <th className="px-6 py-4 font-semibold">Actor</th>
                  <th className="px-6 py-4 font-semibold">Action</th>
                  <th className="px-6 py-4 font-semibold">Target</th>
                  <th className="px-6 py-4 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredLogs.map((log: { action?: string, actorId?: { userid?: string }, targetId?: string, _id: string, timestamp: string, actorModel?: string, targetModel?: string, actorRole?: string, details?: any, metadata?: { fieldsChanged?: string[], previousStatus?: string, newStatus?: string } }) => (
                  <tr key={log._id} className="hover:bg-secondary/40 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                      {format(new Date(log.timestamp), 'MMM d, yyyy')}
                      <span className="block text-[11px] font-mono mt-0.5">{format(new Date(log.timestamp), 'HH:mm:ss')}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {log.actorId?.userid?.charAt(0) || "?"}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{log.actorId?.userid || log.actorModel}</p>
                          <p className="text-[11px] text-muted-foreground">{log.actorRole}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-1 bg-zk-green-100 text-zk-green-700 rounded-lg text-[11px] font-semibold border border-zk-green-300/30">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium">{log.targetModel}</p>
                      <p className="text-[11px] font-mono text-muted-foreground mt-0.5 max-w-[120px] truncate" title={log.targetId}>
                        {log.targetId}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="bg-secondary/60 rounded-lg p-2.5 max-w-[280px] overflow-x-auto custom-scrollbar">
                        <pre className="text-[10px] font-mono text-muted-foreground group-hover:text-foreground transition-colors">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

