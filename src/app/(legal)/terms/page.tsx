import { Legal, type Section } from "../Legal";

export const metadata = { title: "이용약관 | Morse Coin" };

const sections:Section[] = [
  [
    "terms.serviceTitle",
    "terms.serviceBody",
  ],
  [
    "terms.accountTitle",
    "terms.accountBody",
  ],
  [
    "terms.matchingTitle",
    "terms.matchingBody",
  ],
  [
    "terms.fairPlayTitle",
    "terms.fairPlayBody",
  ],
  [
    "terms.availabilityTitle",
    "terms.availabilityBody",
  ],
  [
    "terms.copyrightTitle",
    "terms.copyrightBody",
  ],
];

export default function Page() {
  return <Legal title="legal.terms" sections={sections}/>;
}
