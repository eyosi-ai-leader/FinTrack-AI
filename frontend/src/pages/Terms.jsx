import LegalLayout from "../components/layout/LegalLayout";

const APP = "FinTrack";
const COMPANY = "Eyosiyas Hailemichael";
const EMAIL = "eyosiyas.tesema.ai@gmail.com";
const COUNTRY = "Ethiopia";

const sections = [
  {
    heading: "Acceptance of Terms",
    body: [
      `By creating an account or using ${APP} ("the Service"), you agree to these Terms of Service. If you do not agree, please do not use the Service.`,
      "You must be at least 18 years old, or the age of legal capacity in your country, to use the Service.",
    ],
  },
  {
    heading: "What the Service Does",
    body: [
      `${APP} is a personal finance tracking tool. It lets you record income and expenses, organize them into categories, set budgets, and view summaries and reports.`,
      `${APP} is not a bank, payment processor, lender, or financial institution. We do not hold, transfer, or manage your money.`,
    ],
  },
  {
    heading: "Your Account",
    body: [
      "You agree to provide accurate information when registering, including a valid email address that you can access. You must verify your email to complete account setup.",
      "You are responsible for keeping your password confidential and for all activity under your account. Notify us immediately if you suspect unauthorized access.",
      "You may not share your account, or create an account on behalf of someone else without their permission.",
    ],
  },
  {
    heading: "Your Financial Data",
    body: [
      "You own the financial data you enter. You grant us a limited license to store, process, and display it solely to provide the Service to you.",
      "You are responsible for the accuracy of the data you enter. Reports and calculations are only as accurate as the information provided.",
      "The currency you select at registration is used to display amounts. We do not provide currency conversion guarantees or live exchange rates unless stated in the app.",
    ],
  },
  {
    heading: "No Financial Advice",
    body: [
      `Information, insights, and reports shown in ${APP} are for personal organization and general information only. They are not financial, investment, tax, or legal advice.`,
      "You are solely responsible for your financial decisions. Consult a qualified professional before making major financial choices.",
    ],
  },
  {
    heading: "Phone Number and Notifications",
    body: [
      "Providing a phone number is optional. If you provide one, you agree that we may use it to send account-related messages and alerts (such as budget or security alerts) when this feature is available.",
      "Standard carrier message and data rates may apply. You can remove your phone number or opt out of alerts at any time in your account settings.",
      "We also send emails needed to operate your account, such as verification and password reset messages.",
    ],
  },
  {
    heading: "Acceptable Use",
    body: [
      "You agree not to: (a) use the Service for any unlawful purpose, including money laundering or fraud; (b) attempt to access other users' accounts or data; (c) probe, scan, or disrupt the Service or its security; (d) upload malicious code; (e) use bots or automated tools to scrape or overload the Service; (f) reverse engineer any part of the Service except as permitted by law.",
      "We may suspend or terminate accounts that violate these rules.",
    ],
  },
  {
    heading: "Intellectual Property",
    body: [
      `The Service, including its design, code, logo, and content (excluding your data), belongs to ${COMPANY} and is protected by applicable intellectual property laws.`,
      "We grant you a personal, non-exclusive, non-transferable, revocable license to use the Service in accordance with these Terms.",
    ],
  },
  {
    heading: "Privacy",
    body: [
      "Your use of the Service is also governed by our Privacy Policy, which explains what personal data we collect and how we use and protect it.",
    ],
  },
  {
    heading: "Availability and Changes to the Service",
    body: [
      "We aim to keep the Service available but do not guarantee uninterrupted or error-free operation. We may modify, suspend, or discontinue features at any time, with reasonable notice where possible.",
      "You are responsible for keeping your own backup of important records. We recommend exporting your data periodically.",
    ],
  },
  {
    heading: "Termination",
    body: [
      "You may stop using the Service and request deletion of your account at any time.",
      "We may suspend or terminate your access if you breach these Terms, if required by law, or if your account is inactive for an extended period. After termination, your data will be deleted or anonymized according to our Privacy Policy.",
    ],
  },
  {
    heading: "Disclaimer of Warranties",
    body: [
      `The Service is provided "as is" and "as available" without warranties of any kind, express or implied, including accuracy, reliability, fitness for a particular purpose, or non-infringement.`,
    ],
  },
  {
    heading: "Limitation of Liability",
    body: [
      `To the maximum extent permitted by law, ${COMPANY} will not be liable for any indirect, incidental, or consequential damages, or for loss of data, profits, or savings, arising from your use of the Service. Our total liability for any claim is limited to the amount you paid us for the Service in the previous 12 months, or zero if the Service is free.`,
    ],
  },
  {
    heading: "Changes to These Terms",
    body: [
      "We may update these Terms from time to time. If changes are significant, we will notify you by email or in the app. Continued use of the Service after changes take effect means you accept the updated Terms.",
    ],
  },
  {
    heading: "Governing Law",
    body: [
      `These Terms are governed by the laws of ${COUNTRY}. Any disputes will be handled by the competent courts of ${COUNTRY}, unless applicable law requires otherwise.`,
    ],
  },
  {
    heading: "Contact",
    body: [`Questions about these Terms? Contact us at ${EMAIL}.`],
  },
];

export default function Terms() {
  return (
    <LegalLayout
      title="Terms of Service"
      updated="December 18, 2026"
      sections={sections}
    />
  );
}