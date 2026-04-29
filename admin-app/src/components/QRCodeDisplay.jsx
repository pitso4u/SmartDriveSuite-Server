import React, { useState, useEffect } from 'react';
import { Download, QrCode, Copy, Check } from 'lucide-react';
import { generateLearnerLoginQRCode, downloadQRCode, parseLearnerLoginQRCode } from '../utils/qrCodeUtils';
import toast from 'react-hot-toast';

const QRCodeDisplay = ({ 
  username, 
  password, 
  learnerName = '', 
  size = 200, 
  showCredentials = false,
  showDownload = true,
  showCopy = true,
  className = ''
}) => {
  const [qrCodeDataURL, setQrCodeDataURL] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (username && password) {
      generateQRCode();
    }
  }, [username, password]);

  const generateQRCode = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const dataURL = await generateLearnerLoginQRCode(username, password, {
        width: size,
        margin: 2
      });
      setQrCodeDataURL(dataURL);
    } catch (err) {
      setError(err.message);
      toast.error('Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (qrCodeDataURL) {
      const filename = `${username}_login_qrcode.png`;
      downloadQRCode(qrCodeDataURL, filename);
      toast.success('QR code downloaded successfully');
    }
  };

  const handleCopyCredentials = async () => {
    if (username && password) {
      const credentials = `${username},${password}`;
      try {
        await navigator.clipboard.writeText(credentials);
        setCopied(true);
        toast.success('Login credentials copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        toast.error('Failed to copy credentials');
      }
    }
  };

  const handleRegenerate = () => {
    generateQRCode();
  };

  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center p-4 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="text-sm text-gray-600 mt-2">Generating QR code...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center p-4 ${className}`}>
        <div className="text-red-600 mb-2">
          <QrCode className="h-8 w-8 mx-auto" />
        </div>
        <p className="text-sm text-red-600 mb-2">Error generating QR code</p>
        <button 
          onClick={handleRegenerate}
          className="text-xs text-blue-600 hover:text-blue-800 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center space-y-3 ${className}`}>
      {/* Header */}
      <div className="text-center">
        <h3 className="text-sm font-semibold text-gray-800">Login QR Code</h3>
        {learnerName && (
          <p className="text-xs text-gray-600">{learnerName}</p>
        )}
      </div>

      {/* QR Code Image */}
      {qrCodeDataURL && (
        <div className="relative">
          <img
            src={qrCodeDataURL}
            alt={`QR code for ${username}`}
            className="border border-gray-200 rounded-lg shadow-sm"
            style={{ width: size, height: size }}
          />
          <div className="absolute top-1 right-1 bg-white rounded-full p-1 shadow-sm">
            <QrCode className="h-3 w-3 text-gray-600" />
          </div>
        </div>
      )}

      {/* Credentials Display */}
      {showCredentials && (
        <div className="text-center space-y-1">
          <p className="text-xs text-gray-600">Username: <span className="font-mono text-xs">{username}</span></p>
          <p className="text-xs text-gray-600">Password: <span className="font-mono text-xs">{password}</span></p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex space-x-2">
        {showDownload && (
          <button
            onClick={handleDownload}
            className="flex items-center space-x-1 px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            title="Download QR code"
          >
            <Download className="h-3 w-3" />
            <span>Download</span>
          </button>
        )}
        
        {showCopy && (
          <button
            onClick={handleCopyCredentials}
            className={`flex items-center space-x-1 px-3 py-1 text-xs rounded transition-colors ${
              copied 
                ? 'bg-green-600 text-white' 
                : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
            title="Copy login credentials"
          >
            {copied ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        )}
      </div>

      {/* Instructions */}
      <div className="text-center">
        <p className="text-xs text-gray-500 max-w-xs">
          Scan this code to quickly get login credentials
        </p>
      </div>
    </div>
  );
};

export default QRCodeDisplay;
