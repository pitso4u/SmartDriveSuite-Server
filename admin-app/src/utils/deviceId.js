/**
 * Device ID utility for web admin app
 * Generates and persists a simple device ID in localStorage
 * Format: "admin 1", "admin 2", etc.
 */

const DEVICE_ID_KEY = 'admin_device_id';
const ADMIN_NUMBER_KEY = 'admin_number';

/**
 * Get or generate a unique device ID for this browser/device
 * Format: "admin 1", "admin 2", etc.
 * The device ID is persisted in localStorage and will remain the same across sessions
 * If manually set via setDeviceId(), that value will be used
 * @returns {string} Simple device ID like "admin 1"
 */
export function getDeviceId() {
  try {
    // Try to get existing device ID from localStorage
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);
    
    if (!deviceId || deviceId.trim() === '') {
      // Get the next available admin number
      let adminNumber = parseInt(localStorage.getItem(ADMIN_NUMBER_KEY) || '0', 10);
      if (adminNumber === 0) {
        // First time - start with admin 1
        adminNumber = 1;
      } else {
        // Increment for next admin
        adminNumber++;
      }
      
      deviceId = `admin ${adminNumber}`;
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
      localStorage.setItem(ADMIN_NUMBER_KEY, adminNumber.toString());
      console.log('Generated new device ID:', deviceId);
    } else {
      // Device ID already exists (either auto-generated or manually set)
      // Convert old "tablet admin X" format to "admin X" if needed
      if (deviceId.startsWith('tablet admin ')) {
        const number = deviceId.replace('tablet admin ', '').trim();
        deviceId = `admin ${number}`;
        localStorage.setItem(DEVICE_ID_KEY, deviceId);
      }
      console.log('Using existing device ID:', deviceId);
    }
    
    return deviceId;
  } catch (error) {
    console.error('Error getting device ID:', error);
    // Fallback to a simple ID
    return 'admin 1';
  }
}

/**
 * Set a custom device ID (e.g., "admin 3")
 * Useful for manually configuring admin numbers
 * @param {string} deviceId - The device ID to set (e.g., "admin 3")
 */
export function setDeviceId(deviceId) {
  try {
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
    console.log('Device ID set to:', deviceId);
  } catch (error) {
    console.error('Error setting device ID:', error);
  }
}

/**
 * Clear the stored device ID (useful for testing or reset)
 */
export function clearDeviceId() {
  try {
    localStorage.removeItem(DEVICE_ID_KEY);
  } catch (error) {
    console.error('Error clearing device ID:', error);
  }
}

