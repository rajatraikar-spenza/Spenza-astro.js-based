/**
 * Redirects this repo decided on, as opposed to the ones WordPress serves.
 *
 * `wp-redirects.json` is a *capture* — `npm run wp:redirects` writes it from
 * WordPress' own 301 table, so anything hand-added there is lost the next time
 * that script runs. These are editorial decisions about URLs this site owns, so
 * they need somewhere that a mirror run cannot overwrite.
 *
 * Merged into the same redirect table as the captured ones by
 * `scripts/aws-build-cf-function.mjs`, excluded from the sitemap by
 * `astro.config.mjs`, and served as HTML stand-ins by `[...wpRedirect].astro`
 * when `HOST_REDIRECTS` is unset. One entry here reaches all three.
 *
 * ---- The five shell routes (audit finding T02) -----------------------------
 *
 * `/demo/`, `/device-vendors-demo/`, `/enterprises-demo/`, `/mno/` and
 * `/telecom-savings-calculator/` were in the sitemap and returned HTTP 200, but
 * all five rendered the *blog archive* — headline "Latest Telecom Industry
 * Insights", a newsletter field, category pills and a search box. Their five
 * partials were byte-identical apart from the form `action` carrying each
 * slug. They are mirror artefacts: WordPress served the archive template for
 * URLs that had no page behind them, and the import captured that five times.
 *
 * So the site was submitting five duplicate copies of its own archive to
 * Google, and any visitor arriving on one got a page about nothing they asked
 * for.
 *
 * Redirected rather than retired because all five rank. Over the 16-month
 * Search Console window they carry ~9 clicks and ~1,818 impressions between
 * them, and `/mno/` sits at position 8.3 — page one. A 410 throws that away and
 * still dead-ends the visitor; a redirect keeps the signal and lands them
 * somewhere that answers the question.
 *
 * Each target is the closest page that actually serves the intent, not the
 * nearest sales page. Revisit any of them by editing this file — nothing else
 * needs to change.
 */
