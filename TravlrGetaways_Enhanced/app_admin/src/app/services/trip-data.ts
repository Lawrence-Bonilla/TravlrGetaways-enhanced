import { Inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Trip } from '../models/trip';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';
import { BROWSER_STORAGE } from '../storage';

export interface PagedTripsResponse {
  items: Trip[];
  page: number;
  limit: number;
  total: number;
  pages: number;
  sort?: string;
  filters?: {
    resort?: string | null;
    name?: string | null;
  };
}

@Injectable({
  providedIn: 'root',
})
export class TripData {

  constructor(
    private http: HttpClient,
    @Inject(BROWSER_STORAGE) private storage: Storage
  ) { }

  // Note: left as localhost for the course environment.
  url = 'http://localhost:3000/api/trips';
  authUrl = 'http://localhost:3000/api';

  /**
   * Legacy behavior: returns full trips array.
   * This is still supported by the API for backward compatibility.
   */
  getTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(this.url);
  }

  /**
   * Algorithms/Data Structures enhancement:
   * Server-side pagination + sorting + filtering.
   * Example: /api/trips?page=1&limit=6&sort=name&resort=Hawaii
   */
  getTripsPaged(page: number, limit: number, sort: string = 'name', resort?: string, name?: string): Observable<PagedTripsResponse> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit))
      .set('sort', sort);

    if (resort) params = params.set('resort', resort);
    if (name) params = params.set('name', name);

    return this.http.get<PagedTripsResponse>(this.url, { params });
  }

  addTrip(trip: Trip): Observable<Trip> {
    return this.http.post<Trip>(this.url, trip);
  }

  /**
   * Updated: the API now returns a single Trip object (not an array).
   */
  getTrip(tripCode: string): Observable<Trip> {
    return this.http.get<Trip>(this.url + '/' + tripCode);
  }

  updateTrip(formData: Trip): Observable<any> {
    return this.http.put<any>(this.url + '/' + formData.code, formData);
  }

  login(user: User, passwd: string): Observable<AuthResponse> {
    return this.handleAuthAPICall('login', user, passwd);
  }

  register(user: User, passwd: string): Observable<AuthResponse> {
    return this.handleAuthAPICall('register', user, passwd);
  }

  private handleAuthAPICall(endpoint: string, user: User, passwd: string): Observable<AuthResponse> {
    const formData = {
      name: user.name,
      email: user.email,
      password: passwd
    };
    return this.http.post<AuthResponse>(this.authUrl + '/' + endpoint, formData);
  }
}
