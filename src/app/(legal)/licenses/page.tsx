import { Legal, type Section } from "../Legal";

export const metadata = { title: "라이선스 | Morse Coin" };

const sections:Section[] = [
  [
    "licenses.fontsTitle",
    "licenses.fontsBody",
  ],
  [
    "licenses.softwareTitle",
    "licenses.softwareBody",
  ],
  [
    "licenses.otherTitle",
    "licenses.otherBody",
  ],
];

export default function Page() {
  return <Legal title="legal.licenses" sections={sections}/>;
}
