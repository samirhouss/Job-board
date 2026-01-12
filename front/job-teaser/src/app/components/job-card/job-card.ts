import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Job } from '../../services/job-service';

@Component({
  selector: 'app-job-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './job-card.html',
  styleUrl: './job-card.css'
})
export class JobCard {
  @Input({ required: true }) job!: Job;
  @Output() selectJob = new EventEmitter<Job>();

  get companyInitial(): string {
    const source = this.job.company?.name ?? this.job.title ?? '?';
    return source.trim().charAt(0).toUpperCase();
  }

  get primaryTag(): string {
    if (this.job.duration) {
      return `${this.job.duration}h/week`;
    }
    return 'Full-Time';
  }

  get secondaryTag(): string | null {
    return this.job.category?.name ?? null;
  }

  get tertiaryTag(): string {
    if (this.job.remote === null || this.job.remote === undefined) {
      return 'On-site';
    }
    if (this.job.remote === 0) {
      return 'On-site';
    }
    return `${this.job.remote} days remote`;
  }

  openDetails(): void {
    this.selectJob.emit(this.job);
  }
}
