/**
 * Vietnamese currency formatting utilities
 */

/**
 * Safely convert string or number to number
 * @param value - The value to convert (can be string, number, or other)
 * @returns A valid number, or 0 if conversion fails
 */
export const toNumber = (value: any): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

/**
 * Formats a number as Vietnamese currency
 * @param amount - The amount to format
 * @returns Formatted currency string in Vietnamese format (e.g., "2,000 ₫")
 */
export const formatVietnamCurrency = (amount: number): string => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '0 ₫';
  }
  
  return `${amount.toLocaleString('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  })} ₫`;
};

/**
 * Formats a number as Vietnamese currency without the symbol
 * @param amount - The amount to format
 * @returns Formatted number string in Vietnamese format (e.g., "2,000")
 */
export const formatVietnamNumber = (amount: number): string => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '0';
  }
  
  return amount.toLocaleString('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
};

/**
 * Legacy format for backwards compatibility - will be removed
 * @deprecated Use formatVietnamCurrency instead
 */
export const formatCurrency = formatVietnamCurrency;