import {readFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
export async function openStore(){
  const schema=readFileSync(new URL('./db/schema.sql',import.meta.url),'utf8');
  if(process.env.DB_MODE==='sqlite'){
    const {DatabaseSync}=await import('node:sqlite');
    const path=process.env.SQLITE_FILE||'data/moneyflow.sqlite';
    if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
    const db=new DatabaseSync(path); db.function('lower',{deterministic:true},v=>typeof v==='string'?v.toLowerCase():v); db.exec('PRAGMA foreign_keys = ON;'); db.exec(schema);
    return {mode:'SQLite (локальний деморежим)',query:async(sql,params=[])=>{
      // Bind positional PostgreSQL-style parameters by name in SQLite.
      const stmt=db.prepare(sql); const args=Object.fromEntries(params.map((p,i)=>['$'+(i+1),p]));
      if(/^\s*(SELECT|WITH)/i.test(sql)||/\bRETURNING\b/i.test(sql)){
        const rows=params.length?stmt.all(args):stmt.all();return {rows,rowCount:rows.length};
      }
      const r=params.length?stmt.run(args):stmt.run();return {rows:[],rowCount:Number(r.changes)};
    },close:async()=>db.close()};
  }
  const { Pool, types } = (await import('pg')).default;
types.setTypeParser(1082, x => x);
  const pool=new Pool({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||5432),database:process.env.DB_NAME||'moneyflow',user:process.env.DB_USER||'moneyflow',password:process.env.DB_PASSWORD||'moneyflow_local_2026'});
  await pool.query(schema);
  return {mode:'PostgreSQL',query:(sql,params)=>pool.query(sql,params),close:()=>pool.end()};
}
