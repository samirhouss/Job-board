import { Component, OnInit, signal } from '@angular/core';
import { CategoryService } from '../../services/category-service';
import { CategoryFilterTs } from '../../services/filter-service';
import { CategoryCard } from '../../components/category-card/category-card';
import { Category } from "../../models/category.models";
import { JobCategory } from '../../services/job-service';


@Component({
  selector: 'app-category-page',
  imports: [CategoryCard],
  templateUrl: './categories-page.html',
  styleUrl: './categories-page.css',
  standalone: true,
})
export class CategoryPage implements OnInit {
  loading = false;
  error: string | null = null;
  public categories: Category[] = [];
  public categoryName: string = '';
  readonly selectedCategory = signal('all');


  constructor(private categoryService: CategoryService, private filtercategoryService: CategoryFilterTs) { }

  ngOnInit(): void {
    this.fetchCategories();
  }

  fetchCategories(): void {

    this.categoryService.getCategories().subscribe({
      next: (category: Category[]) => {
        this.categories = category;
        console.log('Category', this.categories);
      }
    });

  }

  redirectFilteredCategories(categories: JobCategory): void {
    this.filtercategoryService.applyQuickCategory(categories)
  }

}