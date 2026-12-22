import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";
import { getCartItems, MAX_QUANTITY, readCart, setQuantity } from "./scripts/cart-state.mjs";
import { getTryOn } from "./scripts/try-on-state.mjs";
import { validateCheckout } from "./scripts/checkout-validation.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.CLOCK_SHOP_PORT || 8134);
const dbPath = process.env.CLOCK_SHOP_DB || join(tmpdir(), "clock-shop-stage11", "accounts.sqlite");
await mkdir(dirname(dbPath), { recursive: true });
const database = new DatabaseSync(dbPath);
database.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, digest TEXT NOT NULL, cart TEXT NOT NULL DEFAULT '[]');
  CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
`);
const watches = JSON.parse(await readFile(join(root,"data","watches.json"), "utf8"));
const scryptAsync = promisify(scrypt);
const sessionAge = 60 * 60 * 24 * 7;
const mime = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".mjs":"text/javascript; charset=utf-8", ".json":"application/json", ".webp":"image/webp", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml", ".glb":"model/gltf-binary", ".txt":"text/plain; charset=utf-8" };
const allowedHosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
const attempts = new Map();

function json(response, status, value, headers = {}) {
  response.writeHead(status, {"Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", ...headers});
  response.end(JSON.stringify(value));
}

function error(response, status, message) {
  json(response, status, {error:message});
}

async function body(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers["content-type"] ?? "")) return null;
  request.setEncoding("utf8");
  let content = "";
  for await (const chunk of request) {
    content += chunk;
    if (content.length > 24000) return null;
  }
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function signature(token) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionDigest(request) {
  const match = /(?:^|;\s*)clock_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie ?? "");
  return match ? signature(match[1]) : null;
}

function account(request) {
  const session = sessionDigest(request);
  return session && database.prepare("SELECT accounts.* FROM accounts JOIN sessions ON accounts.id = sessions.account WHERE sessions.digest = ? AND sessions.expires > ?").get(session, Date.now());
}

function cookie(value, maxAge) {
  return `clock_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}

function signIn(request, response, user) {
  const previous = sessionDigest(request);
  if (previous) database.prepare("DELETE FROM sessions WHERE digest = ?").run(previous);
  database.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
  const token = randomBytes(32).toString("hex");
  database.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(signature(token), user.id, Date.now()+sessionAge*1000);
  json(response,200,{email:user.email},{"Set-Cookie":cookie(token,sessionAge)});
}

function mayTry(request) {
  const key=request.socket.remoteAddress;
  const now=Date.now();
  let interval=attempts.get(key);
  if (!interval || interval.end <= now) {
    interval={count:0,end:now+5*60*1000};
    attempts.set(key,interval);
  }
  return interval.count++ < 15;
}

async function credentials(request,response,action) {
  if (!mayTry(request)) return error(response,429,"Слишком много попыток. Попробуйте через несколько минут.");
  const input = await body(request);
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = input?.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" || password.length < 10 || password.length > 128) {
    return error(response,400,"Укажите корректный email и пароль длиной от 10 до 128 символов.");
  }
  const lookup = database.prepare("SELECT * FROM accounts WHERE email = ?");
  const existing = lookup.get(email);
  const salt = action === "register" ? randomBytes(16).toString("hex") : existing?.salt ?? "0".repeat(32);
  const digest = await scryptAsync(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
  if (action === "register") {
    const inserted = database.prepare("INSERT OR IGNORE INTO accounts(email,salt,digest) VALUES(?,?,?)").run(email,salt,digest.toString("hex"));
    if (!inserted.changes) return error(response,409,"Аккаунт уже существует. Войдите с этим email.");
    return signIn(request,response,lookup.get(email));
  }
  if (!timingSafeEqual(digest,Buffer.from(existing?.digest ?? "0".repeat(128),"hex")) || !existing) {
    return error(response,401,"Проверьте email и пароль.");
  }
  return signIn(request,response,existing);
}

function cartEntries(user) {
  return readCart({getItem:()=>user.cart},watches);
}

