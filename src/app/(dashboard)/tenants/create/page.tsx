"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { isAxiosError } from "axios";
import { ArrowLeft, Building2, UserCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function CreateTenantPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    adminFullName: "",
    adminItsId: "",
    adminPhone: "",
    adminEmail: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const tenantRes = await api.post("/admin/tenants", {
        name: formData.name,
        slug: formData.slug,
      });

      const tenantId = tenantRes.data.data._id;

      await api.post(`/admin/tenants/${tenantId}/coordinator`, {
         fullname: formData.adminFullName,
         userid: formData.adminItsId,
         phone: formData.adminPhone,
         email: formData.adminEmail,
      });

      router.push("/tenants");
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to provision Jamaat.");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to provision Jamaat.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/tenants"
          className="w-10 h-10 rounded-xl border border-border bg-card flex items-center justify-center hover:bg-secondary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Provision New Jamaat</h1>
          <p className="text-sm text-muted-foreground mt-1">Set up a new isolated environment and assign a Coordinator.</p>
        </div>
      </div>

      <div className="bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3">
          
          {/* Info Sidebar */}
          <div className="bg-secondary/40 p-8 border-b md:border-b-0 md:border-r border-border/60">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-bold mb-2">Secure Provisioning</h3>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              This process creates a fully isolated tenant environment for the Jamaat. 
            </p>
            <ul className="space-y-4 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <Building2 className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
                <span>A unique URL slug will be generated for data isolation.</span>
              </li>
              <li className="flex gap-3">
                <UserCircle className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
                <span>The assigned Coordinator will receive full Super Admin access.</span>
              </li>
            </ul>
          </div>

          {/* Form */}
          <div className="col-span-2 p-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {error && (
                <div className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                  {error}
                </div>
              )}

              {/* Step 1: Jamaat Details */}
              <div className="space-y-5">
                <div className="flex items-center gap-3 border-b border-border/60 pb-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</div>
                  <h3 className="text-base font-semibold">Jamaat Information</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-semibold text-foreground">Jamaat Name <span className="text-zk-red-400">*</span></label>
                    <input
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full px-4 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground"
                      placeholder="e.g. Anjuman-e-Burhani (Dubai)"
                    />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-semibold text-foreground">URL Slug <span className="text-zk-red-400">*</span></label>
                    <input
                      required
                      value={formData.slug}
                      onChange={(e) => setFormData({...formData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-')})}
                      className="w-full px-4 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all placeholder:text-muted-foreground"
                      placeholder="e.g. dubai"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Coordinator Details */}
              <div className="space-y-5">
                <div className="flex items-center gap-3 border-b border-border/60 pb-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</div>
                  <h3 className="text-base font-semibold">Coordinator (Super Admin)</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-semibold text-foreground">Full Name <span className="text-zk-red-400">*</span></label>
                    <input
                      required
                      value={formData.adminFullName}
                      onChange={(e) => setFormData({...formData, adminFullName: e.target.value})}
                      className="w-full px-4 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="Coordinator's full name"
                    />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-semibold text-foreground">ITS ID <span className="text-zk-red-400">*</span></label>
                    <input
                      required
                      value={formData.adminItsId}
                      onChange={(e) => setFormData({...formData, adminItsId: e.target.value})}
                      className="w-full px-4 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="8-digit ITS ID"
                    />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-semibold text-foreground">Phone <span className="text-zk-red-400">*</span></label>
                    <input
                      required
                      value={formData.adminPhone}
                      onChange={(e) => setFormData({...formData, adminPhone: e.target.value})}
                      className="w-full px-4 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                  <div className="space-y-2 col-span-2 sm:col-span-1">
                    <label className="text-sm font-semibold text-foreground">Email <span className="text-muted-foreground font-normal">(Optional)</span></label>
                    <input
                      type="email"
                      value={formData.adminEmail}
                      onChange={(e) => setFormData({...formData, adminEmail: e.target.value})}
                      className="w-full px-4 py-2.5 bg-secondary/30 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="email@example.com"
                    />
                  </div>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-6 flex justify-end gap-3">
                <Link
                  href="/tenants"
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-sm flex items-center gap-2"
                >
                  {loading && <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />}
                  {loading ? "Provisioning..." : "Provision Jamaat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

