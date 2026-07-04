export interface User {
    _id: string;
    tenantId: string | null;
    fullname: string;
    createdat: string;
    updatedat: string;
    userid: string;
    address: string;
    phone: string;
    email: string;
    role: 'rootadmin' | 'superadmin' | 'admin' | 'groupadmin' | 'member';
    title: string;
    belongsto: string;
    grade: string;
    attendence: string[];
    profileImage: {
        s3Url: string;
        s3Key: string;
    };
    mustChangePassword?: boolean;
}

export interface Group {
    _id: string;
    tenantId: string;
    name: string;
    admin: string;
    members: string[];
    createdat: string;
    updatedat: string;
}

export interface EventRating {
    _id: string;
    score: 1 | 2 | 3 | 4 | 5;
    ratingBy: string;
    createdAt: string;
}

export interface OccasionEvent {
    _id: string;
    type: string;
    name: string;
    party: string;
    rating: EventRating[];
}

export interface OccasionParty {
    _id: string;
    name: string;
    count: number;
}

export interface OccasionImage {
    _id: string;
    url: string;
    sizeMB?: number;
    uploadedBy?: string;
    createdAt: string;
}

export interface Occasion {
    _id: string;
    tenantId: string;
    createdat: string;
    updatedat: string;
    time: string;
    start_at: string;
    ends_at: string;
    location: string;
    locationName: string;
    latitude: number | null;
    longitude: number | null;
    geofenceRadius: number;
    geoRestrictionEnabled: boolean;
    name: string;
    description: string;
    created_by: string;
    status: 'pending' | 'started' | 'completed' | 'cancelled';
    attendees: string[];
    hijri_date: {
        year: number | null;
        month: number | null;
        day: number | null;
    };
    events: OccasionEvent[];
    parties: OccasionParty[];
    images: OccasionImage[];
    notifiedStarted: boolean;
    notifiedReminder: boolean;
}

export interface Attendance {
    _id: string;
    tenantId: string;
    user: string;
    occasion: string;
    checkedInAt: string | null;
    status: 'absent' | 'present' | 'late' | 'excused';
    notes: string;
    attendanceLatitude: number | null;
    attendanceLongitude: number | null;
    distanceFromOccasion: number | null;
    geoValidated: boolean;
    locationVerificationTimestamp: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Tenant {
    _id: string;
    name: string;
    slug?: string;
    coordinator?: { fullname?: string, userid?: string, email?: string } | null;
    domain: string;
    databaseName: string;
    settings: {
        branding: {
            logoUrl: string;
            primaryColor: string;
        };
        features: {
            enableVocalTraining: boolean;
            enableLocationTracking: boolean;
        };
    };
    status: 'active' | 'suspended';
    createdAt: string;
    updatedAt: string;
}

export interface Kalam {
    _id: string;
    title: string;
    author: string;
    lyrics: string;
    category: string;
    audioUrl?: string;
    tenantId: string;
    createdAt: string;
    updatedAt: string;
}

export interface Location {
    _id: string;
    tenantId: string;
    name: string;
    latitude: number;
    longitude: number;
    radius: number;
    createdAt: string;
    updatedAt: string;
}
