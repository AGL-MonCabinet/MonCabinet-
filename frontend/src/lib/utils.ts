import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generates page numbers for pagination with ellipsis.
 */
export function getPageNumbers(currentPage: number, totalPages: number): (number | '...')[] {
  const maxVisiblePages = 5;
  if (totalPages <= maxVisiblePages) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const rangeWithDots: (number | '...')[] = [];
  if (currentPage <= 3) {
    for (let i = 1; i <= 4; i++) rangeWithDots.push(i);
    rangeWithDots.push('...', totalPages);
  } else if (currentPage >= totalPages - 2) {
    rangeWithDots.push(1, '...');
    for (let i = totalPages - 3; i <= totalPages; i++) rangeWithDots.push(i);
  } else {
    rangeWithDots.push(1, '...');
    for (let i = currentPage - 1; i <= currentPage + 1; i++) rangeWithDots.push(i);
    rangeWithDots.push('...', totalPages);
  }
  return rangeWithDots;
}
