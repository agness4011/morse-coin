import { Legal, type Section } from "../Legal";

export const metadata = { title: "이용약관 | Morse Coin" };

const sections:Section[] = [
  [
    ["서비스 이용","Using the service","サービスの利用","服务使用"],
    ["Morse Coin은 모스부호를 학습하고 연습하는 서비스입니다. 비회원도 연습과 대결, 채팅을 이용할 수 있습니다. 회원은 계정에 학습 기록을 저장할 수 있습니다.","Morse Coin is a Morse code learning service. Guests can practice, compete and chat. Members can save learning progress to an account.","Morse Coinはモールス信号を学ぶサービスです。ゲストでも練習、対戦、チャットができ、会員はアカウントに学習記録を保存できます。","Morse Coin 提供摩尔斯电码学习服务。访客可练习、对战和聊天。会员可将学习进度保存至账号。"],
  ],
  [
    ["계정과 공개 정보","Accounts and public information","アカウントと公開情報","账号与公开信息"],
    ["로그인 정보는 본인이 관리해 주세요. 이메일 없이 가입하므로 비밀번호를 잊으면 계정을 복구하기 어렵습니다. 닉네임과 공유하는 동전, 채팅에는 연락처 등 개인정보를 넣지 마세요.","Keep your login details safe. Account recovery is limited because registration does not require email. Keep contact details and other personal information out of nicknames, shared coins and chats.","ログイン情報はご自身で管理してください。メールアドレスを登録しないため、パスワードを忘れると復旧が困難です。ニックネーム、共有するコイン、チャットに連絡先などの個人情報を含めないでください。","请妥善保管登录信息。注册无需邮箱，忘记密码后可能难以找回账号。请勿在昵称、分享的硬币或聊天中透露联系方式等个人信息。"],
  ],
  [
    ["대결과 채팅 예절","Fair play and chat","対戦とチャットのマナー","公平对战与聊天"],
    ["다른 사람을 괴롭히거나 사칭하지 마세요. 스팸, 점수 조작, 자동화된 부정행위, 서비스 운영을 방해하는 요청은 금지합니다. 문제가 발생하면 대화를 종료하고 아래 메일로 알려 주세요.","Do not harass or impersonate others. Spam, score manipulation, automated cheating and disruptive requests are prohibited. If a problem occurs, leave the conversation and contact us by email.","嫌がらせやなりすましはおやめください。スパム、得点操作、自動化による不正行為、運営を妨げるリクエストは禁止です。問題があれば退出してメールでお知らせください。","请勿骚扰或冒充他人。禁止垃圾信息、篡改积分、自动作弊及干扰服务的请求。如遇问题，请退出聊天并通过邮件联系我们。"],
  ],
  [
    ["학습 자료와 서비스 변경","Learning materials and availability","教材とサービスの変更","学习资料与服务变更"],
    ["AI가 생성한 퀴즈와 번역에는 오류가 있을 수 있습니다. 실제 무선국 개설과 자격 취득 요건은 해당 국가의 공식 기관에서 확인하세요. 점검이나 장애로 이용이 일시 중단될 수 있습니다.","AI-generated questions and translations may contain errors. Check licensing and station requirements with your local regulator. Maintenance or outages may temporarily interrupt service.","AIが生成した問題や翻訳には誤りが含まれる場合があります。免許や無線局の開設要件は各国の担当機関にご確認ください。保守や障害で一時的に利用できない場合があります。","AI 生成的问题和翻译可能有误。请向当地主管机构核实执照和设台要求。维护或故障可能导致服务暂时中断。"],
  ],
  [
    ["저작권과 문의","Copyright and contact","著作権とお問い合わせ","版权与联系"],
    ["사이트의 콘텐츠와 소프트웨어에 대한 권리는 각 권리자에게 있습니다. 외부 글꼴과 오픈소스에는 각각의 라이선스가 적용됩니다. 이용 문의와 오류 신고는 Morse Coin 운영팀에 보내 주세요.","Content and software belong to their respective rights holders. Third-party fonts and open-source software are subject to their own licenses. Contact the Morse Coin team with questions or error reports.","コンテンツとソフトウェアの権利は各権利者に帰属します。外部フォントやオープンソースには各ライセンスが適用されます。ご質問や不具合はMorse Coin運営チームにお知らせください。","内容和软件的权利归各权利人所有。第三方字体和开源软件适用各自的许可协议。咨询或报告错误请联系 Morse Coin 运营团队。"],
  ],
];

export default function Page() {
  return <Legal title="이용약관" sections={sections}/>;
}
