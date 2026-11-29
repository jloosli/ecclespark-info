import { Component } from '@angular/core';
import { Announcements } from '../announcements/announcements';

@Component({
  selector: 'app-home',
  imports: [Announcements],
  template: `
    <main class="max-w-4xl mx-auto px-4 py-6">
      <p class="my-6 text-center">
        <a
          href="https://zoom.us/j/94890487875"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-block w-full max-w-md rounded-xl bg-slate-800 px-6 py-4 text-lg font-semibold text-white shadow hover:bg-slate-700"
        >Eccles Park Sacrament</a>
      </p>
      <app-announcements />
      <!-- Broadcasts hidden for now; the Zoom link above replaces them. -->
    </main>
  `,
})
export class Home {}
