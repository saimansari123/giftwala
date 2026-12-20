# GiftWALA semantic SEO plan

**Market:** Pakistan · **Goal:** Grow non-brand organic visits that lead to product views, checkout and orders.

## Findings and first decisions

- The homepage and `/personalised-gifts-pakistan.html` both target “personalised gifts in Pakistan” in their titles. Use the homepage as the provisional shopping destination for that cluster. Review Search Console query-by-page data before changing the role of the second URL. If it earns relevant demand of its own, develop it as a guide to choosing and ordering personalised gifts. If the two pages consistently serve the same searches and offer substantially the same content, consider consolidating and redirecting the secondary URL after reviewing its links and performance.
- Birthday, anniversary, Nikkah, gifts-for-him, gifts-for-her and Gift Guides pages returned HTTP 200. The Gift Guides source sends its three occasion cards to category filters. Point those cards to the existing occasion pages and put separate product-category links inside the pages where they help readers shop.
- `/category/gift-boxes`, `/category/frames-and-wall-art` and `/category/mugs-and-bottles` are listed in the live sitemap and returned 404 in direct live checks. Their legacy `/all-shop.html?category=...` filters returned 200 and declared the generic `/all-shop.html` canonical. Choose a single working indexable URL per category, use it consistently in HTML links and the sitemap, and verify the page visibly loads the right product set when opened directly on mobile.
- Two live product URLs (`GW-NI-001` and `GW-FW-001`) returned 200 with the canonical placeholder `https://giftwalapk.store/{0}` in the returned HTML. Fix canonical generation for valid product URLs and spot-check products from several categories before promoting them in new articles.
- The shared Search Console screenshot showed 75 clicks, 710 impressions, 10.6% CTR and average position 4.9 with the three-month filter selected. Treat it as a historical site-level baseline. Keyword priorities below come from catalog fit, search intent and sampled public results. Monthly search volume, keyword difficulty, current rankings and private query-by-page metrics are unverified.

## Keyword map

Use spelling variants naturally on the same page: personalised / personalized / customised / customized, and Nikkah / Nikah. A product page owns a specific item or model. A category page owns a product type. An occasion or recipient page curates multiple product types. A guide answers a question and links to its shopping destination.

| Priority | Search intent | Primary keyword and useful variants | Destination and work |
|---|---|---|---|
| P1 | Shop broadly | personalised gifts in Pakistan · customized gifts Pakistan · custom photo and name gifts | Homepage `/`. Link directly to curated categories and occasion pages. Explain the design approval process and options with brand-owned examples. |
| P1 | Shop by product type | gift boxes in Pakistan · personalized gift boxes · gift hampers in Pakistan | Gift Boxes collection. Repair and verify `/category/gift-boxes` or designate a working replacement. Show actual box contents, product options and price ranges. |
| P1 | Shop by recipient | gifts for him in Pakistan · gift for husband · gift box for husband | `/gifts-for-him.html`. Add curated sets for husband, dad and brother. Send general box shoppers to Gift Boxes. |
| P1 | Shop by occasion | birthday gifts in Pakistan · personalised birthday gifts · birthday gift box | `/birthday-gifts-pakistan.html`. Give box, mug and frame options with anchor links to individual products. |
| P1 | Shop for a wedding occasion | Nikkah gifts in Pakistan · nikah gifts for couples · personalised Islamic wedding gifts | `/nikkah-gifts-pakistan.html`. Separate folders, certificate frames and other gifts. |
| P1 | Buy a specific item | customized Nikkah Nama folder · velvet Nikah Nama · personalised certificate folder | `/product.html?id=GW-NI-001` (catalog SKU). Show actual materials, dimensions, included items and what text can be customised. Give a certificate-frame SKU its own item-level terms. |
| P2 | Shop by occasion | anniversary gifts in Pakistan · personalised anniversary gifts · couple anniversary gifts | `/anniversary-gifts-pakistan.html`. Curate gifts by recipient and price bracket. Feature anniversary-specific products. |
| P2 | Shop by recipient | gifts for her in Pakistan · personalised gifts for wife · gifts for sister | `/gifts-for-her.html`. Use examples chosen for each recipient and link to products and the relevant occasion pages. |
| P2 | Shop by product type | customized photo frames Pakistan · personalised photo frames · acrylic photo frame | Frames & Wall Art collection. Repair or designate a canonical URL. Give “3D magic mirror frame” its own product target where relevant, such as catalog SKU `GW-FW-001`. |
| P2 | Shop by product type | customized mugs in Pakistan · personalised mugs · photo or name mug | Mugs & Bottles collection. Repair or designate a canonical URL. Group photo, name and magic mugs with links to the actual items; split a dedicated mug collection later only if inventory and query evidence justify it. |
| P2 | Discover ideas | gift ideas in Pakistan · personalised gift ideas | `/gift-guides.html`. Turn it into the editorial hub, with links to articles and occasion pages grouped by shopper need. |
| P3 | Shop within a budget | gifts under Rs. 2,000 in Pakistan · affordable personalised gifts | Candidate collection after validating a stable range of in-stock products and the meaning of the price cap. A narrower birthday budgeting article can be published first. State clearly whether delivery is included. |

