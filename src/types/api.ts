import { User, Group, Occasion, Attendance, Tenant, Kalam, Location } from './models';

export interface ApiResponse<T> {
    message?: string;
    success?: boolean;
    data?: T;
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
    total?: number;
    page?: number;
    limit?: number;
}
