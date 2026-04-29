import QRCode from 'qrcode';

/**
 * Utility functions for generating QR codes in the React admin app
 */

/**
 * Generates a QR code data URL from text
 * @param {string} text - The text to encode in the QR code
 * @param {Object} options - QR code generation options
 * @returns {Promise<string>} Data URL of the generated QR code
 */
export const generateQRCode = async (text, options = {}) => {
  const defaultOptions = {
    width: 200,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    },
    errorCorrectionLevel: 'M'
  };

  const mergedOptions = { ...defaultOptions, ...options };

  try {
    if (!text || text.trim() === '') {
      throw new Error('Text cannot be empty');
    }

    const dataURL = await QRCode.toDataURL(text, mergedOptions);
    return dataURL;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw error;
  }
};

/**
 * Generates a QR code specifically for learner login credentials
 * @param {string} username - The learner's username
 * @param {string} password - The learner's password
 * @param {Object} options - QR code generation options
 * @returns {Promise<string>} Data URL of the generated QR code
 */
export const generateLearnerLoginQRCode = async (username, password, options = {}) => {
  if (!username || !password) {
    throw new Error('Username and password are required');
  }

  // Format: username,password for easy parsing (same format as Android app)
  const loginData = `${username},${password}`;
  
  return generateQRCode(loginData, options);
};

/**
 * Generates a QR code with custom size
 * @param {string} text - The text to encode
 * @param {number} size - Size of the QR code (width and height)
 * @returns {Promise<string>} Data URL of the generated QR code
 */
export const generateQRCodeWithSize = async (text, size = 200) => {
  return generateQRCode(text, { width: size });
};

/**
 * Generates a QR code with custom colors
 * @param {string} text - The text to encode
 * @param {string} foregroundColor - Foreground color (default: black)
 * @param {string} backgroundColor - Background color (default: white)
 * @returns {Promise<string>} Data URL of the generated QR code
 */
export const generateQRCodeWithColors = async (text, foregroundColor = '#000000', backgroundColor = '#FFFFFF') => {
  return generateQRCode(text, {
    color: {
      dark: foregroundColor,
      light: backgroundColor
    }
  });
};

/**
 * Downloads a QR code as an image file
 * @param {string} dataURL - Data URL of the QR code
 * @param {string} filename - Name of the file to download
 */
export const downloadQRCode = (dataURL, filename = 'qrcode.png') => {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataURL;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Parses a QR code string to extract learner login credentials
 * Expected format: "username,password"
 * @param {string} qrCodeString - The scanned QR code content
 * @returns {Object} Object containing username and password, or null if parsing fails
 */
export const parseLearnerLoginQRCode = (qrCodeString) => {
  if (!qrCodeString || qrCodeString.trim() === '') {
    console.warn('Cannot parse QR code: string is null or empty');
    return null;
  }

  try {
    const parts = qrCodeString.split(',');
    if (parts.length >= 2) {
      const username = parts[0].trim();
      const password = parts[1].trim();
      
      console.log('Successfully parsed QR code - Username:', username);
      return { username, password };
    } else {
      console.warn('Invalid QR code format. Expected "username,password", got:', qrCodeString);
      return null;
    }
  } catch (error) {
    console.error('Error parsing QR code:', qrCodeString, error);
    return null;
  }
};

/**
 * Generates multiple QR codes for a list of learners
 * @param {Array} learners - Array of learner objects
 * @returns {Promise<Array>} Array of objects with learner data and QR code data URLs
 */
export const generateQRCodesForLearners = async (learners) => {
  const qrCodes = [];
  
  for (const learner of learners) {
    try {
      const qrCodeDataURL = await generateLearnerLoginQRCode(learner.username, learner.password);
      qrCodes.push({
        learner,
        qrCodeDataURL
      });
    } catch (error) {
      console.error(`Error generating QR code for learner ${learner.username}:`, error);
      qrCodes.push({
        learner,
        qrCodeDataURL: null,
        error: error.message
      });
    }
  }
  
  return qrCodes;
};
