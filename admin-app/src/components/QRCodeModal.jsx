import React from 'react';
import { X, Download, Copy, Check, QrCode } from 'lucide-react';
import { generateLearnerLoginQRCode, downloadQRCode } from '../utils/qrCodeUtils';
import toast from 'react-hot-toast';

const QRCodeModal = ({ 
  isOpen, 
  onClose, 
  username, 
  password, 
  learnerName = '' 
}) => {
  const [qrCodeDataURL, setQrCodeDataURL] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (isOpen && username && password) {
      generateQRCode();
    }
  }, [isOpen, username, password]);

  const generateQRCode = async () => {
    setLoading(true);
    
    try {
      const dataURL = await generateLearnerLoginQRCode(username, password, {
        width: 300,
        margin: 3
      });
      setQrCodeDataURL(dataURL);
    } catch (err) {
      toast.error('Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (qrCodeDataURL) {
      const filename = `${learnerName || username}_login_qrcode.png`;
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <QrCode className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-800">
              Login QR Code
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <p className="text-gray-600 mt-4">Generating QR code...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Learner Info */}
              {learnerName && (
                <div className="text-center">
                  <h3 className="text-lg font-medium text-gray-800">{learnerName}</h3>
                  <p className="text-sm text-gray-600">Username: {username}</p>
                </div>
              )}

              {/* QR Code */}
              {qrCodeDataURL && (
                <div className="flex justify-center">
                  <div className="relative">
                    <img
                      src={qrCodeDataURL}
                      alt={`QR code for ${username}`}
                      className="border border-gray-200 rounded-lg shadow-sm"
                      style={{ width: 300, height: 300 }}
                    />
                    <div className="absolute top-2 right-2 bg-white rounded-full p-2 shadow-sm">
                      <QrCode className="h-4 w-4 text-gray-600" />
                    </div>
                  </div>
                </div>
              )}

              {/* Credentials */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <h4 className="text-sm font-medium text-gray-800">Login Credentials</h4>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-gray-600">Username:</label>
                    <p className="font-mono text-sm bg-white px-2 py-1 rounded border">{username}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">Password:</label>
                    <p className="font-mono text-sm bg-white px-2 py-1 rounded border">{password}</p>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-800 mb-2">How to use:</h4>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• Scan the QR code with any QR code scanner</li>
                  <li>• The scanner will display the username and password</li>
                  <li>• Use these credentials to login to the test app</li>
                  <li>• Format: username,password</li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <button
                  onClick={handleDownload}
                  className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>Download QR Code</span>
                </button>
                
                <button
                  onClick={handleCopyCredentials}
                  className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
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
                  <span>{copied ? 'Copied!' : 'Copy Credentials'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QRCodeModal;
