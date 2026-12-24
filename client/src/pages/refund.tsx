import { SitePage } from "@/components/site";

export default function RefundPage() {
  return (
    <SitePage>
      <section className="pg-head">
        <div className="wrap">
          <p className="eyb">Legal</p>
          <h1>Cancellation &amp; Refund Policy</h1>
          <p className="lead">Last updated: March 2026</p>
        </div>
      </section>
      <section className="band notop">
        <div className="wrap">
          <div className="legal">
            <section>
              <h2>
                I. Overview
              </h2>
              <p>
                This Cancellation and Refund Policy ("Policy") outlines the terms regarding cancellations, refunds, and subscription management on the Make a Brand platform ("Platform"). By subscribing to any of our plans, you agree to the terms described below. This Policy should be read in conjunction with our <a href="/terms">Terms & Conditions</a>.
              </p>
            </section>

            <section>
              <h2>
                II. Free Trial Period
              </h2>
              <ol>
                <li>All new users are eligible for a <strong>complimentary one-month (30-day) free trial</strong> upon registration, with full access to Growth plan features.</li>
                <li>No payment information is required to start the free trial.</li>
                <li>The free trial is designed to give you sufficient time to explore and evaluate all features of the Platform before committing to a paid subscription.</li>
                <li>The free trial is available only once per account. Creating multiple accounts to avail of additional free trials is prohibited.</li>
                <li>At the end of the free trial, your account will remain accessible but certain features (menu management, QR codes, restaurant profile) will be locked until a paid subscription is activated.</li>
              </ol>
            </section>

            <section>
              <h2>
                III. Subscription Plans and Billing
              </h2>
              <ol>
                <li>Make a Brand offers the following subscription plans: <strong>Starter</strong>, <strong>Growth</strong>, and <strong>Ultra Pro</strong>.</li>
                <li>Subscriptions are available on <strong>monthly</strong> or <strong>yearly</strong> billing cycles. Yearly plans receive a 20% discount.</li>
                <li>All payments are processed securely through <strong>Razorpay</strong>. We accept credit cards, debit cards, and UPI payments.</li>
                <li>Subscriptions are <strong>not auto-renewed</strong>. You must manually renew your plan from the dashboard before or after your current period expires.</li>
                <li>All prices displayed on the Platform are in Indian Rupees (₹) and are inclusive of applicable taxes unless stated otherwise.</li>
              </ol>
            </section>

            <section>
              <h2>
                IV. Cancellation Policy
              </h2>
              <ol>
                <li>You may choose not to renew your subscription at any time. Since plans are not auto-renewed, simply not purchasing a renewal constitutes cancellation.</li>
                <li>Upon cancellation (non-renewal), your digital menu and all associated features will remain <strong>fully active until the end of your current paid period</strong>.</li>
                <li>After the paid period expires:
                  <ul>
                    <li>Your menu will no longer be publicly accessible to customers.</li>
                    <li>Access to menu management, QR codes, and restaurant profile editing will be locked.</li>
                    <li>Your account and data will be preserved — you can resubscribe at any time to restore full access.</li>
                  </ul>
                </li>
                <li>We do not delete your data upon plan expiry. Your data is retained and can be reactivated upon resubscription.</li>
              </ol>
            </section>

            <section>
              <h2>
                V. Refund Policy
              </h2>
              <ol>
                <li>
                  <strong>General Policy:</strong> Since we provide a comprehensive one-month free trial with full access to all features, <strong>we do not offer refunds</strong> on paid subscriptions as a general policy. The free trial gives you adequate time to evaluate the Platform before making a financial commitment.
                </li>
                <li>
                  <strong>No Partial Refunds:</strong> If you choose not to use the Platform for the remainder of a billing period, no refund or credit will be provided for the unused portion.
                </li>
                <li>
                  <strong>Plan Upgrades:</strong> When upgrading from Starter to Growth, the remaining days on your Starter plan are forfeited. No refund or pro-rated credit is provided for the unused Starter period.
                </li>
              </ol>
            </section>

            <section>
              <h2>
                VI. Exceptions and Special Circumstances
              </h2>
              <p>
                We may, at our sole discretion, consider refund requests in the following exceptional circumstances:
              </p>
              <ol>
                <li>
                  <strong>Duplicate Payments:</strong> If you are charged more than once for the same billing period due to a payment processing error, we will refund the duplicate amount in full.
                </li>
                <li>
                  <strong>Technical Failures:</strong> If a sustained technical issue on our end prevents you from using the Platform for a significant portion of your billing period, and we are unable to resolve it in a reasonable timeframe, a pro-rated refund may be considered.
                </li>
                <li>
                  <strong>Unauthorized Transactions:</strong> If you believe an unauthorized payment was made from your account, contact us immediately. We will investigate and process a refund if the claim is verified.
                </li>
              </ol>
              <p>
                All exception-based refund requests are reviewed on a case-by-case basis and the decision of Make a Brand shall be final.
              </p>
            </section>

            <section>
              <h2>
                VII. Refund Process
              </h2>
              <ol>
                <li>To request a refund under the exceptions listed above, email us at <strong>support@makeabrand.in</strong> with your registered email, payment details (transaction ID or Razorpay payment ID), and a description of the issue.</li>
                <li>Refund requests must be submitted <strong>within 7 days</strong> of the disputed transaction.</li>
                <li>We will acknowledge your request within <strong>48 hours</strong> and provide a resolution within <strong>7 business days</strong> of acknowledgment.</li>
                <li>Approved refunds will be processed to the <strong>original payment method</strong> (credit card, debit card, or UPI) used for the transaction.</li>
                <li>Refund processing times may vary depending on your bank or payment provider, typically taking <strong>5–10 business days</strong> to reflect in your account.</li>
              </ol>
            </section>

            <section>
              <h2>
                VIII. Price Changes
              </h2>
              <ol>
                <li>We reserve the right to modify subscription pricing at any time.</li>
                <li>Any price changes will take effect at the start of the next billing cycle after <strong>30 days written notice</strong> via email.</li>
                <li>If a price change occurs during your active subscription, your current plan will not be affected until renewal.</li>
                <li>If you do not agree with the revised pricing, you may choose not to renew your subscription.</li>
              </ol>
            </section>

            <section>
              <h2>
                IX. Contact Us
              </h2>
              <p>
                For any questions, concerns, or requests regarding cancellations and refunds, please contact us:
              </p>
              <div className="box">
                <p>Make a Brand</p>
                <p>Email: support@makeabrand.in</p>
                <p>Response time: Within 48 hours on business days</p>
              </div>
            </section>

          </div>
        </div>
      </section>
    </SitePage>
  );
}
