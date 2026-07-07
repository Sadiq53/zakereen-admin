"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { 
  Search, 
  Filter, 
  ChevronDown, 
  User, 
  ShieldCheck, 
  MapPin, 
  Mail, 
  Phone, 
  Award,
  TrendingUp,
  Loader2,
  UserPlus,
  Upload
} from "lucide-react";
import Link from "next/link";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { CreateMemberModal } from "@/components/CreateMemberModal";
import { BulkUploadModal } from "@/components/BulkUploadModal";

interface Member {
  _id: string;
  userid: string;
  fullname: string;
  email: string;
  phone: string;
  address: string;
  jamaatName?: string;
  belongsto: string;
  role: string;
  title: string;
  grade: string;
  attendanceCount?: number;
  profileImage?: {
    s3Url?: string;
  };
}

export default function AllMembersPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 500);
  
  const [filters, setFilters] = useState({
    role: "",
    jamaat: "",
    party: "",
    sort: "newest", // newest, highest_attendance, lowest_attendance
  });

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);

  const fetchUsers = async ({ pageParam = 1 }) => {
    const queryParams = new URLSearchParams({
      page: pageParam.toString(),
      limit: "20",
    });

    if (debouncedSearch) queryParams.append("search", debouncedSearch);
    if (filters.role) queryParams.append("role", filters.role);
    if (filters.jamaat) queryParams.append("jamaat", filters.jamaat);
    if (filters.party) queryParams.append("party", filters.party);
    if (filters.sort && filters.sort !== "newest") {
      queryParams.append("sort", filters.sort);
    }

    const res = await api.get(`/users/fetch/paginated?${queryParams.toString()}`);
    
    // Some endpoints wrap in data, some don't. We'll map it to the expected format.
    const payload = res.data.data || res.data;
    
    return {
      users: payload.users || [],
      pagination: payload.pagination || {
        total: payload.totalCount || 0,
        page: payload.currentPage || 1,
        hasNextPage: payload.currentPage < (payload.totalPages || 1)
      }
    };
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    error,
  } = useInfiniteQuery({
    queryKey: ["members", debouncedSearch, filters],
    queryFn: fetchUsers,
    getNextPageParam: (lastPage) => {
      if (lastPage.pagination.hasNextPage) {
        return lastPage.pagination.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });

  // Intersection Observer for Infinite Scroll
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1, rootMargin: "100px" }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allMembers = data?.pages.flatMap((page) => page.users) || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-border/60 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">All Members</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Manage your entire Jamaat community. Scroll to view more.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          {/* Total Count Pill */}
          {!isLoading && data && (
            <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-primary/5 border border-primary/20 rounded-full text-primary font-medium text-sm justify-center">
              <User className="w-4 h-4" />
              <span>{data.pages[0].pagination.total} Total Members</span>
            </div>
          )}

          <button 
            onClick={() => setIsBulkUploadOpen(true)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-secondary text-secondary-foreground hover:bg-secondary/90 font-medium text-sm rounded-xl transition-all shadow-sm w-full sm:w-auto"
          >
            <Upload className="w-4 h-4" />
            Bulk Upload
          </button>

          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-sm rounded-xl transition-all shadow-sm shadow-primary/20 w-full sm:w-auto"
          >
            <UserPlus className="w-4 h-4" />
            Create Member
          </button>
        </div>
      </div>

      <CreateMemberModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["members"] });
        }} 
      />
      
      <BulkUploadModal 
        isOpen={isBulkUploadOpen} 
        onClose={() => setIsBulkUploadOpen(false)} 
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["members"] });
        }} 
      />

      {/* Search and Filter Bar */}
      <div className="bg-card border border-border/50 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/60" />
            <input
              type="text"
              placeholder="Search by name or ITS ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-muted/30 border border-transparent hover:border-border/60 focus:border-primary rounded-xl outline-none font-medium text-sm transition-all"
            />
          </div>
          
          <button 
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-sm transition-all border ${isFilterOpen ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-background hover:bg-muted/50 border-border'}`}
          >
            <Filter className="w-4 h-4" />
            Filters
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isFilterOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Expanded Filters */}
        {isFilterOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border/30 animate-in fade-in slide-in-from-top-4 duration-300">
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Role</label>
              <select
                value={filters.role}
                onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                className="w-full px-4 py-2.5 bg-muted/30 border border-border/50 rounded-lg outline-none focus:border-primary text-sm font-medium"
              >
                <option value="">All Roles</option>
                <option value="member">Member</option>
                <option value="groupadmin">Group Admin</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Sort By</label>
              <select
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                className="w-full px-4 py-2.5 bg-muted/30 border border-border/50 rounded-lg outline-none focus:border-primary text-sm font-medium"
              >
                <option value="newest">Newest First</option>
                <option value="highest_attendance">Highest Attendance</option>
                <option value="lowest_attendance">Lowest Attendance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Jamaat (Tenant)</label>
              <input
                type="text"
                placeholder="Enter Jamaat name..."
                value={filters.jamaat}
                onChange={(e) => setFilters({ ...filters, jamaat: e.target.value })}
                className="w-full px-4 py-2.5 bg-muted/30 border border-border/50 rounded-lg outline-none focus:border-primary text-sm font-medium"
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Party (Group)</label>
              <input
                type="text"
                placeholder="Enter Party name..."
                value={filters.party}
                onChange={(e) => setFilters({ ...filters, party: e.target.value })}
                className="w-full px-4 py-2.5 bg-muted/30 border border-border/50 rounded-lg outline-none focus:border-primary text-sm font-medium"
              />
            </div>
          </div>
        )}
      </div>

      {/* Stacked Profile Cards List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted-foreground mt-4 font-medium text-sm">Loading community members...</p>
        </div>
      ) : isError ? (
        <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-xl text-center">
          <p className="text-destructive font-medium">Failed to load members. Please try again.</p>
        </div>
      ) : allMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-card border border-border/40 rounded-2xl shadow-sm">
          <div className="p-4 bg-muted rounded-full mb-4">
            <User className="w-8 h-8 text-muted-foreground/50" />
          </div>
          <h3 className="font-semibold text-lg">No Members Found</h3>
          <p className="text-muted-foreground text-sm mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {allMembers.map((member: Member) => (
            <Link 
              href={`/members/${member._id}`}
              key={member._id}
              className="group block"
            >
              <div className="bg-card border border-border/40 rounded-2xl p-5 hover:border-primary/40 hover:shadow-md transition-all duration-300 relative overflow-hidden">
                {/* Accent line on hover */}
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary scale-y-0 group-hover:scale-y-100 transition-transform duration-300 origin-bottom" />
                
                <div className="flex items-start gap-4">
                  {/* Avatar Placeholder */}
                  <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-lg shrink-0 overflow-hidden">
                    {member.profileImage?.s3Url ? (
                      <img src={member.profileImage.s3Url} alt={member.fullname} className="w-full h-full object-cover" />
                    ) : (
                      member.fullname.charAt(0).toUpperCase()
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-bold text-foreground text-lg truncate group-hover:text-primary transition-colors">
                        {member.fullname}
                      </h3>
                      {member.role !== 'member' && (
                        <span className="shrink-0 px-2.5 py-0.5 bg-zk-blue-500/10 text-zk-blue-500 border border-zk-blue-500/20 text-[10px] uppercase font-bold tracking-wider rounded-md">
                          {member.role}
                        </span>
                      )}
                    </div>
                    
                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5 mb-3">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      ITS: {member.userid}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2">
                      {member.jamaatName && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/80 font-medium">
                          <MapPin className="w-3.5 h-3.5" />
                          Jamaat: <span className="truncate max-w-[120px]">{member.jamaatName}</span>
                        </div>
                      )}
                      {member.belongsto && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/80 font-medium">
                          <User className="w-3.5 h-3.5" />
                          Party: <span className="truncate max-w-[120px]">{member.belongsto}</span>
                        </div>
                      )}
                      {member.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/80 font-medium">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{member.phone}</span>
                        </div>
                      )}
                      {(member.attendanceCount !== undefined) && (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zk-green-500 bg-zk-green-500/10 px-2 py-0.5 rounded">
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>{member.attendanceCount} Attendances</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Loading More Indicator / Intersection Target */}
      <div ref={observerTarget} className="py-6 flex justify-center">
        {isFetchingNextPage && (
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Loading more members...
          </div>
        )}
        {!hasNextPage && allMembers.length > 0 && (
          <p className="text-sm text-muted-foreground font-medium">You have reached the end of the list.</p>
        )}
      </div>

    </div>
  );
}
