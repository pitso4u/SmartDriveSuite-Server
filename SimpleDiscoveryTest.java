import java.io.IOException;
import java.net.*;

public class SimpleDiscoveryTest {
    private static final int DISCOVERY_PORT = 45000;
    private static final int FALLBACK_TIMEOUT = 10000;

    public static void main(String[] args) {
        System.out.println("Starting simple discovery test...");
        
        DatagramSocket socket = null;
        long startTime = System.currentTimeMillis();
        
        try {
            socket = new DatagramSocket();
            socket.setBroadcast(true);
            socket.setSoTimeout(5000);

            byte[] receiveData = new byte[1024];
            DatagramPacket receivePacket = new DatagramPacket(receiveData, receiveData.length);

            System.out.println("Listening for any UDP packets on port " + DISCOVERY_PORT);

            while (true) {
                try {
                    socket.receive(receivePacket);
                    String message = new String(receivePacket.getData(), 0, receivePacket.getLength());
                    System.out.println("Received packet: " + message);
                    System.out.println("From: " + receivePacket.getAddress().getHostAddress() + ":" + receivePacket.getPort());
                    System.out.println("Length: " + receivePacket.getLength() + " bytes");
                    System.out.println("---");
                    
                    if (message.contains("server_status")) {
                        System.out.println("SUCCESS: Received server broadcast!");
                        break;
                    }
                } catch (SocketTimeoutException e) {
                    if (System.currentTimeMillis() - startTime > FALLBACK_TIMEOUT) {
                        System.out.println("No broadcasts received in " + FALLBACK_TIMEOUT/1000 + " seconds");
                        testFallbackConnection();
                        break;
                    }
                    System.out.println("Timeout, still listening... (elapsed: " + (System.currentTimeMillis() - startTime)/1000 + "s)");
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
        System.out.println("Testing fallback connections...");
        
        String[] commonAddresses = {
            "10.143.251.229",
            "localhost",
            "127.0.0.1"
        };

        for (String address : commonAddresses) {
            System.out.println("Testing connection to " + address + ":3003");
            if (testServerConnection(address, 3003)) {
                System.out.println("SUCCESS: Connected to server at " + address + ":3003");
                return;
            }
        }
        
        System.out.println("FAILED: Could not connect to server");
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
