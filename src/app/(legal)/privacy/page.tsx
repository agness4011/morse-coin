import { Legal, type Section } from "../Legal";

export const metadata = { title: "개인정보처리방침 | Morse Coin" };

const sections:Section[] = [
  [
    ["계정과 학습 기록","Accounts and learning","アカウントと学習記録","账号与学习记录"],
    ["회원가입 시 아이디, 비밀번호, 닉네임, 국가를 입력합니다. Supabase Auth가 인증을 처리하며 계정 식별자로 학습한 문자, 레슨 진도와 채점 기록을 연결합니다. 비회원 학습 기록은 브라우저에 저장되며 가입하면 계정에 연결될 수 있습니다.","Sign-up requires a username, password, nickname and country. Supabase Auth handles authentication. An account ID links learned letters, lesson progress and results. Guest progress stays in the browser and can transfer to the account at sign-up.","登録時にID、パスワード、ニックネーム、国を入力します。認証はSupabase Authが処理し、学習した文字、進度、採点結果をアカウントIDに紐付けます。ゲストの学習記録はブラウザに保存され、登録時に引き継げます。","注册时需输入用户名、密码、昵称和国家。Supabase Auth 负责身份验证，账号标识用于关联已学字母、课程进度和成绩。访客记录保存在浏览器中，注册时可转入账号。"],
  ],
  [
    ["대결과 채팅","Duels and chat","対戦とチャット","对战与聊天"],
    ["매칭과 점수 계산에 임시 또는 회원 식별자, 방 정보, 최근 접속 시각과 점수를 사용합니다. 상대방과 순위표 이용자에게 닉네임과 국기가 표시될 수 있습니다. 채팅방에는 최근 모스부호 메시지 30개까지 저장합니다. 나가면 방을 삭제하고, 30초 이상 응답이 없는 방은 다음 상태 확인이나 매칭 때 정리합니다.","Matching and scoring use guest or account IDs, room data, last activity and scores. Opponents and leaderboard viewers may see your nickname and flag. Rooms store up to 30 recent Morse messages. Leaving deletes the room. After 30 seconds of inactivity, rooms are cleared on a subsequent status check or match request.","マッチングと採点に一時IDまたは会員ID、ルーム情報、最終接続時刻、得点を使います。相手やランキングにニックネームと国旗が表示される場合があります。チャットには最新30件の符号を保存します。退出時に部屋を削除し、30秒以上応答がない部屋は次の状態確認やマッチング時に整理します。","匹配和计分使用访客或会员标识、房间信息、最近活动时间和得分。对手和排行榜访客可能看到昵称和国旗。每个聊天室最多保存最近30条电码。退出时删除房间，超过30秒无响应的房间会在后续状态检查或匹配时清理。"],
  ],
  [
    ["방문 통계와 쿠키","Analytics and cookies","アクセス解析とCookie","访问统计与 Cookie"],
    ["GA4는 페이지 조회, 기능 사용과 로그인 여부를 집계합니다. 실시간 접속자 수는 임의의 세션 쿠키, 탭 식별자, 페이지 종류, 접속 시각과 로그인 상태로 계산합니다. 마지막 연결 후 45초가 지나면 집계에서 제외됩니다. 이 브라우저에서 통계 수집을 끄거나 브라우저 설정에서 쿠키와 저장 데이터를 삭제할 수 있습니다. 삭제하면 로그인과 비회원 기록이 사라질 수 있습니다.","GA4 measures page views, feature use and sign-in status. Live counts use a random session cookie, tab ID, page category, activity time and sign-in status. A visit expires after 45 seconds without a signal. You can opt out on this browser or clear cookies and site data in browser settings. Clearing data may sign you out and erase guest progress.","GA4で閲覧数、機能の利用、ログイン状態を集計します。同時接続数はランダムなセッションCookie、タブID、ページ種別、時刻、ログイン状態で計算し、最終通信から45秒後に対象外となります。このブラウザで集計を停止できます。ブラウザ設定でCookieやサイトデータを消すと、ログイン状態やゲスト記録も消える場合があります。","GA4 统计浏览量、功能使用和登录状态。在线人数通过随机会话 Cookie、标签页标识、页面类别、活动时间和登录状态计算。最后一次通信45秒后停止计数。可在此浏览器中停用统计，或在浏览器设置中清除 Cookie 和网站数据。清除后可能需要重新登录，访客进度也可能丢失。"],
  ],
  [
    ["서비스 제공과 오류 진단","Hosting and diagnostics","サービス提供と障害調査","服务运行与故障诊断"],
    ["Vercel은 사이트와 API를 제공하고 Supabase는 인증과 데이터 저장을 담당합니다. Sentry는 오류, 성능 정보와 운영 로그를 수집합니다. 오류 진단을 위해 일부 세션과 오류 발생 시 화면 동작을 기록합니다. 텍스트와 입력값은 가리고 채팅창과 계정, 피드백, 관리자 영역은 기록에서 제외합니다. 접속 과정에서 IP 주소와 브라우저 정보가 처리될 수 있고, 각 제공자의 서버 위치에 따라 국외에서 처리될 수 있습니다. 통계 수집을 꺼도 서비스 운영 및 오류 진단은 계속됩니다.","Vercel hosts the site and APIs. Supabase provides authentication and storage. Sentry collects errors, performance data and operational logs. For diagnostics, we record interactions in sampled sessions and when errors occur. We mask text and inputs and block the chat panel, account, feedback and admin areas. Requests may involve IP addresses and browser details, and providers may process data abroad depending on server locations. Hosting and diagnostics continue after opting out of analytics.","VercelはサイトとAPIを提供し、Supabaseは認証と保存を担当します。Sentryはエラー、性能情報、運用ログを収集します。障害調査のため一部のセッションとエラー発生時に画面操作を記録します。テキストと入力内容を隠し、チャット、アカウント、フィードバック、管理画面は記録対象から除外します。接続時にIPアドレスやブラウザ情報が処理され、サーバーの所在地により国外で処理される場合があります。集計停止後もサービス提供と障害調査は続きます。","Vercel 提供网站和 API，Supabase 负责认证和存储，Sentry 收集错误、性能信息和运行日志。为诊断故障，我们会在部分会话和出现错误时记录页面操作。文字和输入内容会被遮盖，聊天面板、账号、反馈和管理区域不参与录制。访问时可能处理 IP 地址和浏览器信息，数据也可能由境外服务器处理。停用统计后，服务运行和故障诊断仍会继续。"],
  ],
  [
    ["의견과 보관 기간","Feedback and retention","ご意見と保存期間","反馈与保存期限"],
    ["의견 처리에 유형, 내용, 작성 페이지, 접수 시각과 확인 상태를 저장합니다. 반복 제출 방지를 위해 사용자 식별자와 마지막 제출 시각을 별도로 기록합니다. 계정과 학습 기록, 점수, 피드백에는 현재 자동 삭제 기한이 없습니다. 문의 메일을 보내면 발신 주소와 내용이 메일함에 남습니다.","Feedback records include category, message, page, time and review status. A separate ID and submission time limit repeat submissions. Accounts, learning records, scores and feedback currently have no automatic deletion deadline. Email inquiries leave your address and message in our mailbox.","ご意見の種類、内容、ページ、受付時刻、確認状態を記録します。連続投稿防止のため利用者IDと最終送信時刻を別に保存します。アカウント、学習記録、得点、ご意見に自動削除期限は設定されていません。メールの送信元と本文は受信箱に残ります。","反馈记录包括类别、内容、所在页面、提交时间和查看状态。为限制重复提交，另行记录用户标识和上次提交时间。账号、学习记录、积分和反馈目前没有自动删除期限。邮件咨询的发件地址和正文会保存在邮箱中。"],
  ],
  [
    ["열람·정정·삭제 요청","Access, corrections and deletion","開示・訂正・削除の請求","查阅、更正与删除"],
    ["개인정보 열람, 정정, 삭제, 처리 정지 또는 회원 탈퇴는 아래 메일로 요청해 주세요. Morse Coin 운영팀이 본인 확인 후 처리 가능 범위와 결과를 안내합니다. 비밀번호는 보내지 마세요.","Email the Morse Coin team below to request access, correction, deletion, restricted processing or account closure. After verifying your identity, we will explain what we can do and the outcome. Never send your password.","開示、訂正、削除、利用停止、退会のご依頼は下記のMorse Coin運営チームへご連絡ください。本人確認後に対応範囲と結果をご案内します。パスワードは送らないでください。","如需查阅、更正、删除、暂停处理或注销账号，请通过下方邮箱联系 Morse Coin 运营团队。核实身份后我们会告知处理范围和结果。请勿发送密码。"],
  ],
];

export default function Page() {
  return <Legal title="개인정보처리방침" sections={sections}/>;
}
