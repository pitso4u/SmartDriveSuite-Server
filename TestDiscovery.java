import java.io.IOException;
import java.net.*;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class TestDiscovery {
    private static final int DISCOVERY_PORT = 45000;
    private static final int SERVER_PORT = 3003;
    private static final int FALLBACK_TIMEOUT = 10000;

    public static void main(String[] args) {
        System.out.println("Starting discovery test...");
        
        DatagramSocket socket = null;
        long startTime = System.currentTimeMillis();
        
        try {
            socket = new DatagramSocket();
            socket.setBroadcast(true);
            socket.setSoTimeout(5000);

            byte[] receiveData = new byte[1024];
            DatagramPacket receivePacket = new DatagramPacket(receiveData, receiveData.length);

            System.out.println("Listening for server broadcasts on port " + DISCOVERY_PORT);

            while (true) {
                try {
                    socket.receive(receivePacket);
                    String message = new String(receivePacket.getData(), 0, receivePacket.getLength());
                    System.out.println("Received broadcast: " + message + " from " + receivePacket.getAddress().getHostAddress());
                    
                    try {
                        JSONObject json = new JSONObject(message);
                        if (json.has("type") && "server_status".equals(json.getString("type"))) {
                            JSONArray addresses = json.getJSONArray("addresses");
                            int serverPort = json.optInt("port", SERVER_PORT);
                            
                            if (addresses.length() > 0) {
                                String serverIp = addresses.getString(0);
                                System.out.println("SUCCESS: Found server at " + serverIp + ":" + serverPort);
                                break;
                            }
                        }
                    } catch (JSONException e) {
                        System.out.println("Failed to parse broadcast message: " + e.getMessage());
                    }
                } catch (SocketTimeoutException e) {
                    if (System.currentTimeMillis() - startTime > FALLBACK_TIMEOUT) {
                        System.out.println("Broadcast discovery timed out, trying fallback connection");
                        testFallbackConnection();
                        break;
                    }
                    System.out.println("Receive timeout, continuing to listen...");
                }
            }
        } catch (IOException e) {
            System.out.println("IO error: " + e.getMessage());
        } finally {
            if (socket != null && !socket.isClosed()) {
                socket.close();
            }
        }
    }
    
    private static void testFallbackConnection() {
        System.out.println("Trying fallback connection to common server addresses...");
        
        String[] commonAddresses = {
            "10.143.251.229",
            "localhost",
            "127.0.0.1",
            "192.168.1.108"
        };

        for (String address : commonAddresses) {
            System.out.println("Testing connection to " + address + ":" + SERVER_PORT);
            if (testServerConnection(address, SERVER_PORT)) {
                System.out.println("SUCCESS: Connected to server at " + address + ":" + SERVER_PORT);
                return;
            }
        }
        
        System.out.println("FAILED: Could not connect to server via any method");
    }

    private static boolean testServerConnection(String host, int port) {
        try {
            java.net.Socket socket = new java.net.Socket();
            socket.connect(new java.net.InetSocketAddress(host, port), 2000);
            socket.close();
            return true;
        } catch (Exception e) {
            System.out.println("Connection test to " + host + ":" + port + " failed: " + e.getMessage());
            return false;
        }
    }
}
