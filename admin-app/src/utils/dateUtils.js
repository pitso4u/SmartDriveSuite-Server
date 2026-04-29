/**
 * Utility functions for date formatting and manipulation
 */

/**
 * Formats a date string to YYYY-MM-DD format for HTML date inputs
 * @param {string} dateString - The date string to format
 * @returns {string} - Formatted date in YYYY-MM-DD format or empty string if invalid
 */
export const formatDateForInput = (dateString) => {
  if (!dateString) return '';
  
  try {
    // If already in ISO format with time, extract date part
    if (dateString.includes('T')) {
      return dateString.split('T')[0];
    }
    
    // Try to parse as a standard date
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
    
    // Try to parse as DD/MM/YYYY format
    const parts = dateString.split('/');
    if (parts.length === 3) {
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2];
      return `${year}-${month}-${day}`;
    }
    
    // Try to parse as MM/DD/YYYY format
    if (parts.length === 3) {
      const month = parts[0].padStart(2, '0');
      const day = parts[1].padStart(2, '0');
      const year = parts[2];
      return `${year}-${month}-${day}`;
    }
    
    return '';
  } catch (error) {
    console.warn('Error formatting date:', dateString, error);
    return '';
  }
};

/**
 * Formats a date for display purposes
 * @param {string} dateString - The date string to format
 * @param {string} locale - The locale for formatting (default: 'en-US')
 * @returns {string} - Formatted date for display
 */
export const formatDateForDisplay = (dateString, locale = 'en-US') => {
  if (!dateString) return '';
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    return date.toLocaleDateString(locale);
  } catch (error) {
    console.warn('Error formatting date for display:', dateString, error);
    return '';
  }
};

/**
 * Validates if a date string is valid
 * @param {string} dateString - The date string to validate
 * @returns {boolean} - True if valid, false otherwise
 */
export const isValidDate = (dateString) => {
  if (!dateString) return false;
  
  try {
    const date = new Date(dateString);
    return !isNaN(date.getTime());
  } catch (error) {
    return false;
  }
};

/**
 * Gets today's date in YYYY-MM-DD format
 * @returns {string} - Today's date in YYYY-MM-DD format
 */
export const getTodayDate = () => {
  return new Date().toISOString().split('T')[0];
};

/**
 * Gets a date in YYYY-MM-DD format from a Date object
 * @param {Date} date - The Date object
 * @returns {string} - Date in YYYY-MM-DD format
 */
export const formatDateObject = (date) => {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
    return '';
  }
  return date.toISOString().split('T')[0];
};