async function writeCart(request,response) {
  const input = await body(request);
  const user = account(request);
  if (!user) return error(response,401,"Войдите, чтобы пользоваться корзиной.");
  const watch = watches.find(({id})=>id===input?.id);
  if (!watch || !["add","set"].includes(input?.action)) return error(response,400,"Проверьте позицию корзины.");
  const options = getTryOn(watch);
  const strapId = input.strapId === undefined ? options?.defaultStrap : input.strapId;
  if (options ? !options.straps.some(({id})=>id===strapId) : strapId !== undefined) {
    return error(response,400,"Такой ремешок недоступен.");
  }
  const entries = cartEntries(user);
  const count = entries.find((entry)=>entry.id===watch.id && entry.strapId===strapId)?.quantity ?? 0;
  const quantity = input.action==="add" ? count+1 : input.quantity;
  if (!Number.isInteger(quantity) || quantity<0 || quantity>MAX_QUANTITY) return error(response,400,`Допустимое количество от 0 до ${MAX_QUANTITY}.`);
  const updated = setQuantity(entries,watch.id,quantity,strapId);
  database.prepare("UPDATE accounts SET cart=? WHERE id=?").run(JSON.stringify(updated),user.id);
  json(response,200,{entries:updated});
}

async function order(request,response) {
  const input=await body(request);
  const user=account(request);
  if (!user) return error(response,401,"Войдите, чтобы оформить заказ.");
  if (Object.keys(validateCheckout(input?.details ?? {})).length) return error(response,400,"Проверьте данные для заказа.");
  const entries=cartEntries(user);
  if (JSON.stringify(input?.entries)!==JSON.stringify(entries)) return error(response,409,"Корзина изменилась. Проверьте состав и подтвердите заказ ещё раз.");
  if (!getCartItems(entries,watches).length) return error(response,400,"В корзине нет товаров.");
  database.prepare("UPDATE accounts SET cart='[]' WHERE id=?").run(user.id);
  json(response,200,{number:`CS-${randomBytes(5).toString("hex").toUpperCase()}`});
}

async function handle(request,response) {
  response.setHeader("X-Content-Type-Options","nosniff");
  const host=request.headers.host;
  if (!allowedHosts.has(host)) return error(response,400,"Неизвестный адрес.");
  const origin=`http://${host}`;
  if (request.method==="POST" && request.headers.origin!==origin) return error(response,403,"Запрос отклонён.");
  const url = new URL(request.url,origin);
  const path = url.pathname;
  if (request.method==="GET" && path==="/api/session") return json(response,200,{email:account(request)?.email ?? null});
  if (request.method==="POST" && (path==="/api/login" || path==="/api/register")) return credentials(request,response,path.slice(5));
  if (request.method==="POST" && path==="/api/logout") {
    const digest=sessionDigest(request);
    if (digest) database.prepare("DELETE FROM sessions WHERE digest=?").run(digest);
    return json(response,200,{email:null},{"Set-Cookie":cookie("",0)});
  }
  if (path==="/api/cart" && request.method==="GET") {
    const user=account(request);
    return user ? json(response,200,{entries:cartEntries(user)}) : error(response,401,"Войдите, чтобы открыть корзину.");
  }
  if (path==="/api/cart" && request.method==="POST") return writeCart(request,response);
  if (path==="/api/order" && request.method==="POST") return order(request,response);
  if (!["GET","HEAD"].includes(request.method)) return error(response,405,"Метод недоступен.");
  const file=path==="/" ? "/index.html" : path;
  const extension=extname(file);
  if (!Object.hasOwn(mime,extension) || !/^\/(?:[a-z-]+\.html|(?:assets|data|scripts|styles)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.[a-z]+)$/.test(file)) {
    return error(response,404,"Страница не найдена.");
  }
  try {
    const data=await readFile(join(root,file));
    response.writeHead(200,{"Content-Type":mime[extension],"Cache-Control":"no-cache"});
    response.end(request.method==="HEAD" ? undefined : data);
  } catch {
    error(response,404,"Страница не найдена.");
  }
}

createServer((request,response)=>{
  handle(request,response).catch(()=>{
    if (!response.headersSent) error(response,500,"Не удалось обработать запрос.");
    else response.end();
  });
}).listen(port,"127.0.0.1",()=>console.log(`Clock Shop · http://localhost:${port}/`));
