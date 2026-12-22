import LegalLayout from "../components/layout/LegalLayout";

const APP = "FinTrack";
const EMAIL = "eyosiyas.tesema.ai@gmail.com";

const sections = [
  {
    heading: "Information We Collect",
    body: [
      "Account information: your full name, email address, optional phone number, preferred currency, and a hashed (never plain-text) password.",
      "Financial data you enter: transactions, categories, budgets, and notes.",
      "Technical data: basic log information such as IP address, browser type, and timestamps, used for security and troubleshooting.",
    ],
  },
  {
    heading: "How We Use Your Information",
    body: [
      "To create and secure your account, verify your email, and provide the features of the Service.",
      "To send service messages such as verification emails, password resets, and (if you provided a phone number) SMS alerts.",
      "To detect abuse, fix bugs, and improve the Service.",
      "We do not sell your personal or financial data.",
    ],
  },
  {
    heading: "Sharing of Information",
    body: [
      "We share data only with service providers needed to run the Service (for example, hosting, email, and SMS delivery), and only for those purposes.",
      "We may disclose information if required by law or to protect the rights and safety of users and the Service.",
    ],
  },
  {
    heading: "Data Security",
    body: [
      "We use reasonable safeguards, including encrypted connections (HTTPS) and hashed passwords. No system is completely secure, so please use a strong, unique password.",
    ],
  },
  {
    heading: "Data Retention",
    body: [
      "We keep your data while your account is active. When you delete your account, we delete or anonymize your personal and financial data within a reasonable period, except where we must retain it by law.",
    ],
  },
  {
    heading: "Your Rights",
    body: [
      "You may access, correct, export, or delete your personal data, and remove your phone number or opt out of SMS alerts, at any time through your account or by contacting us.",
    ],
  },
  {
    heading: "Cookies",
    body: [
      "We use essential cookies or tokens to keep you signed in and secure your session. We do not use them for third-party advertising.",
    ],
  },
  {
    heading: "Children",
    body: [
      `${APP} is not intended for people under 18, and we do not knowingly collect their data.`,
    ],
  },
  {
    heading: "Changes and Contact",
    body: [
      `We may update this policy and will notify you of significant changes. Questions? Contact ${EMAIL}.`,
    ],
  },
];

export default function Privacy() {
  return (
    <LegalLayout
      title="Privacy Policy"
      updated="December 18, 2026"
      sections={sections}
    />
  );
}