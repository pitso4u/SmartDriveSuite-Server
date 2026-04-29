import React, { useState } from 'react';
import { QrCode, Download, Copy, Check, RefreshCw } from 'lucide-react';
import QRCodeDisplay from '../components/QRCodeDisplay';
import QRCodeModal from '../components/QRCodeModal';
import { parseLearnerLoginQRCode } from '../utils/qrCodeUtils';
import toast from 'react-hot-toast';

export default function QRCodeTest() {
  const [testUsername, setTestUsername] = useState('testuser');
  const [testPassword, setTestPassword] = useState('testpass123');
  const [modalOpen, setModalOpen] = useState(false);
  const [scannedText, setScannedText] = useState('');
  const [parsedCredentials, setParsedCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleParseQRCode = () => {
    if (!scannedText.trim()) {
      toast.error('Please enter scanned QR code text');
      return;
    }

    const credentials = parseLearnerLoginQRCode(scannedText);
    if (credentials) {
      setParsedCredentials(credentials);
      toast.success('QR code parsed successfully!');
    } else {
      setParsedCredentials(null);
      toast.error('Failed to parse QR code. Expected format: username,password');
    }
  };

  const handleCopyTestCredentials = async () => {
    const testCredentials = `${testUsername},${testPassword}`;
    try {
      await navigator.clipboard.writeText(testCredentials);
      setCopied(true);
      toast.success('Test credentials copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy credentials');
    }
  };

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">QR Code Test Page</h1>
        <p className="text-gray-600">Test QR code generation and parsing functionality</p>
      </div>

      {/* Test QR Code Generation */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
          <QrCode className="h-6 w-6 mr-2 text-blue-600" />
          Generate Test QR Code
        </h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Test Username
              </label>
              <input
                type="text"
                value={testUsername}
                onChange={(e) => setTestUsername(e.target.value)}
                className="input w-full"
                placeholder="Enter test username"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Test Password
              </label>
              <input
                type="text"
                value={testPassword}
                onChange={(e) => setTestPassword(e.target.value)}
                className="input w-full"
                placeholder="Enter test password"
              />
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={handleCopyTestCredentials}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  copied 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-600 text-white hover:bg-gray-700'
                }`}
              >
                {copied ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{copied ? 'Copied!' : 'Copy Test Data'}</span>
              </button>
              
              <button
                onClick={() => setModalOpen(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <QrCode className="h-4 w-4" />
                <span>View Large QR Code</span>
              </button>
            </div>
          </div>
          
          {/* QR Code Display */}
          <div className="flex justify-center">
            <QRCodeDisplay
              username={testUsername}
              password={testPassword}
              learnerName="Test Learner"
              size={200}
              showCredentials={true}
              showDownload={true}
              showCopy={true}
            />
          </div>
        </div>
      </div>

      {/* QR Code Parsing Test */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
          <RefreshCw className="h-6 w-6 mr-2 text-green-600" />
          Test QR Code Parsing
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Scanned QR Code Text
            </label>
            <input
              type="text"
              value={scannedText}
              onChange={(e) => setScannedText(e.target.value)}
              className="input w-full"
              placeholder="Paste scanned QR code text here (format: username,password)"
            />
            <p className="text-xs text-gray-500 mt-1">
              Example: {testUsername},{testPassword}
            </p>
          </div>
          
          <button
            onClick={handleParseQRCode}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Parse QR Code
          </button>
          
          {parsedCredentials && (
            <div className="bg-green-50 rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-medium text-green-800">Parsed Credentials:</h3>
              <div className="space-y-1">
                <p className="text-sm text-green-700">
                  <strong>Username:</strong> <span className="font-mono">{parsedCredentials.username}</span>
                </p>
                <p className="text-sm text-green-700">
                  <strong>Password:</strong> <span className="font-mono">{parsedCredentials.password}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-blue-800 mb-4">How to Test</h2>
        <div className="space-y-3 text-blue-700">
          <div className="flex items-start space-x-2">
            <span className="font-semibold">1.</span>
            <span>Enter test username and password above</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="font-semibold">2.</span>
            <span>View the generated QR code on the right</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="font-semibold">3.</span>
            <span>Use any QR code scanner to scan the code</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="font-semibold">4.</span>
            <span>Copy the scanned text and paste it in the parsing section</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="font-semibold">5.</span>
            <span>Click "Parse QR Code" to verify the parsing works correctly</span>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      <QRCodeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        username={testUsername}
        password={testPassword}
        learnerName="Test Learner"
      />
    </div>
  );
}
