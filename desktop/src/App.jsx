import React, { useState, useEffect, useRef } from 'react';
import { deriveKey, generateSalt, hashPassword, encryptData, decryptData } from './crypto';
import { Lock, Unlock, Plus, Trash2, Copy, Shield, Eye, EyeOff } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

function App() {
  const [hasVault, setHasVault] = useState(false);
  const [vaultData, setVaultData] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [passwords, setPasswords] = useState([]);
  const [masterKey, setMasterKey] = useState(null);

  const vaultDataRef = useRef(null);
  const masterKeyRef = useRef(null);
  const passwordsRef = useRef([]);

  // Sync refs
  useEffect(() => { vaultDataRef.current = vaultData; }, [vaultData]);
  useEffect(() => { masterKeyRef.current = masterKey; }, [masterKey]);
  useEffect(() => { passwordsRef.current = passwords; }, [passwords]);

  const [inputPassword, setInputPassword] = useState('');
  const [error, setError] = useState('');

  // Lock listener & Auto-Save listener
  useEffect(() => {
    if (window.electron) {
      if (window.electron.onLockVault) {
        window.electron.onLockVault(() => {
          setUnlocked(false);
          setPasswords([]);
          setMasterKey(null);
        });
      }
      
      if (window.electron.onAddPassword) {
        window.electron.onAddPassword(async (cred) => {
          const vd = vaultDataRef.current;
          const mk = masterKeyRef.current;
          const pw = passwordsRef.current;
          if (!mk || !vd) return; // Vault must be unlocked to auto-save

          const newEntry = { id: uuidv4(), domain: cred.domain, username: cred.username, password: cred.password };
          const updated = [...pw, newEntry];
          
          const encrypted = await encryptData(updated, mk);
          const newVault = { ...vd, encryptedData: encrypted };
          
          await window.electron.writeVaultFile(JSON.stringify(newVault));
          window.electron.setPasswords(updated);
          
          setVaultData(newVault);
          setPasswords(updated);
        });
      }
    }
  }, []);

  // Load Vault
  useEffect(() => {
    loadVault();
  }, []);

  const loadVault = async () => {
    if (window.electron) {
      const raw = await window.electron.readVaultFile();
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setVaultData(parsed);
          setHasVault(true);
        } catch (e) {
          console.error("Invalid vault data");
        }
      }
    }
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    if (inputPassword.length < 8) {
      setError('Master password must be at least 8 characters');
      return;
    }
    const salt = generateSalt();
    const hash = await hashPassword(inputPassword, salt);
    const key = await deriveKey(inputPassword, new Uint8Array(salt));
    
    const initialData = [];
    const encrypted = await encryptData(initialData, key);

    const newVault = {
      salt,
      hash,
      encryptedData: encrypted
    };

    if (window.electron) {
      const success = await window.electron.writeVaultFile(JSON.stringify(newVault));
      if (success) {
        setVaultData(newVault);
        setHasVault(true);
        setUnlocked(true);
        setMasterKey(key);
        setPasswords(initialData);
        window.electron.setPasswords(initialData);
      }
    }
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!vaultData) return;

    try {
      const saltArr = new Uint8Array(vaultData.salt);
      const attemptHash = await hashPassword(inputPassword, saltArr);
      
      const hashMatch = attemptHash.length === vaultData.hash.length &&
        attemptHash.every((val, i) => val === vaultData.hash[i]);

      if (hashMatch) {
        const key = await deriveKey(inputPassword, saltArr);
        const decrypted = await decryptData(vaultData.encryptedData, key);
        if (decrypted !== null) {
          setUnlocked(true);
          setMasterKey(key);
          setPasswords(decrypted);
          if (window.electron) {
            window.electron.setPasswords(decrypted);
            window.electron.ping(); // Reset idle timer
          }
          setInputPassword('');
        } else {
          setError('Failed to decrypt data');
        }
      } else {
        setError('Incorrect master password');
      }
    } catch (e) {
      setError('Error unlocking vault');
    }
  };

  const saveVault = async (newPasswords) => {
    if (!vaultData || !masterKey) return;
    const encrypted = await encryptData(newPasswords, masterKey);
    const newVault = {
      ...vaultData,
      encryptedData: encrypted
    };
    if (window.electron) {
      await window.electron.writeVaultFile(JSON.stringify(newVault));
      window.electron.setPasswords(newPasswords);
      window.electron.ping();
    }
    setVaultData(newVault);
  };

  const addPassword = (domain, username, password) => {
    const newEntry = { id: uuidv4(), domain, username, password };
    const updated = [...passwords, newEntry];
    setPasswords(updated);
    saveVault(updated);
  };

  const deletePassword = (id) => {
    const updated = passwords.filter(p => p.id !== id);
    setPasswords(updated);
    saveVault(updated);
  };

  const notifyActivity = () => {
    if (window.electron) window.electron.notifyActivity();
  };

  return (
    <div className="app-container" onMouseMove={notifyActivity} onKeyDown={notifyActivity}>
      <div className="titlebar"></div>
      
      {!hasVault ? (
        <div className="center-content animate-fade-in">
          <div className="glass-panel auth-form">
            <div style={{textAlign: 'center', marginBottom: 20}}>
              <Shield size={48} color="var(--primary)" />
            </div>
            <h2>Setup Passvault</h2>
            <p style={{textAlign: 'center', color: 'var(--text-muted)'}}>Create your master password. Don't forget it, it cannot be recovered.</p>
            <form onSubmit={handleSetup} style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10}}>
              <input 
                type="password" 
                placeholder="Master Password" 
                value={inputPassword}
                onChange={e => setInputPassword(e.target.value)}
                autoFocus
              />
              {error && <div style={{color: 'var(--error)', fontSize: 13}}>{error}</div>}
              <button type="submit">Create Vault</button>
            </form>
          </div>
        </div>
      ) : !unlocked ? (
        <div className="center-content animate-fade-in">
          <div className="glass-panel auth-form">
             <div style={{textAlign: 'center', marginBottom: 20}}>
              <Lock size={48} color="var(--accent)" />
            </div>
            <h2>Unlock Vault</h2>
            <form onSubmit={handleUnlock} style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10}}>
              <input 
                type="password" 
                placeholder="Master Password" 
                value={inputPassword}
                onChange={e => setInputPassword(e.target.value)}
                autoFocus
              />
              {error && <div style={{color: 'var(--error)', fontSize: 13}}>{error}</div>}
              <button type="submit">Unlock</button>
            </form>
          </div>
        </div>
      ) : (
        <VaultView 
          passwords={passwords} 
          onAdd={addPassword} 
          onDelete={deletePassword} 
          onLock={() => {
            setUnlocked(false);
            setMasterKey(null);
            setPasswords([]);
            if(window.electron) window.electron.lockVault();
          }} 
        />
      )}
    </div>
  );
}

