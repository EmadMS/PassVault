chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (!tabs[0] || !tabs[0].url) return;
  let hostname = '';
  try {
    hostname = new URL(tabs[0].url).hostname;
  } catch (e) {
    hostname = tabs[0].url;
  }
  
  chrome.runtime.sendMessage({ type: "GET_CREDENTIALS", url: hostname }, (response) => {
    const content = document.getElementById('content');
    
    if (!response || response.error) {
      content.innerHTML = `<div class="error">${response?.error || 'Passvault Desktop app is not running or is locked. Please open the app and unlock your vault.'}</div>`;
      return;
    }

    if (response.data && response.data.length > 0) {
      let html = '';
      response.data.forEach(cred => {
        html += `
          <div class="item">
            <div class="domain">${cred.domain}</div>
            <div class="user">${cred.username || 'No username'}</div>
            <button class="copy-btn" data-pass="${cred.password}">Copy</button>
          </div>
        `;
      });
      content.innerHTML = html;
      
      document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const pass = e.target.getAttribute('data-pass');
          try {
            await navigator.clipboard.writeText(pass);
            e.target.innerText = 'Copied!';
            e.target.style.background = '#10b981'; // Green
            setTimeout(() => {
              e.target.innerText = 'Copy';
              e.target.style.background = '#6366f1';
            }, 1500);
          } catch (err) {
            console.error('Failed to copy', err);
          }
        });
      });
    } else {
      content.innerHTML = '<div class="empty">No passwords saved for this website.</div>';
    }
  });
});
