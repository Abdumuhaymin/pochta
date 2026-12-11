import {db,initialize} from './db.mjs';
import {hashPassword,validPhone} from './auth.mjs';
import {roles} from '../roles.mjs';

const [cabinet,phone]=process.argv.slice(2);
const password=process.env.POCHTA_ACCOUNT_PASSWORD;
if (!Object.hasOwn(roles,cabinet) || !validPhone(phone) || !password || password.length<12 || password.length>128) {
  console.error('Rol, xalqaro formatdagi telefon va POCHTA_ACCOUNT_PASSWORD (12–128 belgi) kerak.');
  process.exit(1);
}
try {
  await initialize();
  await db.query('INSERT INTO users(phone,role,password) VALUES ($1,$2,$3)',[phone,roles[cabinet].key,await hashPassword(password)]);
  console.log(roles[cabinet].name+' akkaunti yaratildi.');
} catch(error) {
  console.error(error.code==='23505'?'Bu telefon raqamida akkaunt mavjud.':error.message);
  process.exitCode=1;
} finally {
  await db.end();
}
