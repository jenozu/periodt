const encoder = new TextEncoder();
const decoder = new TextDecoder();
export const randomSalt = () => crypto.getRandomValues(new Uint8Array(16));
export async function deriveKey(passphrase, salt) {
  if (typeof passphrase !== 'string' || passphrase.length < 12) throw new Error('Passphrase too short');
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const aad = id => encoder.encode('periodt-spike:v1:'+id);
export async function seal(key, id, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(id),tagLength:128},key,encoder.encode(JSON.stringify(value)));
  return {id,version:1,iv,ciphertext};
}
export async function openEnvelope(key, id, envelope) {
  if (!envelope || envelope.id !== id || envelope.version !== 1) throw new Error('Invalid envelope');
  const plaintext = await crypto.subtle.decrypt({name:'AES-GCM',iv:envelope.iv,additionalData:aad(id),tagLength:128},key,envelope.ciphertext);
  return JSON.parse(decoder.decode(plaintext));
}
