/**
 * Server Discovery Utility
 * Automatically discovers the server IP address on the local network
 */

const SERVER_PORT = 3003;
const DISCOVERY_TIMEOUT = 2000; // 2 seconds per IP
const STORAGE_KEY = 'serverIPAddress';

/**
 * Get the current client's IP address to determine the subnet
 */
async function getClientIPInfo() {
  try {
    // Try to get local IP from WebRTC
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.createDataChannel('');
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    
    return new Promise((resolve) => {
      pc.onicecandidate = (ice) => {
        if (!ice || !ice.candidate || !ice.candidate.candidate) {
          resolve(null);
          return;
        }
        
        const match = ice.candidate.candidate.match(/([0-9]{1,3}\.){3}[0-9]{1,3}/);
        if (match) {
          pc.close();
          resolve(match[0]);
        }
      };
      
      // Timeout after 3 seconds
      setTimeout(() => {
        pc.close();
        resolve(null);
      }, 3000);
    });
  } catch (error) {
    console.error('Error getting client IP:', error);
    return null;
  }
}

/**
 * Test if server is accessible at given IP
 */
async function testServerConnection(ip) {
  const url = `http://${ip}:${SERVER_PORT}/api/auth/login`;
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DISCOVERY_TIMEOUT);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username: 'test', password: 'test' }),
      signal: controller.signal,
      mode: 'cors',
    });
    
    clearTimeout(timeoutId);
    
    // Server responded (even if credentials are wrong, it means server exists)
    return response.status === 401 || response.status === 200 || response.status === 400;
  } catch (error) {
    // Connection failed
    return false;
  }
}

/**
 * Scan a range of IPs to find the server
 */
export async function discoverServer(onProgress = null) {
  console.log('Starting server discovery...');
  
  // First, try the stored IP address
  const storedIP = getStoredServerIP();
  if (storedIP) {
    console.log(`Testing stored IP: ${storedIP}`);
    if (onProgress) onProgress({ current: storedIP, total: 1, found: false });
    
    const isValid = await testServerConnection(storedIP);
    if (isValid) {
      console.log(`Server found at stored IP: ${storedIP}`);
      if (onProgress) onProgress({ current: storedIP, total: 1, found: true });
      return storedIP;
    }
  }
  
  // Get client IP to determine subnet
  const clientIP = await getClientIPInfo();
  const subnets = [];
  
  if (clientIP) {
    // Detect subnet from client IP (works for any private IP range)
    if (clientIP.startsWith('192.168.') || clientIP.startsWith('10.') || clientIP.startsWith('172.')) {
      const parts = clientIP.split('.');
      const detectedSubnet = `${parts[0]}.${parts[1]}.${parts[2]}`;
      subnets.push(detectedSubnet);
      console.log(`Detected subnet: ${detectedSubnet}.x`);
    }
  }
  
  // Also check common subnets (both 192.168.x and 10.x ranges)
  const commonSubnets = [
    // 10.x subnets
    '10.187.61',
    '10.0.0',
    '10.0.1',
    '10.1.1',
    // 192.168.x subnets
    '192.168.10', 
    '192.168.35', 
    '192.168.0', 
    '192.168.1', 
    '192.168.79', 
    '192.168.100'
  ];
  for (const subnet of commonSubnets) {
    if (!subnets.includes(subnet)) {
      subnets.push(subnet);
    }
  }
  
  console.log(`Scanning subnets: ${subnets.join(', ')}`);
  
  // Build list of IPs to check across all subnets
  const commonIPs = [];
  for (const subnet of subnets) {
    commonIPs.push(
      `${subnet}.105`, // Common server IP
      `${subnet}.100`,
      `${subnet}.101`,
      `${subnet}.102`,
      `${subnet}.103`,
      `${subnet}.104`,
      `${subnet}.106`,
      `${subnet}.150`,
      `${subnet}.151`,
      `${subnet}.152`,
      `${subnet}.153`,
      `${subnet}.154`,
      `${subnet}.155`,
      `${subnet}.200`,
      `${subnet}.201`,
      `${subnet}.1`,   // Gateway/Router (sometimes used for servers)
      `${subnet}.2`,
      `${subnet}.10`,
      `${subnet}.20`,
      `${subnet}.50`,
    );
  }
  
  // Test common IPs first
  for (let i = 0; i < commonIPs.length; i++) {
    const ip = commonIPs[i];
    console.log(`Testing IP: ${ip}`);
    if (onProgress) onProgress({ 
      current: ip, 
      total: commonIPs.length, 
      index: i + 1,
      found: false 
    });
    
    const isValid = await testServerConnection(ip);
    if (isValid) {
      console.log(`Server found at: ${ip}`);
      setStoredServerIP(ip);
      if (onProgress) onProgress({ current: ip, total: commonIPs.length, found: true });
      return ip;
    }
  }
  
  console.log('Server not found in common IP range');
  return null;
}

/**
 * Quick test of a specific IP
 */
export async function testSpecificIP(ip) {
  if (!ip || !ip.match(/^(\d{1,3}\.){3}\d{1,3}$/)) {
    throw new Error('Invalid IP address format');
  }
  
  const isValid = await testServerConnection(ip);
  if (isValid) {
    setStoredServerIP(ip);
    return true;
  }
  return false;
}

/**
 * Get stored server IP from localStorage
 */
export function getStoredServerIP() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error reading stored server IP:', error);
    return null;
  }
}

/**
 * Store server IP in localStorage
 */
export function setStoredServerIP(ip) {
  try {
    localStorage.setItem(STORAGE_KEY, ip);
    console.log(`Server IP stored: ${ip}`);
  } catch (error) {
    console.error('Error storing server IP:', error);
  }
}

/**
 * Clear stored server IP
 */
export function clearStoredServerIP() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing stored server IP:', error);
  }
}

/**
 * Get the API base URL (for runtime use)
 */
export function getAPIBaseURL() {
  const serverIP = getStoredServerIP();
  if (serverIP) {
    return `http://${serverIP}:${SERVER_PORT}/api`;
  }
  // Fallback to relative URL (works with Vite proxy in development)
  return '/api';
}

/**
 * Get the full server URL
 */
export function getServerURL() {
  const serverIP = getStoredServerIP();
  if (serverIP) {
    return `http://${serverIP}:${SERVER_PORT}`;
  }
  return '';
}


