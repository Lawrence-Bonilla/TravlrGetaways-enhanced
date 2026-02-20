import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TripCard } from '../trip-card/trip-card';
import { TripData, PagedTripsResponse } from '../services/trip-data';
import { AuthenticationService } from '../services/authentication';
import { Trip } from '../models/trip';
import { Router } from '@angular/router';

@Component({
  selector: 'app-trip-listing',
  standalone: true,
  imports: [CommonModule, TripCard],
  templateUrl: './trip-listing.html',
  styleUrl: './trip-listing.css',
  providers: [TripData]
})
export class TripListingComponent implements OnInit {
  trips: Trip[] = [];
  message: string = '';

  // Algorithms/Data Structures enhancement: pagination state
  page: number = 1;
  limit: number = 6;
  total: number = 0;
  pages: number = 1;

  // Optional sorting/filtering controls (kept simple for this milestone)
  sort: string = 'name';
  resortFilter: string = '';
  nameFilter: string = '';

  constructor(
    private tripData: TripData,
    private router: Router,
    private authenticationService: AuthenticationService,
    private cd: ChangeDetectorRef
  ) {
    console.log('trip-listing constructor');
  }

  public addTrip(): void {
    this.router.navigate(['add-trip']);
  }

  public isLoggedIn(): boolean {
    return this.authenticationService.isLoggedIn();
  }

  private refreshTrips(): void {
    this.tripData.getTripsPaged(this.page, this.limit, this.sort, this.resortFilter || undefined, this.nameFilter || undefined)
      .subscribe({
        next: (value: PagedTripsResponse) => {
          this.trips = value.items || [];
          this.total = value.total || 0;
          this.pages = value.pages || 1;

          if (this.trips.length > 0) {
            this.message = `Showing page ${this.page} of ${this.pages}. Total trips: ${this.total}.`;
          } else {
            this.message = 'No trips matched the current filters.';
          }

          this.cd.detectChanges();
        },
        error: (err: any) => {
          console.log('Error: ', err);
          this.message = 'An error occurred while loading trips.';
          this.cd.detectChanges();
        }
      });
  }

  public nextPage(): void {
    if (this.page < this.pages) {
      this.page += 1;
      this.refreshTrips();
    }
  }

  public prevPage(): void {
    if (this.page > 1) {
      this.page -= 1;
      this.refreshTrips();
    }
  }

  public applyFilters(): void {
    // Reset to first page when filters change
    this.page = 1;
    this.refreshTrips();
  }

  ngOnInit(): void {
    console.log('ngOnInit');
    this.refreshTrips();
  }
}
