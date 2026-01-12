import { Component, OnDestroy, OnInit, Input, computed, signal } from '@angular/core';

@Component({
  selector: 'app-company-card',
  imports: [],
  templateUrl: './company-card.html',
  styleUrl: './company-card.css',
  standalone: true
})
export class CompanyCard implements OnInit {

  ngOnInit(): void {

  }

  @Input() public name: string = '';
  @Input() public jobCount?: number;


}
