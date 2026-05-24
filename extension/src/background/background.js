let nativePort = null;
const pendingRequests = new Map();

function connectToNativeHost() {
  const hostName = "com.passvault.app";
  nativePort = chrome.runtime.connectNative(hostName);

  nativePort.onMessage.addListener((message) => {
    console.log("Received message from Passvault:", message);
    if (message.requestId && pendingRequests.has(message.requestId)) {
      const resolve = pendingRequests.get(message.requestId);
      resolve(message);
      pendingRequests.delete(message.requestId);
    }
  });

  nativePort.onDisconnect.addListener(() => {
    console.log("Disconnected from Passvault", chrome.runtime.lastError);
    nativePort = null;
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "GET_CREDENTIALS" || request.type === "SAVE_CREDENTIAL") {
    if (!nativePort) {
      connectToNativeHost();
    }
    
    if (nativePort) {
      const requestId = Date.now().toString() + Math.random().toString();
      
      pendingRequests.set(requestId, (response) => {
        if (sendResponse) sendResponse(response);
      });

      nativePort.postMessage({
        type: request.type,
        url: request.url,
        domain: request.domain,
        username: request.username,
        password: request.password,
        requestId: requestId
      });
      
      return true; // Keep channel open for async response
    } else {
      if (sendResponse) sendResponse({ error: "Passvault desktop app is not running." });
    }
  }
});

// Try to connect on startup
connectToNativeHost();
