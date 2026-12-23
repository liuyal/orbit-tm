import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs';

interface BackTarget {
  text: string;
  commands: string[];
  fragment?: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  templateUrl: './navbar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./navbar.css']
})
export class NavbarComponent {
  private router = inject(Router);

  private url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  private segments = computed(() =>
    this.url().split(/[?#]/)[0].split('/').filter(Boolean).map(decodeURIComponent)
  );

  /** Breadcrumb-style subtitle describing the current location. */
  subtitle = computed(() => {
    const [, project, kind, item, sub, execution] = this.segments();
    if (!project) return 'Test management';
    const parts = [project];
    if (kind && item) parts.push(`${kind} ${item}`);
    if (sub === 'execution' && execution) parts.push(`execution ${execution}`);
    return parts.join(' · ');
  });

  back = computed<BackTarget | null>(() => {
    const [, project, kind, item, sub, execution] = this.segments();
    if (!project) return null;
    if (!kind) return { text: 'Back to Projects', commands: ['/projects'] };
    if (sub === 'execution' && execution) {
      return {
        text: 'Back',
        commands: ['/projects', project, 'case', item],
        fragment: 'executions'
      };
    }
    return { text: 'Back', commands: ['/projects', project] };
  });

  goBack() {
    const target = this.back();
    if (target) {
      this.router.navigate(target.commands, target.fragment ? { fragment: target.fragment } : {});
    }
  }
}
