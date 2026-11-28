import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';
const port=31527,base=`http://127.0.0.1:${port}`;
test('MoneyFlow API: реєстрація, CRUD, бюджети, цілі, фільтрація, ізоляція',async()=>{
 const app=spawn(process.execPath,['server.mjs'],{env:{...process.env,DB_MODE:'sqlite',SQLITE_FILE:':memory:',PORT:String(port)},stdio:'ignore'});
 let cookie='';
 async function call(path,method='GET',data,expected=200,override){const r=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',Cookie:override??cookie},...(method==='GET'?{}:{body:JSON.stringify(data??{})})});assert.equal(r.status,expected,`${method} ${path}: ${await r.clone().text()}`);const c=r.headers.get('set-cookie');if(c)cookie=c.split(';')[0];return r.json()}
 try{
  for(let n=0;n<60;n++){try{await call('/health');break}catch{if(n===59)throw Error('Сервер не запустився');await wait(100)}}
  assert.equal((await fetch(base)).status,200);
  await call('/me','GET',null,401);
  const u=await call('/register','POST',{name:'Test',email:'test@example.test',password:'Password123'},201);assert.equal((await call('/me')).id,u.id);
  const month='2026-11';const cats=await call('/categories');const food=cats.find(x=>x.name==='Продукти'),salary=cats.find(x=>x.name==='Заробітна плата');assert.ok(food&&salary);assert.ok(cats.some(x=>x.name==='Позаштатна робота'));
  await call('/transactions','POST',{kind:'income',category_id:salary.id,amount:1000,occurred_on:month+'-01',note:'Заробітна плата'},201);
  await call('/transactions','POST',{kind:'expense',category_id:food.id,amount:123.45,occurred_on:month+'-02',note:'Тестова покупка'},201);
  let d=await call('/dashboard?month='+month);assert.equal(d.income,100000);assert.equal(d.expense,12345);assert.equal(d.balance,87655);
  assert.equal((await call('/transactions?month='+month+'&search='+encodeURIComponent('тестова'))).length,1);
  let rows=await call('/transactions?month='+month+'&kind=expense');assert.equal(rows.length,1);const transaction=rows[0].id;
  await call('/transactions/'+transaction,'PUT',{kind:'expense',category_id:food.id,amount:250,occurred_on:month+'-02',note:'Тестова покупка'});
  await call('/transactions','POST',{kind:'expense',category_id:salary.id,amount:5,occurred_on:month+'-02'},400);
  await call('/budgets','POST',{category_id:food.id,month,amount:200});let bs=await call('/budgets?month='+month);assert.equal(bs[0].spent,25000);assert.equal(bs[0].amount,20000);
  await call('/budgets','POST',{category_id:food.id,month,amount:500});bs=await call('/budgets?month='+month);assert.equal(bs.length,1);assert.equal(bs[0].amount,50000);
  await call('/goals','POST',{name:'Ноутбук',target:5000,saved:1000},201);const g=(await call('/goals'))[0];await call('/goals/'+g.id,'PUT',{name:'Ноутбук',target:5000,saved:2000});assert.equal((await call('/goals'))[0].saved,200000);
  await call('/categories','POST',{name:'Освіта',kind:'expense'},201);assert.ok((await call('/categories')).some(x=>x.name==='Освіта'));
  const oldCookie=cookie;await call('/register','POST',{name:'Other',email:'other@example.test',password:'Password123'},201);assert.equal((await call('/transactions?month='+month)).length,0);await call('/transactions/'+transaction,'DELETE',{},404);await call('/transactions','POST',{kind:'expense',category_id:food.id,amount:5,occurred_on:month+'-02'},400);
  cookie=oldCookie;await call('/transactions/'+transaction,'DELETE',{});assert.equal((await call('/dashboard?month='+month)).expense,0);await call('/budgets/'+bs[0].id,'DELETE',{});await call('/goals/'+g.id,'DELETE',{});
  await call('/logout','POST',{});await call('/me','GET',null,401);await call('/login','POST',{email:'test@example.test',password:'Password123'});assert.equal((await call('/me')).id,u.id);
  await call('/demo','POST',{},201);assert.ok((await call('/goals')).length===2);assert.equal((await call('/dashboard')).balance,1565000);
 }finally{app.kill();}
});
