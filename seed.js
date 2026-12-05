// Demo data generator: customers, products, payments (deterministic, so every run looks the same)
module.exports=function(hash){
  const DAY=864e5,now=Date.now(),d=new Date(now);d.setHours(0,0,0,0);const t0=d.getTime();
  let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
  const F=['Anil','Priya','Sai','Meena','John','Lakshmi','Rahul','Neha','Kiran','Divya','Arjun','Pooja','Vikram','Ananya','Rohit','Sneha','Manoj','Kavya','Suresh','Isha'];
  const L=['Kumar','Rao','Teja','Iyer','Paul','Reddy','Shah','Nair','Verma','Das','Menon','Patel'];
  const C=['Hyderabad','Vijayawada','Bengaluru','Chennai','Mumbai','Pune','Delhi','Kochi'];
  const R=['Insufficient funds','Card expired','Bank declined','Gateway timeout','Invalid CVV','Fraud check failed'];
  const db={orgs:[{id:'o1',name:'Demo Corp',plan:'free'}],users:[],payments:[],customers:[],products:[],executions:[],sessions:{}};
  [['Asha Admin','admin@demo.com','admin'],['Ravi Employee','employee@demo.com','employee'],['Vera Viewer','viewer@demo.com','viewer'],['Tara Employee','tara@demo.com','employee'],['Omar Viewer','omar@demo.com','viewer']]
    .forEach(([name,email,role],i)=>db.users.push({id:'u'+i,orgId:'o1',name,email,role,pw:hash('demo1234')}));
  for(let i=0;i<60;i++){const name=F[i%20]+' '+L[(i*5+Math.floor(i/20))%12];
    db.customers.push({id:'c'+i,orgId:'o1',name,email:name.toLowerCase().replace(' ','.')+'@mail.com',city:pick(C),lastPurchase:now-(i%3?rnd()*45:75+rnd()*120)*DAY})}
  [['Aero Headphones','Audio',89],['Pulse Smartwatch','Wearables',149],['Nova Laptop Stand','Accessories',39],['Zen Desk Lamp','Home',45],['Volt Power Bank','Accessories',29],['Orbit Keyboard','Peripherals',79],
   ['Lumen Webcam','Peripherals',59],['Echo Speaker','Audio',99],['Flux Mouse','Peripherals',35],['Atlas Backpack','Lifestyle',65],['Breeze Fan','Home',49],['Spark Charger','Accessories',25]]
    .forEach(([name,category,price],i)=>db.products.push({id:'p'+i,orgId:'o1',name,category,price,rating:+(3.6+rnd()*1.3).toFixed(1),stock:Math.floor(rnd()*300),returnRate:+(rnd()*9).toFixed(1)}));
  for(let i=0;i<600;i++){const age=i<24?0:Math.floor(rnd()*75),pr=pick(db.products),bad=i<24?i%4===0:rnd()<.22;
    db.payments.push({id:'PAY-'+(1000+i),orgId:'o1',customer:pick(db.customers).name,product:pr.name,method:pick(['Card','UPI','NetBanking','Wallet']),
      amount:pr.price*(1+Math.floor(rnd()*3)),status:bad?'FAILED':'SUCCESS',reason:bad?pick(R):'',ts:Math.min(t0-age*DAY+(1+rnd()*22)*3600e3,now)})}
  return db;
};
