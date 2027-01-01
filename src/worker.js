import {handleBulkSeo} from '../bulk-seo-service.mjs';
import {normalizeListingOptions,resolveListingSelection} from '../listing-options.mjs';
// SECURITY (2026-11-25) — response headers.
// Every API response (via json()) and every static-asset response (via
// withSecurityHeaders()) carries these headers.
// CSP NOTE: script-src / style-src keep 'unsafe-inline' because the
// storefront still relies on inline <script> blocks and inline event
// handlers (see SECURITY-SETUP.md). Tightening that requires moving all
// inline JS/CSS out of the HTML pages first — a separate job, not this one.
// Until then the CSP still blocks framing, plugins, and off-origin loads
// other than images/fonts (Google Fonts + Drive thumbnails are allowlisted).
const SECURITY_HEADERS = {
  // Ask browsers to discard any cached HTTP/3 alternative route. This avoids
  // recurring ERR_QUIC_PROTOCOL_ERROR when an ISP/edge QUIC path is unstable.
  'Alt-Svc': 'clear',
  'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' https://connect.facebook.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://connect.facebook.net https://www.facebook.com; media-src 'self' data:",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
};

// Meta Pixel: installed on storefront pages only (never admin/API pages).
const META_PIXEL_ID = '1753123119544837';
const seoSlug = value => String(value || '').toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const META_PIXEL = `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)
}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${META_PIXEL_ID}');fbq('track','PageView');
</script>
<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1" /></noscript>
<!-- End Meta Pixel Code -->`;
const META_EVENTS = `<script id="giftwala-meta-events">(function(){if(!window.fbq)return;var sent={};function t(n,p){try{window.fbq('track',n,p||{})}catch(e){}}function items(){try{return JSON.parse(localStorage.getItem('giftwala_checkout_cart')||'[]')}catch(e){return []}}function total(list){return (list||items()).reduce(function(s,x){return s+Number(x.salePrice||x.price||0)*Number(x.qty||1)},0)}function productData(){var q=new URLSearchParams(location.search),sku=window.GW_PRODUCT_SKU||q.get('id')||q.get('sku')||'',name=(document.querySelector('.details h1,h1#pvName')||{}).textContent||'',priceText=(document.querySelector('.details .price,#pvNow')||{}).textContent||'',value=Number((priceText.match(/[0-9][0-9,]*/)||['0'])[0].replace(/,/g,''))||0;return {sku:sku,name:name.trim(),value:value}}function fireView(){if(sent.view)return;var p=productData();if(!p.sku||!p.name||!p.value)return;sent.view=1;t('ViewContent',{content_ids:[p.sku],content_name:p.name||p.sku,content_type:'product',value:p.value,currency:'PKR'})}function fireCheckout(){if(sent.checkout)return;var list=items();if(!list.length)return;sent.checkout=1;t('InitiateCheckout',{content_ids:list.map(function(x){return x.sku||x.id||''}).filter(Boolean),content_type:'product',value:total(list),currency:'PKR'})}document.addEventListener('DOMContentLoaded',function(){var path=location.pathname;if(path==='/product.html'||path.indexOf('/product/')===0){fireView()}if(path==='/checkout.html'){fireCheckout()}var mo=new MutationObserver(function(){if(path==='/product.html'||path.indexOf('/product/')===0)fireView();if(path==='/checkout.html')fireCheckout()});mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true})});document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#add,[data-add-to-cart],.mobile-add-cart');if(b&&!b.dataset.metaTracked){b.dataset.metaTracked='1';t('AddToCart',{content_type:'product',currency:'PKR'})}});var seen=false;new MutationObserver(function(){if(seen)return;if(document.querySelector('.order-success-modal,[id="coSuccess"]:not([hidden])')){seen=true;t('Purchase',{value:total(),currency:'PKR'})}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','style']})})();</script>`;

function injectMetaPixel(html, pathname = '/', settings = {}) {
  if (pathname.startsWith('/admin')) return html;
  if (html.includes('id="giftwala-meta-events"')) return html;
  const pixelId = /^\d{8,20}$/.test(settings.meta_pixel_id || '') ? settings.meta_pixel_id : META_PIXEL_ID;
  const pixel = html.includes(pixelId) ? '' : META_PIXEL.replaceAll(META_PIXEL_ID,pixelId);
  return html.replace(/<\/head>/i, `${pixel}\n${META_EVENTS}\n</head>`);
}

