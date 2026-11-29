import { Component } from '@angular/core';
import { Announcements } from '../announcements/announcements';
import { Broadcasts } from '../broadcasts/broadcasts';

@Component({
  selector: 'app-home',
  imports: [Announcements, Broadcasts],
  template: `
    <main class="max-w-4xl mx-auto px-4 py-6">
      <p>
        <a href="https://zoom.us/j/94400168041?pwd=bOac07bCaTZJ62gftecb3llphXa24M.1" target="_blank" rel="noopener noreferrer">Join the Zoom meeting</a>
      </p>
      <app-announcements />
      <app-broadcasts />
    </main>
  `,
})
export class Home {}
