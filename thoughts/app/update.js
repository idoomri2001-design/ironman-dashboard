// Changes to the content that were prepared outside the device (re-filing, corrections) arrive here by themselves.
// This folder is public, so update.json is encrypted. The key is made from private texts that are already on the device:
// without them the file cannot be opened, and nothing happens.
(async () => {
  try {
    await Store.sync();
    const u = await (await fetch('update.json', { cache: 'no-cache' })).json();
    if (Store.applied >= u.version || !crypto.subtle) return;
    const texts = u.from.map(id => Store.thought(id)?.text); if (texts.some(t => !t)) return;
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(texts.join('\n\n')), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(u.salt), iterations: 300000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const text = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(u.iv) }, key, bytes(u.data)));
    const n = Store.restore(text); Store.applied = u.version;
    if (n) toast('התוכן עודכן');
  } catch {} // no connection, or not this notebook: try again next time
})();
