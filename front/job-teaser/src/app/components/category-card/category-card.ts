import { Component, OnDestroy, OnInit, Input, computed, signal } from '@angular/core';

@Component({
  selector: 'app-category-card',
  imports: [],
  templateUrl: './category-card.html',
  styleUrl: './category-card.css',
  standalone: true
})
export class CategoryCard implements OnInit {

  ngOnInit(): void {

  }

  @Input() public name: string = '';
  @Input() public jobCount?: number;


}
