/**
 * Format text by replacing underscores with spaces and capitalizing properly
 */
export const formatText = (text) => {
  if (!text) return text;
  return String(text)
    .replace(/_/g, ' ')
    .replace(/&amp;/g, '&');
};

/**
 * Format category name by replacing underscores with spaces and removing cat_ prefix
 */
export const formatCategory = (category) => {
  if (!category) return "Other";
  let formatted = String(category);
  // Remove cat_ prefix if present
  if (formatted.startsWith('cat_')) {
    formatted = formatted.substring(4);
  }
  // Replace underscores with spaces and decode HTML entities
  return formatted
    .replace(/_/g, ' ')
    .replace(/&amp;/g, '&')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

/**
 * Format currency with proper symbol and decimal places
 */
export const formatCurrency = (value, currency = 'USD') => {
  const num = Number(value) || 0;
  if (currency === 'USD' || currency === '$') {
    return `$${num.toFixed(2)}`;
  }
  return `${num.toFixed(2)} ${currency}`;
};

/**
 * Capitalize first letter of each word
 */
export const titleCase = (str) => {
  if (!str) return str;
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/**
 * Format category for display with proper casing
 */
export const formatCategoryDisplay = (category) => {
  const formatted = formatCategory(category);
  // Keep special cases like "Food & Dining" intact
  if (formatted.includes('&')) {
    return formatted
      .split(' ')
      .map(word => word === '&' ? '&' : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }
  return titleCase(formatted);
};