export const SITE_REDIRECTS = {
  /**
   * The demo forms are Gravity Forms 19 and 20, and 20 lives on /contact-us/.
   * There is no dedicated demo page to send these to, which is what the audit
   * concluded as well.
   */
  '/demo/': '/contact-us/',

  /**
   * Same reasoning, and the Conversion Plan names /contact-us/ as the
   * commercial destination for the enterprise mobility hub (H6).
   */
  '/enterprises-demo/': '/contact-us/',

  /**
   * Device vendors are OEM and hardware buyers, and /connected-devices/ is
   * their solution page — it is the commercial destination the Conversion Plan
   * gives the eSIM & Provisioning hub (H3). More useful than a generic contact
   * form for someone who searched for a device demo.
   */
  '/device-vendors-demo/': '/connected-devices/',

  /**
   * Not a sales page, deliberately. Four post bodies link here as a glossary
   * definition — "Mobile Network Operator (<a href="/mno/">MNO</a>)" — so the
   * link is a request for an explanation, and someone ranking at position 8.3
   * for this wants the same thing. This article defines MNO against MVNO, MVNE
   * and MVNA, which is the answer both audiences came for.
   *
   * If a real MNO *offering* page is ever built, point this at it instead and
   * relink those four posts at the article directly.
   */
  '/mno/': '/mvno/mno-mvno-mvne-mvna-roles/',

  /**
   * There is no savings calculator, and /mvno-calculator/ is not one — it
   * estimates what launching an MVNO costs, which is the opposite intent to
   * "how much could I save". Sending 691 impressions of savings intent at a
   * launch-cost tool would be a worse answer than none.
   *
   * This pointed at /connectivity-revenue-optimization/, then the page about
   * reducing telecom spend. That page became the Voice Observability Solution,
   * so this now lands on a different topic — kept pointing there only because
   * the old URL is itself a redirect now, and a chain fails the CloudFront
   * build. Moved in Dec 2026 to the business-mobile cost post, the closest
   * telecom-spend answer the site has.
   */
  '/telecom-savings-calculator/': '/tem/business-mobile-cost-quality/',

  /**
   * The old revenue/spend Solution page. It first followed the page's rename to
   * the Voice Observability Solution, an unrelated topic; since Dec 2026 it goes
   * to Control Hub, which is where spend and revenue control now live. A
   * redirect whose target is this key is a chain, and the CloudFront function
   * build rejects chains.
   */
  '/connectivity-revenue-optimization/': '/controlhub/',

  /**
   * Audit finding T05. The inventory records this as a private post, and the
   * URL 404s, but a public Google Fi case study exists at /mvno/google-fi/ —
   * so this looks like a predecessor whose inbound links now dead-end.
   *
   * The private source stays private; this only routes the old public URL at
   * the page that replaced it.
   */
  '/mvno/google-fi-case-study/': '/mvno/google-fi/',

  /**
   * ---- Blog cleanup, Week 1: broken URLs ------------------------------------
   *
   * From the blog architecture plan (crawl of 13 Oct 2026, Search Console
   * 1 Apr – 6 Oct). Each of these returned 404 while Google still showed it,
   * and each points at the live article it was a malformed or retired copy of.
   */

  /**
   * The launch-cost article was published under a doubled slug, and WordPress
   * then recorded the clean URL — the one holding 6,304 impressions at
   * position 6.4 — as a 301 *to* the typo. The post is republished at the
   * clean slug, the captured rule is gone from `wp-redirects.json`, and the
   * typo now points the right way. Both have to ship together: with the old
   * rule still captured, the two would loop.
   */
  '/mvno/mvno-mvno-launch-cost/': '/mvno/mvno-launch-cost/',

  /** Old slug, same article; 1,013 impressions and 5 clicks while it 404'd. */
  '/telecom/5g-standalone-vs-non-standalone/': '/telecom/telecom-5g-standalone-vs-non-standalone/',

  /** Old slug, same article; 156 impressions while it 404'd. */
  '/iot/consumer-iot-vs-industrial-iot/': '/iot/consumer-iot-vs-industrial-iot-iiot-key-differences/',

  // Malformed variants of live slugs, each still listed in Google.
  '/esim/esim-for-iot/': '/esim/iot-sim-cards-guide/',
  '/esim/iot-s-management-guide/': '/esim/iot-sim-management-guide/',
  '/mvno/google-fi-5g-refind/': '/mvno/google-fi-2/',
  '/mvno/mvno-provider-selection/': '/telecom/oss-bss-checklist/',
  '/telecom/5g-via-4g-speed-comparison/': '/telecom/5g-vs-4g-speed-comparison/',
  '/telecom/5g-vs-5g-plus-vs-5g-uc-vs-5g-uw/': '/telecom/5g-vs-5ge-vs-5g-plus-vs-5g-uc-vs-5g-uw/',
  '/telecom/5g-vs-5ge-vs-5g-plus-vs-5g-uc-vs-5g-uw-carrier-branding-decoded/': '/telecom/5g-vs-5ge-vs-5g-plus-vs-5g-uc-vs-5g-uw/',
  '/telecom/5g-vs-5ge-vs-5g-plus-vs-5g-uc-vs-5g-uw-decoded/': '/telecom/5g-vs-5ge-vs-5g-plus-vs-5g-uc-vs-5g-uw/',
  '/telecom/5g-vs-5ge-vs-5g-plus-wp-uc-uw/': '/telecom/5g-vs-5ge-vs-5g-plus-vs-5g-uc-vs-5g-uw/',
  '/telecom/bss-for-form/': '/telecom/bss-full-form/',
  '/telecom/skype-vs-zoom-teams-comparison/': '/telecom/skype-vs-zoom-vs-teams-comparison/',

  /**
   * ---- Blog cleanup, Week 1: the 43 removed posts --------------------------
   *
   * Thin, duplicate or off-topic posts the plan retires outright, each sent to
   * the live page that now answers the same question. Every target is the
   * page's current URL, not the one the plan will give it later: several
   * targets are themselves due a new slug, and pointing at that now would be a
   * redirect to a 404. Repoint these when those reslugs ship — the build
   * fails on a chain, so it will say which.
   *
   * Inbound links in post bodies were replaced in WordPress before these
   * posts were unpublished, so these catch only external links and search.
   */
  '/byod/byod-planning/': '/byod/byod-in-2025-benefits-risks-and-best-practices/',
  '/byod/byod-policies/': '/byod/byod-in-2025-benefits-risks-and-best-practices/',
  '/esim/esim-covid-19/': '/esim/esim/',
  '/esim/esim-for-travellers/': '/esim/esim-vs-physical-sim-airport-decision/',
  '/esim/esim-global-connectivity/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/esim/esim-transformation/': '/esim/esim/',
  '/esim/esim-transforming-iot-connectivity/': '/esim/iot-sim-cards-guide/',
  '/esim/iot-esim-connectivity/': '/esim/iot-sim-cards-guide/',
  '/esim/iot-management-remote-esim-provisioning/': '/esim/what-is-remote-sim-provisioning-rsp-guide-2026/',
  '/mvno/design-mvno-user-experience/': '/uxhub/',
  '/mvno/global-mvno-expansion/': '/mvno/mvno-network-selection/',
  '/mvno/iot-mvno-industrial-automation/': '/mvno/iot-mvnos-vs-traditional/',
  '/mvno/monetize-baby-monitor-connectivity/': '/esim/esim-for-oems/',
  '/mvno/mvno-differentiation/': '/mvno/top-mvno-marketing-strategies/',
  '/mvno/mvno-management-solution/': '/mvne/',
  '/mvno/us-mvno-introduction/': '/mvno/launch-mvno-us-guide/',
  '/spenza-product/bulk-import-operations/': '/controlhub/',
  '/spenza-product/create-branded-mobile-experience-for-enterprise-user/': '/uxhub/',
  '/spenza-product/pdf-parsing-for-telecom-invoices/': '/controlhub/',
  '/spenza-product/purchase-plan/': '/spenza-product/purchasing-spenza-marketplace-plans/',
  '/spenza-product/spenza-admin-dashboard-overview/': '/controlhub/',
  '/spenza-product/spenza-business-continuity/': '/esim/business-internet-failover/',
  '/spenza-product/spenza-super-admin-overview/': '/spenza-product/taas-billing-plan-bundling/',
  '/spenza-product/unlock-operational-efficiency-with-spenza-iot-aggregation-platform/': '/iot-solutions/',
  '/telecom/caas-for-iot/': '/iot-solutions/',
  '/telecom/dual-esim-support-iphone-13/': '/esim/dual-sim-esim/',
  '/telecom/employee-mobile-service/': '/telecom/connectivity-as-a-benefit/',
  '/telecom/global-iot-network-management-simplified/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/telecom/impact-5g-enterprise/': '/telecom/5g-vs-4g-speed-comparison/',
  '/telecom/integrated-connectivity-management/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/telecom/iot-connectivity-management-platform/': '/esim/leading-iot-connectivity-management-platforms/',
  '/telecom/iot-connectivity/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/telecom/iot-device-management/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/telecom/iot-regional-plan-flexibility/': '/iot/global-iot-connectivity-2026/',
  '/telecom/mobile-plan-management-simplified/': '/tem/business-mobile-cost-quality/',
  '/telecom/telecom-expense-management-api/': '/tem/what-is-telecom-expense-management-tem/',
  '/telecom/telecom-expense-management/': '/tem/what-is-telecom-expense-management-tem/',
  '/telecom/why-is-mobile-roaming-expensive/': '/mvno-calculator/',
  '/telecom/wireless-telecom-expense-management/': '/tem/wireless-expense-management-challenges/',
  '/tem/hidden-mobile-service-costs/': '/tem/business-mobile-cost-quality/',
  '/tem/telecom-billing-mistakes/': '/tem/telecom-compliance-audits/',
  '/tem/traditional-connectivity-plans/': '/tem/business-mobile-cost-quality/',
  '/tem/wireless-connectivity-management-enterprises/': '/tem/wireless-expense-management-challenges/',

  /**
   * ---- The three hub rewrites (Oct 2026) ------------------------------------
   *
   * Twelve posts fold into three rewritten hubs that keep their URLs:
   * /esim/leading-iot-connectivity-management-platforms/, /telecom/oss-bss/ and
   * /mvno/launch-mvno-us-guide/. Each donor below 301s straight to its hub.
   *
   * These are inert until the donor is unpublished in WordPress. While a donor
   * is still a published post its route is a real page, and a real page wins
   * over a redirect — so merging this ahead of the unpublish is safe, and the
   * redirects take effect in the same build that drops the donors.
   *
   * Each donor also appears under its legacy /blog/<slug>/ alias. Those aliases
   * are generated from wp-posts.json and point at the donor's own URL, which
   * becomes a redirect source here, so left alone they would be a chain and fail
   * the build. Listing them explicitly sends them to the hub in one hop.
   *
   * /telecom/iot-connectivity-management-platform/ and /mvno/us-mvno-introduction/
   * already redirect to their hubs, above.
   */
  '/esim/iot-connectivity-platforms/': '/esim/leading-iot-connectivity-management-platforms/',
  '/esim/best-iot-connectivity-management-platform/': '/esim/leading-iot-connectivity-management-platforms/',
  '/telecom/what-is-connectivity-management-platform-cmp/': '/esim/leading-iot-connectivity-management-platforms/',
  '/telecom/iot-connectivity-management-platform-features-2025/': '/esim/leading-iot-connectivity-management-platforms/',
  '/esim/optimize-iot-deployment-connectivity-management-platform/': '/esim/leading-iot-connectivity-management-platforms/',
  '/blog/iot-connectivity-platforms/': '/esim/leading-iot-connectivity-management-platforms/',
  '/blog/best-iot-connectivity-management-platform/': '/esim/leading-iot-connectivity-management-platforms/',
  '/blog/what-is-connectivity-management-platform-cmp/': '/esim/leading-iot-connectivity-management-platforms/',
  '/blog/iot-connectivity-management-platform-features-2025/': '/esim/leading-iot-connectivity-management-platforms/',
  '/blog/optimize-iot-deployment-connectivity-management-platform/': '/esim/leading-iot-connectivity-management-platforms/',
  // Was captured pointing at /esim/iot-connectivity-platforms/, itself a donor now.
  '/iot/iot-connectivity-platform/': '/esim/leading-iot-connectivity-management-platforms/',

  '/telecom/oss-full-form/': '/telecom/oss-bss/',
  '/blog/oss-full-form/': '/telecom/oss-bss/',

  '/mvno/mvno-launch-checklist/': '/mvno/launch-mvno-us-guide/',
  '/mvno/top-10-tips-launching-mvno-us-2025/': '/mvno/launch-mvno-us-guide/',
  '/mvno/launch-us-mvno-now/': '/mvno/launch-mvno-us-guide/',
  '/mvno/how-to-set-up-mvno/': '/mvno/launch-mvno-us-guide/',
  '/blog/mvno-launch-checklist/': '/mvno/launch-mvno-us-guide/',
  '/blog/top-10-tips-launching-mvno-us-2025/': '/mvno/launch-mvno-us-guide/',
  '/blog/launch-us-mvno-now/': '/mvno/launch-mvno-us-guide/',
  '/blog/how-to-set-up-mvno/': '/mvno/launch-mvno-us-guide/',
  // Was captured pointing at /mvno/how-to-set-up-mvno/, itself a donor now.
  '/blog/how-to-set-up-mvno-2025-guide/': '/mvno/launch-mvno-us-guide/',

  // MVNO and MVNE, batch 1: roles pillar and white-label guide. Inert until the donors are unpublished.
  // Roles pillar: six overlapping MNO/MVNO/MVNE/MVNA posts.
  '/mvno/mno-vs-mvnos/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mno-vs-mvnos/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/mvno/mvne-explained/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mvne-explained/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/mvno/mvne-mvna-mno-to-launch-mvno/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mvne-mvna-mno-to-launch-mvno/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/mvno/mvno-vs-mvne/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mvno-vs-mvne/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/spenza-product/what-is-mvne-strategy-services/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/what-is-mvne-strategy-services/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/telecom/mvne-vs-mvna/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mvne-vs-mvna/': '/mvno/mno-mvno-mvne-mvna-roles/',
  // Was captured pointing at /mvno/mvne-explained/, itself a donor now.
  '/mvne-platform/': '/mvno/mno-mvno-mvne-mvna-roles/',
  // White label: the ranking guide moves to the evergreen slug; three posts fold in.
  '/mvno/brand-mvnos-revolutionizing-mobile/': '/mvno/white-label-mvno/',
  '/blog/brand-mvnos-revolutionizing-mobile/': '/mvno/white-label-mvno/',
  '/mvno/branded-reseller-mvno/': '/mvno/white-label-mvno/',
  '/blog/branded-reseller-mvno/': '/mvno/white-label-mvno/',
  '/mvno/how-to-launch-mvno-non-telco-brand-2025/': '/mvno/white-label-mvno/',
  '/blog/how-to-launch-mvno-non-telco-brand-2025/': '/mvno/white-label-mvno/',
  '/mvno/white-label-mvno-launch-guide-2025/': '/mvno/white-label-mvno/',
  '/blog/white-label-mvno-launch-guide-2025/': '/mvno/white-label-mvno/',
  // Was captured pointing at /mvno/brand-mvnos-revolutionizing-mobile/, itself a donor now.
  '/mvno/how-consumer-brands-are-revolutionizing-mobile-telecom/': '/mvno/white-label-mvno/',
  // Billing platforms pillar: the BSS-providers post folds in.
  '/mvno/bss-providers-mvno-billing/': '/mvno/mvno-billing-platforms/',
  '/blog/bss-providers-mvno-billing/': '/mvno/mvno-billing-platforms/',
  // MVNO and MVNE, batch 2: what-is, types, MVNE launch, 7-day launch, mistakes, OSS/BSS checklist, regulatory. Inert until donors are unpublished; reslugs are out of scope.
  '/mvno/what-are-mvnos/': '/mvno/mvno/',
  '/blog/what-are-mvnos/': '/mvno/mvno/',
  '/telecom/what-is-mvno/': '/mvno/mvno/',
  '/blog/what-is-mvno/': '/mvno/mvno/',
  '/mvno/light-mvno-overview/': '/mvno/mvno-types/',
  '/blog/light-mvno-overview/': '/mvno/mvno-types/',
  '/mvno/mvno-alternatives/': '/mvno/mvno-types/',
  '/blog/mvno-alternatives/': '/mvno/mvno-types/',
  '/telecom/full-mvno/': '/mvno/mvno-types/',
  '/blog/full-mvno/': '/mvno/mvno-types/',
  '/mvno/mvne-benefits/': '/mvno/how-mvnes-accelerate-mvno-launch/',
  '/blog/mvne-benefits/': '/mvno/how-mvnes-accelerate-mvno-launch/',
  '/telecom/could-based-mvne/': '/mvno/how-mvnes-accelerate-mvno-launch/',
  '/blog/could-based-mvne/': '/mvno/how-mvnes-accelerate-mvno-launch/',
  '/mvno/launching-mvno/': '/mvno/launch-mvno-7-days/',
  '/blog/launching-mvno/': '/mvno/launch-mvno-7-days/',
  '/mvno/mvno-in-a-box-for-brands/': '/mvno/launch-mvno-7-days/',
  '/blog/mvno-in-a-box-for-brands/': '/mvno/launch-mvno-7-days/',
  '/mvno/mvno-shopify-launch/': '/mvno/launch-mvno-7-days/',
  '/blog/mvno-shopify-launch/': '/mvno/launch-mvno-7-days/',
  '/spenza-product/reselling-mobile-plans-on-shopify-store/': '/mvno/launch-mvno-7-days/',
  '/blog/reselling-mobile-plans-on-shopify-store/': '/mvno/launch-mvno-7-days/',
  '/mvno/mvno-launching-myths-vs-reality/': '/mvno/biggest-mvno-mistakes-how-to-avoid-2026/',
  '/blog/mvno-launching-myths-vs-reality/': '/mvno/biggest-mvno-mistakes-how-to-avoid-2026/',
  '/mvno/mvne-provider-selection/': '/telecom/oss-bss-checklist/',
  '/blog/mvne-provider-selection/': '/telecom/oss-bss-checklist/',
  '/mvno/questions-to-ask-mvne-2025/': '/telecom/oss-bss-checklist/',
  '/blog/questions-to-ask-mvne-2025/': '/telecom/oss-bss-checklist/',
  // Captured pointing at donors or old slugs of this batch.
  '/blog/benefits-mvne-businesses/': '/mvno/how-mvnes-accelerate-mvno-launch/',
  '/blog/how-to-choose-the-right-mvne-provider-for-your-business/': '/telecom/oss-bss-checklist/',
  '/blog/how-to-launch-your-mvno-in-days-with-shopify-and-spenza/': '/mvno/launch-mvno-7-days/',
  '/blog/launching-mvno-with-spenza/': '/mvno/launch-mvno-7-days/',
  '/blog/what-are-mvnos-and-the-best-options-for-you/': '/mvno/mvno/',
  // MVNO category, last two merges.
  '/mvno/mvno-market-trends/': '/mvno/mvno-trends/',
  '/blog/mvno-market-trends/': '/mvno/mvno-trends/',
  '/mvno/top-mvno-go-to-market-strategies-2025/': '/mvno/top-mvno-marketing-strategies/',
  '/blog/top-mvno-go-to-market-strategies-2025/': '/mvno/top-mvno-marketing-strategies/',
  '/blog/emerging-trends-mvno-market/': '/mvno/mvno-trends/',
  // IoT connectivity and CMP category: 29 posts folded into 15 pages. Inert until the donors are unpublished.
  '/esim/iot-connectivity-solutions/': '/iot/iot-connectivity-comparison/',
  '/blog/iot-connectivity-solutions/': '/iot/iot-connectivity-comparison/',
  '/telecom/choosing-iot-device-connectivity-2025/': '/iot/iot-connectivity-comparison/',
  '/blog/choosing-iot-device-connectivity-2025/': '/iot/iot-connectivity-comparison/',
  '/telecom/iot-connectivity-strategies-2025/': '/iot/iot-connectivity-comparison/',
  '/blog/iot-connectivity-strategies-2025/': '/iot/iot-connectivity-comparison/',
  '/telecom/iot-connectivity-types-guide-2025/': '/iot/iot-connectivity-comparison/',
  '/blog/iot-connectivity-types-guide-2025/': '/iot/iot-connectivity-comparison/',
  '/esim/esim-multi-network-auto-transport/': '/iot/fleet-automotive-iot-connectivity-costs/',
  '/blog/esim-multi-network-auto-transport/': '/iot/fleet-automotive-iot-connectivity-costs/',
  '/telecom/fleet-management-integrated-connectivity-platform/': '/iot/fleet-automotive-iot-connectivity-costs/',
  '/blog/fleet-management-integrated-connectivity-platform/': '/iot/fleet-automotive-iot-connectivity-costs/',
  '/telecom/iot-fleet-cost-management-2025/': '/iot/fleet-automotive-iot-connectivity-costs/',
  '/blog/iot-fleet-cost-management-2025/': '/iot/fleet-automotive-iot-connectivity-costs/',
  '/esim/iot-data-plans-cost-optimization/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/blog/iot-data-plans-cost-optimization/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/esim/iot-esim-pricing-models/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/blog/iot-esim-pricing-models/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/telecom/choosing-iot-connectivity-plan/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/blog/choosing-iot-connectivity-plan/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/esim/iot-esim-introduction/': '/esim/iot-sim-cards-guide/',
  '/blog/iot-esim-introduction/': '/esim/iot-sim-cards-guide/',
  '/esim/sim-vs-esim-iot/': '/esim/iot-sim-cards-guide/',
  '/blog/sim-vs-esim-iot/': '/esim/iot-sim-cards-guide/',
  '/telecom/global-iot-sim-cards-2025/': '/esim/iot-sim-cards-guide/',
  '/blog/global-iot-sim-cards-2025/': '/esim/iot-sim-cards-guide/',
  '/esim/iot-esim-trends/': '/telecom/iot-connectivity-trends/',
  '/blog/iot-esim-trends/': '/telecom/iot-connectivity-trends/',
  '/esim/top-iot-trends/': '/telecom/iot-connectivity-trends/',
  '/blog/top-iot-trends/': '/telecom/iot-connectivity-trends/',
  '/telecom/future-of-iot-connectivity-2025/': '/telecom/iot-connectivity-trends/',
  '/blog/future-of-iot-connectivity-2025/': '/telecom/iot-connectivity-trends/',
  '/esim/unified-connectivity-management-iot/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/blog/unified-connectivity-management-iot/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/telecom/iot-connectivity-management-simplified/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/blog/iot-connectivity-management-simplified/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/esim/what-is-iot-roaming/': '/iot/global-iot-connectivity-2026/',
  '/blog/what-is-iot-roaming/': '/iot/global-iot-connectivity-2026/',
  '/mvno/global-iot-mvno-connectivity/': '/iot/global-iot-connectivity-2026/',
  '/blog/global-iot-mvno-connectivity/': '/iot/global-iot-connectivity-2026/',
  '/mvno/iot-mvno-esim/': '/mvno/iot-mvnos-vs-traditional/',
  '/blog/iot-mvno-esim/': '/mvno/iot-mvnos-vs-traditional/',
  '/mvno/mvno-iot-connectivity/': '/mvno/iot-mvnos-vs-traditional/',
  '/blog/mvno-iot-connectivity/': '/mvno/iot-mvnos-vs-traditional/',
  '/esim/eliminate-carrier-lock-in-esim/': '/telecom/single-carrier-iot-risks-2025/',
  '/blog/eliminate-carrier-lock-in-esim/': '/telecom/single-carrier-iot-risks-2025/',
  '/esim/nb-iot-vs-lte-m-comparison/': '/esim/nb-iot-vs-lte-m-vs-5g-redcap/',
  '/blog/nb-iot-vs-lte-m-comparison/': '/esim/nb-iot-vs-lte-m-vs-5g-redcap/',
  '/iot/m2m-vs-iot-key-differences-explained/': '/iot/what-is-m2m-machine-to-machine-sims/',
  '/blog/m2m-vs-iot-key-differences-explained/': '/iot/what-is-m2m-machine-to-machine-sims/',
  '/mvno/mvno-opportunities-smart-cities-urban-iot/': '/esim/smart-city-iot-connectivity-playbook-2026/',
  '/blog/mvno-opportunities-smart-cities-urban-iot/': '/esim/smart-city-iot-connectivity-playbook-2026/',
  '/telecom/iot-events/': '/telecom/must-attend-iot-and-mvno-events-in-2026/',
  '/blog/iot-events/': '/telecom/must-attend-iot-and-mvno-events-in-2026/',
  '/telecom/iot-logistics-supply-chain-connectivity/': '/iot/iot-asset-tracking-connectivity-guide/',
  '/blog/iot-logistics-supply-chain-connectivity/': '/iot/iot-asset-tracking-connectivity-guide/',
  '/telecom/reliable-connectivity-elder-care-medical-alert-systems/': '/telecom/iot-connectivity-healthcare-remote-patient-monitoring/',
  '/blog/reliable-connectivity-elder-care-medical-alert-systems/': '/telecom/iot-connectivity-healthcare-remote-patient-monitoring/',
  // Captured pointing at donors of this category.
  '/blog/how-iot-esim-technology-trends-are-shaping-connectivity-in-2025/': '/telecom/iot-connectivity-trends/',
  '/blog/mvno-capitalize-iot-connectivity-2025/': '/mvno/iot-mvnos-vs-traditional/',
  '/blog/spenza-simplifies-iot-connectivity-management/': '/telecom/single-pane-of-glass-iot-connectivity-management/',
  '/blog/telecom/iot-connectivity-strategies-2025/': '/iot/iot-connectivity-comparison/',
  '/telecom/how-to-choose-iot-connectivity-plan/': '/telecom/iot-connectivity-cost-guide-2025/',
  '/telecom/ultimate-guide-to-every-iot-connectivity-type-in-2025/': '/iot/iot-connectivity-comparison/',
  '/blog/could-mvne-in-telecom/': '/mvno/how-mvnes-accelerate-mvno-launch/',
  '/blog/mvno-billing-bss-providers-guide/': '/mvno/mvno-billing-platforms/',  // eSIM and provisioning category: 5 live donors folded into 4 pages. Inert until the donors are unpublished.
  '/esim/what-is-esim-orchestration/': '/esim/esim-orchestration-global-iot/',
  '/blog/what-is-esim-orchestration/': '/esim/esim-orchestration-global-iot/',
  '/esim/sgp-32-new-esim-standard/': '/esim/sgp-22-vs-sgp-32-esim-standards-guide/',
  '/blog/sgp-32-new-esim-standard/': '/esim/sgp-22-vs-sgp-32-esim-standards-guide/',
  '/esim/what-is-remote-esim-provisioning/': '/esim/what-is-remote-sim-provisioning-rsp-guide-2026/',
  '/blog/what-is-remote-esim-provisioning/': '/esim/what-is-remote-sim-provisioning-rsp-guide-2026/',
  '/mvno/esim-5g-mvno-2025/': '/mvno/mvno-esim-implementation/',
  '/blog/esim-5g-mvno-2025/': '/mvno/mvno-esim-implementation/',
  '/mvno/esim-mvno-disruption/': '/mvno/mvno-esim-implementation/',
  '/blog/esim-mvno-disruption/': '/mvno/mvno-esim-implementation/',
  // Captured pointing at donors of this batch.
  '/blog/how-esim-disrupting-mvno-market/': '/mvno/mvno-esim-implementation/',
  '/esim/what-is-esim/': '/esim/esim/',

  // Reseller and embedded category (4 Nov 2026): 12 donors into 6 pages.
  '/blog/embedded-connectivity-reshaping-tech-2025/': '/esim/esim-for-oems/',
  '/blog/esim-for-smart-devices-2025/': '/esim/esim-for-oems/',
  '/esim/embedded-connectivity-reshaping-tech-2025/': '/esim/esim-for-oems/',
  '/esim/esim-for-smart-devices-2025/': '/esim/esim-for-oems/',
  '/blog/branded-esim-marketplace/': '/esim/how-to-start-travel-esim-business/',
  '/esim/branded-esim-marketplace/': '/esim/how-to-start-travel-esim-business/',
  '/blog/esim-data-plans/': '/telecom/mobile-esim-plans/',
  '/telecom/esim-data-plans/': '/telecom/mobile-esim-plans/',
  '/blog/msp-reselling-connectivity-with-hardware/': '/telecom/monetizing-connectivity-strategies-msps/',
  '/telecom/msp-reselling-connectivity-with-hardware/': '/telecom/monetizing-connectivity-strategies-msps/',
  '/blog/taas-revolutionizing-telecom-usa/': '/telecom/what-is-telecom-as-a-service-taas/',
  '/blog/taas-vs-traditional-telecom/': '/telecom/what-is-telecom-as-a-service-taas/',
  '/telecom/taas-revolutionizing-telecom-usa/': '/telecom/what-is-telecom-as-a-service-taas/',
  '/telecom/taas-vs-traditional-telecom/': '/telecom/what-is-telecom-as-a-service-taas/',
  '/blog/white-label-connectivity-solutions-for-msps/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/blog/white-label-telecom-benefits/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/blog/white-label-telecom-reseller-guide/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/blog/white-label-telecom-reseller/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/blog/white-label-voip-change/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/telecom/white-label-connectivity-solutions-for-msps/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/telecom/white-label-telecom-benefits/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/telecom/white-label-telecom-reseller-guide/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/telecom/white-label-telecom-reseller/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/telecom/white-label-voip-change/': '/telecom/telecom-msp-white-label-solutions-2025/',
  // Captured pointing at donors of this batch.
  '/blog/how-taas-revolutionizing-in-usa/': '/telecom/what-is-telecom-as-a-service-taas/',
  '/blog/launching-branded-esim-marketplace-2025/': '/esim/how-to-start-travel-esim-business/',
  '/blog/loyalty-rewards-esim-data-plans-spenza/': '/telecom/mobile-esim-plans/',
  '/telecom/taas-revolutionizing-business-communications-in-usa/': '/telecom/what-is-telecom-as-a-service-taas/',
  // Remaining categories (5 Nov 2026): TEM, enterprise mobility and BYOD, consumer telecom, telecom basics. 14 donors into 8 pages.
  '/blog/tem/': '/tem/what-is-telecom-expense-management-tem/',
  '/tem/tem/': '/tem/what-is-telecom-expense-management-tem/',
  '/blog/benefits-telecom-expense-management-tem/': '/tem/what-is-telecom-expense-management-tem/',
  '/tem/benefits-telecom-expense-management-tem/': '/tem/what-is-telecom-expense-management-tem/',
  '/blog/telecom-expense-management-tem-outsourcing/': '/tem/what-is-telecom-expense-management-tem/',
  '/tem/telecom-expense-management-tem-outsourcing/': '/tem/what-is-telecom-expense-management-tem/',
  '/blog/telecom-audit-examples/': '/tem/telecom-compliance-audits/',
  '/tem/telecom-audit-examples/': '/tem/telecom-compliance-audits/',
  '/blog/telecom-expense-audit-checklist/': '/tem/telecom-compliance-audits/',
  '/tem/telecom-expense-audit-checklist/': '/tem/telecom-compliance-audits/',
  '/blog/byod/': '/byod/byod-in-2025-benefits-risks-and-best-practices/',
  '/byod/byod/': '/byod/byod-in-2025-benefits-risks-and-best-practices/',
  '/blog/esim-enterprise-byod/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/esim/esim-enterprise-byod/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/blog/esim-vs-traditional-sims/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/esim/esim-vs-traditional-sims/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/blog/caab-healthcare/': '/telecom/connectivity-as-a-benefit/',
  '/telecom/caab-healthcare/': '/telecom/connectivity-as-a-benefit/',
  '/blog/skype-alternatives/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/telecom/skype-alternatives/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/blog/skype-retirement-2025-migration-strategy/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/telecom/skype-retirement-2025-migration-strategy/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/blog/skype-shutdown-explained/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/telecom/skype-shutdown-explained/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/blog/google-fi-5g-review/': '/mvno/google-fi-2/',
  '/mvno/google-fi-5g-review/': '/mvno/google-fi-2/',
  '/blog/isim-vs-esim/': '/telecom/sim-card-types-form-factors/',
  '/esim/isim-vs-esim/': '/telecom/sim-card-types-form-factors/',
  // Captured pointing at donors of this batch.
  '/blog/esim-for-enterprise-esim-and-byod/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/blog/esim-vs-traditional-sims-which-is-right-for-your-business/': '/esim/esim-for-enterprises-business-enabler-2025/',
  '/blog/how-to-perform-telecom-expense-audit-checklist/': '/tem/telecom-compliance-audits/',
  '/blog/telecom-expense-management-tem-outsourcing-enterprise-mobility-policy/': '/tem/what-is-telecom-expense-management-tem/',

  /**
   * ---- Retired: US business mobile plans page ------------------------------
   *
   * The page listed fixed US plan prices. It is removed and permanently
   * redirected to the MVNO calculator, the nearest live tool for someone
   * asking what this will cost. Nav, footer, sitemap and in-post links point at
   * the target directly: a link to this key is a hop, and the CloudFront
   * function build rejects a chain.
   */
  '/unlimited-data-plans-pricing/': '/mvno-calculator/',

  /**
   * ---- Retired: business roaming packs page --------------------------------
   *
   * Removed and permanently redirected to the MVNO calculator, as the US plans
   * page above. Redirects that used to target this page now point at the
   * calculator directly, since a chain fails the CloudFront function build.
   */
  '/business-roaming-packs/': '/mvno-calculator/',
  /**
   * ---- Rules that lived only in WordPress' Redirection plugin ----------------
   *
   * Found when WordPress was being retired: 598 of its 776 rules were not in this
   * table. Most are drafts and renamed Elementor pages that nobody ever requested.
   * These are the ones it had actually served (5 or more hits), whose source
   * answers 404 here. Each points at the final page, never at another redirect.
   * The two /mvno/mvne-mvna-mno-* rules pointed at each other in WordPress (a
   * loop), so they go to the roles guide the article is about.
   */
  '/mvno/': '/mvne/',
  '/mvno/mvne-mvna-mno-mvno-launch/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/mvno/mvne-mvna-mno-choose-mvno-launch/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mvne-mvna-mno-choose-mvno-launch-2025/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/blog/mvno-vs-mvne-comparison/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/reseller-v2/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/home/': '/',
  '/enterprise/': '/',
  '/ddd/': '/',
  '/elementor-10320/': '/',
  '/connected-devices-2/': '/connected-devices/',
  '/business-mobile-plans/': '/voice-observability-solution/',
  '/spenza-product/proxidize-reseller-growth-spenza/': '/spenza-product/proxy-reseller-growth-spenza/',
  '/spenza-product/msp-a-reseller-growth-spenza/': '/spenza-product/proxy-reseller-growth-spenza/',
  '/about/': '/about-us/',
  '/controlhubs/': '/controlhub/',
  '/contact-the-telecom-expense-management-experts-isimplexity/': '/contact-us/',
  /** Old pages that redirected to the home page (read as soft 404s); now each goes to its topic. */
  '/telecom-expense-management-services/': '/tem/what-is-telecom-expense-management-tem/',
  '/telecom-expense-management-tem-system/': '/tem/what-is-telecom-expense-management-tem/',
  '/connectivity-management-api/': '/iot-solutions/',
  '/mobile-plans-for-business-marketplace/': '/telecomhub/',

  /**
   * Search Console, Not found (404), data to 27 Nov 2026: old URLs Google
   * still requests that had no redirect.
   */
  '/mvno/how-mvnos-make-money/': '/mvno/mvno-revenue-models/',
  '/mvno/launch-your-us-mvno-now/': '/mvno/launch-mvno-us-guide/',
  '/blog/launch-your-us-mvno-now/': '/mvno/launch-mvno-us-guide/',
  '/mvno/how-to-set-up-mvno-2025-guide/': '/mvno/launch-mvno-us-guide/',
  '/esim/launching-branded-esim-marketplace-2025/': '/esim/how-to-start-travel-esim-business/',
  '/mvno/mno-vs-mvno/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/dr-telecom/mvne-explained/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/mvno/mvno-types-a-comprehensive-guide-to-understanding-them/': '/mvno/mvno-types/',
  '/blog/the-best-iot-events-to-look-out-for-in-2025/': '/telecom/must-attend-iot-and-mvno-events-in-2026/',
  '/blog/top-iot-esim-providers-2025-compare-choose/': '/esim/iot-esim-providers/',
  '/blog/how-to-choose-the-right-network-for-your-mvno/': '/mvno/mvno-network-selection/',
  '/telecom/cellular-identifiers-decoded/': '/telecom/cellular-identifiers-iccid-imsi-imei-eid-msisdn-tac-guide/',
  '/dr-telecom/skype-vs-zoom-vs-teams-comparison/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/dr-telecom/skype-vs-zoom-vs-teams-2025-comparison/': '/telecom/skype-vs-zoom-vs-teams-comparison/',
  '/blog/skype-for-business-is-retired-what-are-your-best-options-now/': '/telecom/port-skype-number/',
  '/blog/google-fi-5g-review-2025/': '/mvno/google-fi/',
  '/about-us-v2/': '/about-us/',
  '/contact-us-page-2/': '/contact-us/',
  '/blogs/': '/blog/',
  '/docs/': 'https://docs.spenza.com/',
  // The CRM voice landing page lives on its own subdomain.
  '/crm-voice/': 'https://crm.spenza.com/',
  // Old landing pages, matched on what their archived copies were about.
  '/grow-your-esim-subscription-business-launch-scale-and-succeed-like-a-pro-mvno-with-spenza/': '/mvne/',
  '/revolutionize-the-end-user-connectivity-experience-and-get-real-time-optimization-for-your-wireless-spends/': '/controlhub/',
  '/spenza-vs-gigs/': '/mvne/',
  '/product/': '/',
  '/mobile-service-field-team-engineers/': '/controlhub/',
  '/business-mobile-service-procurement/': '/controlhub/',

  /** Search Console, Dec 2026: more old URLs Google still requests (404). */
  '/blog/full-mvno-overview/': '/mvno/mvno-types/',
  '/dr-telecom/mvne-vs-mvna/': '/mvno/mno-mvno-mvne-mvna-roles/',
  '/dr-telecom/white-label-connectivity-solutions-for-msps/': '/telecom/telecom-msp-white-label-solutions-2025/',
  '/esim-mobile-service-management/': '/esim/iot-sim-management-guide/',
  '/spenza-vs-tangoe/': '/tem/what-is-telecom-expense-management-tem/',
  '/mvno-2/': '/mvne/',
  '/reseller-v2-2/': '/mvno/white-label-mvno/',

  /**
   * Captured WordPress redirects that landed on the home page or on the Voice
   * Observability Solution (an unrelated topic). Overriding them here, by topic;
   * entries here beat `wp-redirects.json`.
   */
  '/telecom-expense-management/': '/tem/what-is-telecom-expense-management-tem/',
  '/telecom-expense-management-tem-services/': '/tem/what-is-telecom-expense-management-tem/',
  '/telecom-expense-management-system-business-mobile-services-pricing/': '/tem/what-is-telecom-expense-management-tem/',
  '/managed-mobility-services/': '/tem/business-mobile-cost-quality/',
  '/finance-and-hr-teams/': '/controlhub/',
};

