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
  styles: [`
    :host { display: block; font-family: system-ui, -apple-system, sans-serif; color: #1e293b; max-width: 960px; margin: 2rem auto; padding: 0 1rem; }
    .cohort-card { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 1.5rem; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06); }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.25rem; }
    h2 { margin: 0; font-size: 1.35rem; color: #0f172a; }
    .filters { display: flex; gap: 0.75rem; align-items: center; }
    select, input { padding: 0.45rem 0.75rem; border: 1px solid #94a3b8; border-radius: 6px; font-size: 0.95rem; }
    input { min-width: 240px; }
    .kpi-strip { display: flex; gap: 2rem; background: #f1f5f9; padding: 0.75rem 1rem; border-radius: 6px; margin-bottom: 1rem; font-size: 0.95rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    th, td { text-align: left; padding: 0.65rem 0.75rem; border-bottom: 1px solid #e2e8f0; }
    th { background: #f8fafc; font-weight: 600; color: #334155; }
    .badge { padding: 0.2rem 0.55rem; border-radius: 999px; font-weight: 600; font-size: 0.82rem; }
    .Proficient { background: #dcfce7; color: #166534; }
    .Developing { background: #fef9c3; color: #854d0e; }
    .At-Risk { background: #fee2e2; color: #991b1b; }
  `],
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
            <td><span class="badge" [ngClass]="s.tier">{{ s.tier }}</span></td>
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
