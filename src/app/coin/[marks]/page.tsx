import Link from "next/link";
import { notFound } from "next/navigation";
import { RecordCoin } from "../../RecordCoin";

export const metadata = {
  title: "나만의 모스 부호 동전 | Morse Coin",
  description: "친구의 동전을 확인하고 모스 부호를 익혀 나만의 동전을 완성해 보세요.",
  robots: {index:false},
};

export default async function SharedCoin({params}:{params:Promise<{marks:string}>}) {
  const {marks}=await params;
  if (marks!=="empty" && !/^[A-Z]{1,26}$/.test(marks)) notFound();
  const learned=marks==="empty" ? "" : [...new Set(marks)].join("");
  return <main className="shared-coin">
    <small>MORSE COIN</small>
    <h1>친구의 모스 동전</h1>
    <RecordCoin learned={learned}/>
    <h2>학습한 알파벳 {learned.length} / 26</h2>
    <p>모스 부호를 하나씩 익히고 동전을 완성해 보세요.</p>
    <Link href="/">내 동전 만들기 →</Link>
  </main>;
}