// Keep social previews and crawl directives consistent on every storefront page.
function injectSeoMeta(html, pathname = '/') {
  if (pathname.startsWith('/admin') || pathname.endsWith('.xml') || pathname.endsWith('.txt')) return html;
  const page = pathname.split('/').pop() || 'index.html';
  const titles = {
    '/': 'Personalised Gifts in Pakistan | Gift Boxes & Custom Gifts — GiftWALA',
    '/index.html': 'Personalised Gifts in Pakistan | Gift Boxes & Custom Gifts — GiftWALA',
    '/about.html': 'About GiftWALA | Personalised Gifts in Pakistan',
    '/categories.html': 'Gift Categories | Personalised Gifts in Pakistan — GiftWALA',
    '/contact.html': 'Contact GiftWALA | Personalised Gifts in Pakistan',
    '/delivery-returns.html': 'Delivery & Returns | GiftWALA Pakistan',
    '/how-it-works.html': 'How GiftWALA Works | Personalised Gifts in Pakistan',
    '/reviews.html': 'GiftWALA Reviews | Customer Reviews in Pakistan',
    '/faq.html': 'GiftWALA FAQs | Delivery, Orders & Personalised Gifts',
    '/terms.html': 'Terms & Conditions | GiftWALA',
    '/privacy.html': 'Privacy Policy | GiftWALA'
  };
  const title = titles[pathname] || titles[`/${page}`];
  const utility = ['/cart.html', '/checkout.html', '/wishlist.html', '/order-status.html'].includes(pathname);
  // Storefront always opens in the light theme, independent of the visitor's
  // OS/browser preference or an older saved dark-theme value.
  let out = html.replace(/<script>try\{var __gwT=localStorage\.getItem\('giftwala-theme'\);document\.documentElement\.setAttribute\('data-theme',__gwT\|\(window\.matchMedia&&matchMedia\('\(prefers-color-scheme: light\)'\)\.matches\?'light':'dark'\)\)\}catch\(__gwE\)\{document\.documentElement\.setAttribute\('data-theme','dark'\)\}<\/script>/g, '<script>document.documentElement.setAttribute("data-theme","light");try{localStorage.setItem("giftwala-theme","light")}catch(e){}</script>');
  out = out.replace(/(<html\b[^>]*\bdata-theme=["'])dark(["'])/i, '$1light$2');
  if (title) out = out.replace(/<title>[^<]*<\/title>/i, `<title>${title}</title>`);
  const fallbackDescription = 'Shop personalised gifts, custom gift boxes and accessories in Pakistan from GiftWALA. Nationwide delivery and WhatsApp order confirmation.';
  if (!/<meta[^>]+name=["']description["']/i.test(out)) out = out.replace(/<\/head>/i, `<meta name="description" content="${fallbackDescription}">\n</head>`);
  if (utility && !/<meta[^>]+name=["']robots["']/i.test(out)) {
    out = out.replace(/<meta[^>]+name=["']description["'][^>]*>/i, '$&<meta name="robots" content="noindex,follow">');
  }
  const canonical = `https://giftwalapk.store${pathname === '/index.html' ? '/' : pathname}`;
  if (!/<link[^>]+rel=["']canonical["']/i.test(out)) out = out.replace(/<\/head>/i, `<link rel="canonical" href="${canonical}">\n</head>`);
  if (!/<meta[^>]+property=["']og:title["']/i.test(out)) out = out.replace(/<\/head>/i, `<meta property="og:type" content="website"><meta property="og:site_name" content="GiftWALA"><meta property="og:title" content="${title || 'GiftWALA — Personalised Gifts in Pakistan'}"><meta property="og:description" content="${fallbackDescription}"><meta property="og:url" content="${canonical}"><meta property="og:locale" content="en_PK"><meta property="og:image" content="https://giftwalapk.store/assets/brand/giftwala-logo-original.png"><meta property="og:image:alt" content="GiftWALA personalised gifts in Pakistan"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title || 'GiftWALA — Personalised Gifts in Pakistan'}"><meta name="twitter:description" content="${fallbackDescription}"><meta name="twitter:url" content="${canonical}"><meta name="twitter:image" content="https://giftwalapk.store/assets/brand/giftwala-logo-original.png">\n</head>`);
  if (!/<meta[^>]+name=["']author["']/i.test(out)) out = out.replace(/<\/head>/i, `<meta name="author" content="GiftWALA"><meta name="theme-color" content="#0B0906">\n</head>`);
  if (title && !out.includes('id="giftwala-site-schema"')) out = out.replace(/<\/head>/i, `<script type="application/ld+json" id="giftwala-site-schema">${JSON.stringify({"@context":"https://schema.org","@type":"Organization","name":"GiftWALA","url":"https://giftwalapk.store/","logo":"https://giftwalapk.store/assets/brand/giftwala-logo-original.png","sameAs":["https://www.instagram.com/gift_walaofficial"]})}</script>\n</head>`);
  return out;
}

// SECURITY (2026-11-25): re-wrap any Response (e.g. static assets from
// env.ASSETS.fetch) with the security headers, keeping status/body intact.
function withSecurityHeaders(res) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

const json = (data, status = 200, extraHeaders = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'content-type': 'application/json;charset=UTF-8',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'Content-Type, Authorization',
    ...SECURITY_HEADERS,
    ...extraHeaders
  }
});
const emailEsc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const body = async req => {
  try { return await req.json(); }
  catch { return {}; }
};

const token = req => String(req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');

const imageDataPattern = /^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/]+={0,2})$/i;
function imageResponse(data) {
  const match = imageDataPattern.exec(data || '');
  if (!match) return json({ message: 'Image not found' }, 404);
  let bytes;
  try { bytes = Uint8Array.from(atob(match[2]), char => char.charCodeAt(0)); }
  catch { return json({ message: 'Invalid image data' }, 422); }
  return new Response(bytes, {
    headers: { 'content-type': match[1], 'cache-control': 'no-cache' }
  });
}

const cleanText = v => String(v ?? '').replace(/â€"|â€"|â€œ|â€|Â|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------------------
// SECURITY (2026-11-25) — input sanitising / validation helpers.
// Strategy: sanitise on WRITE (strip HTML tags + stray < > from anything a
// visitor or admin types, so the DB only ever holds plain text), and escape
// on RENDER in the frontend (see reviews-ui.js / script.js /
// product-gallery.js). The API returns JSON, so it must NOT HTML-escape on
// output — that would double-escape once the frontend escapes too.
// ---------------------------------------------------------------------------
const MAX_JSON_BYTES = 8 * 1024 * 1024; // uploads allow 7 MB base64 + overhead

// Strip HTML tags and any leftover < > (catches "<<script>" style smuggling),
// drop control characters (keeps tab/newline), trim, enforce a max length.
const sanitizeText = (v, max = 500) => {
  let s = String(v ?? '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '');
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return s.length > max ? s.slice(0, max) : s;
};

// Image URLs: allow site-relative paths, http(s) URLs, data:image base64 and
// bare filenames. Reject javascript:/vbscript:/data:text/html schemes and
// values containing quote/angle characters (attribute break-out).
const sanitizeImageUrl = (v, max = 2000) => {
  const s = String(v ?? '').trim();
  if (s.startsWith('data:image/')) return s.length <= 1_500_000 && imageDataPattern.test(s) ? s : '';
  if (!s || s.length > max) return '';
  if (/^\s*(javascript|vbscript|data:text\/html)\s*:/i.test(s)) return '';
  if (/["'<>]/.test(s)) return '';
  return s;
};

const asObject = b => (b && typeof b === 'object' && !Array.isArray(b) ? b : null);
const validInt = (v, min, max) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const validNum = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
// SKUs in this store look like GW-GB-001: letters/digits/dot/dash/underscore.
const validSku = v => {
  const s = sanitizeText(v, 100);
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s) ? s : null;
};


const productOut = p => {
  if (!p) return p;
  let images = [], sizes = [];
  const regularPrice = Number(p.price || 0);
  const rawSalePrice = Number(p.sale_price || 0);
  // A sale price must be lower than the regular price. Older/imported rows
  // sometimes had these two values reversed; never display that backwards.
  const salePrice = rawSalePrice > 0 && rawSalePrice < regularPrice ? rawSalePrice : null;
  try { images = JSON.parse(p.images || '[]'); } catch { images = p.images ? [String(p.images)] : []; }
  try { sizes = JSON.parse(p.sizes || '[]'); } catch { sizes = []; }
  return {
    ...p,
    name: cleanText(p.name),
    description: cleanText(p.description),
    price: regularPrice,
    salePrice,
    imageUrl: sanitizeImageUrl(p.image_url),
    cardImage: sanitizeImageUrl(p.card_image_url),
    images,
    sizes,
    createdAt: p.created_at
  };
};

const productIdLookup = 'COALESCE((SELECT id FROM products WHERE id=?), (SELECT id FROM products WHERE sku=?))';
const VALID_ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
// Payment methods exactly as checkout.html offers them. Anything else is rejected.
const VALID_PAYMENT_METHODS = ['Cash on Delivery', 'Easypaisa - 15% off prepaid', 'JazzCash - 15% off prepaid', 'Bank Transfer - 15% off prepaid'];
/* ROUND 20 (G11): accept 03xxxxxxxxx and +92 3xxxxxxxxx, normalise to
   +92 form. Validates digit count 10 (03...) or 12 (92...), and that
   the mobile starts with 03 / 923. */
function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/[^\d+]/g, '');
  if (/^\+?92[0-9]{10}$/.test(digits)) return '+92' + digits.replace(/^\+?92/, '');
  if (/^03[0-9]{9}$/.test(digits)) return '+92' + digits.slice(1);
  return null;
}

// SECURITY (2026-11-25) — rate limits (per IP, in-memory).
// Limits: 5 reviews / 24h (unchanged from before), 10 orders / hour,
// 5 failed admin logins / 15 min. The store is a plain Map, so limits are
// approximate: they reset when the Worker isolate restarts / is evicted,
// and each isolate tracks its own counts. That is acceptable for abuse
// throttling here; a D1-backed limiter would be needed for exact global
// counts, and would cost a DB write on every public POST.
const REVIEW_RATE_LIMIT = 5, REVIEW_WINDOW_MS = 86400000; // 5 / 24h
const ORDER_RATE_LIMIT = 10, ORDER_WINDOW_MS = 3600000;   // 10 / hour
const LOGIN_RATE_LIMIT = 5, LOGIN_WINDOW_MS = 900000;      // 5 failures / 15 min
const rateLimitStore = new Map(); // key -> [timestamps]; reset on Worker restart

function pruneRateLimit(key, windowMs, now) {
  const kept = (rateLimitStore.get(key) || []).filter(t => now - t < windowMs);
  if (kept.length) rateLimitStore.set(key, kept);
  else rateLimitStore.delete(key);
  return kept;
}
// Returns true and records the attempt, or false when the limit is hit.
function rateLimitAllow(key, limit, windowMs) {
  const now = Date.now();
  const kept = pruneRateLimit(key, windowMs, now);
  if (kept.length >= limit) return false;
  kept.push(now);
  rateLimitStore.set(key, kept);
  // Opportunistic cleanup so one hot keyspace cannot grow the Map forever.
  if (rateLimitStore.size > 5000) {
    for (const [k, v] of rateLimitStore) {
      if (!v.some(t => now - t < REVIEW_WINDOW_MS)) rateLimitStore.delete(k);
    }
  }
  return true;
}
// Peek without recording (login: only FAILED attempts consume the bucket).
function rateLimitExceeded(key, limit, windowMs) {
  return pruneRateLimit(key, windowMs, Date.now()).length >= limit;
}
function rateLimitRecord(key, windowMs) {
  const now = Date.now();
  const kept = pruneRateLimit(key, windowMs, now);
  kept.push(now);
  rateLimitStore.set(key, kept);
}

// SECURITY (2026-11-25) — admin auth.
// Secrets live ONLY in Cloudflare env/secrets (wrangler secret put) — never
// in code, never in the repo. See SECURITY-SETUP.md.
// Hardened vs the old code:
//  - If ANY of ADMIN_TOKEN / ADMIN_EMAIL / ADMIN_PASSWORD is unset, every
//    admin endpoint returns 401. The old login compared String(env.X),
//    so with an unset secret the literal password "undefined" would match.
//  - Comparisons are constant-time-ish (no early exit on first mismatch).
function adminConfigured(env) {
  return Boolean(env.ADMIN_TOKEN && env.ADMIN_EMAIL && env.ADMIN_PASSWORD);
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function admin(req, env) {
  if (!adminConfigured(env)) return json({ message: 'Admin login required' }, 401);
  const t = token(req);
  if (!t || !timingSafeEqual(t, env.ADMIN_TOKEN)) return json({ message: 'Admin login required' }, 401);
  return null;
}

function getClientIP(req) {
  return req.headers.get('cf-connecting-ip') ||
         req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
         'unknown';
}

const STORE_ORIGIN = 'https://giftwalapk.store';
const productPath = sku => '/product.html?id=' + encodeURIComponent(sku);
const categoryPath = category => '/category/' + seoSlug(category);
// Editable SEO metadata is stored alongside existing builder settings.
const seoKey = (type, id) => 'seo:' + type + ':' + id;
async function readSeo(env, type, id) {
  const row = await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind(seoKey(type, id)).first();
  try { return JSON.parse(row?.value || '{}'); } catch { return {}; }
}
function productSlug(row, meta = {}) {
  return meta.slug || ((seoSlug(row.name) || 'gift') + '-' + (seoSlug(row.sku) || row.id));
}
async function listingOptions(env,id,includeInactive=false) {
  const row = await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind('listing:options:'+id).first();
  let config = {}; try { config = JSON.parse(row?.value || '{}'); } catch {}
  if (!config.variantMode && !includeInactive) return {variants:[],fields:config.fields || [],enabled:!!config.enabled};
  const result = await env.DB.prepare('SELECT * FROM product_variants WHERE product_id=? ORDER BY sku').bind(id).all();
  return {variantMode:!!config.variantMode,enabled:!!config.enabled,fields:config.fields || [],variants:(result.results || [])
    .filter(v=>includeInactive || !!v.active).map(v=>({
      id:v.id,sku:v.sku,price:Number(v.price),comparePrice:Number(v.compare_price),
      stock:Number(v.stock),image:v.image,active:!!v.active,options:JSON.parse(v.options_json || '{}')
    }))};
}
function formatSeoTitle(template, values, fallback) {
  if (!template) return fallback;
  return String(template).replace(/\{(product|category|title)\}/g, (_,key) => values[key] || '').replace(/\s+/g,' ').trim();
}
async function storeSeo(env) {
  const settings=await readSeo(env,'store','settings');
  return {...settings,default_meta_description:settings.default_meta_description||'Shop personalised gifts, gift boxes, photo frames and more from GiftWALA Pakistan.',
    og_image:settings.og_image||'/assets/brand/giftwala-logo-original.png'};
}
function verificationTags(html, settings) {
  const tags = [['google-site-verification',settings.google_verification],['msvalidate.01',settings.bing_verification]]
    .filter(([,v]) => v).map(([name,v]) => `<meta name="${name}" content="${emailEsc(v)}">`).join('');
  return tags ? html.replace('</head>', () => tags + '</head>') : html;
}
async function productSeoIndex(env) {
  const [products, settings] = await Promise.all([
    env.DB.prepare('SELECT id,sku,name FROM products WHERE COALESCE(hidden,0)=0').all(),
    env.DB.prepare("SELECT key,value FROM builder_settings WHERE key LIKE 'seo:product:%'").all()
  ]);
  const map = new Map((settings.results || []).map(r => {
    try { return [r.key.slice('seo:product:'.length), JSON.parse(r.value)]; }
    catch { return [r.key.slice('seo:product:'.length), {}]; }
  }));
  return (products.results || []).map(row => ({...row, meta: map.get(row.id) || {}}));
}
const cleanProductPath = (row, meta) => '/product/' + productSlug(row, meta);
async function categorySeoIndex(env) {
  const [cats, settings] = await Promise.all([
    env.DB.prepare(visibleCategoriesSql).all(),
    env.DB.prepare("SELECT key,value FROM builder_settings WHERE key LIKE 'seo:category:%'").all()
  ]);
  const map = new Map((settings.results || []).map(r => {
    try { return [r.key.slice('seo:category:'.length), JSON.parse(r.value)]; }
    catch { return [r.key.slice('seo:category:'.length), {}]; }
  }));
  return (cats.results || []).map(r => ({...r, meta: map.get(r.name) || {}}));
}
const categorySeoPath = (name, meta = {}) => '/category/' + (meta.slug || seoSlug(name));
const visibleCategoriesSql = `SELECT DISTINCT TRIM(category) AS name FROM products
  WHERE COALESCE(hidden,0)=0 AND TRIM(category) <> '' AND sku <> '' ORDER BY name`;

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function seoHtml(html, method, status = 200) {
  return new Response(method === 'HEAD' ? null : html, {
    status,
    headers: {
      ...SECURITY_HEADERS,
      'content-type': 'text/html; charset=UTF-8',
      'cache-control': 'no-store'
    }
  });
}

function seoUnavailable(message, method, status = 404) {
  const title = emailEsc(message);
  return seoHtml(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title} | GiftWALA</title></head><body><main><h1>${title}</h1><p><a href="/all-shop.html">Browse all gifts</a></p></main></body></html>`, method, status);
}

function seoRedirect(url) {
  return new Response(null, {
    status: 301,
    headers: { ...SECURITY_HEADERS, location: url.href, 'cache-control': 'no-store' }
  });
}

function setSeoHead(html, title, description, canonical) {
  return html
    .replace(/<title>[^<]*<\/title>/i, () => `<title>${emailEsc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/i, () => `<meta name="description" content="${emailEsc(description)}">`)
    .replace(/<meta property="og:title"[^>]*>/i, () => `<meta property="og:title" content="${emailEsc(title)}">`)
    .replace(/<meta property="og:description"[^>]*>/i, () => `<meta property="og:description" content="${emailEsc(description)}">`)
    .replace(/<meta property="og:url"[^>]*>/i, () => `<meta property="og:url" content="${emailEsc(canonical)}">`)
    .replace(/<link rel="canonical"[^>]*>/gi, '')
    .replace(/<\/head>/i, () => `<link rel="canonical" href="${emailEsc(canonical)}">\n</head>`);
}

// Existing pages remain unchanged until an editor saves an override.
const CONTENT_PAGES = [
  ['birthday-gifts-pakistan.html','Birthday Gifts in Pakistan'],
  ['anniversary-gifts-pakistan.html','Anniversary Gifts in Pakistan'],
  ['nikkah-gifts-pakistan.html','Nikkah Gifts in Pakistan'],
  ['gifts-for-her.html','Gifts for Her'], ['gifts-for-him.html','Gifts for Him'],
  ['eid-gifts-pakistan.html','Eid Gifts in Pakistan'],
  ['about.html','About GiftWALA'], ['delivery-returns.html','Delivery & Returns'],
  ['terms.html','Terms'], ['privacy.html','Privacy'], ['faq.html','FAQs']
];
async function pageSettings(env) {
  const {results=[]} = await env.DB.prepare("SELECT key,value FROM builder_settings WHERE key LIKE 'seo:page:%'").all();
  const map = new Map(results.map(r => { try { return [r.key.slice(9),JSON.parse(r.value)]; } catch { return [r.key.slice(9),{}]; } }));
  return CONTENT_PAGES.map(([file,title]) => ({file,title,meta:map.get(file) || {}}));
}
function pagePath(page) { return page.meta.slug ? '/pages/' + page.meta.slug : '/' + page.file; }
function contentParagraphs(value) {
  return String(value || '').split(/\n\s*\n/).filter(Boolean).map(block => {
    const text = block.trim();
    if (text.startsWith('## ')) return '<h2>' + emailEsc(text.slice(3)) + '</h2>';
    if (text.split('\n').every(line => line.startsWith('- ')))
      return '<ul>' + text.split('\n').map(line => '<li>'+emailEsc(line.slice(2))+'</li>').join('') + '</ul>';
    return '<p>' + emailEsc(text).replace(/\n/g,'<br>') + '</p>';
  }).join('');
}
async function serveContentPage(req, env, url, page) {
  const meta = page.meta;
  if (meta.status === 'draft') return seoUnavailable('Page not found', req.method);
  const path = pagePath(page);
  if (url.pathname !== path) return seoRedirect(new URL(path + url.search, STORE_ORIGIN));
  const asset = await env.ASSETS.fetch(new Request(new URL('/' + page.file.replace(/\.html$/, ''), url)));
  if (!asset.ok && page.file !== 'eid-gifts-pakistan.html') return seoUnavailable('Page unavailable', req.method, 503);
  const title = meta.title || page.title;
  const canonical = STORE_ORIGIN + path;
  let html = asset.ok ? await asset.text() : '<!doctype html><html lang="en"><head><title>GiftWALA</title><meta name="description" content=""><meta property="og:title" content=""><meta property="og:description" content=""><meta property="og:url" content=""></head><body><main class="page-shell"></main></body></html>';
  const originalDescription = html.match(/<meta name="description" content="([^"]*)"/i)?.[1];
  html = setSeoHead(html, meta.seo_title || title + ' | GiftWALA', meta.meta_description || originalDescription || title + ' from GiftWALA Pakistan.', canonical);
  if (meta.title) html = html.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, () => '<h1>' + emailEsc(title) + '</h1>');
  if (meta.content || meta.intro_content || meta.products || meta.faqs || !asset.ok) {
    let cards = '';
    const skus = String(meta.products || '').split(',').map(x=>x.trim()).filter(Boolean);
    if (skus.length) {
      const index = await productSeoIndex(env);
      const chosen = skus.map(sku => index.find(p => p.sku === sku)).filter(Boolean);
      for (const p of chosen) {
        const row = await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(p.id).first();
        if (row) cards += categoryProductCards([row],new Map([[p.id,p.meta]]));
      }
    }
    const hero = meta.hero_image ? `<img src="${emailEsc(meta.hero_image)}" alt="${emailEsc(meta.hero_alt || title)}" loading="lazy">` : '';
    const main = `<main class="page-shell"><h1>${emailEsc(title)}</h1>${hero}${contentParagraphs(meta.intro_content)}${contentParagraphs(meta.content)}<div class="page-grid">${cards}</div></main>`;
    if(meta.content || meta.products || !asset.ok) {
      html = html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/i, () => main);
      html = html.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '');
      html = html.replace('</head>', () => breadcrumb([['Home',STORE_ORIGIN+'/'],[title,canonical]]) + '</head>');
    }
    if(meta.intro_content && !meta.content && !meta.products && asset.ok)
      html=html.replace(/(<h1[^>]*>[\s\S]*?<\/h1>)/i,(_,h)=>h+contentParagraphs(meta.intro_content));
    // FAQ schema is regenerated alongside the visible questions.
    html = html.replace('</main>', () => faqMarkup(meta.faqs) + '</main>');
  }
  html = verificationTags(socialOverrides(html,meta),await storeSeo(env));
  html = injectMetaPixel(html,url.pathname,await storeSeo(env));
  if (meta.index_status === 'noindex') html = html.replace('</head>', '<meta name="robots" content="noindex,follow"></head>');
  return seoHtml(html, req.method);
}

function faqContent(value) {
  if(String(value||'').trim().startsWith('[')){
    try{return JSON.parse(value).filter(x=>x&&typeof x.q==='string'&&typeof x.a==='string');}catch{return [];}
  }
  return String(value || '').split('\n').map(line => {
    const cut = line.indexOf('|');
    return cut > 0 ? {q: line.slice(0,cut).trim(), a: line.slice(cut+1).trim()} : null;
  }).filter(x => x && x.q && x.a);
}
function faqMarkup(value) {
  const items = faqContent(value);
  if (!items.length) return '';
  return '<section class="shell seo-faq"><h2>Frequently asked questions</h2>' +
    items.map(({q,a}) => `<details><summary>${emailEsc(q)}</summary><p>${emailEsc(a)}</p></details>`).join('') + '</section>' +
    jsonLd({'@context':'https://schema.org','@type':'FAQPage',mainEntity:items.map(({q,a}) =>
      ({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
}
function listingDetails(meta) {
  return [['Key features',meta.key_features],['Specifications',meta.specifications],['What’s in the box',meta.whats_in_the_box],['Delivery and returns',meta.delivery_returns_note],['Personalisation',meta.personalisation_instructions]].filter(([,v]) => v)
    .map(([label,v]) => `<section class="shell"><h2>${label}</h2><ul>${String(v).split('\n').filter(Boolean).map(x => '<li>'+emailEsc(x)+'</li>').join('')}</ul></section>`).join('');
}
function socialOverrides(html, meta) {
  const values = [['og:title',meta.og_title],['og:description',meta.og_description],['og:image',meta.og_image]];
  for (const [property,value] of values) if (value) {
    const pattern = new RegExp('<meta property="' + property + '"[^>]*>', 'i');
    html = html.replace(pattern, () => `<meta property="${property}" content="${emailEsc(value)}">`);
  }
  return html;
}

function breadcrumb(items) {
  return jsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], index) => ({
      '@type': 'ListItem', position: index + 1, name, item
    }))
  });
}

async function serveProductSeo(req, env, url) {
  const cleanSlug = url.pathname.startsWith('/product/') ? url.pathname.slice('/product/'.length).replace(/\/$/, '') : '';
  const key = url.searchParams.get('id') || url.searchParams.get('sku');
  const index = await productSeoIndex(env);
  const entry = cleanSlug
    ? index.find(r => productSlug(r, r.meta) === cleanSlug || (r.meta.previous_slugs || []).includes(cleanSlug))
    : index.find(r => r.sku === key || r.id === key);
  if (!entry || entry.meta.index_status === 'noindex' && !cleanSlug && !key) return seoUnavailable('Product not found', req.method);
  const row = await env.DB.prepare(`
    SELECT id, sku, name, description, price, sale_price, stock, category,
      CASE WHEN image_url LIKE 'data:image/%' THEN '/api/product-images/' || id ELSE image_url END AS image_url,
      CASE WHEN card_image_url <> '' THEN '/api/product-images/' || id || '/card' ELSE '' END AS card_image_url
    FROM products WHERE id=? AND COALESCE(hidden,0)=0
  `).bind(entry.id).first();
  if (!row) return seoUnavailable('Product not found', req.method);
  const meta = entry.meta;
  if(meta.status==='draft')return seoUnavailable('Product page not found',req.method);
  const path = cleanProductPath(row, meta);
  const canonical = meta.canonical_url || STORE_ORIGIN + path;
  if (url.pathname !== path) {
    const destination = new URL(path, STORE_ORIGIN);
    destination.search = url.search;
    destination.searchParams.delete('id');
    destination.searchParams.delete('sku');
    return seoRedirect(destination);
  }

  // The asset binding serves the HTML file at its extensionless URL under
  // Cloudflare's default HTML handling. The public URL stays /product.html.
  const asset = await env.ASSETS.fetch(new Request(new URL('/product', url)));
  if (!asset.ok) return seoUnavailable('Product page unavailable', req.method, 503);

  const product = productOut(row);
  const store = await storeSeo(env);
  const title = meta.seo_title || formatSeoTitle(store.product_title_template, {product:product.name,category:product.category}, `${product.name} | GiftWALA Pakistan`);
  const description = meta.meta_description || meta.short_description || (product.description || store.default_meta_description || `Shop ${product.name} from GiftWALA in Pakistan.`).slice(0, 160);
  const rawImage = product.cardImage || product.imageUrl;
  const image = rawImage ? new URL(rawImage, STORE_ORIGIN).href : '';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description,
    sku: product.sku,
    category: product.category || 'Personalised Gifts',
    inLanguage: 'en-PK',
    mainEntityOfPage: canonical,
    brand: { '@type': 'Brand', name: meta.brand || 'GiftWALA' },
    offers: {
      '@type': 'Offer',
      url: canonical,
      priceCurrency: 'PKR',
      price: Number(product.salePrice || product.price || 0).toFixed(2),
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'GiftWALA' }
    }
  };
  if (image) schema.image = [image];
  const category = String(product.category || '').trim();
  const trail = [['Home', STORE_ORIGIN + '/']];
  if (seoSlug(category)) { const cm = await readSeo(env, 'category', category); trail.push([category, STORE_ORIGIN + categorySeoPath(category, cm)]); }
  trail.push([product.name, canonical]);

  let html = setSeoHead(await asset.text(), title, description, canonical);
  html = html.replace('</head>', () => `<script>window.GW_PRODUCT_SKU=${JSON.stringify(row.sku).replace(/</g, '\\u003c')};</script>${meta.index_status === 'noindex' ? '<meta name="robots" content="noindex,follow">' : ''}</head>`);
  const visible = `<section class="shell" id="seo-product-content"><p><a href="/">Home</a> / <a href="/category/${seoSlug(category)}">${emailEsc(category)}</a></p><h1>${emailEsc(product.name)}</h1>${image ? `<img width="640" height="640" src="${emailEsc(image)}" alt="${emailEsc(meta.alt_text || product.name)}">` : ''}<p>${emailEsc(meta.short_description || product.description || '')}</p><p>Rs.  ${Number(product.salePrice || product.price).toLocaleString('en-PK')}</p></section>${faqMarkup(meta.faqs)}`;
  html = html.replace('<body', () => '<body').replace(/(<body[^>]*>)/i, (_, tag) => tag + visible);
  html = html.replace('</head>', () => '<style>html.gw-product-ready #seo-product-content{display:none}</style></head>');
  if (image) html = html.replace(/<meta property="og:image"[^>]*>/i, () => `<meta property="og:image" content="${emailEsc(image)}">`);
  html = html.replace(/<\/head>/i, () => `${jsonLd(schema)}${breadcrumb(trail)}</head>`);
  const imageDetails = String(meta.image_details || '').split('\n').map(line => {
    const [alt,caption] = line.split('|'); return {alt:(alt || '').trim(),caption:(caption || '').trim()};
  });
  const imageConfig = JSON.stringify({main:meta.alt_text || product.name,name:product.name,images:imageDetails}).replace(/</g, String.fromCharCode(92) + 'u003c');
  html = html.replace('</head>', () => `<script>window.GW_IMAGE_DETAILS=${imageConfig};
  document.addEventListener('DOMContentLoaded',function(){
    const apply=function(){
      const cfg=window.GW_IMAGE_DETAILS;
      document.querySelectorAll('.hero img,.thumb img').forEach(function(img){
        const thumb=img.closest('.thumb'), i=thumb ? Number(thumb.dataset.i) : 0;
        const d=cfg.images[i] || {};
        img.alt=d.alt || (i===0 ? cfg.main : cfg.name);
        if(d.caption) img.title=d.caption;
      });
    };
    apply(); const app=document.getElementById('app');
    if(app) new MutationObserver(apply).observe(app,{childList:true,subtree:true});
  });</script></head>`);
  let related = '';
  if (meta.related_products) {
    const skus = String(meta.related_products).split(',').map(s=>s.trim()).filter(Boolean).slice(0,12);
    const chosen = index.filter(p => p.id !== row.id && skus.includes(p.sku));
    for (const p of chosen) {
      const r = await env.DB.prepare('SELECT * FROM products WHERE id=? AND COALESCE(hidden,0)=0').bind(p.id).first();
      if (r) related += categoryProductCards([r],new Map([[p.id,p.meta]]));
    }
  }
  const extras = listingDetails(meta) +
    (related ? '<section class="shell"><h2>Related gifts</h2><div class="page-grid">' + related + '</div></section>' : '');
  if (extras) html = html.replace(/<\/body>/i, () => extras + '</body>');
  html = verificationTags(socialOverrides(html, {...meta, og_image:meta.og_image || image || store.og_image}), store);
  return seoHtml(injectMetaPixel(injectSeoMeta(html, url.pathname), url.pathname, store), req.method);
}

function categoryProductCards(rows, metadata = new Map()) {
  const money = value => 'Rs. ' + Number(value || 0).toLocaleString('en-PK');
  return rows.map(row => {
    const product = productOut(row);
    const meta = metadata.get(row.id) || {};
    const sku = emailEsc(product.sku);
    const image = product.cardImage || product.imageUrl;
    const price = product.salePrice || product.price;
    const oldPrice = product.salePrice ? ` <del class="old-price">${money(product.price)}</del>` : '';
    const stock = product.stock > 0 ? '' : ' <span class="out-of-stock">Out of stock</span>';
    return `<article class="product-card" data-product-id="${sku}" data-sku="${sku}">
        ${image ? `<div class="product-image"><img loading="lazy" width="640" height="640" src="${emailEsc(image)}" alt="${emailEsc(meta.alt_text || product.name)}"></div>` : ''}
        <div class="product-info"><h3><a class="product-link" href="${cleanProductPath(row,meta)}">${emailEsc(product.name)}</a></h3><p>${emailEsc(meta.short_description || product.description || 'Thoughtfully selected for you.')}</p><b class="price">${money(price)}${oldPrice}</b>${stock}</div>
    </article>`;
  }).join('\n');
}

async function serveShopSeo(req, env, url) {
  const isCategory = url.pathname.startsWith('/category/');
  const slug = isCategory ? url.pathname.slice('/category/'.length).replace(/\/$/, '').toLowerCase() : '';
  const legacyCategory = url.searchParams.get('category')?.trim();
  if (!isCategory && (!legacyCategory || legacyCategory.toLowerCase() === 'all')) {
    // Use the asset URL internally so the public All Shop page works with
    // the same search and filter query parameters.
    return withSecurityHeaders(await env.ASSETS.fetch(new Request(new URL('/all-shop', url), { method: req.method })));
  }

  const results = await categorySeoIndex(env);
  const category = results.find(({ name, meta }) => isCategory
    ? slug && (categorySeoPath(name, meta) === '/category/' + slug || (meta.previous_slugs || []).includes(slug))
    : name.toLowerCase() === legacyCategory.toLowerCase());
  if (!category || category.meta.status==='draft' || !seoSlug(category.name)) return seoUnavailable('Category not found', req.method);

  const path = categorySeoPath(category.name, category.meta);
  if (url.pathname !== path || url.searchParams.has('category')) {
    const destination = new URL(path, url);
    destination.search = url.search;
    destination.searchParams.delete('category');
    return seoRedirect(destination);
  }

  const [asset, products, seoProducts] = await Promise.all([
    env.ASSETS.fetch(new Request(new URL('/all-shop', url))),
    env.DB.prepare(`
      SELECT id, sku, name, description, price, sale_price, stock,
        CASE WHEN image_url LIKE 'data:image/%' THEN '/api/product-images/' || id ELSE image_url END AS image_url,
        CASE WHEN card_image_url <> '' THEN '/api/product-images/' || id || '/card' ELSE '' END AS card_image_url
      FROM products WHERE COALESCE(hidden,0)=0 AND TRIM(category)=? AND sku<>''
      ORDER BY featured DESC, created_at DESC, sku ASC
    `).bind(category.name).all(),
    productSeoIndex(env)
  ]);
  if (!asset.ok) return seoUnavailable('Shop page unavailable', req.method, 503);
  const rows = products.results || [];
  if (!rows.length) return seoUnavailable('Category not found', req.method);

  const store = await storeSeo(env);
  const title = category.meta.seo_title || formatSeoTitle(store.category_title_template, {category:category.name}, `${category.name} | Shop Online in Pakistan | GiftWALA`);
  const content = category.meta.description ?? (await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind('categoryDescription:' + category.name).first())?.value;
  const intro = category.meta.intro || '';
  const description = category.meta.meta_description || content || store.default_meta_description || `Explore ${category.name.toLowerCase()} from GiftWALA, with delivery across Pakistan.`;
  const canonical = category.meta.canonical_url || STORE_ORIGIN + path;
  const name = emailEsc(category.name);
  const schema = jsonLd({
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: category.name, url: canonical, description
  });
  const trail = breadcrumb([
    ['Home', STORE_ORIGIN + '/'], ['All Shop', STORE_ORIGIN + '/all-shop.html'], [category.name, canonical]
  ]);

  let html = setSeoHead(await asset.text(), title, description, canonical)
    .replace(/<script id="shop-collection-schema"[^>]*>[\s\S]*?<\/script>/i, () => schema + trail)
    .replace('<main class="all-shop">', () => `<main class="all-shop" data-category="${name}">`)
    .replace('id="category-header" style="display:none;"', 'id="category-header"')
    .replace('<h1 id="category-name"></h1>', () => `<h1 id="category-name">${name}</h1>`)
    .replace('<p id="category-desc"></p>', () => `<p id="category-desc">${emailEsc(intro || content || description)}</p>` +
      (intro && content && intro !== content ? `<p class="category-description">${emailEsc(content)}</p>` : ''))
    .replace('<span id="product-count"></span>', () => `<span id="product-count">${rows.length}</span>`)
    .replace('<h1 id="page-title">', '<h1 id="page-title" style="display:none;">')
    .replace('<p>Loading...</p>', () => categoryProductCards(rows,new Map(seoProducts.map(p => [p.id,p.meta]))));
  const banner = category.meta.banner_image ? `<img class="category-banner" src="${emailEsc(category.meta.banner_image)}" alt="${emailEsc(category.meta.banner_alt || category.name)}">` : '';
  if (banner) html = html.replace('</header>', () => banner + '</header>');
  const extras = (category.meta.bottom_content ? `<section class="shell"><p>${emailEsc(category.meta.bottom_content)}</p></section>` : '') + faqMarkup(category.meta.faqs);
  if (extras) html = html.replace(/<\/body>/i, () => extras + '</body>');
  html = verificationTags(socialOverrides(html, {...category.meta, og_image:category.meta.og_image || store.og_image}), store);
  return seoHtml(injectMetaPixel(category.meta.index_status === 'noindex' ? html.replace('</head>', '<meta name="robots" content="noindex,follow"></head>') : html,url.pathname,store), req.method);
}

async function bulkSeoRecords(env,type) {
  if(type==='products')return (await productSeoIndex(env)).map(r=>({id:r.id,sku:r.sku,name:r.name,slug:productSlug(r,r.meta),meta:r.meta,storedMeta:r.meta}));
  if(type==='categories'){
    const [rows,legacy]=await Promise.all([categorySeoIndex(env),env.DB.prepare("SELECT key,value FROM builder_settings WHERE key LIKE 'categoryDescription:%'").all()]);
    const descriptions=new Map((legacy.results||[]).map(x=>[x.key.slice('categoryDescription:'.length),x.value]));
    return rows.map(r=>({id:r.name,name:r.name,slug:r.meta.slug||seoSlug(r.name),storedMeta:r.meta,
      meta:{...r.meta,description:r.meta.description??descriptions.get(r.name)??''}}));
  }
  if(type==='pages')return (await pageSettings(env)).map(p=>({id:p.file,name:p.meta.title||p.title,
    slug:p.meta.slug||p.file.replace(/\.html$/,''),meta:p.meta,storedMeta:p.meta}));
  return [];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // CORS Preflight
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
          'access-control-allow-headers': 'Content-Type, Authorization',
          ...SECURITY_HEADERS
        }
      });
    }

    // SECURITY (2026-11-25): reject oversized JSON bodies before parsing.
    // The image-upload endpoint accepts up to 7 MB of base64, so the cap is
    // 8 MB; every other endpoint is far smaller. A missing Content-Length
    // (chunked upload) cannot be checked up front — see SECURITY-SETUP.md.
    if ((req.method === 'POST' || req.method === 'PATCH') && req.headers.get('content-length')) {
      const len = Number(req.headers.get('content-length'));
      if (Number.isFinite(len) && len > MAX_JSON_BYTES) {
        return json({ message: 'Request body too large' }, 413);
      }
    }

    // Legacy builder data endpoint used by the homepage.
    if (url.pathname === '/server/sheet-products.json' && req.method === 'GET') {
      const r = await env.DB.prepare(
        'SELECT id,name,sku,category,price,sale_price,stock,description,image_url,featured,created_at,sizes FROM (SELECT id,name,sku,category,price,sale_price,stock,description,image_url,featured,created_at,sizes,ROW_NUMBER() OVER (PARTITION BY category ORDER BY featured DESC, created_at DESC, sku ASC) AS category_rank FROM products WHERE (hidden IS NULL OR hidden = 0)) WHERE category_rank=1 ORDER BY featured DESC, created_at DESC, sku ASC'
      ).all();
      return json((r.results || []).map(productOut));
    }

    // Static files — SECURITY (2026-11-25): same security headers as the API.
    if (url.pathname === '/robots.txt' && req.method === 'GET') {
      return new Response('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin.html\nDisallow: /admin-panel\nDisallow: /admin-panel.html\nDisallow: /api/\nDisallow: /cart.html\nDisallow: /checkout.html\nDisallow: /wishlist.html\nSitemap: https://giftwalapk.store/sitemap.xml\n', {headers:{'Content-Type':'text/plain; charset=UTF-8','Cache-Control':'public, max-age=3600'}});
    }
    if (url.pathname === '/merchant-feed.xml' && req.method === 'GET') {
      const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const clean = v => String(v ?? '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
      // Only export products with a real positive price. A zero-price draft must
      // not be sent to Merchant Center because it makes the whole item invalid.
      const r = await env.DB.prepare("SELECT id,sku,name,category,price,sale_price,stock,description,image_url,card_image_url FROM products WHERE COALESCE(hidden,0)=0 AND sku IS NOT NULL AND COALESCE(NULLIF(sale_price,0),price)>0 ORDER BY created_at DESC").all();
      const items = (r.results || []).map(p => {
        const price = Number(p.sale_price || p.price || 0);
        const rawImage = String(p.card_image_url || p.image_url || '');
        // Data URLs are private DB blobs and guessed /assets/products URLs often
        // do not exist. Use the public image API for those records instead.
        const image = rawImage.startsWith('http') ? rawImage : (rawImage.startsWith('data:') ? `https://giftwalapk.store/api/product-images/${encodeURIComponent(p.id)}/card` : (rawImage ? `https://giftwalapk.store${rawImage}` : `https://giftwalapk.store/api/product-images/${encodeURIComponent(p.id)}/card`));
        return `<item><g:id>${esc(p.sku)}</g:id><g:title>${esc(clean(p.name))}</g:title><g:description>${esc(clean(p.description || p.name))}</g:description><g:link>https://giftwalapk.store/product.html?id=${encodeURIComponent(p.sku)}</g:link><g:image_link>${esc(image)}</g:image_link><g:availability>${Number(p.stock || 0) > 0 ? 'in_stock' : 'out_of_stock'}</g:availability><g:condition>new</g:condition><g:price>${price.toFixed(2)} PKR</g:price><g:brand>GiftWALA</g:brand><g:product_type>${esc(clean(p.category || 'Gifts'))}</g:product_type></item>`;
      }).join('');
      const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>GiftWALA Products</title><link>https://giftwalapk.store/</link><description>Personalised gifts in Pakistan</description>${items}</channel></rss>`;
      return new Response(xml, {headers:{'content-type':'application/xml; charset=UTF-8','cache-control':'public, max-age=900',...SECURITY_HEADERS}});
    }
    if ((req.method === 'GET' || req.method === 'HEAD') &&
        (url.pathname.startsWith('/pages/') || CONTENT_PAGES.some(([file]) => url.pathname === '/' + file))) {
      const pages = await pageSettings(env);
      const page = pages.find(p => pagePath(p) === url.pathname || '/' + p.file === url.pathname || (p.meta.previous_slugs || []).some(slug => '/pages/' + slug === url.pathname));
      if (!page) return seoUnavailable('Page not found', req.method);
      // Preserve the original page and its metadata when no override exists.
      if (!Object.keys(page.meta).length && page.file !== 'eid-gifts-pakistan.html') {
        const asset = await env.ASSETS.fetch(new Request(new URL('/' + page.file.replace(/\.html$/, ''),url)));
        if (!asset.ok) return withSecurityHeaders(asset);
        const html = verificationTags(injectSeoMeta(await asset.text(),url.pathname),await storeSeo(env));
        return seoHtml(injectMetaPixel(html,url.pathname,await storeSeo(env)),req.method);
      }
      try { return await serveContentPage(req,env,url,page); }
      catch (e) { console.error('Content page rendering failed',e); return seoUnavailable('Page unavailable',req.method,503); }
    }
    if (url.pathname === '/sitemap-live.xml' && ['GET','HEAD'].includes(req.method))
      return seoRedirect(new URL('/sitemap.xml', STORE_ORIGIN));
    if ((url.pathname === '/sitemap.xml' || url.pathname === '/sitemap-live.xml') && ['GET', 'HEAD'].includes(req.method)) {
      const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');
      const staticUrls = ['', 'all-shop.html', 'categories.html', 'how-it-works.html', 'about.html', 'contact.html', 'reviews.html', 'delivery-returns.html', 'terms.html', 'privacy.html', 'faq.html', 'gift-guides.html', 'gifts-for-him.html', 'gifts-for-her.html', 'personalised-gifts-pakistan.html', 'birthday-gifts-pakistan.html', 'anniversary-gifts-pakistan.html', 'nikkah-gifts-pakistan.html'];
      const [products, categories, pages] = await Promise.all([
        productSeoIndex(env),
        categorySeoIndex(env),
        pageSettings(env)
      ]);
      const contentFiles = new Set(CONTENT_PAGES.map(([file]) => file));
      const urls = new Set(staticUrls.filter(path => !contentFiles.has(path)).map(path => `${STORE_ORIGIN}/${path}`));
      for (const page of pages) if (page.meta.status !== 'draft' && page.meta.index_status !== 'noindex')
        urls.add(STORE_ORIGIN + pagePath(page));
      for (const { name, meta } of categories) if (seoSlug(name) && meta.status!=='draft' && meta.index_status !== 'noindex') urls.add(meta.canonical_url || STORE_ORIGIN + categorySeoPath(name, meta));
      for (const row of products) if (row.sku && row.meta.status!=='draft' && row.meta.index_status !== 'noindex') urls.add(row.meta.canonical_url || STORE_ORIGIN + cleanProductPath(row, row.meta));
      const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(u => `<url><loc>${esc(u)}</loc></url>`).join('')}</urlset>`;
      return new Response(req.method === 'HEAD' ? null : xml, {headers:{'content-type':'application/xml; charset=UTF-8','cache-control':'no-store, no-cache, must-revalidate','cdn-cache-control':'no-store',...SECURITY_HEADERS}});
    }
    if (['GET','HEAD'].includes(req.method) && !url.pathname.startsWith('/api/') && (!url.pathname.includes('.') || url.pathname.endsWith('.html'))) {
      const shortPages={
        '/birthday-gifts':'/birthday-gifts-pakistan.html',
        '/anniversary-gifts':'/anniversary-gifts-pakistan.html',
        '/nikkah-gifts':'/nikkah-gifts-pakistan.html',
        '/eid-gifts':'/eid-gifts-pakistan.html',
        '/for-her':'/gifts-for-her.html','/for-him':'/gifts-for-him.html',
        '/gifts-for-her':'/gifts-for-her.html','/gifts-for-him':'/gifts-for-him.html',
        '/wedding-gifts':'/nikkah-gifts-pakistan.html'
      };
      const target=shortPages[url.pathname.replace(/\/$/,'')];
      if(target) return seoRedirect(new URL(target+url.search,STORE_ORIGIN));
      const redirects=await readSeo(env,'store','redirects');
      const match=(redirects.rules||[]).find(r=>r.from===url.pathname);
      if(match) return new Response(null,{status:match.status===302?302:301,headers:{location:new URL(match.to,STORE_ORIGIN).href,'cache-control':'no-store'}});
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      const isProduct = ['/product.html', '/product', '/product/'].includes(url.pathname) || url.pathname.startsWith('/product/');
      const isShop = ['/all-shop.html', '/all-shop'].includes(url.pathname) || url.pathname.startsWith('/category/');
      if (isProduct || isShop) {
        try {
          return await (isProduct ? serveProductSeo(req, env, url) : serveShopSeo(req, env, url));
        } catch (error) {
          console.error('Storefront SEO route failed:', error);
          return seoUnavailable('Store page temporarily unavailable', req.method, 503);
        }
      }
    }
    if (!url.pathname.startsWith('/api/')) {
      const asset = await env.ASSETS.fetch(req);
      const contentType = asset.headers.get('content-type') || '';
      if (req.method === 'GET' && contentType.includes('text/html') && !url.pathname.startsWith('/admin')) {
        const headers = new Headers(asset.headers);
        headers.set('cache-control', 'no-store');
        return withSecurityHeaders(new Response(injectMetaPixel(verificationTags(injectSeoMeta(await asset.text(), url.pathname), await storeSeo(env)), url.pathname, await storeSeo(env)), {
          status: asset.status, statusText: asset.statusText, headers
        }));
      }
      if (req.method === 'GET' && url.pathname.startsWith('/assets/')) {
        const headers = new Headers(asset.headers);
        headers.set('cache-control', 'public, max-age=604800, stale-while-revalidate=86400');
        return withSecurityHeaders(new Response(asset.body, {status: asset.status, statusText: asset.statusText, headers}));
      }
      return withSecurityHeaders(asset);
    }

    // Database check
    if (!env.DB) return json({ message: 'Database not configured' }, 503);

    // SECURITY (2026-11-25): FIRST admin layer — explicit guard. Every
    // /api/admin/* route except the login itself requires a valid admin
    // token, wherever the route is defined below, so a future route added
    // above the second (choke-point) guard can never slip through
    // unauthenticated. Product create/update/delete/hide and order-status
    // routes are additionally behind that choke-point guard below.
    if (url.pathname.startsWith('/api/admin/') && url.pathname !== '/api/admin/login') {
      const check = await admin(req, env);
      if (check) return check;
    }

    try {
      if (url.pathname === '/api/analytics-settings' && req.method === 'GET' ||
          url.pathname === '/api/admin/analytics-settings' && ['GET','PATCH'].includes(req.method)) {
        const key='analytics:settings';
        if(req.method==='PATCH'){
          const input=asObject(await body(req))||{};
          const ga4=String(input.ga4||'').trim().toUpperCase(),gtm=String(input.gtm||'').trim().toUpperCase();
          const mode=['none','ga4','gtm'].includes(input.mode)?input.mode:'none';
          if((ga4&&!/^G-[A-Z0-9]+$/.test(ga4))||(gtm&&!/^GTM-[A-Z0-9]+$/.test(gtm))||
             (mode==='ga4'&&!ga4)||(mode==='gtm'&&!gtm))return json({message:'Enter a valid measurement or container ID'},400);
          await env.DB.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
            .bind(key,JSON.stringify({mode,ga4,gtm})).run();
          return json({ok:true});
        }
        const row=await env.DB.prepare('SELECT value FROM builder_settings WHERE key=?').bind(key).first();
        return json(JSON.parse(row?.value||'{"mode":"none","ga4":"","gtm":""}'));
      }

      // Health check
      if (url.pathname === '/api/health') {
        return json({ ok: true, service: 'GiftWALA API' });
      }

      // Admin login.
      // SECURITY (2026-11-25): 401 (never 200/500) when the admin secrets
      // are not configured — the old String(env.X) comparison let the
      // literal password "undefined" match an unset ADMIN_PASSWORD. Only
      // FAILED attempts consume the login rate limit, and the failure
      // message never says whether the email or the password was wrong.
      if (url.pathname === '/api/admin/login' && req.method === 'POST') {
        const ip = getClientIP(req);
        const loginKey = `login_${ip}`;
        if (rateLimitExceeded(loginKey, LOGIN_RATE_LIMIT, LOGIN_WINDOW_MS)) {
          return json({ message: 'Too many login attempts. Try again later.' }, 429, { 'Retry-After': '900' });
        }
        const b = asObject(await body(req));
        if (!adminConfigured(env)) return json({ message: 'Admin login is not configured' }, 401);
        const email = typeof b?.email === 'string' ? b.email.trim() : '';
        const password = typeof b?.password === 'string' ? b.password : '';
        if (!email || !password || email.length > 200 || password.length > 200 ||
            !timingSafeEqual(email, env.ADMIN_EMAIL) ||
            !timingSafeEqual(password, env.ADMIN_PASSWORD)) {
          rateLimitRecord(loginKey, LOGIN_WINDOW_MS);
          return json({ message: 'Invalid credentials' }, 401);
        }
        return json({ token: env.ADMIN_TOKEN, email: env.ADMIN_EMAIL });
      }

      // Get single product
      const singleProduct = url.pathname.match(/^\/api\/products\/([^/]+)$/);
      if (singleProduct && req.method === 'GET') {
        const key = decodeURIComponent(singleProduct[1]);
        if (!key || key.length > 200) return json({ message: 'Product not found' }, 404);
        const p = await env.DB.prepare(
          `SELECT * FROM products WHERE id=${productIdLookup} AND COALESCE(hidden,0)=0`
        ).bind(key, key).first();
        return p ? json({...productOut(p),listingOptions:await listingOptions(env,p.id)}) : json({ message: 'Product not found' }, 404);
      }

      // Health check
      if (url.pathname === '/api/health' && req.method === 'GET') {
        try {
          const test = await env.DB.prepare('SELECT COUNT(*) count FROM products').first();
          return json({ ok: true, products: test.count });
        } catch (e) {
          return json({ ok: false, error: String(e) }, 500);
        }
      }

      // Public product detail includes the optional gallery images. The list
      // endpoint intentionally stays lightweight so the storefront loads fast.
      const publicProduct = url.pathname.match(/^\/api\/products\/([^/]+)$/);
      if (publicProduct && req.method === 'GET') {
        const key = decodeURIComponent(publicProduct[1]);
        const r = await env.DB.prepare(
          "SELECT id,name,sku,category,price,sale_price,stock,description,CASE WHEN image_url LIKE 'data:image/%' THEN '/api/product-images/' || id ELSE image_url END AS image_url,CASE WHEN card_image_url <> '' THEN '/api/product-images/' || id || '/card' ELSE '' END AS card_image_url,images,featured,created_at,sizes FROM products WHERE (id=? OR sku=?) AND (hidden IS NULL OR hidden=0) LIMIT 1"
        ).bind(key, key).first();
        return r ? json(productOut(r)) : json({ message: 'Product not found' }, 404);
      }

      // List products (public)
      if (url.pathname === '/api/products' && req.method === 'GET') {
        try {
          const q = url.searchParams.get('category');
          if (q && q.length > 100) return json({ message: 'Invalid category' }, 400);
          const search = url.searchParams.get('search') === '1';
          if (search) {
            const r = await env.DB.prepare(
              "SELECT id,name,sku,category,price,sale_price FROM products WHERE (hidden IS NULL OR hidden = 0) ORDER BY featured DESC, created_at DESC, sku ASC"
            ).all();
            return json((r.results || []).map(p => ({ id:p.id, name:cleanText(p.name), sku:p.sku, category:cleanText(p.category), price:Number(p.price || 0), salePrice:Number(p.sale_price || 0) > 0 && Number(p.sale_price) < Number(p.price) ? Number(p.sale_price) : null })));
          }
          const home = url.searchParams.get('home') === '1';
          const fields = "id,name,sku,category,price,sale_price,stock,description,CASE WHEN image_url LIKE 'data:image/%' THEN '/api/product-images/' || id ELSE image_url END AS image_url,CASE WHEN card_image_url <> '' THEN '/api/product-images/' || id || '/card' ELSE '' END AS card_image_url,featured,created_at,sizes";
          // SAFE-FIX (2026-11-25): public list hides hidden products, orders
          // deterministically (featured DESC, created_at DESC, sku ASC — the
          // sku tie-break stops prices/products shuffling between loads), and
          // the no-param branch returns the FULL list. Previously home and
          // no-param were identical and both capped at 4 per category, so
          // /api/products never returned the full catalogue.
          const visible = "(hidden IS NULL OR hidden = 0)";
          const query = q
            ? `SELECT ${fields} FROM products WHERE category=? AND ${visible} ORDER BY featured DESC, created_at DESC, sku ASC`
            : home
              ? `SELECT ${fields} FROM (SELECT ${fields}, ROW_NUMBER() OVER (PARTITION BY category ORDER BY featured DESC, created_at DESC, sku ASC) AS category_rank FROM products WHERE ${visible}) WHERE category_rank <= 4 ORDER BY featured DESC, created_at DESC, sku ASC`
              : `SELECT ${fields} FROM products WHERE ${visible} ORDER BY featured DESC, created_at DESC, sku ASC`;
          const r = await env.DB.prepare(query).bind(...(q ? [q] : [])).all();
          const results = r.results || [];
          return json(results.length ? results.map(productOut) : []);
        } catch (e) {
          return json({ ok: false, message: String(e.message || e) }, 500);
        }
      }

      // List all products (admin only - includes hidden)
      if (url.pathname === '/api/admin/products' && req.method === 'GET') {
        const check = await admin(req, env);
        if (check) return check;

        const q = url.searchParams.get('category');
        const r = await env.DB.prepare(
          `SELECT id,name,sku,category,price,sale_price,stock,description,
                  CASE WHEN image_url LIKE 'data:image/%' THEN '/api/product-images/' || id ELSE image_url END AS image_url,
                  featured,created_at,sizes,hidden
           FROM products ${q ? 'WHERE category=?' : ''}
           ORDER BY featured DESC, created_at DESC, sku ASC`
        ).bind(...(q ? [q] : [])).all();
        return json(r.results.map(productOut));
      }

      const productImage = url.pathname.match(/^\/api\/product-images\/([^/]+)(\/card)?$/);
      if (productImage && req.method === 'GET') {
        const column = productImage[2] ? 'card_image_url' : 'image_url';
        const row = await env.DB.prepare(`SELECT ${column} AS image FROM products WHERE id=?`)
          .bind(decodeURIComponent(productImage[1])).first();
        return imageResponse(row?.image);
      }

      // List categories
      if (url.pathname === '/api/categories' && req.method === 'GET') {
        const r = await env.DB.prepare(
          'SELECT name FROM categories UNION SELECT DISTINCT category AS name FROM products ORDER BY name'
        ).all();
        return json(r.results.map(x => x.name));
      }

      // Get builder settings
      if (url.pathname === '/api/builder-settings' && req.method === 'GET') {
        const r = await env.DB.prepare('SELECT key,value FROM builder_settings').all();
        const hidden = new Set(['postexApiKey','flashshipApiKey']);
        return json(Object.fromEntries(r.results.filter(x => !hidden.has(x.key)).map(x => [x.key, x.value])));
      }

      // List reviews.
      // SECURITY (2026-11-25): stored values are sanitised on write (see
      // POST below); output is sanitised again here so reviews written
      // before this fix cannot reach the page unescaped either. The
      // frontend still escapes on render — defence in depth, not a substitute.
      // ROUND 21 (2026-11-27): real reviews loop. Public callers see
      // APPROVED reviews only. Admin (valid token + ?all=1) sees every
      // review with its moderation status. `city` comes from migration
      // 0014 and `status` from migration 0012; if either has not been
      // applied yet the query falls back to the columns that exist, so
      // the endpoint never 500s on an older DB.
      if (url.pathname === '/api/reviews' && req.method === 'GET') {
        const wantAll = url.searchParams.get('all') === '1';
        if (wantAll) { const g = await admin(req, env); if (g) return g; }
        const mapRows = (rows, withStatus) => (rows || []).map(x => ({
          id: x.id,
          name: sanitizeText(x.name, 100),
          city: sanitizeText(x.city || '', 80),
          comment: sanitizeText(x.comment, 2000),
          rating: Math.max(1, Math.min(5, Number(x.rating) || 5)),
          createdAt: x.createdAt,
          productId: x.productId,
          productName: sanitizeText(x.productName, 200),
          status: withStatus && ['approved', 'rejected', 'pending'].includes(x.status) ? x.status : (withStatus ? 'pending' : 'approved')
        }));
        const where = wantAll ? '' : " WHERE status='approved'";
        try {
          const r = await env.DB.prepare(
            `SELECT id,name,city,comment,rating,created_at AS createdAt,product_id AS productId,product_name AS productName,status FROM reviews${where} ORDER BY created_at DESC`
          ).all();
          return json(mapRows(r.results, true));
        } catch (e) {
          const itemRows = cleanItems.map(x => `<tr><td style="padding:12px;border-bottom:1px solid #eee"><b>${emailEsc(x.name)}</b><br><span style="color:#777">Qty ${x.quantity}</span></td><td style="padding:12px;border-bottom:1px solid #eee;text-align:right">Rs. ${Number(x.price*x.quantity).toLocaleString('en-PK')}</td></tr>`).join('');
          const emailHtml = `<div style="margin:0;background:#f5f2eb;padding:28px 12px;font-family:Arial,sans-serif;color:#211d17"><div style="max-width:680px;margin:auto;background:#fff;border:1px solid #e5dccb;border-radius:14px;overflow:hidden"><div style="background:#17130e;padding:24px 28px;color:#f4c451"><div style="font-size:22px;font-weight:700">GiftWALA</div><div style="font-size:12px;letter-spacing:2px;color:#d9c9a5">NEW ORDER NOTIFICATION</div></div><div style="padding:24px 28px"><h1 style="font-size:22px;margin:0">Order ${emailEsc(id)}</h1><h2 style="font-size:14px;margin:24px 0 10px;color:#9a7414">CUSTOMER DETAILS</h2><table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:6px 0;color:#777;width:130px">Name</td><td style="padding:6px 0"><b>${emailEsc(custName)}</b></td></tr><tr><td style="padding:6px 0;color:#777">WhatsApp</td><td style="padding:6px 0"><a href="https://wa.me/${emailEsc(String(custPhone).replace(/\\D/g,''))}">${emailEsc(custPhone)}</a></td></tr><tr><td style="padding:6px 0;color:#777">Email</td><td style="padding:6px 0">${emailEsc(custEmail||'-')}</td></tr><tr><td style="padding:6px 0;color:#777">City</td><td style="padding:6px 0">${emailEsc(custCity)}</td></tr><tr><td style="padding:6px 0;color:#777">Address</td><td style="padding:6px 0">${emailEsc(custAddress)}</td></tr></table><h2 style="font-size:14px;margin:24px 0 10px;color:#9a7414">ORDER ITEMS</h2><table style="width:100%;border-collapse:collapse;font-size:14px">${itemRows}</table><div style="margin-top:18px;border-top:1px solid #eee;padding-top:12px;font-size:14px"><p>Subtotal: Rs. ${Number(subtotal).toLocaleString('en-PK')}</p><p>Discount: Rs. ${Number(discount).toLocaleString('en-PK')}</p><p>Delivery: Rs. ${Number(deliveryFee).toLocaleString('en-PK')}</p><p style="border-top:2px solid #dba83d;padding-top:12px;font-size:18px;font-weight:700">Total: Rs. ${Number(total).toLocaleString('en-PK')}</p></div><h2 style="font-size:14px;margin:24px 0 10px;color:#9a7414">PAYMENT & NOTES</h2><p><b>Method:</b> ${emailEsc(paymentMethod)}</p><p><b>Reference:</b> ${emailEsc(paymentReference||'-')}</p><p><b>Notes:</b> ${emailEsc(custMessage||'-')}</p></div><div style="padding:16px 28px;background:#faf8f3;color:#777;font-size:12px">Confirm the design with the customer on WhatsApp before production.</div></div></div>`;
          try {
            // Migration 0014 (city) not applied yet: retry without city.
            const r = await env.DB.prepare(
              `SELECT id,name,comment,rating,created_at AS createdAt,product_id AS productId,product_name AS productName,status FROM reviews${where} ORDER BY created_at DESC`
            ).all();
            return json(mapRows(r.results, true));
          } catch (e2) {
            // Migration 0012 (status) not applied yet: every stored review
            // was public before moderation existed, so treat as approved.
            const r = await env.DB.prepare(
              'SELECT id,name,comment,rating,created_at AS createdAt,product_id AS productId,product_name AS productName FROM reviews ORDER BY created_at DESC'
            ).all();
            return json(mapRows(r.results, false));
          }
        }
      }

      // Create review (with rate limiting).
      // SECURITY (2026-11-25): 5 reviews / IP / 24h (unchanged limit);
      // rating must be a whole number 1-5 (the old code coerced any input,
      // so rating 0 silently became 1); name/comment/product are HTML-
      // stripped and length-capped before storage.
      if (url.pathname === '/api/reviews' && req.method === 'POST') {
        const ip = getClientIP(req);
        if (!rateLimitAllow(`review_${ip}`, REVIEW_RATE_LIMIT, REVIEW_WINDOW_MS)) {
          return json({ message: 'Too many reviews. Try again later.' }, 429, { 'Retry-After': '86400' });
        }

        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const name = sanitizeText(b.name, 100);
        const comment = sanitizeText(b.comment, 2000);
        const rating = validInt(b.rating, 1, 5);
        const productId = sanitizeText(b.productId, 100);
        const productName = sanitizeText(b.productName, 200);
        const city = sanitizeText(b.city, 80);

        if (!name || !comment || rating === null) {
          return json({ message: 'Name, review and a rating from 1 to 5 are required' }, 400);
        }

        // ROUND 21 (2026-11-27): new reviews start as 'pending' — they
        // appear on the storefront only after an admin approves them.
        const id = crypto.randomUUID();
        const inserted = async (withCity, withStatus) => {
          const cols = ['id', 'name', ...(withCity ? ['city'] : []), 'comment', 'rating', 'created_at', 'product_id', 'product_name', ...(withStatus ? ['status'] : [])];
          const vals = [id, name, ...(withCity ? [city] : []), comment, rating, Date.now(), productId || null, productName || null, ...(withStatus ? ['pending'] : [])];
          await env.DB.prepare(
            'INSERT INTO reviews (' + cols.join(',') + ') VALUES (' + vals.map(() => '?').join(',') + ')'
          ).bind(...vals).run();
        };
        try { await inserted(true, true); }
        catch (e) {
          try { await inserted(false, true); }
          catch (e2) { await inserted(false, false); }
        }

        return json({ id, name, city, comment, rating, productId, productName, status: 'pending' }, 201);
      }

      if (url.pathname === '/api/admin/listing-options' && ['GET','PATCH'].includes(req.method)) {
        const input = req.method === 'PATCH' ? asObject(await body(req)) : null;
        const id = input?.id || url.searchParams.get('id');
        const product = id && await env.DB.prepare('SELECT id FROM products WHERE id=?').bind(id).first();
        if (!product) return json({message:'Product not found'},404);
        if (req.method === 'GET') return json(await listingOptions(env,id,true));
        let config; try { config=normalizeListingOptions(input); } catch(e) { return json({message:e.message},400); }
        const prior = await listingOptions(env,id,true);
        const existing = new Map(prior.variants.map(v=>[v.id,v]));
        const bySku = new Map(prior.variants.map(v=>[v.sku,v]));
        const statements = [];
        const retained = new Set();
        for (const v of config.variants) {
          if (v.id && !existing.has(v.id)) return json({message:'Unknown variant'},400);
          const previous = v.id ? existing.get(v.id) : bySku.get(v.sku);
          const variantId = previous?.id || crypto.randomUUID();
          if (retained.has(variantId)) return json({message:'Duplicate variant'},400);
          retained.add(variantId);
          statements.push(env.DB.prepare(`INSERT INTO product_variants
            (id,product_id,sku,options_json,price,compare_price,stock,image,active) VALUES (?,?,?,?,?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET sku=excluded.sku,options_json=excluded.options_json,price=excluded.price,
            compare_price=excluded.compare_price,stock=excluded.stock,image=excluded.image,active=excluded.active`)
            .bind(variantId,id,v.sku,JSON.stringify(v.options),v.price,v.comparePrice,v.stock,v.image,v.active?1:0));
        }
        for (const v of prior.variants) if (!retained.has(v.id))
          statements.push(env.DB.prepare('UPDATE product_variants SET active=0 WHERE id=? AND product_id=?').bind(v.id,id));
        const variantMode = config.variants.length > 0 || prior.variants.length > 0;
        statements.push(env.DB.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
          .bind('listing:options:'+id,JSON.stringify({enabled:config.enabled,fields:config.fields,variantMode})));
        if (variantMode) statements.push(env.DB.prepare('UPDATE products SET stock=(SELECT COALESCE(SUM(stock),0) FROM product_variants WHERE product_id=? AND active=1) WHERE id=?').bind(id,id));
        await env.DB.batch(statements);
        return json({ok:true});
      }

      if (url.pathname === '/api/admin/seo-export' && req.method === 'GET') {
        const [index, data] = await Promise.all([
          productSeoIndex(env),
          env.DB.prepare('SELECT id,price,sale_price,stock,description FROM products WHERE COALESCE(hidden,0)=0').all()
        ]);
        const rows = new Map((data.results || []).map(p => [p.id,p]));
        return json(index.map(p => ({name:p.name,sku:p.sku,slug:productSlug(p,p.meta),
          seo_title:p.meta.seo_title || '',meta_description:p.meta.meta_description || '',
          tags:p.meta.tags || '',alt_text:p.meta.alt_text || '',description:rows.get(p.id)?.description || '',
          price:rows.get(p.id)?.price || 0,stock:rows.get(p.id)?.stock || 0})));
      }
      if (url.pathname === '/api/admin/seo-audit' && req.method === 'GET') {
        const products = await productSeoIndex(env);
        const titles = new Map(), slugs = new Map();
        for (const p of products) {
          const title = String(p.meta.seo_title || '').toLowerCase();
          const slug = productSlug(p,p.meta);
          if (title) titles.set(title,(titles.get(title)||0)+1);
          slugs.set(slug,(slugs.get(slug)||0)+1);
        }
        return json(Object.fromEntries(products.map(p => [p.id,{
          missingTitle:!p.meta.seo_title, missingDescription:!p.meta.meta_description,
          missingAlt:!p.meta.alt_text, missingShort:!p.meta.short_description,
          duplicateTitle:!!p.meta.seo_title && titles.get(p.meta.seo_title.toLowerCase())>1,
          duplicateSlug:slugs.get(productSlug(p,p.meta))>1
        }])));
      }

      if(url.pathname==='/api/admin/bulk-seo' && ['GET','POST'].includes(req.method)){
        const check=await admin(req,env);if(check)return check;
        return handleBulkSeo(req,env,type=>bulkSeoRecords(env,type));
      }
      if (url.pathname === '/api/admin/redirects' && ['GET','PATCH'].includes(req.method)) {
        const check=await admin(req,env); if(check)return check;
        if(req.method==='GET')return json(await readSeo(env,'store','redirects'));
        const input=asObject(await body(req)), rules=Array.isArray(input?.rules)?input.rules:[];
        if(rules.length>500)return json({message:'Too many redirects'},400);
        const clean=[];
        for(const r of rules){
          const from=String(r.from||'').trim(),to=String(r.to||'').trim(),status=Number(r.status);
          if(!/^\/[a-zA-Z0-9/_-]+$/.test(from)||!/^\/[a-zA-Z0-9/_-]+(?:\.html)?$/.test(to)||from===to||![301,302].includes(status)||clean.some(x=>x.from===from))
            return json({message:'Invalid or duplicate redirect'},400);
          clean.push({from,to,status});
        }
        if(clean.some(r=>clean.some(x=>x.from===r.to)))return json({message:'Use direct destinations without redirect chains'},400);
        await env.DB.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
          .bind(seoKey('store','redirects'),JSON.stringify({rules:clean})).run();
        return json({ok:true});
      }
      if (url.pathname === '/api/admin/store-seo' && ['GET','PATCH'].includes(req.method)) {
        const check = await admin(req,env);
        if (check) return check;
        if (req.method === 'GET') return json(await storeSeo(env));
        const input = asObject(await body(req));
        if (!input) return json({message:'Invalid settings'},400);
        const fields = {};
        for (const key of ['product_title_template','category_title_template','default_meta_description',
          'og_image','google_verification','bing_verification','meta_pixel_id'])
          fields[key] = String(input[key] || '').trim().slice(0,1000);
        await env.DB.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
          .bind(seoKey('store','settings'),JSON.stringify(fields)).run();
        return json({ok:true});
      }

      if (url.pathname === '/api/admin/content-pages' && ['GET','PATCH'].includes(req.method)) {
        const check = await admin(req,env);
        if (check) return check;
        const pages = await pageSettings(env);
        if (req.method === 'GET') return json(pages);
        const input = asObject(await body(req));
        const page = pages.find(p => p.file === input?.file);
        if (!page) return json({message:'Page not found'},404);
        const slug = String(input.slug || '').trim();
        if (slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 150))
          return json({message:'Invalid page slug'},400);
        if (slug && pages.some(p => p.file !== page.file && p.meta.slug === slug))
          return json({message:'Page slug already used'},409);
        const meta = {...page.meta};
        for (const [key,max] of Object.entries({title:200,seo_title:200,meta_description:500,slug:150, intro_content:10000,
          content:30000,hero_image:1000,hero_alt:300,products:3000,faqs:6000,og_title:200,og_description:500,og_image:1000}))
          meta[key] = String(input[key] ?? meta[key] ?? '').trim().slice(0,max);
        meta.previous_slugs = [...new Set([...(page.meta.previous_slugs || []), ...(page.meta.slug && page.meta.slug !== slug ? [page.meta.slug] : [])])].filter(s => s !== slug);
        if (slug && pages.some(p => p.file !== page.file && (p.meta.previous_slugs || []).includes(slug)))
          return json({message:'Page slug was previously used'},409);
        meta.status = input.status === 'draft' ? 'draft' : 'published';
        meta.index_status = input.index_status === 'noindex' ? 'noindex' : 'index';
        await env.DB.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
          .bind('seo:page:' + page.file,JSON.stringify(meta)).run();
        return json({ok:true});
      }

      // SEO editor metadata for products and categories.
      if (url.pathname === '/api/admin/seo-fields' && ['GET', 'PATCH'].includes(req.method)) {
        const check = await admin(req, env);
        if (check) return check;
        const input = req.method === 'PATCH' ? asObject(await body(req)) : null;
        const type = input?.type || url.searchParams.get('type');
        const id = input?.id || url.searchParams.get('id');
        if (!['product', 'category'].includes(type) || !id || String(id).length > 200)
          return json({ message: 'Product or category required' }, 400);
        const record = type === 'product'
          ? await env.DB.prepare('SELECT id,sku,name FROM products WHERE id=?').bind(id).first()
          : await env.DB.prepare('SELECT name FROM categories WHERE name=? UNION SELECT DISTINCT category AS name FROM products WHERE category=? LIMIT 1').bind(id,id).first();
        if (!record) return json({ message: 'Listing not found' }, 404);
        const prior = await readSeo(env, type, id);
        const fallback = type === 'product' ? productSlug(record) : seoSlug(record.name);
        const oldSlug = prior.slug || fallback;
        if (req.method === 'GET') return json({...prior, slug: oldSlug});
        if (!input) return json({ message: 'Invalid fields' }, 400);
        const slug = input.slug ? String(input.slug).trim() : oldSlug;
        if (!/^[a-z0-9]+(?:-+[a-z0-9]+)*$/.test(slug) || slug.length > 180)
          return json({ message: 'Use a lowercase URL slug with hyphens' }, 400);
        const entries = type === 'product' ? await productSeoIndex(env) : await categorySeoIndex(env);
        if (entries.some(r => (type === 'product' ? r.id !== id : r.name !== id) &&
          ((type === 'product' ? productSlug(r, r.meta) : (r.meta.slug || seoSlug(r.name))) === slug ||
           (r.meta.previous_slugs || []).includes(slug))))
          return json({ message: 'This URL slug is already in use' }, 409);
        const fields = {...prior};
        for (const [key, max] of Object.entries({seo_title: 200, meta_description: 500, tags: 1000, focus_keyword:300,
          whats_in_the_box:3000, delivery_returns_note:3000, personalisation_instructions:3000,
          og_title: 200, og_description: 500, og_image: 1000, alt_text: 300, image_details: 6000, short_description: 500,
          key_features: 3000, specifications: 3000, faqs: 6000, brand: 100, occasions: 500,
          recipient: 500, related_products: 1000, description: 10000, intro: 5000, bottom_content: 10000,
          banner_image: 1000, banner_alt: 300, card_alt: 300})) {
          fields[key] = String(input[key] ?? prior[key] ?? '').trim().slice(0, max);
        }
        const canonicalInput = String(input.canonical_url ?? prior.canonical_url ?? '').trim();
        if (canonicalInput) {
          let canonical;
          try { canonical = new URL(canonicalInput, STORE_ORIGIN); } catch { return json({ message: 'Invalid canonical URL' }, 400); }
          if (canonical.origin !== STORE_ORIGIN || !['/product/','/category/'].some(p => canonical.pathname.startsWith(p)) || canonical.search || canonical.hash)
            return json({ message: 'Use a clean GiftWALA product or category URL' }, 400);
          fields.canonical_url = canonical.href;
        } else fields.canonical_url = '';
        fields.slug = slug;
        fields.index_status = (input.index_status ?? prior.index_status) === 'noindex' ? 'noindex' : 'index';
        fields.previous_slugs = [...new Set([...(prior.previous_slugs || []), ...(slug !== oldSlug ? [oldSlug] : [])])].filter(s => s !== slug);
        await env.DB.prepare('INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
          .bind(seoKey(type, id), JSON.stringify(fields)).run();
        return json({ok: true, fields});
      }

      // Get category settings
      if (url.pathname === '/api/category-settings' && req.method === 'GET') {
        const r = await env.DB.prepare(
          "SELECT key,value FROM builder_settings WHERE key LIKE 'categoryImage:%'"
        ).all();
        return json(Object.fromEntries(r.results.map(x => [x.key.replace('categoryImage:', ''), x.value])));
      }

      // Get category descriptions
      if (url.pathname === '/api/category-descriptions' && req.method === 'GET') {
        const r = await env.DB.prepare(
          "SELECT key,value FROM builder_settings WHERE key LIKE 'categoryDescription:%'"
        ).all();
        const descriptions = Object.fromEntries(r.results.map(x => [x.key.replace('categoryDescription:', ''), x.value]));
        const seo = await env.DB.prepare("SELECT key,value FROM builder_settings WHERE key LIKE 'seo:category:%'").all();
        for (const row of seo.results || []) {
          const meta = JSON.parse(row.value);
          if (typeof meta.description === 'string') descriptions[row.key.slice('seo:category:'.length)] = meta.description;
        }
        return json(descriptions);
      }

      // Category-level product options (for example frame sizes).
      if (url.pathname === '/api/category-sizes' && req.method === 'GET') {
        const r = await env.DB.prepare(
          "SELECT key,value FROM builder_settings WHERE key LIKE 'categorySizes:%'"
        ).all();
        const out = {};
        for (const x of r.results) {
          try { out[x.key.replace('categorySizes:', '')] = JSON.parse(x.value || '[]'); }
          catch (_) { out[x.key.replace('categorySizes:', '')] = []; }
        }
        return json(out);
      }

      // Create order (WITH PRODUCT VALIDATION).
      // SECURITY (2026-11-25): 10 orders / IP / hour; customer fields are
      // HTML-stripped and length-capped; phone must look like a phone
      // number; email (optional) must look like an email; payment method
      // must be one checkout.html actually offers. Items are REBUILT from
      // the DB — the client-sent name/price are discarded, so a tampered
      // cart can neither rename a product nor change its price (the total
      // already used the DB price; the stored items now do too).
      if (url.pathname === '/api/orders' && req.method === 'POST') {
        const ip = getClientIP(req);
        if (!rateLimitAllow(`order_${ip}`, ORDER_RATE_LIMIT, ORDER_WINDOW_MS)) {
          return json({ message: 'Too many orders. Try again later.' }, 429, { 'Retry-After': '3600' });
        }

        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const customer = asObject(b.customer);
        if (!customer) return json({ message: 'Customer and order details required' }, 400);
        const custName = sanitizeText(customer.name, 100);
        const custPhone = normalizePhone(customer.phone);
        const custEmail = sanitizeText(customer.email, 200);
        const custCity = sanitizeText(customer.city, 80);
        const custAddress = sanitizeText(customer.address, 500);
        const custMessage = sanitizeText(b.message, 500);
        const paymentReference = sanitizeText(b.paymentReference, 100);
        const paymentMethod = b.paymentMethod === undefined || b.paymentMethod === null
          ? 'Cash on Delivery' : sanitizeText(b.paymentMethod, 100);
        if (!custName || !custAddress || !custPhone) {
          return json({ message: 'Please enter your name, a valid Pakistani mobile number (03xxxxxxxxx or +92 3xxxxxxxxx) and delivery address' }, 400);
        }
        if (custEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(custEmail)) {
          return json({ message: 'Invalid email address' }, 400);
        }
        if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
          return json({ message: 'Invalid payment method' }, 400);
        }
        if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) {
          return json({ message: 'Customer and order details required' }, 400);
        }

        // Validate items against products in DB, rebuilding each item from DB data.
        let total = 0;
        const cleanItems = [], quantities = new Map(), variantQuantities = new Map();
        for (const rawItem of b.items) {
          const item = asObject(rawItem);
          if (!item) return json({ message: 'Invalid order item' }, 400);
          const sku = sanitizeText(item.sku, 100);
          const quantity = validInt(item.quantity, 1, 99);
          if (!sku || quantity === null) {
            return json({ message: 'Invalid item quantity' }, 400);
          }

          const product = await env.DB.prepare(
            `SELECT id, sku, name, price, sale_price, stock FROM products WHERE id=${productIdLookup} AND COALESCE(hidden,0)=0`
          ).bind(sku, sku).first();

          if (!product) {
            return json({ message: `Product ${sku} not found` }, 404);
          }

          const reserved = (quantities.get(product.id) || 0) + quantity;
          if (product.stock < reserved) {
            return json({ message: `Insufficient stock for ${sku}` }, 400);
          }

          // Use DB price, not client price
          const config = await listingOptions(env,product.id);
          let selection;
          try { selection=resolveListingSelection(config, sanitizeText(item.variantId,100), asObject(item.personalisation)||{}); }
          catch(e) { return json({message:e.message},400); }
          const variant=selection.variant;
          if (variant) {
            const count=(variantQuantities.get(variant.id)||0)+quantity;
            if (count>variant.stock) return json({message:'Insufficient variant stock'},400);
            variantQuantities.set(variant.id,count);
          }
          const price = (variant ? variant.price : (product.sale_price || product.price)) + selection.extra;
          total += price * quantity;
          quantities.set(product.id, reserved);
          const line = { productId:product.id, sku:product.sku, name: cleanText(product.name), quantity, price };
          /* ROUND 20 (G4): personalisation is stored with the order line
             so the admin and the customer see what was customised. */
          if (variant) { line.variantId=variant.id; line.variantSku=variant.sku; line.variantOptions=variant.options; }
          if (Object.keys(selection.personalisation).length) line.personalisation=selection.personalisation;
          if (item.person) line.personalization = sanitizeText(item.person, 200);
          if (item.photo) line.photo = sanitizeText(item.photo, 200);
          if (item.frameSize) line.frameSize = sanitizeText(item.frameSize, 50);
          if (item.size) line.size = sanitizeText(item.size, 50);
          if (item.occasion) line.occasion = sanitizeText(item.occasion, 100);
          if (item.note) line.note = sanitizeText(item.note, 500);
          if (item.message) line.giftNote = sanitizeText(item.message, 500);
          cleanItems.push(line);
        }

        /* ROUND 20 (G2): the full breakdown is computed server-side
           from DB prices and stored, so admin and Track Order show exactly
           what the customer paid. Prepaid methods (Easypaisa/JazzCash/bank)
           get the 15% discount; delivery is a flat Rs. 300 on a non-empty
           order. */
        const subtotal = total;
        const prepaid = paymentMethod !== 'Cash on Delivery';
        const discount = prepaid ? Math.round(subtotal * 0.15) : 0;
        const deliveryFee = 300;
        total = subtotal - discount + deliveryFee;

        const inventory = JSON.stringify(Array.from(quantities, ([id, quantity]) => ({ id, quantity })));
        const variantInventory = JSON.stringify(Array.from(variantQuantities, ([id,quantity])=>({id,quantity})));
        const saved = await env.DB.batch([
          env.DB.prepare("INSERT OR IGNORE INTO order_sequence (key,next_number) VALUES ('order_id',1)"),
          env.DB.prepare(`
            INSERT INTO orders (id,customer_name,phone,email,city,address,message,payment_method,payment_reference,items,subtotal,discount,delivery_fee,total,status,created_at)
            SELECT printf('GW-%05d', MAX(next_number,
              COALESCE((SELECT MAX(CAST(substr(id,4) AS INTEGER)) + 1 FROM orders WHERE id GLOB 'GW-[0-9]*'),1)
            )), ?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending', ?
            FROM order_sequence WHERE key='order_id'
            AND NOT EXISTS (
              SELECT 1 FROM json_each(?) requested LEFT JOIN products p ON p.id=json_extract(requested.value,'$.id')
              WHERE p.id IS NULL OR COALESCE(p.hidden,0)<>0 OR p.stock IS NULL OR p.stock<json_extract(requested.value,'$.quantity')
            )
            AND NOT EXISTS (
              SELECT 1 FROM json_each(?) requested LEFT JOIN product_variants v ON v.id=json_extract(requested.value,'$.id')
              WHERE v.id IS NULL OR v.active<>1 OR v.stock<json_extract(requested.value,'$.quantity')
            )
            RETURNING id
          `).bind(custName,custPhone,custEmail,custCity,custAddress,custMessage,paymentMethod,paymentReference,JSON.stringify(cleanItems),subtotal,discount,deliveryFee,total,Date.now(),inventory,variantInventory),
          env.DB.prepare(`
            UPDATE products SET stock=stock-json_extract(requested.value,'$.quantity')
            FROM json_each(?) requested WHERE changes()>0 AND products.id=json_extract(requested.value,'$.id')
          `).bind(inventory),
          env.DB.prepare("UPDATE order_sequence SET next_number=(SELECT MAX(CAST(substr(id,4) AS INTEGER))+1 FROM orders WHERE id GLOB 'GW-[0-9]*') WHERE key='order_id' AND changes()>0"),
          env.DB.prepare(`UPDATE product_variants SET stock=stock-json_extract(r.value,'$.quantity')
            FROM json_each(?) r WHERE changes()>0 AND product_variants.id=json_extract(r.value,'$.id')`).bind(variantInventory)
        ]);
        const id = saved[1].results[0]?.id;
        if (!id) return json({ message: 'Stock changed. Please review the cart and try again.' }, 409);
        // Send an owner notification after the order is safely committed.
        // Email errors must never undo a valid customer order.
        if (env.RESEND_API_KEY) {
          const itemLines = cleanItems.map(x => `${x.name} x${x.quantity} — Rs. ${Number(x.price * x.quantity).toLocaleString('en-PK')}`).join('\n');
          const emailText = [
            `New GiftWALA order: ${id}`,
            '',
            `Customer: ${custName}`,
            `WhatsApp: ${custPhone}`,
            `Email: ${custEmail || '-'}`,
            `City: ${custCity}`,
            `Address: ${custAddress}`,
            `Payment: ${paymentMethod}`,
            `Payment reference: ${paymentReference || '-'}`,
            '',
            'Items:', itemLines,
            '',
            `Subtotal: Rs. ${Number(subtotal).toLocaleString('en-PK')}`,
            `Discount: Rs. ${Number(discount).toLocaleString('en-PK')}`,
            `Delivery: Rs. ${Number(deliveryFee).toLocaleString('en-PK')}`,
            `Total: Rs. ${Number(total).toLocaleString('en-PK')}`
          ].join('\n');
          try {
            const itemRows = cleanItems.map(x => `<tr><td style="padding:10px;border-bottom:1px solid #eee"><b>${emailEsc(x.name)}</b> <span style="color:#777">× ${x.quantity}</span></td><td style="padding:10px;border-bottom:1px solid #eee;text-align:right">Rs. ${Number(x.price*x.quantity).toLocaleString('en-PK')}</td></tr>`).join('');
            const emailHtml = `<div style="background:#f5f2eb;padding:24px;font-family:Arial;color:#211d17"><div style="max-width:650px;margin:auto;background:#fff;border:1px solid #e5dccb;border-radius:14px;overflow:hidden"><header style="background:#17130e;color:#f4c451;padding:22px 26px"><b style="font-size:22px">GiftWALA</b><div style="font-size:11px;letter-spacing:2px">NEW ORDER NOTIFICATION</div></header><main style="padding:24px 26px"><h1 style="font-size:22px">Order ${emailEsc(id)}</h1><h3 style="color:#9a7414">CUSTOMER DETAILS</h3><p><b>Name:</b> ${emailEsc(custName)}<br><b>WhatsApp:</b> ${emailEsc(custPhone)}<br><b>Email:</b> ${emailEsc(custEmail||'-')}<br><b>City:</b> ${emailEsc(custCity)}<br><b>Address:</b> ${emailEsc(custAddress)}</p><h3 style="color:#9a7414">ORDER ITEMS</h3><table style="width:100%;border-collapse:collapse">${itemRows}</table><h3 style="color:#9a7414">TOTALS</h3><p>Subtotal: Rs. ${Number(subtotal).toLocaleString('en-PK')}<br>Discount: Rs. ${Number(discount).toLocaleString('en-PK')}<br>Delivery: Rs. ${Number(deliveryFee).toLocaleString('en-PK')}<br><b style="font-size:18px">Total: Rs. ${Number(total).toLocaleString('en-PK')}</b></p><h3 style="color:#9a7414">PAYMENT & NOTES</h3><p><b>Method:</b> ${emailEsc(paymentMethod)}<br><b>Reference:</b> ${emailEsc(paymentReference||'-')}<br><b>Notes:</b> ${emailEsc(custMessage||'-')}</p></main></div></div>`;
            const finalEmailHtml = emailHtml
              .replace('max-width:650px', 'max-width:760px')
              .replace('background:#17130e;color:#f4c451;padding:22px 26px', 'background:linear-gradient(135deg,#17130e,#3a2a12);color:#f4c451;padding:28px 32px')
              .replace('style="font-size:22px">GiftWALA', 'style="font-size:26px;letter-spacing:.5px">GiftWALA')
              .replace('<main style="padding:24px 26px">', '<main style="padding:30px 32px">')
              .replace('<h3 style="color:#9a7414">', '<h3 style="color:#9a7414;border-bottom:1px solid #eadfc9;padding-bottom:7px;letter-spacing:.5px">');
            const notifySetting = await env.DB.prepare("SELECT value FROM builder_settings WHERE key='orderNotificationEmail'").first();
            const notifyTo = notifySetting?.value || 'saimsaleem251@gmail.com';
            await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json'},
              body: JSON.stringify({from:'GiftWALA Orders <orders@giftwalapk.store>',to:[notifyTo],subject:`New GiftWALA order ${id}`,text:emailText,html:finalEmailHtml})
            });
          } catch (_) { /* notification failure must not affect checkout */ }
        }
        return json({ _id: id, total, subtotal, discount, deliveryFee, status: 'pending' }, 201);
      }

      // Get order by ID
      const orderById = url.pathname.match(/^\/api\/orders\/([^/]+)$/);
      if (orderById && req.method === 'GET') {
        const orderId = decodeURIComponent(orderById[1]);
        if (!orderId || orderId.length > 100) return json({ message: 'Order not found' }, 404);
        const order = await env.DB.prepare(
          'SELECT id AS _id,id,status,total,subtotal,discount,delivery_fee,items FROM orders WHERE id=?'
        ).bind(orderId).first();
        if (!order) return json({ message: 'Order not found' }, 404);
        const items = JSON.parse(order.items || '[]');
        order.items = JSON.stringify(items.map(({name,quantity,price,sku}) => ({name,quantity,price,sku})));
        return json(order);
      }

      // Admin routes — SECOND admin layer (choke point).
      // SECURITY (2026-11-25): everything below this line requires a valid
      // admin token: review/media deletion, image upload, builder/category
      // settings, product create/update/delete/hide, category create/rename,
      // order listing and order-status changes. Keep all product mutations
      // and /api/admin/* routes BELOW this guard; the explicit /api/admin/*
      // guard near the top of fetch() is the first layer. If the admin
      // secrets are unset, admin() returns 401 here too (see SECURITY-SETUP.md).
      const guard = await admin(req, env);
      if (guard) return guard;

      const adminProduct = url.pathname.match(/^\/api\/admin\/products\/([^/]+)$/);
      if (adminProduct && req.method === 'GET') {
        const key = decodeURIComponent(adminProduct[1]);
        const product = await env.DB.prepare(`SELECT * FROM products WHERE id=${productIdLookup}`).bind(key,key).first();
        return product ? json(productOut(product)) : json({ message: 'Product not found' }, 404);
      }

      // Delete review
      const rm = url.pathname.match(/^\/api\/reviews\/([^/]+)$/);
      if (rm && req.method === 'DELETE') {
        if (!rm[1] || rm[1].length > 200) return json({ message: 'Review not found' }, 404);
        await env.DB.prepare('DELETE FROM reviews WHERE id=?').bind(rm[1]).run();
        return json({ ok: true });
      }

      // ROUND 21 (2026-11-27): approve / reject a review (admin only).
      // Body: { status: 'approved' | 'rejected' }. Only 'approved'
      // reviews are returned by public GET /api/reviews, so this is the
      // step that puts a real customer review on the storefront.
      if (rm && req.method === 'PATCH') {
        if (!rm[1] || rm[1].length > 200) return json({ message: 'Review not found' }, 404);
        const b = asObject(await body(req));
        const st = b && (b.status === 'approved' || b.status === 'rejected') ? b.status : null;
        if (!st) return json({ message: 'status must be approved or rejected' }, 400);
        const cur = await env.DB.prepare('SELECT id FROM reviews WHERE id=?').bind(rm[1]).first();
        if (!cur) return json({ message: 'Review not found' }, 404);
        await env.DB.prepare('UPDATE reviews SET status=? WHERE id=?').bind(st, rm[1]).run();
        return json({ ok: true, id: rm[1], status: st });
      }

      // Upload image (base64 - TODO: migrate to R2)
      if (url.pathname === '/api/uploads/image' && req.method === 'POST') {
        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const data = String(b.data || '');
        // SECURITY (2026-11-25): filename is stripped of path separators
        // and special characters so it can never escape the media store
        // (e.g. "../../x") or break out of an attribute when rendered.
        const filename = String(b.filename || 'image').replace(/[\/\?%*:|"<>]/g, '').trim().slice(0, 200) || 'image';
        const sku = sanitizeText(b.sku, 100);

        if (!sku) return json({ message: 'SKU required' }, 400);
        if (!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(data)) {
          return json({ message: 'Send a PNG, JPG or WEBP image' }, 400);
        }
        if (data.length > 1_500_000) {
          return json({ message: 'Encoded image is too large. Resize it and try again.' }, 413);
        }

        const id = crypto.randomUUID();
        try {
          await env.DB.prepare(
            'INSERT INTO media (id, sku, filename, image_data, created_at) VALUES (?, ?, ?, ?, datetime("now"))'
          ).bind(id, sku, filename, data).run();

          return json({ ok: true, id, sku, filename }, 201);
        } catch (e) {
          return json({ message: 'Failed to store image: ' + e.message }, 500);
        }
      }

      if (url.pathname === '/api/media' && req.method === 'GET') {
        const result = await env.DB.prepare(
          'SELECT id,sku,filename FROM media ORDER BY created_at DESC'
        ).all();
        return json(result.results);
      }

      const mediaImage = url.pathname.match(/^\/api\/media\/([^/]+)\/image$/);
      if (mediaImage && req.method === 'GET') {
        const row = await env.DB.prepare('SELECT image_data FROM media WHERE id=?')
          .bind(decodeURIComponent(mediaImage[1])).first();
        return imageResponse(row?.image_data);
      }

      // Get media by SKU
      if (url.pathname.startsWith('/api/media/') && req.method === 'GET') {
        const sku = decodeURIComponent(url.pathname.slice('/api/media/'.length)).trim();
        if (!sku || sku.length > 200) return json({ message: 'SKU required' }, 400);

        try {
          const r = await env.DB.prepare(
            'SELECT * FROM media WHERE sku = ? ORDER BY created_at DESC'
          ).bind(sku).all();

          return json({ ok: true, images: r.results || [] });
        } catch (e) {
          return json({ message: 'Failed to retrieve media: ' + e.message }, 500);
        }
      }

      // Delete media by ID
      if (url.pathname.startsWith('/api/media/') && req.method === 'DELETE') {
        const imgId = decodeURIComponent(url.pathname.slice('/api/media/'.length)).trim();
        if (!imgId || imgId.length > 200) return json({ message: 'Image ID required' }, 400);

        try {
          const result = await env.DB.prepare('DELETE FROM media WHERE id = ?').bind(imgId).run();
          if (!result.meta.changes) return json({ message: 'Image not found' }, 404);
          return json({ ok: true });
        } catch (e) {
          return json({ message: 'Failed to delete media: ' + e.message }, 500);
        }
      }

      // Update builder settings
      // SECURITY (2026-11-25): keys must match a safe charset (no
      // arbitrary keys), values must be strings within a length cap and are
      // HTML-stripped; category-image values are URL-sanitised instead.
      if (url.pathname === '/api/admin/builder-settings' && req.method === 'PATCH') {
        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        for (const [key, value] of Object.entries(b)) {
          if (!/^[A-Za-z0-9:_-]{1,100}$/.test(key)) return json({ message: 'Invalid setting key' }, 400);
          if (typeof value !== 'string' || value.length > 10000) return json({ message: 'Invalid setting value' }, 400);
          const cleanValue = key.startsWith('categoryImage:') ? sanitizeImageUrl(value) : sanitizeText(value, 10000);
          await env.DB.prepare(
            'INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
          ).bind(key, cleanValue).run();
        }
        return json({ ok: true });
      }

      if (url.pathname === '/api/admin/builder-settings' && req.method === 'GET') {
        const denied = await admin(req, env); if (denied) return denied;
        const r = await env.DB.prepare('SELECT key,value FROM builder_settings').all();
        return json(Object.fromEntries(r.results.map(x => [x.key, x.value])));
      }

      // Update category settings
      if (url.pathname === '/api/admin/category-settings' && req.method === 'PATCH') {
        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const name = sanitizeText(b.name, 100);
        if (!name) return json({ message: 'Category name required' }, 400);

        if (Object.prototype.hasOwnProperty.call(b, 'image')) {
          await env.DB.prepare(
            'INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
          ).bind('categoryImage:' + name, sanitizeImageUrl(b.image)).run();
        }

        if (Object.prototype.hasOwnProperty.call(b, 'description')) {
          const description = sanitizeText(b.description, 10000);
          const meta = await readSeo(env, 'category', name);
          meta.description = description;
          await env.DB.prepare(
            'INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
          ).bind(seoKey('category', name), JSON.stringify(meta)).run();
          await env.DB.prepare(
            'INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
          ).bind('categoryDescription:' + name, description).run();
        }

        if (Object.prototype.hasOwnProperty.call(b, 'sizes')) {
          const sizes = Array.isArray(b.sizes)
            ? b.sizes.map(x => sanitizeText(x, 120)).filter(Boolean).slice(0, 20)
            : [];
          await env.DB.prepare(
            'INSERT INTO builder_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
          ).bind('categorySizes:' + name, JSON.stringify(sizes)).run();
        }

        return json({ ok: true });
      }

      // Create product
      // SAFE-FIX (2026-11-25): a missing/invalid price used to be silently
      // stored as Rs. 0. Reject it instead — a product must never be created
      // with a Rs. 0 price by accident. salePrice still defaults to price
      // when omitted (existing admin behaviour).
      // SECURITY (2026-11-25): full server-side validation — the old code
      // only checked the price and stored every other field raw, and echoed
      // the raw request body back in the response. Now: required fields,
      // HTML-stripped text with length caps, SKU charset, integer stock
      // >= 0, sanitised image URLs / sizes, and the response returns only
      // the sanitised stored values (never the raw client body).
      if (url.pathname === '/api/products' && req.method === 'POST') {
        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const name = sanitizeText(b.name, 200);
        const sku = validSku(b.sku);
        const category = sanitizeText(b.category, 100);
        const description = sanitizeText(b.description, 5000);
        const price = validNum(b.price, 0, 10000000);
        if (!name || !sku || !category) {
          return json({ message: 'Product name, SKU and category are required' }, 400);
        }
        if (price === null) {
          return json({ message: 'A valid price is required' }, 400);
        }
        const salePrice = b.salePrice === undefined || b.salePrice === null || b.salePrice === ''
          ? price : validNum(b.salePrice, 0, 10000000);
        if (salePrice === null) {
          return json({ message: 'A valid sale price is required' }, 400);
        }
        const stock = b.stock === undefined || b.stock === null || b.stock === ''
          ? 0 : validInt(b.stock, 0, 100000);
        if (stock === null) return json({ message: 'A valid stock quantity is required' }, 400);
        if (!Array.isArray(b.images) && b.images !== undefined && b.images !== null) {
          return json({ message: 'Images must be a list' }, 400);
        }
        const images = (Array.isArray(b.images) ? b.images : []).slice(0, 20)
          .map(x => sanitizeImageUrl(x)).filter(Boolean);
        if (!Array.isArray(b.sizes) && b.sizes !== undefined && b.sizes !== null) {
          return json({ message: 'Sizes must be a list' }, 400);
        }
        const sizes = (Array.isArray(b.sizes) ? b.sizes : []).slice(0, 50)
          .map(x => sanitizeText(x, 50)).filter(Boolean);
        const imageUrl = sanitizeImageUrl(b.imageUrl) || (images[0] || '');
        const cardImage = sanitizeImageUrl(b.cardImage);
        if (b.cardImage && !imageDataPattern.test(cardImage)) return json({ message: 'Invalid card image' }, 400);
        if (JSON.stringify(images).length > 1_500_000) return json({ message: 'Product images are too large' }, 413);
        const id = crypto.randomUUID();
        await env.DB.prepare(
          'INSERT INTO products (id,name,sku,category,price,sale_price,stock,description,image_url,images,featured,created_at,sizes,card_image_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        ).bind(
          id, name, sku, category,
          price, salePrice,
          stock, description,
          imageUrl, JSON.stringify(images),
          b.featured ? 1 : 0, Date.now(), JSON.stringify(sizes), cardImage
        ).run();
        return json({ id, _id: id, name, sku, category, price, salePrice, stock, description, imageUrl, images, sizes }, 201);
      }

      // Create category
      if (url.pathname === '/api/categories' && req.method === 'POST') {
        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const name = sanitizeText(b.name, 100);
        if (!name) return json({ message: 'Category name required' }, 400);

        try {
          const id = crypto.randomUUID();
          await env.DB.prepare(
            'INSERT INTO categories (id,name,created_at) VALUES (?,?,?)'
          ).bind(id, name, Date.now()).run();
          return json({ id, name }, 201);
        } catch (e) {
          return json({ message: 'Category already exists' }, 409);
        }
      }

      // Rename category
      const cb = url.pathname.match(/^\/api\/categories\/by-name\/(.+)$/);
      if (cb && req.method === 'PATCH') {
        const b = await body(req);
        const old = decodeURIComponent(cb[1]);
        const name = String(b.name || '').trim();
        if (!name) return json({ message: 'Category name required' }, 400);

        if (old === name) return json({ name });
        try {
          const [updated, created] = await env.DB.batch([
            env.DB.prepare('UPDATE categories SET name=? WHERE name=?').bind(name,old),
            env.DB.prepare('INSERT INTO categories (id,name,created_at) SELECT ?,?,? WHERE changes()=0 AND EXISTS (SELECT 1 FROM products WHERE category=?)')
              .bind(crypto.randomUUID(),name,Date.now(),old),
            env.DB.prepare('UPDATE products SET category=? WHERE category=?').bind(name,old),
            ...['categoryImage:', 'categoryDescription:', 'categorySizes:', 'seo:category:'].map(prefix =>
              env.DB.prepare('UPDATE OR REPLACE builder_settings SET key=? WHERE key=?').bind(prefix + name,prefix + old)
            )
          ]);
          if (!updated.meta.changes && !created.meta.changes) return json({ message: 'Category not found' }, 404);
          return json({ name });
        } catch (e) {
          if (String(e.message).includes('UNIQUE constraint failed: categories.name')) return json({ message: 'Category already exists' }, 409);
          throw e;
        }
      }

      // SAFE-FIX (2026-11-25): the old handler overwrote EVERY column on
      // every PATCH, coercing missing price/salePrice to 0 (and missing
      // name/category/description to ''). The admin table's quick-save sends
      // only {name, category, salePrice, stock} — no price — so one quick
      // save silently zeroed the product's price in the live DB. Now only
      // fields actually present in the request body are updated; anything
      // absent is left exactly as it is in the DB.
      const pm = url.pathname.match(/^\/api\/products\/([^/]+)$/);
      if (pm && req.method === 'PATCH') {
        const b = asObject(await body(req));
        if (!b) return json({ message: 'Invalid request body' }, 400);
        const key = decodeURIComponent(pm[1]);
        if (!key || key.length > 200) return json({ message: 'Product not found' }, 404);
        const sets = [];
        const values = [];
        const has = k => Object.prototype.hasOwnProperty.call(b, k);
        // SECURITY (2026-11-25): same validation as product create, applied
        // per-field — text is HTML-stripped and capped, numbers are bounded,
        // image URLs are scheme-checked, sizes are capped at 50 entries.
        const numField = (k, label, max) => {
          const n = validNum(b[k], 0, max);
          if (n === null) throw new Error(`Invalid ${label}`);
          return n;
        };
        const intField = (k, label, max) => {
          const n = validInt(b[k], 0, max);
          if (n === null) throw new Error(`Invalid ${label}`);
          return n;
        };
        try {
          if (has('name')) {
            const v = sanitizeText(b.name, 200);
            if (!v) throw new Error('Invalid name');
            sets.push('name=?'); values.push(v);
          }
          if (has('sku')) {
            const v = validSku(b.sku);
            if (!v) throw new Error('Invalid sku');
            sets.push('sku=?'); values.push(v);
          }
          if (has('category')) {
            const v = sanitizeText(b.category, 100);
            if (!v) throw new Error('Invalid category');
            sets.push('category=?'); values.push(v);
          }
          if (has('price')) { sets.push('price=?'); values.push(numField('price', 'price', 10000000)); }
          if (has('salePrice')) { sets.push('sale_price=?'); values.push(numField('salePrice', 'sale price', 10000000)); }
          if (has('stock')) { sets.push('stock=?'); values.push(intField('stock', 'stock', 100000)); }
          if (has('description')) { sets.push('description=?'); values.push(sanitizeText(b.description, 5000)); }
          if (has('featured')) { sets.push('featured=?'); values.push(b.featured ? 1 : 0); }
          if (has('cardImage')) {
            const card = typeof b.cardImage === 'string' ? b.cardImage : '';
            if (card && !imageDataPattern.test(card)) throw new Error('Invalid card image');
            sets.push('card_image_url=?'); values.push(card);
          }
          if (Array.isArray(b.images)) {
            const images = b.images.slice(0, 20).map(x => sanitizeImageUrl(x)).filter(Boolean);
            sets.push('images=?'); values.push(JSON.stringify(images));
            sets.push('image_url=?'); values.push(images[0] || sanitizeImageUrl(b.imageUrl));
          } else if (has('imageUrl')) { sets.push('image_url=?'); values.push(sanitizeImageUrl(b.imageUrl)); }
          if (Array.isArray(b.sizes)) {
            const sizes = b.sizes.slice(0, 50).map(x => sanitizeText(x, 50)).filter(Boolean);
            sets.push('sizes=?'); values.push(JSON.stringify(sizes));
          }
        } catch (e) {
          return json({ message: String(e.message || e) }, 400);
        }
        if (!sets.length) return json({ message: 'No updatable fields provided' }, 400);
        if (values.some(value => typeof value === 'string' && value.length > 1_500_000)) {
          return json({ message: 'Product data is too large. Resize the images and try again.' }, 413);
        }
        values.push(key, key);
        const result = await env.DB.prepare(
          `UPDATE products SET ${sets.join(', ')} WHERE id=${productIdLookup}`
        ).bind(...values).run();
        if (!result.meta.changes) return json({ message: 'Product not found' }, 404);
        return json({ ok: true });
      }

      // Delete product
      if (pm && req.method === 'DELETE') {
        const key = decodeURIComponent(pm[1]);
        try {
          const result = await env.DB.prepare(
            `DELETE FROM products WHERE id=${productIdLookup}`
          ).bind(key, key).run();
          if (result.meta.changes) return json({ ok: true });
        } catch (e) {
          // Products referenced by historical orders cannot always be removed
          // safely. Archive them instead so the storefront no longer shows
          // them while preserving order history.
        }
        const archived = await env.DB.prepare(
          `UPDATE products SET hidden=1 WHERE id=${productIdLookup}`
        ).bind(key, key).run();
        if (!archived.meta.changes) return json({ message: 'Product not found' }, 404);
        return json({ ok: true, archived: true });
      }

      // Toggle product hidden status
      const phid = url.pathname.match(/^\/api\/products\/([^/]+)\/hidden$/);
      if (phid && req.method === 'PATCH') {
        const b = await body(req);
        const productId = decodeURIComponent(phid[1]);
        if (typeof b.hidden !== 'boolean') return json({ message: 'Hidden must be true or false' }, 400);
        const hidden = b.hidden ? 1 : 0;

        try {
          const result = await env.DB.prepare(
            `UPDATE products SET hidden=? WHERE id=${productIdLookup}`
          ).bind(hidden, productId, productId).run();
          if (!result.meta.changes) return json({ message: 'Product not found' }, 404);
          return json({ ok: true });
        } catch (e) {
          return json({ message: 'Failed to update product: ' + e.message }, 500);
        }
      }

      // List orders (admin only)
      // Coupons (admin only).  The table is present in the production D1
      // database; keep the CRUD endpoint here so the admin screen does not
      // fail with a 404 and coupon records can be managed safely.
      if (url.pathname === '/api/coupons' && req.method === 'GET') {
        const r = await env.DB.prepare('SELECT id,code,type,value,min_order AS minOrder,expires_at AS expiresAt,active,created_at AS createdAt FROM coupons ORDER BY created_at DESC').all();
        return json(r.results);
      }
      if (url.pathname === '/api/admin/test-email' && req.method === 'POST') {
        if (!env.RESEND_API_KEY) return json({message:'RESEND_API_KEY is not configured'},503);
        const b = asObject(await body(req));
        const to = sanitizeText(b?.to, 200);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({message:'Enter a valid receiver email'},400);
        const response = await fetch('https://api.resend.com/emails', {method:'POST',headers:{'Authorization':`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:'GiftWALA Orders <orders@giftwalapk.store>',to:[to],subject:'GiftWALA test notification',text:'This is a test email from your GiftWALA admin panel. Email notifications are configured correctly.'})});
        if (!response.ok) return json({message:'Resend rejected the email request'},502);
        return json({ok:true});
      }
      if (url.pathname === '/api/coupons' && req.method === 'POST') {
        const b = asObject(await body(req));
        const code = sanitizeText(b?.code, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        const type = b?.type === 'flat' ? 'flat' : 'percent';
        const value = Number(b?.value);
        const minOrder = Number(b?.minOrder || 0);
        const expiresAt = b?.expiresAt ? Number(b.expiresAt) : null;
        if (!code || !Number.isFinite(value) || value <= 0 || !Number.isFinite(minOrder) || minOrder < 0) return json({message:'Invalid coupon details'},400);
        if (type === 'percent' && value > 100) return json({message:'Percent cannot exceed 100'},400);
        try {
          const id = crypto.randomUUID();
          await env.DB.prepare('INSERT INTO coupons (id,code,type,value,min_order,expires_at,active,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(id,code,type,value,minOrder,expiresAt,b?.active === false ? 0 : 1,Date.now()).run();
          return json({id,code,type,value,minOrder,expiresAt,active:b?.active === false ? 0 : 1},201);
        } catch (e) { return json({message:e.message.includes('UNIQUE')?'Coupon code already exists':'Failed to save coupon'},409); }
      }
      const couponDelete = url.pathname.match(/^\/api\/coupons\/([^/]+)$/);
      if (couponDelete && req.method === 'DELETE') {
        const result = await env.DB.prepare('DELETE FROM coupons WHERE id=?').bind(decodeURIComponent(couponDelete[1])).run();
        if (!result.meta.changes) return json({message:'Coupon not found'},404);
        return json({ok:true});
      }

      if (url.pathname === '/api/orders' && req.method === 'GET') {
        const r = await env.DB.prepare(
          'SELECT * FROM orders ORDER BY created_at DESC LIMIT 200'
        ).all();
        return json(r.results);
      }

      // Update order status (admin only)
      const bookMatch = url.pathname.match(/^\/api\/orders\/([^/]+)\/book-courier$/);
      if (bookMatch && req.method === 'POST') {
        const denied = await admin(req, env); if (denied) return denied;
        const orderId = bookMatch[1];
        const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first();
        if (!order) return json({message:'Order not found'},404);
        const settings = await env.DB.prepare("SELECT key,value FROM builder_settings WHERE key IN ('activeCourier','postexApiKey','postexPickupAddressCode','postexStoreAddressCode','courierAccountId')").all();
        const cfg = Object.fromEntries((settings.results||[]).map(x=>[x.key,x.value]));
        if (cfg.activeCourier !== 'postex') return json({message:'Select PostEx as the active courier first.'},400);
        if (!cfg.postexApiKey) return json({message:'PostEx API key is missing in Delivery & Settings.'},400);
        let items = []; try { items = JSON.parse(order.items || '[]'); } catch (_) {}
        const payload = {
          orderRefNumber: String(order.id), invoicePayment: String(order.total || 0),
          orderDetail: items.map(i => `${i.name || i.sku || 'Item'} x${i.quantity || 1}`).join(', '),
          customerName: order.customer_name, customerPhone: String(order.phone || '').replace(/^\+92/, '0'),
          deliveryAddress: order.address, transactionNotes: order.message || '', cityName: order.city || 'Faisalabad',
          invoiceDivision: 1, items: items.reduce((n,i)=>n+Number(i.quantity||1),0), orderType: 'Normal', bookingWeight: 1
        };
        if (cfg.postexPickupAddressCode) payload.pickupAddressCode = cfg.postexPickupAddressCode;
        if (cfg.postexStoreAddressCode) payload.storeAddressCode = cfg.postexStoreAddressCode;
        if (!payload.pickupAddressCode && !payload.storeAddressCode && cfg.courierAccountId) payload.storeAddressCode = cfg.courierAccountId;
        if (!payload.pickupAddressCode && !payload.storeAddressCode) return json({message:'PostEx pickup/store address code is missing. Add it in Delivery & Settings.'},400);
        const upstream = await fetch('https://api.postex.pk/services/integration/api/order/v3/create-order', {method:'POST', headers:{token:cfg.postexApiKey,'Content-Type':'application/json'}, body:JSON.stringify(payload)});
        const result = await upstream.json().catch(()=>({}));
        const tracking = result?.dist?.trackingNumber || result?.dist?.tracking_number || result?.trackingNumber || '';
        if (!upstream.ok || (result.statusCode && String(result.statusCode) !== '200') || !tracking) return json({message:result.statusMessage || result.message || 'PostEx rejected the shipment', response:result},502);
        await env.DB.prepare('UPDATE orders SET courier=?,tracking_number=?,courier_status=?,status=? WHERE id=?').bind('postex',tracking,result?.dist?.orderStatus || 'UnBooked','shipped',orderId).run();
        return json({ok:true,courier:'postex',trackingNumber:tracking,response:result});
      }

      if (url.pathname === '/api/admin/postex/addresses' && req.method === 'GET') {
        const denied = await admin(req, env); if (denied) return denied;
        const row = await env.DB.prepare("SELECT value FROM builder_settings WHERE key='postexApiKey'").first();
        if (!row?.value) return json({message:'PostEx API key is missing.'},400);
        const upstream = await fetch('https://api.postex.pk/services/integration/api/order/v1/get-merchant-address', {headers:{token:row.value}});
        const result = await upstream.json().catch(()=>({}));
        if (!upstream.ok) return json({message:'PostEx address lookup failed',response:result},502);
        return json({addresses:(result.dist||[]).map(a=>({addressCode:a.addressCode||a.merchantAddressCode||'',city:a.cityName||'',address:a.address||'',type:a.addressType||''}))});
      }

      const editOrderMatch = url.pathname.match(/^\/api\/orders\/([^/]+)\/details$/);
      if (editOrderMatch && req.method === 'PATCH') {
        const denied = await admin(req, env); if (denied) return denied;
        const b = asObject(await body(req));
        if (!b) return json({message:'Invalid request body'},400);
        const clean = {
          customer_name: sanitizeText(b.customer_name,120), phone: sanitizeText(b.phone,30),
          email: sanitizeText(b.email,160), city: sanitizeText(b.city,80),
          address: sanitizeText(b.address,1000), message: sanitizeText(b.message,2000),
          payment_method: sanitizeText(b.payment_method,120), payment_reference: sanitizeText(b.payment_reference,120)
        };
        if (!clean.customer_name || !clean.phone || !clean.address) return json({message:'Name, phone and address are required'},400);
        const result = await env.DB.prepare(`UPDATE orders SET customer_name=?,phone=?,email=?,city=?,address=?,message=?,payment_method=?,payment_reference=? WHERE id=?`).bind(clean.customer_name,clean.phone,clean.email,clean.city,clean.address,clean.message,clean.payment_method,clean.payment_reference,editOrderMatch[1]).run();
        if (!result.meta.changes) return json({message:'Order not found'},404);
        return json({ok:true,...clean});
      }

      const billMatch = url.pathname.match(/^\/api\/orders\/([^/]+)\/airway-bill$/);
      if (billMatch && req.method === 'GET') {
        const denied = await admin(req, env); if (denied) return denied;
        const order = await env.DB.prepare('SELECT tracking_number FROM orders WHERE id=?').bind(billMatch[1]).first();
        if (!order?.tracking_number) return json({message:'Book this order with PostEx first.'},400);
        const row = await env.DB.prepare("SELECT value FROM builder_settings WHERE key='postexApiKey'").first();
        if (!row?.value) return json({message:'PostEx API key is missing.'},400);
        const endpoint = 'https://api.postex.pk/services/integration/api/order/v1/get-invoice?trackingNumbers=' + encodeURIComponent(order.tracking_number);
        const upstream = await fetch(endpoint,{headers:{token:row.value,Accept:'application/pdf'}});
        const type = upstream.headers.get('content-type') || '';
        if (!upstream.ok) return json({message:'PostEx airway bill request failed',detail:await upstream.text()},502);
        if (type.includes('pdf')) return new Response(upstream.body,{status:200,headers:{'Content-Type':'application/pdf','Content-Disposition':`inline; filename="postex-airway-bill-${billMatch[1]}.pdf"`}});
        const result = await upstream.json().catch(()=>null);
        const encoded = result?.pdf || result?.data?.pdf || result?.dist?.pdf;
        if (!encoded) return json({message:'PostEx did not return an airway bill PDF',response:result},502);
        const bytes = Uint8Array.from(atob(encoded.replace(/^data:application\/pdf;base64,/,'')).split('').map(c=>c.charCodeAt(0)));
        return new Response(bytes,{headers:{'Content-Type':'application/pdf','Content-Disposition':`inline; filename="postex-airway-bill-${billMatch[1]}.pdf"`}});
      }

      const om = url.pathname.match(/^\/api\/orders\/([^/]+)\/status$/);
      if (om && req.method === 'PATCH') {
        const b = await body(req);
        const status = String(b.status || '').trim();
        const orderId = decodeURIComponent(om[1]);

        if (!VALID_ORDER_STATUSES.includes(status)) {
          return json({ message: 'Invalid order status' }, 400);
        }

        const order = await env.DB.prepare('SELECT status,items FROM orders WHERE id=?').bind(orderId).first();
        if (!order) return json({ message: 'Order not found' }, 404);
        if (order.status === status) return json({ ok: true });
        const cancelling = status === 'cancelled';
        const reopening = order.status === 'cancelled';
        const statements = [];
        if (cancelling || reopening) {
          const inventory = new Map();
          const items = JSON.parse(order.items || '[]');
          for (const item of items) {
            const key = item.productId || item.sku;
            const quantity = Number(item.quantity);
            if (!key || !Number.isSafeInteger(quantity) || quantity < 1) {
              return json({ message: 'Order inventory must be corrected before changing this status' }, 409);
            }
            inventory.set(key, (inventory.get(key) || 0) + quantity);
          }
          const variants = new Map();
          for (const item of items) if (item.variantId)
            variants.set(item.variantId,(variants.get(item.variantId)||0)+Number(item.quantity));
          const variantRequested=JSON.stringify(Array.from(variants,([id,quantity])=>({id,quantity})));
          const requested = JSON.stringify(Array.from(inventory, ([key, quantity]) => ({ key, quantity })));
          if (reopening) {
            statements.push(env.DB.prepare(`
              UPDATE orders SET status=? WHERE id=? AND status=? AND NOT EXISTS (
                SELECT 1 FROM json_each(?) item
                LEFT JOIN products p ON p.id=COALESCE(
                  (SELECT id FROM products WHERE id=json_extract(item.value,'$.key')),
                  (SELECT id FROM products WHERE sku=json_extract(item.value,'$.key'))
                ) WHERE p.id IS NULL OR p.stock IS NULL OR p.stock<json_extract(item.value,'$.quantity')
              ) AND NOT EXISTS (
                SELECT 1 FROM json_each(?) r LEFT JOIN product_variants v ON v.id=json_extract(r.value,'$.id')
                WHERE v.id IS NULL OR v.stock<json_extract(r.value,'$.quantity')
              )
            `).bind(status,orderId,order.status,requested,variantRequested));
          } else {
            statements.push(env.DB.prepare('UPDATE orders SET status=? WHERE id=? AND status=?').bind(status,orderId,order.status));
          }
          statements.push(env.DB.prepare(`
            UPDATE products SET stock=stock + ? * json_extract(item.value,'$.quantity')
            FROM json_each(?) item WHERE changes()>0 AND products.id=COALESCE(
              (SELECT id FROM products WHERE id=json_extract(item.value,'$.key')),
              (SELECT id FROM products WHERE sku=json_extract(item.value,'$.key'))
            )
          `).bind(cancelling ? 1 : -1,requested));
          statements.push(env.DB.prepare(`UPDATE product_variants SET stock=stock + ? * json_extract(r.value,'$.quantity')
            FROM json_each(?) r WHERE changes()>0 AND product_variants.id=json_extract(r.value,'$.id')`)
            .bind(cancelling ? 1 : -1,variantRequested));
        } else {
          statements.push(env.DB.prepare('UPDATE orders SET status=? WHERE id=? AND status=?').bind(status,orderId,order.status));
        }
        const [result] = await env.DB.batch(statements);
        if (!result.meta.changes) return json({ message: 'Order status or available stock changed. Refresh and try again.' }, 409);
        return json({ ok: true });
      }

      // Admin stats
      if (url.pathname === '/api/admin/stats' && req.method === 'GET') {
        const p = await env.DB.prepare('SELECT COUNT(*) count FROM products').first();
        const o = await env.DB.prepare(
          'SELECT COUNT(*) count, COALESCE(SUM(total),0) sales FROM orders WHERE status!=?'
        ).bind('cancelled').first();
        return json({ products: p.count, orders: o.count, sales: o.sales, customers: 0 });
      }

      return json({ message: 'API route not found' }, 404);
    } catch (e) {
      console.error('API Error:', e);
      try {
        return json({ ok: false, error: String(e.message || e) }, 500);
      } catch {
        return new Response(JSON.stringify({ ok: false }), { status: 500, headers: { 'Content-Type': 'application/json', ...SECURITY_HEADERS } });
      }
    }
  }
};