function VaultView({ passwords, onAdd, onDelete, onLock }) {
  const [showAdd, setShowAdd] = useState(false);
  const [domain, setDomain] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if(domain && password) {
      onAdd(domain, username, password);
      setDomain(''); setUsername(''); setPassword('');
      setShowAdd(false);
    }
  };

  return (
    <div className="vault-container animate-fade-in">
      <div className="sidebar">
        <h2 style={{display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20}}>
          <Shield color="var(--primary)" /> Passvault
        </h2>
        <button onClick={() => setShowAdd(!showAdd)} style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8}}>
          <Plus size={18} /> New Login
        </button>
        <div style={{flex: 1}}></div>
        <button className="secondary" onClick={onLock} style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8}}>
          <Lock size={18} /> Lock Vault
        </button>
      </div>

      <div className="main-content">
        {showAdd && (
          <div className="glass-panel" style={{marginBottom: 20}}>
            <h3>Add New Login</h3>
            <form onSubmit={handleAdd} style={{display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16}}>
              <input placeholder="Domain / Website (e.g., github.com)" value={domain} onChange={e=>setDomain(e.target.value)} />
              <input placeholder="Username / Email" value={username} onChange={e=>setUsername(e.target.value)} />
              <input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
              <div style={{display: 'flex', gap: 10, marginTop: 8}}>
                <button type="submit">Save</button>
                <button type="button" className="secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        <h3>Your Vault ({passwords.length})</h3>
        
        <div className="password-list">
          {passwords.map(p => (
            <PasswordRow key={p.id} item={p} onDelete={() => onDelete(p.id)} />
          ))}
          {passwords.length === 0 && !showAdd && (
            <div style={{textAlign: 'center', color: 'var(--text-muted)', marginTop: 40}}>
              <Unlock size={48} opacity={0.5} style={{marginBottom: 16}} />
              <p>Your vault is empty. Add a login to get started.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PasswordRow({ item, onDelete }) {
  const [showPwd, setShowPwd] = useState(false);

  return (
    <div className="password-item">
      <div className="password-details">
        <h4>{item.domain}</h4>
        <p>{item.username || 'No username'}</p>
        <p style={{fontFamily: 'monospace', marginTop: 4}}>
          {showPwd ? item.password : '••••••••••••'}
        </p>
      </div>
      <div className="password-actions">
        <button className="icon-btn" onClick={() => setShowPwd(!showPwd)}>
          {showPwd ? <EyeOff size={18} color="var(--text-muted)" /> : <Eye size={18} color="var(--text-muted)" />}
        </button>
        <button className="icon-btn" onClick={() => navigator.clipboard.writeText(item.password)}>
          <Copy size={18} color="var(--text-muted)" />
        </button>
        <button className="icon-btn" onClick={onDelete}>
          <Trash2 size={18} color="var(--error)" />
        </button>
      </div>
    </div>
  );
}

export default App;
