import { Component } from '@angular/core';
import { Announcements } from '../announcements/announcements';

@Component({
  selector: 'app-home',
  imports: [Announcements],
  template: `
    <main class="max-w-4xl mx-auto px-4 py-6">
      <p>
        <a href="https://zoom.us/j/94400168041?pwd=bOac07bCaTZJ62gftecb3llphXa24M.1" target="_blank" rel="noopener noreferrer">Eccles Park Sacrament</a>
      </p>
      <app-announcements />
      <!-- Broadcasts hidden for now; the Zoom link above replaces them. -->
    </main>
  `,
})
export class Home {}
