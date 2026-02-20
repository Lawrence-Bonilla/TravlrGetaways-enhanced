import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { TripData } from '../services/trip-data';
import { Trip } from '../models/trip';

@Component({
  selector: 'app-edit-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-trip.html',
  styleUrl: './edit-trip.css',
})

export class EditTrip implements OnInit {
  editForm!: FormGroup;
  submitted = false;

  constructor(
    private formBuilder: FormBuilder,
    private tripData: TripData,
    private router: Router
  ) { }

  ngOnInit() {
    this.editForm = this.formBuilder.group({
      _id: [],
      code: [{ value: '', disabled: true }, Validators.required],
      name: ['', Validators.required],
      length: ['', Validators.required],
      start: ['', Validators.required],
      resort: ['', Validators.required],
      perPerson: ['', Validators.required],
      image: ['', Validators.required],
      description: ['', Validators.required]
    });

    const tripCode = localStorage.getItem('tripCode');

    if (!tripCode) {
      alert("Something wrong, couldn't find where I stashed tripCode!");
      this.router.navigate(['']);
      return;
    }
    

    console.log('EditTripComponent::ngOnInit');
    console.log('tripCode:' + tripCode);

    this.tripData.getTrip(tripCode)
    .subscribe({
      next: (value: any) => {
        this.editForm.patchValue(value);
      },
      error: (err: any) => {
        console.log('Error: ', err);
      }
    });
  }

    onSubmit() {
    this.submitted = true;
    if (this.editForm.valid) {
      this.tripData.updateTrip(this.editForm.getRawValue())
        .subscribe({
          next: (value: any) => {
            console.log(value);
            this.router.navigate(['']);
          },
          error: (err: any) => {
            console.log('Error: ', err);
          }
        });
    }
  }
  
  get f() { return this.editForm.controls; }
}
