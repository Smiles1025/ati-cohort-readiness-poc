import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BehaviorSubject, combineLatest, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export type ReadinessTier = 'All' | 'Proficient' | 'Developing' | 'At-Risk';

export interface StudentReadiness {
  studentCode: string;
  fullName: string;
  compositeScore: number;
  pharmacologyScore: number;
  medSurgScore: number;
  safetyInfectionScore: number;
  tier: Exclude<ReadinessTier, 'All'>;
  flagReason: string;
}

@Component({
  selector: 'app-cohort-explorer',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cohort-card">
      <header>
        <h2>BSN-2027-SP: Cohort Readiness Explorer</h2>
        <div class="filters">
          <label>
            Readiness Tier:
            <select [value]="selectedTier$ | async" (change)="onTierChange($event)">
              <option value="All">All Tiers</option>
              <option value="Proficient">Proficient</option>
              <option value="Developing">Developing</option>
              <option value="At-Risk">At-Risk</option>
            </select>
          </label>
          <input
            type="search"
            placeholder="Filter by student or domain flag..."
            (input)="onSearchChange($event)"
          />
        </div>
      </header>

      <div class="kpi-strip" *ngIf="summary$ | async as stats">
        <span><strong>Shown:</strong> {{ stats.count }}</span>
        <span><strong>Avg Composite:</strong> {{ stats.avgComposite | number:'1.1-1' }}%</span>
        <span><strong>At-Risk Count:</strong> {{ stats.atRiskCount }}</span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Composite</th>
            <th>Pharm</th>
            <th>Med-Surg</th>
            <th>Safety</th>
            <th>Tier</th>
            <th>Actionable Insight</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let s of filteredStudents$ | async">
            <td>{{ s.fullName }} ({{ s.studentCode }})</td>
            <td>{{ s.compositeScore }}%</td>
            <td>{{ s.pharmacologyScore }}%</td>
            <td>{{ s.medSurgScore }}%</td>
            <td>{{ s.safetyInfectionScore }}%</td>
            <td><strong>{{ s.tier }}</strong></td>
            <td>{{ s.flagReason }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  `
})
export class CohortExplorerComponent {
  private readonly studentsSubject = new BehaviorSubject<StudentReadiness[]>([
    {
      studentCode: 'STU-1001',
      fullName: 'Maya Lin',
      compositeScore: 84.5,
      pharmacologyScore: 80.0,
      medSurgScore: 86.0,
      safetyInfectionScore: 88.0,
      tier: 'Proficient',
      flagReason: 'Meets composite and all clinical domain benchmarks'
    },
    {
      studentCode: 'STU-1002',
      fullName: 'Jordan Vance',
      compositeScore: 77.0,
      pharmacologyScore: 58.0,
      medSurgScore: 85.0,
      safetyInfectionScore: 82.0,
      tier: 'Developing',
      flagReason: 'Pharmacology remediation required (<65%)'
    },
    {
      studentCode: 'STU-1003',
      fullName: 'Elena Rostova',
      compositeScore: 68.5,
      pharmacologyScore: 66.0,
      medSurgScore: 70.0,
      safetyInfectionScore: 69.5,
      tier: 'Developing',
      flagReason: 'Composite between 60.0% and 74.9%'
    },
    {
      studentCode: 'STU-1004',
      fullName: 'Devon Brooks',
      compositeScore: 58.0,
      pharmacologyScore: 54.0,
      medSurgScore: 59.0,
      safetyInfectionScore: 61.0,
      tier: 'At-Risk',
      flagReason: 'Composite below 60% & consecutive failed attempts'
    }
  ]);

  readonly selectedTier$ = new BehaviorSubject<ReadinessTier>('All');
  private readonly searchTerm$ = new BehaviorSubject<string>('');

  readonly filteredStudents$: Observable<StudentReadiness[]> = combineLatest([
    this.studentsSubject.asObservable(),
    this.selectedTier$.asObservable(),
    this.searchTerm$.asObservable()
  ]).pipe(
    map(([students, tier, term]) => {
      const q = term.trim().toLowerCase();
      return students.filter((s) => {
        const matchesTier = tier === 'All' || s.tier === tier;
        const matchesQuery =
          !q ||
          s.fullName.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.flagReason.toLowerCase().includes(q);
        return matchesTier && matchesQuery;
      });
    })
  );

  readonly summary$ = this.filteredStudents$.pipe(
    map((list) => ({
      count: list.length,
      avgComposite: list.length
        ? list.reduce((acc, s) => acc + s.compositeScore, 0) / list.length
        : 0,
      atRiskCount: list.filter((s) => s.tier === 'At-Risk').length
    }))
  );

  onTierChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as ReadinessTier;
    this.selectedTier$.next(value);
  }

  onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm$.next(value);
  }
}