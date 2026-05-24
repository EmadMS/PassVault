let credentials = [];

function fetchCredentials() {
  chrome.runtime.sendMessage(
    { type: "GET_CREDENTIALS", url: window.location.hostname },
    (response) => {
      if (response && !response.error && response.data) {
        credentials = response.data;
        if (credentials.length > 0) {
          scanForForms();
        }
      } else {
        console.warn("Passvault:", response?.error || "No response");
      }
    }
  );
}

function scanForForms() {
  const passwordInputs = document.querySelectorAll('input[type="password"]');
  passwordInputs.forEach(passwordInput => {
    // Basic heuristic: find a text/email input in the same form
    const form = passwordInput.closest('form') || passwordInput.parentElement;
    let usernameInput = null;
    if (form) {
      const inputs = Array.from(form.querySelectorAll('input'));
      const passIndex = inputs.indexOf(passwordInput);
      for (let i = passIndex - 1; i >= 0; i--) {
        if (inputs[i].type === 'text' || inputs[i].type === 'email') {
          usernameInput = inputs[i];
          break;
        }
      }
      
      // Auto-save form submission hook
      if (!form.dataset.passvaultHooked) {
        form.dataset.passvaultHooked = "true";
        form.addEventListener('submit', () => {
          if (passwordInput.value) {
            promptToSave(window.location.hostname, usernameInput ? usernameInput.value : '', passwordInput.value);
          }
        });
      }
    }

    injectAutofillUI(passwordInput, usernameInput);
  });
}

function injectAutofillUI(passwordInput, usernameInput) {
  if (passwordInput.parentElement.querySelector('.passvault-autofill-btn')) return;

  const btn = document.createElement('div');
  btn.className = 'passvault-autofill-btn';
  btn.innerHTML = '🔒';
  Object.assign(btn.style, {
    position: 'absolute',
    right: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    cursor: 'pointer',
    zIndex: '10000',
    fontSize: '16px'
  });

  // Make sure parent is relative
  const parentPos = window.getComputedStyle(passwordInput.parentElement).position;
  if (parentPos === 'static') {
    passwordInput.parentElement.style.position = 'relative';
  }

  passwordInput.parentElement.appendChild(btn);

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    if (credentials.length > 0) {
      // Just pick the first credential for now
      const cred = credentials[0];
      if (usernameInput) {
        usernameInput.value = cred.username;
        usernameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      passwordInput.value = cred.password;
      passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}

function promptToSave(domain, username, password) {
  // Check if it already exists
  if (credentials.find(c => c.username === username && c.password === password)) return;

  const banner = document.createElement('div');
  banner.innerHTML = `
    <div style="display:flex; align-items:center; gap: 12px;">
      <span style="font-size:18px">🔒</span>
      <span>Save password for <strong>${domain}</strong> to Passvault?</span>
    </div>
    <div style="display:flex; gap: 8px;">
      <button id="pv-save" style="background:#6366f1; color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer;">Save</button>
      <button id="pv-dismiss" style="background:transparent; color:white; border:1px solid rgba(255,255,255,0.2); padding:6px 12px; border-radius:6px; cursor:pointer;">Not Now</button>
    </div>
  `;
  Object.assign(banner.style, {
    position: 'fixed',
    top: '20px',
    right: '20px',
    background: '#0a0a0c',
    color: 'white',
    padding: '16px',
    borderRadius: '12px',
    border: '1px solid #6366f1',
    boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
    zIndex: '2147483647',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '14px'
  });

  document.body.appendChild(banner);

  document.getElementById('pv-save').addEventListener('click', () => {
    chrome.runtime.sendMessage({
      type: "SAVE_CREDENTIAL",
      domain: domain,
      username: username,
      password: password
    });
    banner.remove();
  });

  document.getElementById('pv-dismiss').addEventListener('click', () => {
    banner.remove();
  });
}

// Start
fetchCredentials();