/**
 * Paths this site has removed for good, answered with 410 Gone.
 *
 * Not redirected: a 301 tells Google the content moved, and for a page taken
 * down over a Safe Browsing flag the honest answer is that it no longer exists.
 * The CloudFront function answers these before any redirect, the build emits no
 * page for them, and `unlinkGonePaths` in `scripts/lib/html-perf.mjs` turns post
 * links to them into plain text so no article points at a dead URL.
 *
 * ---- Retired after the Safe Browsing flag of 21 Oct 2026 --------------------
 *
 * /mobility-policy/ was a 2024 WordPress page that gated a .docx and a PDF
 * behind a form asking for name, email, phone, address, country and headcount,
 * two of its required fields labelled "Untitled", the files then served from
 * another host. That is the shape Google's "deceptive pages: trick visitors into
 * sharing personal info or downloading software" describes.
 */
/**
 * Temporary redirects, answered 302 rather than 301.
 *
 * For pages taken down for now and expected back. A 302 is not cached by
 * browsers and does not ask Google to move the URL's ranking, so when the page
 * returns, deleting its entry here is the whole of bringing it back. Kept apart
 * from SITE_REDIRECTS so a permanent rule can never be added here by accident.
 */
export const SITE_TEMP_REDIRECTS = {
  // travel-esim hidden: the page is `pages/_travel-esim.astro`. Delete this
  // entry when it is restored.
  '/travel-esim/': '/esim/travel-esim-solutions-monetize-devices/',
};

export const SITE_GONE = [
  '/mobility-policy/',
];
