"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { 
  ArrowLeft, 
  User, 
  MapPin, 
  Mail, 
  Phone, 
  ShieldCheck, 
  Award,
  Calendar,
  Activity,
  Briefcase,
  TrendingUp,
  Loader2,
  ArrowRightLeft
} from "lucide-react";
import { TransferPartyModal } from "@/components/TransferPartyModal";
import { TransferJamaatModal } from "@/components/TransferJamaatModal";
import { useState } from "react";
import { useSession } from "next-auth/react";

export default function MemberProfilePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userid = params.userid as string;

  const { data: session } = useSession();
  const isRootOrSuperAdmin = session?.user?.role === 'rootadmin' || session?.user?.role === 'superadmin';

  const [isTransferPartyOpen, setIsTransferPartyOpen] = useState(false);
  const [isTransferJamaatOpen, setIsTransferJamaatOpen] = useState(false);

  // Fetch User Profile
  const { data: user, isLoading: isUserLoading, isError: isUserError } = useQuery({
    queryKey: ["user", userid],
    queryFn: async () => {
      const res = await api.get(`/users/fetch/${userid}`);
      return res.data;
    },
    enabled: !!userid
  });

  // Fetch User Analytics
  const { data: analytics, isLoading: isAnalyticsLoading } = useQuery({
    queryKey: ["user-analytics", userid],
    queryFn: async () => {
      const res = await api.get(`/analytics/user/${userid}`);
      return res.data?.data || res.data;
    },
    enabled: !!userid
  });

  if (isUserLoading || isAnalyticsLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
        <p className="text-muted-foreground font-medium animate-pulse">Loading profile data...</p>
      </div>
    );
  }

  if (isUserError || !user) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6 font-medium text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Members
        </button>
        <div className="p-8 bg-destructive/10 border border-destructive/20 rounded-2xl text-center">
          <p className="text-destructive font-bold text-lg">User Not Found</p>
          <p className="text-destructive/80 mt-2">The member you are looking for does not exist or you lack permission.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Navigation */}
      <button 
        onClick={() => router.back()}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors font-medium text-sm w-fit"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Members
      </button>

      {/* Top Section: Profile Header */}
      <div className="bg-card border border-border/60 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden group">
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8">
          {/* Avatar */}
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-muted border-4 border-background shadow-xl flex items-center justify-center text-primary font-bold text-4xl shrink-0 overflow-hidden relative">
            {user.profileImage?.s3Url ? (
              <img src={user.profileImage.s3Url} alt={user.fullname} className="w-full h-full object-cover" />
            ) : (
              <span className="opacity-50">{user.fullname.charAt(0).toUpperCase()}</span>
            )}
            
            {user.role === 'admin' || user.role === 'superadmin' ? (
              <div className="absolute bottom-2 right-4 bg-zk-blue-500 text-white p-1.5 rounded-full border-2 border-background shadow-sm" title="Admin">
                <ShieldCheck className="w-5 h-5" />
              </div>
            ) : null}
          </div>

          {/* User Meta */}
          <div className="flex-1 text-center md:text-left space-y-4 w-full">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight mb-2">
                  {user.fullname}
                </h1>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 text-xs uppercase font-bold tracking-wider rounded-lg flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    {user.role}
                  </span>
                  <span className="px-3 py-1 bg-muted border border-border/50 text-muted-foreground text-xs font-bold tracking-wider rounded-lg flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    ITS: {user.userid}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button 
                  onClick={() => setIsTransferPartyOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border/50 font-medium text-sm rounded-xl transition-all shadow-sm"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  Transfer Party
                </button>

                {isRootOrSuperAdmin && (
                  <button 
                    onClick={() => setIsTransferJamaatOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/20 font-medium text-sm rounded-xl transition-all shadow-sm"
                  >
                    <MapPin className="w-4 h-4" />
                    Transfer Jamaat
                  </button>
                )}
              </div>
            </div>

            {/* Quick Contact & Info */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 sm:gap-6 pt-4 border-t border-border/40">
              {user.email && (
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Mail className="w-4 h-4 text-primary/70" />
                  {user.email}
                </div>
              )}
              {user.phone && (
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Phone className="w-4 h-4 text-primary/70" />
                  {user.phone}
                </div>
              )}
              {user.tenantId?.name && (
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary/70" />
                  Jamaat: <span className="text-foreground">{user.tenantId.name}</span>
                </div>
              )}
              {user.belongsto && (
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <User className="w-4 h-4 text-primary/70" />
                  Party: <span className="text-foreground">{user.belongsto}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Analytics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Attendance Ratio */}
        <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm hover:border-primary/30 hover:shadow-md transition-all group">
          <div className="w-12 h-12 bg-zk-green-500/10 text-zk-green-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Activity className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">Attendance Ratio</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-foreground">
              {analytics?.attendancePercentage ? Math.round(analytics.attendancePercentage) : 0}%
            </h3>
          </div>
        </div>

        {/* Participation Ratio */}
        <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm hover:border-primary/30 hover:shadow-md transition-all group">
          <div className="w-12 h-12 bg-zk-blue-500/10 text-zk-blue-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">Participation Ratio</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-foreground">
              {analytics?.participationPercentage ? Math.round(analytics.participationPercentage) : 0}%
            </h3>
          </div>
        </div>

        {/* Total Present */}
        <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm hover:border-primary/30 hover:shadow-md transition-all group">
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Calendar className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">Total Present</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-foreground">
              {analytics?.totalPresent || 0}
            </h3>
            <span className="text-sm font-medium text-muted-foreground">/ {analytics?.totalOccasions || 0}</span>
          </div>
        </div>

        {/* Grade / Level */}
        <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm hover:border-primary/30 hover:shadow-md transition-all group">
          <div className="w-12 h-12 bg-zk-yellow-500/10 text-zk-yellow-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Briefcase className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">Grade Level</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-black text-foreground">
              {user.grade || 'N/A'}
            </h3>
          </div>
        </div>
      </div>

      {/* Bottom Section: Detailed Info */}
      <div className="bg-card border border-border/50 rounded-3xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <User className="w-4 h-4" />
          </div>
          Detailed Information
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Full Address</p>
              <p className="text-sm font-medium text-foreground bg-muted/30 p-4 rounded-xl border border-border/50">
                {user.address || "No address provided."}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Administrative Title</p>
              <p className="text-sm font-medium text-foreground bg-muted/30 p-4 rounded-xl border border-border/50 flex items-center gap-2">
                {user.title || "Standard Member"}
              </p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Account Created</p>
              <p className="text-sm font-medium text-foreground bg-muted/30 p-4 rounded-xl border border-border/50">
                {user.createdat ? new Date(user.createdat).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : "Unknown"}
              </p>
            </div>
            
            {/* Additional custom fields could go here if the schema expands */}
            {user.device && (
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Primary Device</p>
                <p className="text-sm font-medium text-foreground bg-muted/30 p-4 rounded-xl border border-border/50">
                  {user.device}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <TransferPartyModal
        isOpen={isTransferPartyOpen}
        onClose={() => setIsTransferPartyOpen(false)}
        onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["member", userid] });
        }}
        user={user}
      />

      <TransferJamaatModal
        isOpen={isTransferJamaatOpen}
        onClose={() => setIsTransferJamaatOpen(false)}
        onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["member", userid] });
            queryClient.invalidateQueries({ queryKey: ["members"] });
        }}
        user={user}
      />
    </div>
  );
}
