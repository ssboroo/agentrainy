// Run after npm run cf:build and wrangler deploy --dry-run --outdir .wrangler/test
import { Miniflare, Response, convertV4MiniflareOptions } from "miniflare";
import assert from "node:assert/strict";
const origin = "https://agent.rainy.studio";
const invoices = new Map();
let serial = 0;
const issued = [];
const mf = new Miniflare(convertV4MiniflareOptions({cf:false,
  modules: true,
  scriptPath: process.argv[2] || ".wrangler/test/worker.js",
  compatibilityDate: "2026-12-20",
  compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
  durableObjects: { ORDERS: {className: "CheckoutOrder", useSQLite: true} },
  bindings: {
    ADMIN_API_KEY: "fixture-key", ADMIN_PASSWORD: "fixture-password",
    QPAY_USERNAME: "merchant", QPAY_PASSWORD: "fixture", QPAY_INVOICE_CODE: "fixture",
  },
  outboundService: async request => {
    const url = new URL(request.url);
    const body = request.method === "POST" ? await request.json() : {};
    if (url.hostname === "merchant.qpay.mn") {
      if (url.pathname === "/v2/auth/token") return Response.json({access_token:"mock"});
      assert.equal(request.headers.get("Authorization"), "Bearer mock");
      if (url.pathname === "/v2/invoice") {
        const invoice_id = "bill" + ++serial;
        invoices.set(invoice_id,body);
        return Response.json({invoice_id,qr_text:"TEST-QR",urls:[]});
      }
      if (url.pathname === "/v2/payment/check") {
        const bill = invoices.get(body.object_id);
        return Response.json({paid_amount:bill.amount,rows:[{
          payment_amount:String(bill.amount),payment_currency:"MNT",
          payment_status:"PAID",payment_id:"payment-"+body.object_id,...bill.override,
        }]});
      }
    }
    if (url.hostname === "rainydive-license-api.ssboroostore.workers.dev" && url.pathname === "/v1/admin/licenses") {
      assert.equal(request.headers.get("X-Admin-Key"),"fixture-key");
      if (request.method === "GET") return Response.json({ok:true,licenses:issued.filter(l=>l.product===url.searchParams.get("product")).map(l=>({...l,active_devices:1,notes:l.notes||"private"}))});
      assert.ok(body.days > 0);
      const license = {...body,license_key:"RAINY-TEST-ONLY-0001",expires_at:Math.floor(Date.now()/1000)+body.days*86400};
      issued.push(license);
      if (body.customer_email === "lost@example.org") return new Response("Lost",{status:502});
      return Response.json({ok:true,license});
    }
    return new Response("Unexpected outbound request",{status:500});
  },
}));
const post = (path, data) => mf.dispatchFetch(origin + path, {
  method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify(data)
});
const create = async(planId,periodId,email="test@example.org") => {
  const res=await post("/api/qpay/invoice",{planId,periodId,email,amount:1});
  const data=await res.json();
  assert.equal(res.status,200,JSON.stringify(data));
  assert.ok(data.qrImage.startsWith("data:image/png"));
  return { invoiceId:data.invoiceId, claim:data.claim };
};
const check = data => post("/api/qpay/check",data);
try {
  assert.equal((await post("/api/admin/licenses",{password:"invalid"})).status,401);
  assert.equal((await post("/api/admin/licenses",{password:"fixture-password",customer_name:"Test",
    product:"rainy-lens",plan:"1m",request_id:crypto.randomUUID()})).status,201);
  const admin = (action,cookie="")=>mf.dispatchFetch(origin+"/api/admin/licenses",{
    method:"POST",headers:{"Content-Type":"application/json",cookie},body:JSON.stringify({action})
  });
  assert.equal((await admin("list")).status,401);
  const login=await post("/api/admin/licenses",{action:"login",password:"fixture-password"});
  assert.equal(login.status,200);
  const header=login.headers.get("set-cookie");
  assert.match(header,/HttpOnly/i);
  assert.match(header,/Secure/i);
  const cookie=header.split(";")[0];
  assert.equal((await admin("list",cookie+"x")).status,401);
  const list=await admin("list",cookie);
  assert.equal(list.status,200);
  const result=await list.json();
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].devices,1);
  assert.ok(!JSON.stringify(result).includes("private"));
  const logout=await admin("logout",cookie);
  assert.match(logout.headers.get("set-cookie"),/Max-Age=0/i);
  assert.equal((await post("/api/qpay/check",{demoConfirm:true})).status,403);
  for (const planId of ["lens","dive"]) for (const period of ["1m","6m","1y"]) {
    const receipt=await create(planId,period);
    const bill=invoices.get("bill"+serial);
    assert.ok(bill.amount>1);
    const before=issued.length;
    assert.equal((await check({...receipt,claim:crypto.randomUUID()})).status,404);
    const [notify, a,b]=await Promise.all([mf.dispatchFetch(bill.callback_url),check(receipt),check(receipt)]);
    assert.equal(notify.status,200);
    assert.equal((await notify.text()).includes("RAINY-"),false);
    assert.equal((await a.json()).paid,true);
    assert.equal((await b.json()).licenseKey,issued.at(-1).license_key);
    assert.equal(issued.length,before+1);
    assert.equal(issued.at(-1).product,planId==="lens"?"rainy-lens":"rainydive");
    assert.equal(issued.at(-1).plan,period);
  }
  for (const override of [{payment_status:"FAILED"},{payment_amount:1},{payment_currency:"USD"},{invoice_id:"other"}]) {
    const receipt=await create("dive","1m");
    invoices.get("bill"+serial).override=override;
    const before=issued.length;
    assert.equal((await (await check({...receipt,demoConfirm:true})).json()).paid,false);
    assert.equal(issued.length,before);
  }
  const lost=await create("lens","1m","lost@example.org");
  assert.equal((await (await check(lost)).json()).status,"issuing");
  const count=issued.length;
  await new Promise(resolve=>setTimeout(resolve,4200));
  assert.equal((await (await check(lost)).json()).paid,true);
  assert.equal(issued.length,count);
  console.log("PASS: admin, six plans, duplicate callbacks, denied claims, unpaid orders, lost response recovery");
} finally { await mf.dispose(); }