## Blog calendar and briefs

Slugs are proposed. Each guide should have a single main shopping destination, a related guide where useful, and real examples photographed or checked by GiftWALA.

| Schedule | Article and suggested URL | Answer to deliver | Main link |
|---|---|---|---|
| Week 2 | **What to Put in a Gift Box for Your Husband** · `/guides/what-to-put-in-husband-gift-box.html` | Compare practical, fragrance and keepsake combinations. Show real examples and which items are included or customisable, using verified price brackets. | Gifts for Him; secondary link to Gift Boxes once its URL is verified. |
| Week 2 | **Birthday Gifts Under Rs. 2,000 in Pakistan: How to Choose** · `/guides/birthday-gifts-under-2000.html` | Group in-stock mugs, frames and accessories by recipient. Show item price and the delivery-adjusted total separately. | Birthday Gifts |
| Week 3 | **Nikkah Nama Folder vs Certificate Frame: Which Should You Choose?** · `/guides/nikkah-nama-folder-vs-frame.html` | Compare display versus storage, size, materials and personalisation using real photos. Give a practical names/date spelling checklist. | Nikkah Gifts, with direct links to the matching folder and frame. |
| Week 4 | **How to Choose a Photo for an Acrylic or Magic Mirror Frame** · `/guides/choose-photo-for-custom-frame.html` | Explain cropping, lighting and photo selection with GiftWALA examples. State only production requirements the store has confirmed. | Frames collection once verified; feature the applicable product pages. |
| Days 31–60 | **Photo Mug vs Magic Mug: Which Makes a Better Gift?** | Compare what the buyer sees, personalisation options and care instructions by item. | Mugs collection |
| Days 31–60 | **First Anniversary Gifts: A Photo, a Date or a Personal Message** | Help readers choose one meaningful detail. Show examples using a frame, keepsake or hamper. | Anniversary Gifts |

### Brief for the first article

**Primary query:** what to put in a gift box for husband. **Supporting angles:** personalised gift box ideas for husband, birthday hamper contents, anniversary hamper ideas.

1. Open with three suggested combinations and who each suits.
2. Show one real GiftWALA box with a photo and an exact contents list. Explain what the buyer can personalise and what is included by default.
3. Explain gift selection by occasion and budget. Include a short checklist for spelling, date and photo approval.
4. Link to Gifts for Him and an in-stock example. Explain the Rs. 300 advance delivery charge and when the remaining balance can be paid by COD, after verifying the live policy wording. Keep prep time and delivery promises consistent with checkout.

## Rollout and success checks

1. **Week 1:** Fix category routing, sitemap agreement and product canonicals. Choose the homepage/secondary landing-page roles from available query data, make Gift Guides reachable via standard HTML links and update the existing Birthday, Gifts for Him and Nikkah pages with curated products and unique copy.
2. **Weeks 2–4:** Publish the four articles above, connect them to their destination pages, and upgrade Anniversary, Gifts for Her, Frames and Mugs as their links and product data are verified. On commercial pages show in-stock picks, price, what can be customised, real product photos and the delivery/payment terms. Add direct HTML product links to dedicated product pages.
3. **Days 31–60:** Compare equal 28-day periods in Search Console with the same Web and Pakistan filters. Review query and page together, split branded and non-branded terms, and use mobile as a separate view. Track non-brand clicks and impressions by cluster, CTR at comparable positions, indexed priority URLs and organic orders if analytics attribution is available. A query with impressions and weak CTR is a snippet candidate; multiple URLs repeatedly serving it warrant an intent/overlap review.
4. **Validation input:** Use the Search Console Performance export for the last 90 days for Queries and Pages. For priority terms, apply the query filter and inspect the Pages tab to see which URLs receive the impressions. Use Pakistan Keyword Planner data if monthly volumes are needed. Reorder the backlog around verified opportunity and catalog fit.

## Research references

- [Xtream Gifts — gift boxes](https://xtream.pk/gift-boxes-pakistan/) and [The Customized Shop — personalised birthday box](https://thecustomizedshop.pk/product/personalized-birthday-gift-box-made-with-love/) illustrate shopping intent for gift boxes and item-level specificity.
- [Design Your Own — birthday collection](https://designyourown.pk/collections/birthday) and [anniversary collection](https://designyourown.pk/collections/anniversary) illustrate separate occasion shopping destinations.
- [GiftYour — velvet Nikkah Nama](https://giftyour.com/product/personalized-velvet-nikkah-nama/) and [Xtream Gifts — Nikkah gifts](https://xtream.pk/nikkah-gifts/) illustrate distinct item-level and occasion-level searches.
- [Gift Company — gifts under Rs. 2,000](https://giftcompany.pk/collections/gift-under-2000), [Custom Print — custom mugs](https://customprint.pk/product-category/custom-printing/custom-mugs/) and [The Gift Craft — 3D mirror frame](https://thegiftcraft.store/products/customized-2-in-1-3d-magic-mirror-frame/) show product or collection formats for those searches.
- [Google Search Central — ecommerce navigation](https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure) and [ecommerce URL structure](https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites) support the internal linking and URL recommendations.
