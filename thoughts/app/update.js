// Changes to the content that were prepared outside the device (re-filing, corrections) arrive here by themselves.
// This folder is public, so update.json is encrypted. The key is made from private texts that are already on the device:
// without them the file cannot be opened, and nothing happens. It is sealed in several ways, each with other texts, because a text may have been edited since.
(async () => {
  try {
    await Store.sync();
    const u = await (await fetch('update.json', { cache: 'no-cache' })).json();
    if (Store.applied >= u.version || !crypto.subtle) return;
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const open = async w => {
      const texts = w.from.map(id => Store.thought(id)?.text); if (texts.some(t => !t)) throw new Error('no such text');
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(texts.join('\n\n')), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(w.salt), iterations: 300000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(w.iv) }, key, bytes(w.data)));
    };
    const text = await Promise.any(u.seals.map(open));
    const n = Store.restore(text); Store.applied = u.version;
    if (n) toast('התוכן עודכן');
  } catch {} // no connection, or not this notebook: try again next time
})();
