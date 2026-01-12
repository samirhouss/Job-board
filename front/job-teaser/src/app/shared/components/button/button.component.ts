import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.css']
})
export class ButtonComponent {
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() disabled = false;
  @Input() variant: 'primary' | "empty" | 'secondary' | 'danger' = 'primary';
  @Input() fullWidth = false;
  @Input() loading = false;
  @Input() bgColor = '0A2FB6';

  get buttonClasses(): string {
    const baseClasses = 'py-3 px-4 rounded-md font-medium hover:scale-105 transition ease-in-out duration-100';
    const widthClass = this.fullWidth ? 'w-full' : '';

    let variantClasses = '';
    switch (this.variant) {
      case 'primary':
        variantClasses = 'text-white';
        break;
      case 'secondary':
        variantClasses = 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500';
        break;
      case 'empty':
        variantClasses = 'hover:bg-gray-300 focus:ring-gray-500';
        break;
      case 'danger':
        variantClasses = 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500';
        break;
    }

    const disabledClasses = this.disabled ? 'opacity-50 cursor-not-allowed' : '';

    return `${baseClasses} ${widthClass} ${variantClasses} ${disabledClasses}`.trim();
  }

  get buttonStyle(): { [key: string]: string } {
    if (this.variant === 'primary') {
      return {
        'background-color': `#${this.bgColor}`
      };
    }
    return {};
  }
}
