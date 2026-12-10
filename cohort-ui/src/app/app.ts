import { Component } from '@angular/core';
import { CohortExplorerComponent } from './cohort-explorer.component';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CohortExplorerComponent],
  template: `<app-cohort-explorer />`
})
export class App {}
