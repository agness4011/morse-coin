import { Legal, type Section } from "../Legal";

export const metadata = { title: "개인정보처리방침 | Morse Coin" };

const sections:Section[] = [
  [
    "privacy.accountsTitle",
    "privacy.accountsBody",
  ],
  [
    "privacy.matchingTitle",
    "privacy.matchingBody",
  ],
  [
    "privacy.analyticsTitle",
    "privacy.analyticsBody",
  ],
  [
    "privacy.hostingTitle",
    "privacy.hostingBody",
  ],
  [
    "privacy.retentionTitle",
    "privacy.retentionBody",
  ],
  [
    "privacy.accessTitle",
    "privacy.accessBody",
  ],
];

export default function Page() {
  return <Legal title="legal.privacy" sections={sections}/>;
}
