import { Component, ChangeDetectionStrategy, inject, signal, computed, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs';
import { ProjectsService, Projects } from '../../services/tm.project.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './sidebar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./sidebar.css']
})
export class SidebarComponent {
  collapsed = input(false);
  toggle = output<void>();

  private router = inject(Router);
  private projectsService = inject(ProjectsService);

  projects = signal<Projects[]>([]);
  loaded = signal(false);
  failed = signal(false);

  private url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  activeKey = computed(() => {
    const [root, key] = this.url().split(/[?#]/)[0].split('/').filter(Boolean);
    return root === 'projects' && key ? decodeURIComponent(key) : null;
  });

  activeProject = computed(() => this.projects().find((p) => p.project_key === this.activeKey()));

  totals = computed(() => ({
    projects: this.projects().length,
    cases: this.projects().reduce((sum, p) => sum + (p.test_case_count ?? 0), 0),
    cycles: this.projects().reduce((sum, p) => sum + (p.test_cycle_count ?? 0), 0)
  }));

  constructor() {
    this.projectsService.getProjects().subscribe({
      next: (response) => {
        this.projects.set(Array.isArray(response) ? response : []);
        this.loaded.set(true);
      },
      error: () => {
        this.failed.set(true);
        this.loaded.set(true);
      }
    });
  }
}
