import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {db,initialize} from './db.mjs';
import {hashToken,validPhone,verifyPassword} from './auth.mjs';
import {roles} from '../roles.mjs';

const access=new Map(Object.values(roles).map(role=>[role.key,role]));
const origins=new Set((process.env.ALLOWED_ORIGINS || '').split(',').map(x=>x.trim()).filter(Boolean));
const attempts=new Map();
const timer=setInterval(()=>{
  const now=Date.now();
  for(const [key,value] of attempts) if(value.until<=now) attempts.delete(key);
  db.query('DELETE FROM sessions WHERE expires_at <= now()').catch(error=>console.error(error.message));
},60000);
timer.unref();
const problem=(status,message)=>Object.assign(new Error(message),{status});
const respond=(res,status,body)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(body));
};
async function body(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw problem(415,'JSON kerak.');
  let size=0;
  const chunks=[];
  for await(const chunk of req) {
    size+=chunk.length;
    if(size>8192) throw problem(413,'So‘rov juda katta.');
    chunks.push(chunk);
  }
  try {
    const value=JSON.parse(Buffer.concat(chunks).toString());
    if(value && typeof value==='object' && !Array.isArray(value)) return value;
  } catch {}
  throw problem(400,'Ma’lumot yaroqsiz.');
}

await initialize();
const server=createServer(async(req,res)=>{
  try {
    const origin=req.headers.origin;
    if(origin){
      if(!origins.has(origin)) throw problem(403,'Manzilga ruxsat yo‘q.');
      res.setHeader('Access-Control-Allow-Origin',origin);
      res.setHeader('Vary','Origin');
    }
    if(req.method==='OPTIONS'){
      res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'});
      return res.end();
    }
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/health' && req.method==='GET'){
      await db.query('SELECT 1');
      return respond(res,200,{ok:true});
    }

    if(path==='/api/login' && req.method==='POST'){
      const ip=req.socket.remoteAddress;
      const now=Date.now();
      let attempt=attempts.get(ip);
      if(!attempt || attempt.until<=now){
        attempt={count:0,until:now+60000};
        attempts.set(ip,attempt);
      }
      if(++attempt.count>12) throw problem(429,'Birozdan keyin qayta urinib ko‘ring.');
      const {phone,password,role}=await body(req);
      if(!validPhone(phone) || typeof password!=='string' || password.length>128 || !access.has(role))
        throw problem(400,'Telefon va parolni tekshiring.');
      const {rows:[user]}=await db.query('SELECT role,password FROM users WHERE phone=$1',[phone]);
      if(!await verifyPassword(password,user?.password) || user.role!==role)
        throw problem(401,'Telefon, parol yoki kabinet mos kelmadi.');
      const token=randomBytes(32).toString('hex');
      await db.query("INSERT INTO sessions VALUES ($1,$2,now() + interval '12 hours')",[hashToken(token),phone]);
      return respond(res,200,{token,role});
    }

    const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1];
    if(!token) throw problem(401,'Kabinetga kiring.');
    const hash=hashToken(token);
    const {rows:[user]}=await db.query('SELECT u.phone,u.role FROM sessions s JOIN users u ON u.phone=s.phone WHERE token_hash=$1 AND expires_at>now()',[hash]);
    if(!user) throw problem(401,'Qaytadan kiring.');
    if(path==='/api/logout' && req.method==='POST'){
      await db.query('DELETE FROM sessions WHERE token_hash=$1',[hash]);
      return respond(res,200,{ok:true});
    }
    const role=access.get(user.role);
    const columns='id,recipient,city,address,weight,stage,history';
    if(path==='/api/shipments' && req.method==='GET'){
      const sql=user.role==='customer'
        ? 'WHERE customer_phone=$1' : 'WHERE stage=ANY($1::integer[])';
      const {rows}=await db.query(`SELECT ${columns} FROM shipments ${sql} ORDER BY (history->>0)::bigint DESC`,[user.role==='customer'?user.phone:role.stages]);
      return respond(res,200,rows);
    }
    if(path==='/api/shipments' && req.method==='POST'){
      if(user.role!=='customer') throw problem(403,'Bu amalga ruxsat yo‘q.');
      const form=await body(req);
      const fields=[['recipient',80],['city',60],['address',160]].map(([key,max])=>{
        const value=typeof form[key]==='string'?form[key].trim():'';
        if(!value || value.length>max) throw problem(400,'Majburiy maydonlarni tekshiring.');
        return value;
      });
      if(!Number.isFinite(form.weight) || form.weight<0.01 || form.weight>1000) throw problem(400,'Og‘irlikni tekshiring.');
      const id='PM-'+randomBytes(10).toString('hex').toUpperCase();
      const {rows:[row]}=await db.query(`INSERT INTO shipments(id,customer_phone,recipient,city,address,weight,history)
        VALUES ($1,$2,$3,$4,$5,$6,jsonb_build_array($7::bigint)) RETURNING ${columns}`,[id,user.phone,...fields,form.weight,Date.now()]);
      return respond(res,201,row);
    }
    if(path==='/api/advance' && req.method==='POST'){
      const {id,stage}=await body(req);
      if(!Number.isInteger(stage) || !Object.hasOwn(role.actions || {},stage)) throw problem(403,'Bu holatni o‘zgartirishga ruxsat yo‘q.');
      if(typeof id!=='string' || !/^PM-[A-F0-9]{20}$/.test(id)) throw problem(400,'Kuzatuv kodi yaroqsiz.');
      const {rows:[row]}=await db.query(`UPDATE shipments SET stage=stage+1,history=history || jsonb_build_array($3::bigint)
        WHERE id=$1 AND stage=$2 RETURNING ${columns}`,[id,stage,Date.now()]);
      if(!row) throw problem(409,'Jo‘natma holati o‘zgargan yoki topilmadi.');
      return respond(res,200,row);
    }
    throw problem(404,'Sahifa topilmadi.');
  } catch(error) {
    if(!error.status) console.error(error);
    if(!res.destroyed) respond(res,error.status || 500,error.status?{error:error.message}:{error:'Server xatosi.'});
  }
});
server.listen(Number(process.env.PORT || 4000),()=>console.log('Pochta API ishga tushdi.'));
for(const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>db.end()));
