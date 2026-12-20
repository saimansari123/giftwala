# GiftWALA semantic SEO master plan

**Scope:** Pakistani e-commerce search, product and category pages, editorial coverage, and a 90-day implementation sequence. This plan supersedes the earlier priority list for this work. The [keyword evidence register](./GIFTWALA-KEYWORD-RESEARCH.md) records 25 searches, result examples, decisions and a separate expansion queue.

## The decision

Build around **buying a personalised gift in Pakistan**. Launch two connected branches first: **gift boxes for occasions and recipients**, and **Nikkah keepsakes**. Expand next into **photo frames and mugs**, then budget and recipient discovery. Keep Urdu quote hoodies and apparel as a separate product branch with its own language and navigation. They share the GiftWALA store, while their apparel searches and buying needs differ from personalised gift queries.

The live catalog API returned **243 products**, including 42 Frames & Wall Art, 18 Nikkah & Islamic, 14 Gift Boxes, 8 Mugs & Bottles and 30 Hoodies. Use live catalog data at production time. For example, `GW-FW-002` is a birthday calendar collage frame on the live API, while the older seed file describes it as an acrylic frame. The live listing confirmed a magic mug (`GW-MB-001`). The sampled live listing did not yield a magic mirror product by name. A verified product page or matching item is required before assigning that purchase query to a live SKU. [GiftWALA public catalog](https://giftwalapk.store/api/products)

## 1. The five parts of Koray’s topical map

| Framework element | GiftWALA application |
|---|---|
| Source Context | GiftWALA is a Pakistani online retailer that earns revenue from confirmed product orders. It sells ready gift sets and items with supported personalisation. It can document product contents, options, the design approval process and payment terms from its own operations. |
| Central Entity | The **personalised gift**. Its attributes include product type, personalisation field, recipient, occasion, material, size, price, packaging and fulfillment. GiftWALA is the seller; Pakistan is the served market. |
| Central Search Intent | **Choose, personalise and order a suitable gift in Pakistan.** The customer should be able to move from idea to appropriate item, understand what is customisable, and know the total before committing. |
| Core Section | Commercial hubs, occasion/recipient collections and product details that let someone shop. The root is C01. Gift Boxes and Nikkah are the first focused branches. |
| Outer Section | Connected decisions customers make before buying or after choosing a product, such as what to include in a gift box, which Nikkah keepsake suits them, which photo will work, and how the advance fee and order confirmation work. |

These five components, contextual bridges and content hierarchies follow Koray’s publicly documented methodology. The commercial assignments and sequencing below are decisions for GiftWALA. [Koray’s topical-map breakdown](https://www.linkedin.com/posts/koray-tugberk-gubur_outer-section-of-topical-maps-why-it-matters-activity-7361187658343006208-QnWP) · [Holistic SEO case study](https://www.holisticseo.digital/seo-research-study/topical-map) · [Koray’s topical-map walkthrough](https://www.youtube.com/watch?v=qrDPul4eAYw)

### Entity, attribute and value model

| Entity relationship | Values to cover | First-hand evidence |
|---|---|---|
| Gift Box → contains → items | Suit, perfume, wallet, watch, cufflinks. Combinations depend on the SKU. | Show opened box photos and exact included items. |
| Gift → suits → occasion and recipient | Birthday, anniversary, Nikkah. Husband, wife, friend or couple as appropriate. | Curated lists with reason for each pick. |
| Nikkah keepsake → has format → folder or certificate frame | Velvet folder and separate framed keepsake. Name/date or other fields only where the product allows them. | Dimensions, package contents, actual sample, approved order fields. |
| Photo gift → requires → compatible image | Crop, subject position, orientation and print area vary by format. | Show original vs crop/finished sample with rights to use the photo. Use actual product measurements. |
| Mug → supports → some combination of print options | Name, photo, design or colour-changing format depends on item. | Real mug photos, verified volume, print availability and care instructions. |
| Order → has cost → item price plus delivery | Current price, valid discount, flat advance fee if the policy is confirmed, and remaining COD balance if eligible. | Check live checkout, payment page and delivery policy for identical wording. |

**Topical borders:** cover what helps someone choose, customise or order an actual product. Keep legal guidance on marriage registration, unrelated lifestyle articles, city-page permutations, generic greetings and unsupported “same-day” or bulk promises outside this production wave. A Nikkah gift guide can explain differences between GiftWALA products without making claims about legal validity.

## 2. Query networks and page ownership

The repeated query patterns are **buy {product type} in Pakistan**, **gift for {recipient}/{occasion}**, **choose {format} vs {format}**, **personalise {item} with {field}**, and **gift within {budget}**. Query variants inform headings when they describe the same task. Create a new page when the customer task, search result types and available inventory justify it.

### Core nodes

| ID | Theme and intended query owner | URL or planned action | Scope |
|---|---|---|---|
| C01 | Personalised gifts in Pakistan | `/`; existing homepage | Main commercial entry. Categories, occasion paths and the ordering proposition. Reserve `/all-shop.html` for browsing the full catalog. |
| C02 | Gift boxes Pakistan, personalised hampers | `/category/gift-boxes`; repair/confirm preferred route | Sort by actual contents, occasion and price. Lead with real in-stock products. |
| C03 | Gifts for him, gift box for husband | `/gifts-for-him.html`; refresh | Husband, brother and dad sections, with practical/fragrance/keepsake examples. |
| C04 | Birthday gifts in Pakistan | `/birthday-gifts-pakistan.html`; refresh | Shop birthday picks first. Use husband, friend and budget as sections where the inventory fits. |
| C05 | Anniversary gifts in Pakistan | `/anniversary-gifts-pakistan.html`; refresh | Couple keepsakes, anniversary gift boxes and photo gifts. |
| C06 | Personalised gifts for her | `/gifts-for-her.html`; refresh | Recipient-specific curation and reasons to choose each item. |
| C07 | Nikkah gifts in Pakistan | `/nikkah-gifts-pakistan.html`; refresh | Couple gifts by format and purpose. A shopping bridge to C08 and C09. |
| C08 | Custom velvet Nikkah Nama folder | `/product.html?id=GW-NI-001`; refresh | Exact folder specs, what’s included and confirmed personalisation. |
| C09 | Custom Nikkah Nama certificate frame | `/product.html?id=GW-NI-003`; refresh | Exact frame, orientation, display information and details to supply. |
| C10 | Custom photo frames Pakistan | `/category/frames-and-wall-art`; repair/confirm preferred route | Prioritise photo frame formats on the landing page. Split wall art only if assortment and query evidence support a separate destination. |
| C11 | 3D magic mirror photo frame | Hold for live SKU | If currently unavailable, avoid linking a stale or unrelated SKU. If restored, use a matching product page and exact specifications. |
| C12 | Customised mugs in Pakistan | `/category/mugs-and-bottles`; repair/confirm preferred route | Photo/name and magic mugs where supported. Bottles get their own section within the collection initially. |
| C13 | Name or photo mug model searches | Example `/product.html?id=GW-MB-008`; verify supported options | Assign terms to compatible SKU pages. A plain printed mug does not automatically support every photo format. |
| C14 | Personalised magic mug Pakistan | `/product.html?id=GW-MB-001`; verify product specs | Index the real magic mug, with demonstration and care details after verification. |
| C15 | Shop personalised gifts under Rs. 2,000 | Proposed `/gifts-under-2000-pakistan.html`; conditional | Keep stocked relevant products current. Clearly label whether cap excludes delivery. Provide a delivered-total view if useful and supported. |
| C16 | Urdu quote hoodies Pakistan | `/category/hoodies`; verify route and taxonomy in later wave | Keep a distinct apparel branch. Example `GW-HD-041`; no personalised-print claims unless this SKU supports them. |
| C17 | Personalised name jewellery | `/category/jewellery`; verify route and queries before expansion | Existing collection candidate. Verified name bracelet examples `GW-JW-001` and `GW-JW-002`. |

**Homepage overlap decision:** `/personalised-gifts-pakistan.html` and the homepage target nearly the same broad title. Keep the homepage as provisional owner. If query-by-page data shows the secondary URL earns a distinct informational audience, reuse that URL for O01 with a rewritten purpose and links. If both compete for substantially the same task, inspect existing impressions, links and content before deciding whether to consolidate. Avoid creating another broad personalised-gifts landing page during the review.

### Outer nodes

| ID | Specific question and proposed URL | Bridge to the Core Section | Production |
|---|---|---|---|
| O00 | Browse gift ideas by occasion, recipient and budget · `/gift-guides.html` | C02–C07 and new guides grouped by decision | Refresh existing hub |
| O01 | How to choose a personalised gift: name, photo or message? · existing secondary URL if suitable; otherwise `/guides/choose-personalised-gift.html` | C01 and relevant product/category examples | Conditional existing-page decision |
| O02 | What to put in a gift box for your husband · `/guides/what-to-put-in-husband-gift-box.html` | C03 → C02 and real box examples | Wave 1 |
| O03 | Birthday gifts under Rs. 2,000: how to choose · `/guides/birthday-gifts-under-2000.html` | C04, then C15 once ready | Wave 2 |
| O04 | Nikkah Nama folder vs certificate frame · `/guides/nikkah-nama-folder-vs-frame.html` | C07, C08 and C09 | Wave 1 |
| O05 | How to choose a photo for your custom frame · `/guides/choose-photo-for-custom-frame.html` | C10 and the verified example products | Wave 2 |
| O06 | What to send on WhatsApp and when to pay delivery charges · `/how-it-works.html` + `/delivery-returns.html` | C01 and close-to-purchase disclosure on core pages | Refresh both with separate roles |
| O07 | Regular photo mug vs colour-changing magic mug · `/guides/photo-mug-vs-magic-mug.html` | C12, C13 and C14 | Wave 3 |
| O08 | First anniversary gifts with a photo, a date or a message · `/guides/first-anniversary-gift-ideas.html` | C05; link to a frame or hamper only where included as an example | Wave 3 |

The catalog shows 159 in-stock products with an effective item price above zero and at or below Rs. 2,000 in this snapshot. That count includes unrelated inventory and excludes shipping, so curate a gift-appropriate subset before building C15. For a true Rs. 2,000 delivered total, a confirmed Rs. 300 delivery fee leaves Rs. 1,700 for the item, before any paid options. Refresh price and availability from the catalog.

## 3. Contextual hierarchy and internal links

| Placement | Destination | Suggested anchor and reason |
|---|---|---|
| Homepage buying navigation | C02, C07, C04 and quality-checked categories | “Shop personalised gift boxes”, “Shop Nikkah gifts”, “Birthday gifts”. A crawler and a customer can reach real destinations from the homepage. |
| O00 occasion cards | C04, C05, C07 | “Shop birthday gifts”, “Shop anniversary gifts”, “Explore Nikkah gifts”. Keep a separate card row for original articles. |
| O02 after the recommendation | C03, C02, one matching SKU | “Gift boxes for your husband”, “compare all gift boxes”, followed by a product-name link where the discussion names it. |
| O04 after each format section | C08 or C09; C07 in final onward-shopping section | “Velvet Nikkah Nama folder” or “Nikkah certificate frame”, matched to the respective format. |
| C07 beside product choices | C08 and C09 | Use each product name. Add the comparison guide in a short “Which format suits you?” supplementary block if it helps. |
| C04 budget section and O03 | C04 ↔ O03; then C15 when ready | “Birthday gifts under Rs. 2,000” for advice. “Shop gifts under Rs. 2,000” for the distinct collection. |
| Product breadcrumbs | Nearest valid category and home | Canonical links. Keep related products within the same decision path. |
| Near payment copy | O06 relevant page | “How design approval works” or “Delivery charges and payment”. Each goes to the page that answers it. |

Use server-delivered crawlable `<a href>` links for important category, article and product paths, including the JS storefront. The main content stays in the page’s primary context. Supplementary guidance, adjacent questions and cross-branch links go where they naturally help. Keep Anchor → destination intent consistent. [Google ecommerce site structure](https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure)

## 4. Writer-ready content briefs

**Brief pattern:** macro context defines what the page answers. The contextual vector is the order of those answers. Hierarchy moves from the main task to narrower questions. Flow connects each answer to the decision it enables, then moves into supplementary guidance. Where specifications, prices or policies matter, gather the real evidence before writing.

### C02 · Gift Boxes

- **Title:** Personalised Gift Boxes in Pakistan | GiftWALA. **H1:** Personalised Gift Boxes in Pakistan.
- **Opening answer:** State the types of gift boxes GiftWALA actually sells, what can be personalised and how buyers compare them. Place the in-stock assortment immediately after the short introduction.
- **Main sequence:** Shop gift boxes → Compare boxes by contents → Choose by occasion and recipient → Personalisation on selected boxes → How ordering and delivery charges work. Use headings such as “Gift boxes with perfume and a wallet” only if real products support the grouping. Show prices from live stock, not fixed article text.
- **Evidence:** Show GW-GB-001 and GW-GB-005 contents and packaging. Use GW-GB-007 for the birthday angle where available. List only included items, optional upgrades and verified stock. A gift-box card needs image, contents, item price and a direct product link.
- **Supplementary content:** O02 contents guide and delivery policy link adjacent to relevant copy. Provide a separate in-card link to each SKU. C02 owns boxes as a retail format; C03 owns choosing a gift for him.

### C07 · Nikkah Gifts

- **Title:** Personalised Nikkah Gifts in Pakistan | GiftWALA. **H1:** Personalised Nikkah Gifts in Pakistan.
- **Opening answer:** Present the actual couple keepsakes and explain how buyers pick between a folder and a frame. Link directly to both featured products.
- **Main sequence:** Shop Nikkah gifts → Compare available formats → Which names, date or wording can be added? → What is included? → How to approve and order. Add step-by-step details only after confirming them. Spec comparison rows must match live listings.
- **Evidence:** GW-NI-001 folder and GW-NI-003 frame pack shots, label format and dimensions, approved examples and current availability. Keep independent product pages precise to the item. Verify that the words “certificate frame” describe the sold item and that buyers know whether any printed insert is included.
- **Supplementary content:** O04 decision guide, O06 payment details and links to product variants. Map spelling variants on this URL. Keep official registration and legal status out of retail copy.

### O02 · What to Put in a Gift Box for Your Husband

- **Title/H1:** What to Put in a Gift Box for Your Husband. **Macro context:** Gift box contents. **Primary action:** Compare real examples, then shop by recipient or contents.
- **Answer and heading flow:** Start with 3 combinations based on intended use. Then “Practical gift box”, “Fragrance-led gift box”, “Keepsake-led gift box”, “How to match the box to the occasion and budget”, and “Check the contents before you order”. Put concrete item lists near the top so the page answers the search immediately. State clearly when an idea is a suggestion versus a purchasable ready set.
- **Evidence:** An opened GiftWALA box, labels on included items, what can be personalised and pricing examples with a verification date if manually written. Link GW-GB-005 or GW-GB-007 only where its real contents match the paragraph. No generic invented contents.
- **Bridges:** C03 in the recipient/budget paragraph, C02 after the section comparing contents. A support link to O06 covers advance delivery questions if readers need it.

### O04 · Nikkah Nama Folder vs Certificate Frame

- **Title/H1:** Nikkah Nama Folder vs Certificate Frame: Which Should You Choose? **Macro context:** The right keepsake format.
- **Answer and heading flow:** Give the storage/presentation versus display distinction as applicable to the actual products. Follow with a compact comparison by use, physical dimensions, materials, what’s included and personalisation → when to choose each → order details checklist → links to the two formats.
- **Evidence:** Side-by-side real photos. Show exactly what arrives. Demonstrate anonymised example initials, the date placement and measured dimensions. Get consent before using customer photos or names. Cite actual specifications rather than generic “A4” assumptions.
- **Bridges:** Link to C08 inside the folder section, C09 inside the frame section and C07 at the end. Keep the comparison independent of changing sale prices or use current data.

### O03 and O05 · Second-wave production outlines

- **O03 birthday budget:** Explain item versus delivered budget immediately. Curate at least one verified affordable mug and frame. Add a “which gift suits whom” section. Link to C04. Recheck live items and prices at publication and after major price or shipping changes. Avoid assigning a gift box under the cap unless an actual box qualifies.
- **O05 frame photo:** Start with a visible before/after crop; use three examples including one group image and one portrait. Explain format, aspect ratio, safe margins and how to send the selected photo. Use first-hand guidance from real print requirements. Link to C10 and verified frame examples. Add magic mirror guidance only if a matching live product is confirmed.

## 5. Technical work and 90-day publication sequence

1. **Days 1–7 · Fix destinations and establish baseline.** Recheck the previously observed `/category/gift-boxes`, `/category/frames-and-wall-art` and `/category/mugs-and-bottles` sitemap URLs that returned 404. Filtered shop pages previously pointed their canonical at generic All Shop. Choose the preferred category URLs, serve a visibly correct catalog plus crawlable links at those paths, and align canonical, internal links and sitemap. Correct the `{0}` product canonical observed on two previously tested product URLs; test currently listed SKUs again before publication. Don’t send category canonicals to a failing URL or list both filtered and canonical equivalents as preferred URLs. Recheck live and capture URL Inspection information where available. [Google URL structure](https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites) · [Google faceted navigation](https://developers.google.com/crawling/docs/faceted-navigation)
2. **Days 8–21 · Publish two complete branches.** Update C01 links, C02, C03, C07, C08 and C09. Publish O02 and O04 when their core destinations work and original photos/specs are ready. Refresh O00 cards and O06 fulfillment language. Coordinate merchandising so each article points to something customers can actually buy.
3. **Days 22–45 · Add birthday, frames and mugs coverage.** Refresh C04, C10, C12, C13 and C14. Publish O03 and O05. If frame or mug category routing remains unresolved, sequence the ready branches first. Add product structured data only if visible price, availability and SKU match. Check vendor-specific properties and supported product variants against official guidance. [Google ecommerce best practices](https://developers.google.com/search/docs/specialty/ecommerce/) · [Google product variants](https://developers.google.com/search/docs/appearance/structured-data/product-variants)
4. **Days 46–65 · Extend proven paths.** Refresh C05 and C06, then publish O07 and O08. Decide the secondary personalised-gifts page with query-by-page data when available. Build C15 when it has a maintained gift selection. Keep any price/stock comparison synchronised.
5. **Days 66–90 · Reconfigure from evidence.** Compare equal 28-day periods after pages have had time to be crawled. Review queries that bring qualified visits, the page showing for them and which editorial entries send shoppers to products. Expand jewellery or hoodies according to observed demand and fit. If two pages alternate on the same task, verify whether content overlaps and whether each earns distinct queries before merging.

**Definition of ready:** correct live HTTP 200, appropriate self-referencing canonical on the preferred page, indexed eligibility checked, useful main content visible on mobile, direct links between the right destinations, verified retail information and at least one original proof asset on a priority page. Verify structured data matches the visible item details. Keep site claims about payment, stock and delivery current across page types.

## 6. Validation and reporting

- **Baseline:** prior Search Console screenshot shows 75 clicks, 710 impressions, 10.6% CTR and 4.9 average position in the selected report. Use a fresh export for actual per-query decisions. The screenshot can’t identify the URL earning a given query.
- **Search measurement:** report Pakistan Web, clear dates and comparable periods. Keep branded and non-branded segments separate. Collect query→page via the API/export where available, or filter a query or URL to break down its counterpart. Inspect priority URLs and record the Google-selected canonical if shown.
- **Commercial measurement:** if analytics is available, track organic visits that reach product pages, add to cart, start checkout and purchase. Match tracked purchases against confirmed orders where possible and check event quality before treating analytics totals as revenue.
- **Opportunity rules:** indexed with impressions but low CTR at similar positions → revise title/snippet and check intent; URL receiving the wrong query → review page purpose and links; useful guide with qualified readers but little product exploration → inspect product choices and bridge placement; search gap with real inventory and distinct results → consider a new page. Evaluate direction over time and avoid hard targets based on a small sample.
- **Private metrics still needed:** the research used public search results and live storefront data. Search Console page/query-level rows, exact Pakistan monthly volumes and commercial analytics were unavailable. The [research register](./GIFTWALA-KEYWORD-RESEARCH.md) records tested formulations and confidence. The most useful next input is a recent 90-day Search Console export and, if needed, a Keyword Planner export filtered to Pakistan. [Search Console report exports](https://support.google.com/webmasters/answer/12919797) · [Google Keyword Planner](https://support.google.com/google-ads/answer/7337243)
