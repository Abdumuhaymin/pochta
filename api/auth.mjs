import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export const validPhone = phone => typeof phone === 'string' && /^\+[1-9]\d{7,14}$/.test(phone);
export const hashToken = token => createHash('sha256').update(token).digest('hex');
export async function hashPassword(password) {
  const salt=randomBytes(16).toString('hex');
  return salt+':'+(await derive(password,salt,64)).toString('hex');
}
export async function verifyPassword(password,stored) {
  const [salt,hash]=(stored || '0'.repeat(32)+':'+ '0'.repeat(128)).split(':');
  const actual=await derive(password,salt,64);
  return Boolean(stored) && timingSafeEqual(actual,Buffer.from(hash,'hex'));
}
